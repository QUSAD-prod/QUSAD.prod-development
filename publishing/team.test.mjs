import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import MarkdownIt from 'markdown-it';
import { teamPage, teamListing, teamSettings, teamPaths, teamTemplate, withTeam } from './team.ts';
import { copy, studio } from '../src/domain/studio.ts';

const template = readFileSync('studio/index.html','utf8');
const escape = new MarkdownIt().utils.escapeHtml;
const member = () => ({title:copy('Тест','Test'),path:'team/test-user/', profile:{about:copy('Текст <a>','Bio <a>')}});

test('Team profiles preserve both languages and do not reuse founder content',()=>{
  const paths=teamPaths();
  assert.deepEqual(paths,['/team/andrey-perepyolkin/','/team/artyom-prokopovich/']);
  for(const path of paths){
    const row=teamTemplate.rows.find(row=>'/'+row.path===path);
    for(const lang of ['ru','en']){
      const html=teamPage(template,path,lang,escape);
      assert.ok(html.includes(row.title[lang]));
      assert.match(html,/class="container person-header"/);
      assert.match(html,/class="about-pass"/);
      assert.match(html,/class="about-portrait member-initials"/);
      assert.equal(html.match(/<h1\b/g)?.length,1);
      assert.doesNotMatch(html,/member-empty|Нет данных|No data/);
      for(const field of ['about','tasks','approach','interests','collaboration','deliverables','skills']) assert.ok(html.includes(escape(row.profile[field][lang])));
      assert.ok(html.includes('href="/'+lang+'/brief/"'));
      assert.ok(html.includes('href="/'+lang+'/services/'+(row.person==='ml'?'data':'devops')+'/"'));
      assert.ok(html.includes('"knowsAbout"'));
      assert.ok(html.includes(encodeURIComponent(row.title[lang])));
      assert.ok(html.includes(lang==='ru'?'Предложить роль':'Discuss a role'));
      assert.doesNotMatch(html,/avatar.webp|Островский|Ostrovsky|STUDIO_TITLE|STUDIO_LEAD/);
    }
  }
});

test('Legacy team rows keep old edits and acquire paths without duplicated entries',()=>{
  const old=structuredClone(teamTemplate);
  for(const row of old.rows){delete row.profile; if(row.person!=='founder') delete row.path;}
  old.rows[1].title=copy('Имя','Name');
  const team=teamSettings(old,true);
  assert.deepEqual(teamPaths(team),teamPaths());
  assert.equal(team.rows[1].title.en,'Name');
  assert.deepEqual(teamSettings(team,true),team);
  assert.equal(teamListing('/studio/',old,team).rows.length,3);
});

test('Team publishing links new profiles to their own cases, and hides unlisted profiles',()=>{
  const value=structuredClone(teamTemplate);
  value.rows.push(member());
  const team=teamSettings(value,true);
  const path='/team/test-user/';
  const projects={rows:[{path:'projects/demo/',work:{author:'team/test-user/'},title:copy('Демо','Demo')},
    {path:'projects/other/',work:{author:studio.founder},title:copy('Другой','Other')}]};
  const html=teamPage(template,path,'en',escape,team,projects);
  assert.match(html,/Bio &lt;a&gt;/);
  assert.ok(html.includes('href="/en/projects/demo/"'));
  assert.ok(!html.includes('projects/other'));
  assert.ok(teamListing('/studio/',teamTemplate,team).rows.some(row=>'/'+row.path===path));
  assert.doesNotMatch(decodeURIComponent(withTeam('<html lang="en">',team)),/Bio/);
  team.rows.at(-1).hidden=true;
  assert.ok(!teamPaths(team).includes(path));
  assert.doesNotMatch(decodeURIComponent(withTeam('<html lang="en">',team)),/test-user/);
  assert.ok(!teamListing('/studio/',teamTemplate,team).rows.some(row=>'/'+row.path===path));
});

test('Team publishing validates identifiers, translated names and avatar references',()=>{
  for(const update of [row=>row.path='team/../',row=>row.path=studio.founder,row=>row.path='team/bad//',
      row=>row.profile.avatar='/avatar.webp',row=>row.profile.avatar='https://example.net/a.jpg',row=>row.title.ru='']){
    const value=structuredClone(teamTemplate);
    const row=member(); update(row);value.rows.push(row);
    assert.throws(()=>teamSettings(value,true));
  }
});
