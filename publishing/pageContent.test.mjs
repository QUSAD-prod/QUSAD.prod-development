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
