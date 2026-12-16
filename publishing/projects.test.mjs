import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { page } from './pages.ts';
import { projectPaths } from './projects.ts';

const template = readFileSync(new URL('../projects/index.html', import.meta.url), 'utf8');

for (const lang of ['ru', 'en']) {
  test('Project pages and catalogue in ' + lang, () => {
    const catalogue = page(template, '/projects/', lang, []);
    assert.ok(projectPaths.length > 0);
    for (const [i, path] of projectPaths.entries()) {
      const url = '/' + lang + path;
      const html = page(template, path, lang, []);
      assert.ok(catalogue.includes('href="' + url + '"'), url);
      assert.ok(html.includes('rel="canonical" href="https://qusad-prod.com' + url + '"'), url);
      for (const locale of ['ru', 'en']) {
        assert.ok(html.includes('hreflang="' + locale + '" href="https://qusad-prod.com/' + locale + path + '"'), url);
      }
      assert.match(html, /<h1>[^<]+<\/h1>/);
      assert.doesNotMatch(html, /#project\/|id="root"|<dialog|undefined/);
      assert.ok(html.includes('href="/' + lang + '/projects/"'), url);
      const next = projectPaths[(i + 1) % projectPaths.length];
      assert.ok(html.includes('href="/' + lang + next + '"'), url);
      for (const [, src] of html.matchAll(/<img src="([^"]+)"/g)) {
        assert.ok(existsSync(new URL('../public' + src, import.meta.url)), src);
      }
    }
  });
}
