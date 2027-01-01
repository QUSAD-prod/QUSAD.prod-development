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

test('Every indexed locale and language chooser has consistent sharing metadata', () => {
  for (const path of paths) {
    const lang = path.slice(1,3);
    const neutral = path.slice(3);
    const page = load(path+'index.html');
    const chooser = load(neutral+'index.html');
    const read = (html, name) => {
      const tags = [...html.split('</head>')[0].matchAll(new RegExp('<meta\\s+(?:name|property)="'+name+'"\\s+content="([^"]+)"','g'))];
      assert.equal(tags.length, 1, path+' '+name);
      return tags[0][1];
    };
    for (const [source, address] of [[page, path], [chooser, neutral]]) {
      assert.equal(read(source,'og:url'),site+address);
      assert.equal(read(source,'twitter:image'),read(source,'og:image'));
      assert.equal(read(source,'twitter:image:alt'),read(source,'og:image:alt'));
      assert.equal(read(source,'twitter:title'),read(source,'og:title'));
      assert.equal(read(source,'twitter:description'),read(source,'description'));
      assert.match(read(source,'twitter:card'),/^summary(_large_image)?$/);
      assert.ok(source.includes('hreflang="x-default" href="'+site+neutral+'"'));
      assert.ok(source.includes('rel="canonical" href="'+site+address+'"'));
      for (const locale of ['ru','en']) {
        assert.ok(source.includes('hreflang="'+locale+'" href="'+site+'/'+locale+neutral+'"'));
      }
    }
    assert.equal(read(page,'og:locale'),lang==='ru'?'ru_RU':'en_US');
    assert.equal(read(page,'og:locale:alternate'),lang==='ru'?'en_US':'ru_RU');
    const graph = [...page.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)]
      .flatMap(([,raw]) => { const data=JSON.parse(raw); return data['@graph'] ?? [data]; });
    const main = graph.filter(data => /Page$/.test(data['@type']));
    assert.equal(main.length,1,path);
    assert.equal(main[0].url,site+path);
    assert.equal(main[0].inLanguage,lang);
    const crumbs = graph.filter(data => data['@type']==='BreadcrumbList');
    assert.equal(crumbs.length,neutral==='/'?0:1,path);
    if (crumbs.length) assert.equal(crumbs[0].itemListElement.at(-1).item,site+path);
  }
});

test('Search, redirects and error documents stay out of the sitemap', () => {
  for (const suffix of ['/search/', '/team/']) {
    for (const prefix of ['', '/ru', '/en']) {
      const route = prefix + suffix;
      assert.ok(!paths.includes(route));
      assert.match(load(route+'index.html'), /noindex|http-equiv="refresh"/);
    }
  }
  for(const file of ['/404.html','/fuck-you.html']) assert.match(load(file),/noindex/);
});

test('Home contains key navigation before React starts', () => {
  for (const lang of ['ru','en']) {
    const html = load('/'+lang+'/index.html').match(/<main id="home-opening"[^>]*>([^]*?)<\/main>/)[1];
    for (const target of ['brief/', 'contact/', 'studio/process/', 'studio/technologies/', 'services/', 'projects/', 'products/']) {
      assert.ok(html.includes('href="/'+lang+'/'+target+'"'),target);
    }
  }
});

test('Published article metadata follows its locale, cover and approved founder name', async () => {
  const { publication } = await import('./publication.ts');
  const template = readFileSync('articles/index.html', 'utf8');
  const founder = 'team/dmitry-ostrovsky/';
  const name = { ru: 'Имя «Тест»', en: 'Name & Test' };
  const draft = { author: 'founder', title: 'Patterns <A> & "B"', summary: 'A & B', markdown: 'Text' };
  const id = 'a'.repeat(64);
  const post = { slug:'sample', published:'2026-01-01T00:00:00.000Z', en:draft,
    ru:{...draft, title:'Пример', markdown:'![Пример](/media/'+id+'.webp)'} };
  const { render } = publication([], [post], {
    [founder]: {live:{value:{rows:[{path:'profile.name',title:name}]}}},
  });
  for (const lang of ['ru','en']) {
    const html = render(template, '/articles/sample/', lang);
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
    assert.equal(schema.author.name, name[lang]);
    assert.equal(schema.headline,post[lang].title);
    assert.equal(schema.image,lang==='ru'?site+'/media/'+id+'.webp':undefined);
    assert.ok(html.includes('property="article:published_time" content="'+post.published+'"'));
    if(lang==='en') assert.match(html,/name="twitter:title" content="Patterns &lt;A&gt; &amp; &quot;B&quot;"/);
    const profile = render(readFileSync(founder+'index.html','utf8'), '/'+founder, lang);
    assert.equal(JSON.parse(profile.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]).mainEntity.name,name[lang]);
  }
});
