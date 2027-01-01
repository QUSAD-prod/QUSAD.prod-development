import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localPages, pageAction } from './pageContent.ts';
import { catalog } from './studioPages.ts';
import { page } from './pages.ts';
import { firestoreStore } from './firestore.ts';

function local(t) {
  const dir = mkdtempSync(join(tmpdir(),'qs-pages-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return localPages(dir);
}
const path='services/ai/';
const change={path,version:0,value:catalog[path],publish:true,approved:{ru:true,en:true}};
async function lifecycle(repo) {
  const first = await repo.save({...change,publish:false});
  assert.equal(first.live,null);
  const writes = await Promise.allSettled([repo.save({...change,version:1}),repo.save({...change,version:1})]);
  assert.equal(writes.filter(r=>r.status==='fulfilled').length,1);
  assert.match(writes.find(r=>r.status==='rejected').reason.message,/Версия/);
  await repo.save({...change,version:2,publish:false,value:{...change.value,title:{ru:'',en:''}}});
  const data = await pageAction(repo,{action:'pages'});
  assert.equal(data.records[path].live.version,2);
  assert.equal(data.records[path].draft.version,3);
  const history=await repo.history(path);
  assert.deepEqual(history.map(r=>r.version),[3,2,1]);
  const restored=await repo.save({...change,version:3,value:history[2].value});
  assert.equal(restored.live.version,4);
  assert.deepEqual(restored.live.value,history[2].value);
}
test('Draft isolation and concurrent page revisions',t=>lifecycle(local(t)));
test('Firestore emulator page lifecycle',{skip:!process.env.FIRESTORE_EMULATOR_HOST},async t=>{
  assert.match(process.env.FIRESTORE_EMULATOR_HOST,/^(127\.0\.0\.1|localhost):\d+$/);
  const store=firestoreStore();
  t.after(()=>store.close());
  await lifecycle(store.pages);
});
test('Reject unsafe links, unapproved languages and invisible pages',async t=>{
  const repo=local(t);
  await assert.rejects(repo.save({...change,approved:{ru:true}}),/оба языка/);
  const row=change.value.rows[0];
  for (const extra of [{path:'javascript:alert(1)'},{hidden:true},{title:{ru:'',en:'x'}}]){
    await assert.rejects(repo.save({...change,value:{...change.value,rows:[{...row,...extra}]}}));
  }
  assert.deepEqual(await repo.read(),{});
});
test('All templates publish, escape markup and render in both languages', async t=>{
  const repo=local(t);
  const template=readFileSync('studio/index.html','utf8');
  for(const [path,value] of Object.entries(catalog)){
    const {live}=await repo.save({...change,path,value});
    for(const lang of ['ru','en']){
      const html=page(template,'/'+path,lang,[],{...live.value,title:{[lang]:'<img onerror=alert(1)>'}});
      assert.match(html,/&lt;img onerror=alert\(1\)&gt;/);
      assert.doesNotMatch(html,/<img onerror|STUDIO_TITLE|STUDIO_LEAD/);
    }
  }
});
test('Pricing requires explicit approval for each currency and a bilingual scope',async t=>{
  const repo=local(t);
  const rate={unit:'project',amount:12345,approved:false,scope:{ru:'Тестовый объём',en:'Demo scope'}};
  const value={...change.value,prices:{RUB:rate}};
  const preview=()=>pageAction(repo,{action:'previewPage',value,path});
  assert.doesNotMatch(await preview(),/Тестовый объём/);
  rate.approved=true;
  const html=await preview();
  assert.match(html,/Тестовый объём/);
  assert.match(html,/data-amount="EUR" hidden><strong>Индивидуальная оценка/);
  assert.deepEqual(await repo.read(),{});
  rate.scope.en='';
  await assert.rejects(preview(),/минимальный объём/);
  rate.scope.en='Demo scope';
  rate.amount=-1;
  await assert.rejects(preview(),/сумму/);
});
test('Preview disallows arbitrary links and layout values',async t=>{
  const repo=local(t);
  const row=change.value.rows[0];
  for(const extra of [{layout:'script'},{path:'//example.org'}]){
    await assert.rejects(pageAction(repo,{action:'previewPage',path,value:{...change.value,rows:[{...row,...extra}]}}));
  }
});

test('Scheduled publishing validates both languages, cancels stale drafts and runs once',async t=>{
  const {publishDue}=await import('./pageContent.ts');
  const repo=local(t);
  const scheduled=new Date(Date.now()+3600000).toISOString();
  await assert.rejects(repo.save({...change,scheduled,approved:{ru:true}}));
  await assert.rejects(repo.save({...change,scheduled:new Date(1).toISOString()}));
  const pending=await repo.save({...change,scheduled});
  assert.equal(pending.live,null);
  assert.equal(await publishDue(repo),Date.parse(scheduled));
  await repo.save({...change,version:1,publish:false});
  assert.equal(await publishDue(repo,Date.parse(scheduled)),Infinity);
  assert.equal((await repo.read())[path].live,null);
  await repo.save({...change,version:2,scheduled});
  let runs=0;
  for(let i=0;i<2;i++) await publishDue(repo,Date.parse(scheduled),()=>runs++);
  assert.equal(runs,1);
  assert.equal((await repo.read())[path].live.version,4);
});

test('a page that needs a schedule retry does not block another release',async t=>{
  const {publishDue}=await import('./pageContent.ts');
  const repo=local(t);
  const now=Date.now()+3600000;
  const scheduled=new Date(now).toISOString();
  await repo.save({...change,scheduled});
  await repo.save({...change,path:'team/',value:catalog['team/'],scheduled});
  const save=repo.save;
  const retry=await publishDue({...repo,save:async next=>{
    if (next.path===path) throw Error('Unavailable');
    return save(next);
  }},now);
  assert.equal(retry,now+60000);
  const pages=await repo.read();
  assert.equal(pages[path].draft.scheduled,scheduled);
  assert.equal(pages['team/'].live.version,2);
});

test('Founder placement keeps case URLs and removes the entry from discovery and next links',async t=>{
  const {caseTemplate}=await import('./caseSettings.ts');
  const {searchEntry}=await import('./search.ts');
  const repo=local(t);
  const value=structuredClone(caseTemplate);
  const path='projects/';
  const row=value.rows.find(r=>r.path==='projects/grand-mobile-game/');
  row.hidden=true;
  const {live}=await repo.save({...change,path,value});
  const projectTemplate=readFileSync('projects/index.html','utf8');
  for(const lang of ['ru','en']){
    const catalog=page(projectTemplate,'/projects/',lang,[],live.value);
    assert.ok(!catalog.includes('href="/'+lang+'/'+row.path+'"'));
    const direct=page(projectTemplate,'/'+row.path,lang,[],live.value);
    assert.ok(direct.includes('data-profile-only'));
    assert.equal(searchEntry('/'+row.path,direct),undefined);
    const home=page(readFileSync('index.html','utf8'),'/',lang,[],live.value);
    assert.match(home,/data-founder-only="grand-mobile-game"/);
    assert.doesNotMatch(home,/data-featured="[^"]*grand-mobile-game/);
  }
  value.rows.find(r=>r.path==='projects/sing-box/').hidden=true;
  await assert.rejects(repo.save({...change,path,value,version:1}),/продукт/);
});

test('profile-only placement removes examples from legacy and managed service pages',async t=>{
  const repo=local(t);
  const {templates}=await pageAction(repo,{action:'pages'});
  const placement=structuredClone(templates['projects/']);
  for(const id of ['intellera-online','reserve-vpn']) placement.rows.find(row=>row.path==='projects/'+id+'/').hidden=true;
  await assert.rejects(pageAction(repo,{action:'previewPage',path:'projects/',value:placement}));
  for(const lang of ['ru','en']){
    for(const [url,file,id] of [['/services/react/','services/react/index.html','intellera-online'],['/services/mobile/','studio/index.html','reserve-vpn']]) {
      const template=readFileSync(file,'utf8');
      assert.ok(page(template,url,lang,[]).includes('/projects/'+id+'/'));
      const html=page(template,url,lang,[],undefined,[],placement);
      assert.ok(!html.includes('/projects/'+id+'/'));
      assert.ok(!html.includes('service-cases'));
    }
  }
});

test('search metadata is localized, escaped, optional and independent of page headings',async t=>{
  const repo=local(t);
  const seo={title:{ru:'<title> $&',en:''},description:{ru:'"x"',en:''}};
  const {live}=await repo.save({...change,value:{...change.value,seo}});
  const template=readFileSync('studio/index.html','utf8');
  const html=page(template,'/'+path,'ru',[],live.value);
  assert.ok(html.includes('<title>&lt;title&gt; $&amp;</title>'));
  assert.ok(html.includes('property="og:description" content="&quot;x&quot;"'));
  assert.ok(html.includes('<h1>'+change.value.title.ru+'</h1>'));
  assert.ok(page(template,'/'+path,'en',[],live.value).includes('<title>'+change.value.title.en+' | QUSAD.prod Studio</title>'));
  seo.title.en='x'.repeat(121);
  await assert.rejects(repo.save({...change,version:1,value:{...change.value,seo}}));
});

test('legacy product listings open the overview before and after a new revision', async t=>{
  const repo=local(t);
  const path='products/';
  const value=structuredClone(catalog[path]);
  value.rows.find(row=>row.path==='products/magic-flipper/').path='projects/magic-flipper/';
  const {live}=await repo.save({...change,path,value});
  for(const snapshot of [value,live.value]){
    const html=page(readFileSync('studio/index.html','utf8'),'/products/','ru',[],snapshot);
    assert.match(html,/href="\/ru\/products\/magic-flipper\/"/);
    assert.doesNotMatch(html,/href="\/ru\/projects\/magic-flipper\/"/);
  }
});

test('site copy stays private until approved and is escaped in static and React output', async t=>{
  const {liveCopy} = await import('./siteCopy.ts');
  const repo=local(t);
  const { templates }=await pageAction(repo,{action:'pages'});
  for(const key of ['@home','@menu','@footer','team/dmitry-ostrovsky/']) {
    const value=structuredClone(templates[key]);
    value.rows[0].title.ru='Текст $& <a>"';
    await repo.save({...change,path:key,value,publish:false});
    const path=key.startsWith('@')?'/':'/'+key;
    const field=value.rows[0].path;
    assert.equal(liveCopy(await repo.read(),path)[field],undefined);
    await repo.save({...change,path:key,value,version:1});
    const fields=liveCopy(await repo.read(),path);
    assert.equal(fields[field].ru,value.rows[0].title.ru);
    const html=page(readFileSync('.'+path+'index.html','utf8'),path,'ru',[],undefined,[],undefined,fields);
    assert.match(html,/data-copy="/);
    assert.doesNotMatch(html,/Текст \$& <a>/);
    if(key==='@home'||!key.startsWith('@'))assert.match(html,/<h1>Текст \$&amp; &lt;a&gt;&quot;/);
    value.rows[0].path='unrecognized';
    await assert.rejects(repo.save({...change,path:key,value,version:2}));
  }
});

test('new copy fields are available on older drafts and cannot cross into other pages', async t => {
  const {liveCopy}=await import('./siteCopy.ts');
  const repo=local(t);
  const {templates}=await pageAction(repo,{action:'pages'});
  const home=structuredClone(templates['@home']);
  const story=home.rows.find(row=>row.path==='home.story');
  story.title.en='New story';
  await repo.save({...change,path:'@home',value:home});
  const records=await repo.read();
  assert.equal(liveCopy(records,'/')['home.story'].en,'New story');
  assert.equal(liveCopy(records,'/services/')['home.story'],undefined);
  const old=structuredClone(records['@home']);
  old.draft.value.rows=old.draft.value.rows.filter(row=>!row.path.startsWith('home.'));
  const library=await pageAction({read:async()=>({'@home':old})},{action:'pages'});
  const upgraded=library.records['@home'].draft.value;
  assert.deepEqual(upgraded.rows,templates['@home'].rows);
  assert.equal(records['@home'].live.value.rows.find(row=>row.path==='home.story').title.en,'New story');
  await repo.save({...change,path:'@home',value:upgraded,version:1});
});

test('case title and description reach the catalogue, reel and detail page',async t=>{
  const repo=local(t);
  const { templates }=await pageAction(repo,{action:'pages'});
  const value=structuredClone(templates['projects/']);
  value.rows[0].title.ru='Новая работа';
  value.rows[0].description.ru='Описание работы';
  const {live}=await repo.save({...change,path:'projects/',value});
  const template=readFileSync('projects/index.html','utf8');
  const html=page(template,'/projects/','ru',[],live.value);
  assert.match(html,/Новая работа/);
  assert.match(page(template,'/'+value.rows[0].path,'ru',[],live.value),/Новая работа/);
  const home=page(readFileSync('index.html','utf8'),'/','ru',[],live.value);
  const payload=JSON.parse(decodeURIComponent(home.match(/data-cards="([^"]+)"/)[1]));
  assert.equal(payload[value.rows[0].path.split('/')[1]].description.ru,'Описание работы');
});

test('scheduled pages require the owner and keep their approved version', async t=>{
  const repo=local(t);
  const scheduled=new Date(Date.now()+86400000).toISOString();
  await repo.save({...change,scheduled});
  await assert.rejects(repo.save({...change,draftOnly:true,publish:false,version:1}),/владелец/);
  assert.equal((await repo.read())[path].draft.scheduled,scheduled);
});

test('studio team cards survive bilingual renames and respect layouts', async t=>{
  const repo=local(t);
  const path='studio/';
  const value=structuredClone(catalog[path]);
  const founder=value.rows.find(row=>row.person==='founder');
  founder.title={ru:'Новое имя',en:'New name'};
  founder.layout='highlight';
  value.rows.push({title:{ru:'Вопрос',en:'Question'},lead:{ru:'Ответ',en:'Answer'},layout:'faq'});
  const {live}=await repo.save({...change,value,path});
  for(const lang of ['ru','en']){
    const html=page(readFileSync('studio/index.html','utf8'),'/studio/',lang,[],live.value);
    assert.match(html,/studio-row--highlight[^>]+>\s*<img src="\/avatar.webp"/);
    assert.match(html,/<details class="offer-faq">/);
    assert.ok(html.includes(founder.title[lang]));
  }
});

test('Team directory saves profiles, keeps member pages and publishes author links', async t=>{
  const repo=local(t);
  const { templates: cats } = await pageAction(repo,{action:'pages'});
  const value=structuredClone(cats['team/']);
  value.rows.push({title:{ru:'Новичок',en:'Newbie'},person:'newbie',path:'team/newbie/',lead:{ru:'',en:''},
    profile:{role:{ru:'Разработчик',en:'Developer'},about:{ru:'О себе <a>',en:'About <a>'}}});
  const {live}=await repo.save({...change,path:'team/',value});
  assert.ok(live.value.rows.some(row=>row.person==='newbie'&&row.profile.about.ru==='О себе <a>'));
  const template=readFileSync('studio/index.html','utf8');
  const member=page(template,'/team/newbie/','ru',[],undefined,[],undefined,{},live.value);
  assert.match(member,/Новичок/);
  assert.match(member,/О себе &lt;a&gt;/);
  assert.doesNotMatch(member,/Нет данных|member-empty/);
  assert.match(member,/Описать задачу/);
  assert.doesNotMatch(member,/STUDIO_TITLE|STUDIO_LEAD/);
  assert.match(page(template,'/team/','en',[]),/url=\/en\/studio\/#team/);
  const listing=page(template,'/studio/','en',[],undefined,[],undefined,{},live.value);
  assert.match(listing,/id="team"/);
  assert.match(listing,/Newbie/);
  assert.doesNotMatch(listing,/О себе/);
});

test('Case product pages accept separate titles and reject them elsewhere', async t=>{
  const repo=local(t);
  const { templates } = await pageAction(repo,{action:'pages'});
  const value=structuredClone(templates['projects/']);
  const row={path:'projects/fresh-product/',title:{ru:'Продукт',en:'Product'},description:{ru:'Кратко',en:'Summary'},
    work:{kind:'studio',year:2026,product:true,productTitle:{ru:'Страница продукта',en:'Product page'},
      productLead:{ru:'Описание страницы',en:'Page copy'}}};
  value.rows.unshift(row);
  const {live}=await repo.save({...change,path:'projects/',value});
  const saved=live.value.rows.find(r=>r.path===row.path);
  assert.equal(saved.work.productTitle.ru,'Страница продукта');
  const template=readFileSync('studio/index.html','utf8');
  const productPage=page(template,'/products/fresh-product/','ru',[],undefined,[],live.value,{},undefined);
  assert.match(productPage,/Страница продукта/);
  assert.match(productPage,/Описание страницы/);
  assert.doesNotMatch(productPage,/STUDIO_TITLE|STUDIO_LEAD/);
  row.work.product=false;
  row.work.productTitle={ru:'',en:''};
  row.work.productLead={ru:'',en:''};
  value.rows[0]=row;
  await assert.rejects(repo.save({...change,path:'projects/',value,version:live.version}),/только для отдельных страниц/);
});

test('Service pages show a scoped starting price in each currency', async () => {
  const {startingPrices}=await import('./startingPrices.ts');
  assert.equal(Object.keys(startingPrices).length,16);
  for (const [slug,book] of Object.entries(startingPrices)) {
    const route='services/'+slug+'/';
    const template=readFileSync(catalog[route]?'studio/index.html':route+'index.html','utf8');
    for (const lang of ['ru','en']) {
      const html=page(template,'/'+route,lang,[]);
      assert.equal(html.match(/id="pricing"/g)?.length,1,route);
      assert.match(html,/href="#pricing"/);
      for (const currency of ['RUB','USD','EUR']) {
        const rate=book[currency];
        const amount=new Intl.NumberFormat(lang,{style:'currency',currency,maximumFractionDigits:0}).format(rate.amount);
        assert.ok(rate.approved && rate.scope[lang] && html.includes(amount),route+currency);
      }
    }
  }
});

test('Studio founder showcase links to visible cases and respects profile-only placement', async () => {
  const {caseTemplate,excludedCases}=await import('./caseSettings.ts');
  const {studioPage}=await import('./studioPages.ts');
  const placement=structuredClone(caseTemplate);
  const template=readFileSync('studio/index.html','utf8');
  for(const lang of ['ru','en']){
    const render=()=>studioPage(template,'/studio/',lang,s=>s,undefined,excludedCases(placement),placement);
    const cases=placement.rows.filter(row=>['projects/grand-mobile-game/','projects/reserve-vpn/','projects/monetrix/'].includes(row.path));
    assert.equal(cases.length,3);
    const html=render();
    for(const row of cases) assert.ok(html.includes('href="/'+lang+'/'+row.path+'"'));
    for(const row of cases) row.hidden=true;
    const hidden=render();
    assert.doesNotMatch(hidden,/grand-mobile-city|monetrix-dashboard|reserve-vpn-status|intellera-home/);
    for(const row of cases) {
      assert.ok(!hidden.includes('href="/'+lang+'/'+row.path+'"'));
      row.hidden=false;
    }
  }
});
