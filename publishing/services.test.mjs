import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { page, sitemap } from './pages.ts';
import { studioPaths } from './studioPages.ts';
import { projectPaths } from './projects.ts';

const paths = ['/services/', ...['web', 'react', 'vue', 'android', 'ios', 'flutter', 'api', 'systems'].map(id => '/services/' + id + '/')];
const read = path => readFileSync(new URL('..' + path + 'index.html', import.meta.url), 'utf8');

for (const lang of ['ru', 'en']) {
  test('Service pages are complete without JS in ' + lang, () => {
    const titles = new Set(), descriptions = new Set();
    for (const path of paths) {
      const url = 'https://qusad-prod.com/' + lang + path;
      const template = read(path);
      const telegram = 'href="https://t.me/QUSADprod"';
      assert.ok(template.includes(telegram));
      const html = page(template, path, lang, []);
      const main = html.match(/<main[^>]*>([^]*?)<\/main>/)[1];
      assert.equal((main.match(/<h1>/g) ?? []).length, 1);
      assert.ok(main.includes(telegram));
      assert.ok(main.includes('id="brief"') && main.includes('id="directions"'));
      assert.ok((main.match(/<summary>/g) ?? []).length >= 2);
      if (lang === 'en') assert.doesNotMatch(main, /[а-яё]/i);
      const query = path === '/services/' ? '' : '?service=' + path.split('/')[2];
      for (const form of ['brief','contact']) assert.ok(main.includes('/'+lang+'/'+form+'/'+query+'"'));
      titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
      descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
      assert.ok(html.includes('rel="canonical" href="' + url + '"'));
      assert.ok(html.includes('property="og:url" content="' + url + '"'));
      for (const variant of ['ru', 'en']) assert.ok(html.includes('hreflang="' + variant + '" href="https://qusad-prod.com/' + variant + path + '"'));
      assert.ok(sitemap(paths).includes('<loc>' + url + '</loc>'));
      const [crumbs, entity] = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
      assert.equal(crumbs.itemListElement.at(-1).item, url);
      assert.equal(entity.url, url);
      const cover = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
      assert.ok(cover.pathname.startsWith('/service-covers/' + lang + '-'));
      assert.ok(existsSync(new URL('../public' + cover.pathname, import.meta.url)));
      assert.ok(main.includes('mailto:qusad.prod@gmail.com?subject=' + encodeURIComponent(entity.name)));
      for (const [, project] of main.matchAll(/href="\/(?:ru|en)(\/projects\/[^"]+\/)"/g)) {
        const rendered = page(read('/projects/'), project, lang, []);
        assert.ok(rendered.includes('href="/' + lang + path + '"'), project + ' → ' + path);
      }
      if (path === paths[0]) {
        assert.deepEqual(entity.itemListElement.map(item => new URL(item.url).pathname).sort(), [...paths.slice(1), ...studioPaths.filter(p=>p.startsWith('/services/'))].map(p => '/' + lang + p).sort());
      } else assert.equal(entity['@type'], 'Service');
      for (const [, href] of main.matchAll(/href="(\/[^"]+)"/g)) {
        assert.ok(href.startsWith('/' + lang + '/'), href);
        assert.ok(['/', '/brief/', '/contact/', '/team/dmitry-ostrovsky/', ...studioPaths, ...paths, ...projectPaths].includes(href.slice(3).split('?')[0]), href);
      }
      for (const [, src] of main.matchAll(/<img src="([^"]+)"/g)) assert.ok(existsSync(new URL('../public' + src, import.meta.url)), src);
    }
    assert.equal(titles.size, paths.length);
    assert.equal(descriptions.size, paths.length);
  });
}

test('Built service pages have working local links, assets and fragment targets', () => {
  const dist = new URL('../dist/', import.meta.url);
  const map = readFileSync(new URL('sitemap.xml', dist), 'utf8');
  for (const lang of ['ru', 'en']) {
    for (const path of paths) {
      const route = lang + path;
      const html = readFileSync(new URL(route + 'index.html', dist), 'utf8');
      assert.ok(map.includes('<loc>https://qusad-prod.com/' + route + '</loc>'), route);
      for (const [, target] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
        if (target.startsWith('#')) {
          assert.ok(html.includes('id="' + target.slice(1) + '"'), route + target);
          continue;
        }
        const file = target.slice(1).split(/[?#]/)[0];
        assert.ok(existsSync(new URL(file + (file.endsWith('/') ? 'index.html' : ''), dist)), route + ' → ' + target);
      }
    }
  }
});

test('Directory uses published service prices and never leaks drafts or unapproved rates', async () => {
  const {publication}=await import('./publication.ts');
  const rate={unit:'project',amount:12345,approved:true,scope:{ru:'Тест <тариф>',en:'Test <rate>'}};
  const value={title:{ru:'Услуга',en:'Service'},lead:{ru:'По запросу',en:'By request'},
    prices:{RUB:rate,USD:{...rate,approved:false,amount:98765}}};
  const records={'services/mobile/':{live:{value},draft:{value:{...value,title:{ru:'Черновик',en:'Draft'}}}}};
  const html=publication(paths,[],records).render(read('/services/'),'/services/','ru');
  assert.match(html,/Тест &lt;тариф&gt;/);
  assert.match(html,/12\s345/);
  assert.doesNotMatch(html,/Черновик|98[\s,]?765/);
  assert.equal(html.match(/class="service-rate"/g).length,16*3);
});
