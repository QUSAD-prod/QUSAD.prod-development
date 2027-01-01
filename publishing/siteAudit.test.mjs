import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { site } from './seo.ts';

const directory = 'dist';
const read = file => readFileSync(join(directory, file), 'utf8');
const inventory = readdirSync(directory, { recursive: true }).map(name => name.replaceAll('\\', '/'));
const files = new Set(inventory.filter(name => statSync(join(directory,name)).isFile()));
const sitemap = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
const indexed = new Set(sitemap);
const locales = ['ru','en'];
const htmlFiles = inventory.filter(file => file.endsWith('.html'));

function checkTarget(value, path) {
  const url = new URL(value.replaceAll('&amp;', '&'), site + path);
  if (url.origin !== site) return;
  const target = decodeURIComponent(url.pathname.slice(1));
  assert.ok(files.has(target.endsWith('/') || !target ? target+'index.html' : target), path+' → '+value);
}

test('sitemap and robots agree with every localized content page', () => {
  assert.equal(indexed.size, sitemap.length);
  assert.ok(read('robots.txt').split(/\r?\n/).includes('Sitemap: '+site+'/sitemap.xml'));
  const routes = htmlFiles.filter(file => /^(ru|en)\//.test(file) && !/http-equiv="refresh"|name="robots" content="noindex/i.test(read(file)));
  assert.deepEqual(indexed, new Set(routes.map(file=>site+'/'+file.replace(/index\.html$/, ''))));
});

for (const lang of locales) {
  test(lang+' search index is complete and unique', () => {
    const results = JSON.parse(read(lang+'/search-index.json'));
    const paths = results.map(row=>site+'/'+lang+row.path);
    assert.equal(paths.length, new Set(paths).size);
    assert.ok(results.every(row=>row.title.trim() && row.body.trim()));
    assert.deepEqual(new Set(paths),new Set(sitemap.filter(url=>url.startsWith(site+'/'+lang+'/') && url !== site+'/'+lang+'/sitemap/' && !read(new URL(url).pathname+'index.html').includes(' data-profile-only'))));
  });
}

for (const file of htmlFiles) {
  const path = '/'+file.replace(/index\.html$/, '');
  test('built HTML '+path, () => {
    const html = read(file);
    assert.doesNotMatch(html, /STUDIO_(?:TITLE|LEAD)|\/src\/[^" ]+\.(?:tsx|scss)|\.editorial\.local/);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
    assert.equal(ids.length, new Set(ids).size, 'duplicate id');
    for (const [,value] of html.matchAll(/\s(?:src|href|poster)="([^"]+)"/gi)) checkTarget(value,path);
    for (const [,img] of html.matchAll(/(<img\b[^>]*>)/gi)) assert.match(img,/\salt="/i);
    for (const [,json] of html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)) JSON.parse(json);
    if (!indexed.has(site+path)) return;
    const lang = path.split('/')[1];
    assert.ok(html.includes('<html lang="'+lang+'"'));
    assert.equal((html.match(/<h1\b/gi) || []).length,1);
    assert.equal((html.match(/<title>[^<]+<\/title>/gi) || []).length,1);
    assert.match(html, /name="description"\s+content="[^"]+"/);
    assert.ok(html.includes('rel="canonical" href="'+site+path+'"'));
    for (const locale of [...locales,'x-default']) {
      const expected = site+(locale==='x-default'?'':'/'+locale)+path.slice(3);
      assert.ok(html.includes('hreflang="'+locale+'" href="'+expected+'"'),expected);
    }
    const image = html.match(/property="og:image"\s+content="([^"]+)"/)?.[1];
    assert.ok(image);
    checkTarget(image,path);
  });
}

test('stylesheets resolve local fonts and images', () => {
  for (const file of inventory.filter(name=>name.endsWith('.css'))) {
    for (const [,raw] of read(file).matchAll(/url\(("[^"]*"|'[^']*'|[^)]*)\)/g)) {
      const url = raw.trim().replace(/^["']|["']$/g, '');
      if (!url.startsWith('#') && !url.startsWith('data:')) checkTarget(url,'/'+file);
    }
  }
});
