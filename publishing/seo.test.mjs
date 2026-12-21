import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { site, structuredData } from './seo.ts';

const load = path => readFileSync('dist' + path, 'utf8');
const map = load('/sitemap.xml');
const paths = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([,url]) => new URL(url).pathname);

test('Crawler can discover every sitemap page from its language home without scripts', () => {
  assert.ok(load('/robots.txt').includes('Sitemap: ' + site + '/sitemap.xml'));
  assert.ok(paths.length && new Set(paths).size === paths.length);
  for (const lang of ['ru','en']) {
    const root = '/' + lang + '/';
    const expected = new Set(paths.filter(path=>path.startsWith(root)));
    const reached = new Set([root]);
    for (const path of reached) {
      const html = load(path+'index.html');
      const body = html.replace(/<script\b[^]*?<\/script>/gi, '');
      for (const [,url] of body.matchAll(/<a\b[^>]*?\shref="([^"]+)"/gi)) {
        const link = new URL(url, site+path);
        if (link.origin === site && expected.has(link.pathname)) reached.add(link.pathname);
      }
      assert.equal(body.match(/<h1\b/gi)?.length, 1, path);
      assert.match(body, /<title>[^<]+<\/title>/);
      assert.match(body, /name="description"\s+content="[^"]+"/);
      assert.doesNotMatch(body, /name="robots"[^>]+noindex/i);
      assert.ok(body.includes('rel="canonical" href="'+site+path+'"'), path);
      const image = new URL(body.match(/property="og:image" content="([^"]+)"/)?.[1]);
      assert.ok(existsSync('dist'+image.pathname),image.href);
      for (const [,raw] of html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)) {
        const schema = JSON.parse(raw);
        if (schema['@type']==='BreadcrumbList') {
          assert.equal(schema.itemListElement.at(-1).item,site+path);
          for (const item of schema.itemListElement) assert.ok(expected.has(new URL(item.item).pathname), item.item);
        }
      }
    }
    assert.deepEqual([...expected].filter(path=>!reached.has(path)),[]);
  }
});

test('Published names in JSON-LD cannot close the script tag',()=>{
  const name = '</script><img src=x>';
  const html = structuredData({name});
  assert.equal(html.match(/<\/script>/g)?.length,1);
  assert.equal(JSON.parse(html.slice(html.indexOf('>')+1,-9)).name,name);
});

test('Studio and founder are linked in both languages and share entity IDs', () => {
  function schemas(html) {
    return [...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)]
      .map(([,raw]) => JSON.parse(raw));
  }
  for (const lang of ['ru','en']) {
    const base = '/' + lang + '/';
    const profile = base + 'team/dmitry-ostrovsky/';
    const person = load(profile + 'index.html');
    const entity = schemas(person).find(item => item['@type'] === 'ProfilePage').mainEntity;
    assert.ok(person.includes('href="' + base + 'studio/"'));
    const about = load(base + 'studio/index.html');
    assert.ok(about.includes('href="' + profile + '"'));
    for (const html of [about,load(base + 'index.html')]) {
      const org = schemas(html).find(item => item['@type'] === 'Organization');
      assert.ok(org.alternateName.includes('QUSAD'));
      assert.equal(org['@id'],entity.worksFor['@id']);
      assert.equal(org.founder['@id'],entity['@id']);
      assert.equal(org.founder.name,entity.name);
      assert.equal(org.founder.url,site + profile);
    }
  }
});
