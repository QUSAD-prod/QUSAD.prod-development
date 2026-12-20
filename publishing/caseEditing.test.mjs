import assert from 'node:assert/strict';
import {test} from 'node:test';
import {caseSettings,caseTemplate,caseShots,productEntries,resolvedEntries,visibleCases,withPlacement} from './caseSettings.ts';
import {projectPage} from './projects.ts';
import {copy} from '../src/domain/studio.ts';

const image='/media/'+'a'.repeat(64)+'.webp';
function example() {
  const page=structuredClone(caseTemplate);
  const row={path:'projects/another-product/',title:copy('Продукт','Product'),description:copy('Кратко','Summary'),
    work:{kind:'studio',year:2026,product:true,author:'team/test/',attribution:copy('Авторы','Authors'),
      technologies:['React','React'],icon:image,detailedDescription:copy('Подробно','Details'),
      shots:[{src:image,alt:copy('Интерфейс','Interface'),caption:copy('Снимок','Screenshot'),width:800,height:600}],
      links:[{label:copy('Сайт','Site'),url:'https://example.com/'}]}};
  page.rows.unshift(row);
  return {page,row};
}

test('old revisions gain editable details and both public products, without losing card overrides',()=>{
  const page=structuredClone(caseTemplate);
  for(const row of page.rows){delete row.work;delete row.description;}
  page.rows[0].title.ru='Заголовок';
  const record=caseSettings(page,true);
  assert.equal(record.rows[0].title.ru,'Заголовок');
  assert.ok(record.rows[0].work.year);
  assert.equal(productEntries(record).length,2);
  assert.deepEqual(caseSettings(record,true),record);
});

test('new work reaches cards, detail, author, product navigation and reel',()=>{
  const {page,row}=example();
  delete page.rows[1].layout;
  row.layout='highlight';
  const record=caseSettings(page,true);
  const id='another-product';
  assert.ok(productEntries(record).some(entry=>entry.project.id===id));
  assert.ok(visibleCases(record).some(entry=>entry.project.id===id));
  assert.deepEqual(caseShots(id,record),row.work.shots);
  const html=withPlacement('<html lang="en">',record);
  const cards=JSON.parse(decodeURIComponent(html.match(/data-cards="([^"]+)"/)[1]));
  assert.deepEqual(cards[id].technologies,['React']);
  assert.equal(cards[id].shots[0].src,image);
  assert.doesNotMatch(JSON.stringify(cards),/Details/);
  const team={rows:[{path:'team/test/',title:copy('Автор','Creator')}]};
  const render=()=>projectPage('<div id="root"><noscript></noscript>','/'+row.path,'en',x=>x,record,team);
  for(const text of ['Details','Creator','/en/team/test/','/en/products/another-product/','Screenshot','https://example.com/']) assert.ok(render().includes(text),text);
  team.rows[0].hidden=true;
  assert.doesNotMatch(render(),/Creator|team.test/);
  delete row.layout;
  row.hidden=true;
  row.work.product=false;
  page.rows[1].layout="highlight"; row.work.kind="client";
  const hidden=caseSettings(page,true);
  assert.ok(resolvedEntries(hidden).some(entry=>entry.project.id===id));
  assert.ok(!visibleCases(hidden).some(entry=>entry.project.id===id));
  assert.doesNotMatch(withPlacement('<html lang="en">',hidden),/data-cards/);
});

test('case settings reject invalid addresses, images, links, attribution and product flags',()=>{
  for (const change of [row=>row.path='projects/../',row=>row.path='projects/constructor/',row=>row.path='projects/sing-box/',
      row=>row.work.icon='/admin/media/foo',row=>row.work.author='team/../../',row=>row.work.year=0,
      row=>row.work.shots[0].src='https://example.com/file',row=>row.work.shots[0].width=-1,
      row=>row.work.links[0].url='javascript:void(0)',row=>row.work.links[0].url='https://user@example.com/',
      row=>row.work.kind='client',row=>row.hidden=true,row=>row.title.en='']) {
    const {page,row}=example();change(row);
    assert.throws(()=>caseSettings(page,true),undefined,String(change));
  }
});

test('case periods survive publishing and reject a reversed range', () => {
  const page = structuredClone(caseTemplate);
  const row = page.rows.find(item => item.path === 'projects/monetrix/');
  const published = caseSettings(page, true).rows.find(item => item.path === row.path);
  assert.equal(published.work.endYear, 2026);
  for (const lang of ['ru', 'en']) assert.match(published.lead[lang], /2025–2026/);
  row.work.endYear = 2024;
  assert.throws(() => caseSettings(page, true), /год окончания/);
});
