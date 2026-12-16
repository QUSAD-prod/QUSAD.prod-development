import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { emptyDraft, locales, validate } from './model.ts';
import { collection } from './store.ts';
import { page, renderMarkdown } from './pages.ts';

const fixture = () => ({
  slug: 'x-1',
  ru: { title: '1', summary: '2', markdown: '**3**', ready: true },
  en: { title: '4', summary: '5', markdown: '**6**', ready: true },
});

test('both translations must be complete and approved', () => {
  for (const language of locales) {
    for (const key of ['title','summary','markdown','ready']) {
      const pair = fixture();
      pair[language][key] = key === 'ready' ? false : ' ';
      assert.throws(() => validate(pair, true));
    }
  }
  for (const slug of ['..','a/b','a--b','/','?','#','A', 'a'.repeat(101)]) {
    assert.throws(() => validate({ ...fixture(), slug }, false));
  }
  assert.doesNotThrow(() => validate({ ...emptyDraft(), slug: 'x' }, false));
});

test('draft, atomic publication, conflict, private edits and withdrawal', t => {
  const dir = mkdtempSync(join(tmpdir(), 'editor-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db = collection(dir);
  const draft = fixture();
  db.save(draft, 0, 'save');
  assert.deepEqual(db.published(), []);
  assert.throws(() => db.save(draft, 0, 'publish'));
  db.save(draft, 1, 'publish');
  draft.ru.ready = false;
  draft.ru.markdown = '7';
  db.save(draft, 2, 'save');
  assert.equal(db.published()[0].ru.markdown, '**3**');
  assert.throws(() => db.save(draft, 3, 'publish'));
  db.save(draft, 3, 'withdraw');
  assert.deepEqual(db.published(), []);
  assert.equal(db.read()[0].draft.ru.markdown, '7');
});

test('localized index and article HTML use the same release', () => {
  const template = readFileSync('articles/index.html', 'utf8');
  const posts = [{ ...fixture(), published: new Date(0).toISOString() }];
  for (const language of locales) {
    const path = '/articles/x-1/';
    const index = page(template, '/articles/', language, posts);
    const html = page(template, path, language, posts);
    assert.ok(index.includes('href="/' + language + path + '"'));
    assert.ok(html.includes('href="https://qusad-prod.com/' + language + path + '"'));
    assert.ok(html.includes('<title>' + posts[0][language].title + ' | QUSAD.prod</title>'));
    assert.ok(html.includes(renderMarkdown(posts[0][language].markdown)));
    assert.ok(html.includes('data-article'));
    assert.ok(!html.includes('article-list'));
  }
  assert.ok(!renderMarkdown('<script></script>').includes('<script>'));
  assert.ok(!renderMarkdown('[0](javascript:0)').includes('href='));
});

test('production routes, metadata and public/private separation', () => {
  const urls = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.ok(urls.length >= 24);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    const path = new URL(url).pathname;
    assert.match(path, /^\/(ru|en)\//);
    const html = readFileSync('dist' + path + 'index.html', 'utf8');
    assert.ok(html.includes('<html lang="' + path.slice(1,3) + '"'));
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(html.includes('property="og:url" content="' + url + '"'));
    assert.ok(!html.includes('request-race'));
    for (const lang of locales) {
      const alternate = 'https://qusad-prod.com/' + lang + path.slice(3);
      assert.ok(urls.includes(alternate));
      assert.ok(html.includes('hreflang="' + lang + '" href="' + alternate + '"'));
    }
  }
  for (const file of ['admin', '.editorial.local', 'articles/request-race']) assert.ok(!existsSync('dist/' + file));
});

test('blog bylines, escaped metadata and document headings',()=>{
  const post={...fixture(),published:new Date(0).toISOString()};
  post.ru.author='founder';
  assert.throws(()=>validate(post,true));
  post.en.author='founder';
  post.en.category=post.ru.category='constructor';
  assert.throws(()=>validate(post,true));
  post.en.category=post.ru.category='guide';
  post.ru.topic='</script><script>';
  post.ru.markdown='# Heading';
  validate(post,true);
  const template=readFileSync('articles/index.html','utf8');
  for(const lang of locales) {
    const html=page(template,'/articles/x-1/',lang,[post]);
    assert.equal(html.match(/<h1>/g).length,1);
    assert.ok(html.includes('property="og:type" content="article"'));
    const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
    assert.equal(schema.author['@type'],'Person');
    assert.equal(schema.keywords,post[lang].topic);
    assert.equal(schema.articleSection,lang==='ru'?'Руководство':'Guide');
    assert.ok(html.includes('href="/'+lang+'/team/dmitry-ostrovsky/"'));
  }
});

test('home shows latest three posts and the founder profile lists only explicit bylines',()=>{
  const posts=Array.from({length:5},(_,i)=>{
    const draft=fixture();
    if(i===4)draft.ru.author=draft.en.author='founder';
    return {...draft,slug:'x-'+i,published:new Date(10000-i).toISOString()};
  });
  const path='/team/dmitry-ostrovsky/';
  const profile=readFileSync('.'+path+'index.html','utf8');
  for(const lang of locales) {
    const home=page(readFileSync('index.html','utf8'),'/',lang,posts);
    const person=page(profile,path,lang,posts);
    assert.equal(home.match(/data-date=/g).length,3);
    assert.ok(!home.includes('/articles/x-4/'));
    assert.equal(person.match(/data-date=/g).length,1);
    assert.ok(person.includes('/'+lang+'/articles/x-4/'));
    assert.ok(!page(profile,path,lang,posts.slice(0,4)).includes('data-post-links'));
  }
});
