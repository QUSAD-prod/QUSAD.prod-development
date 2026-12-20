import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { webkit } from 'playwright-core';

// Run after a build. Hold all script requests until the initial layout can be measured.
test('project cards and detail pages before and after JavaScript in WebKit', async t => {
  const server = express().use(express.static(process.argv[2] ?? 'dist')).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await webkit.launch();
  t.after(() => browser.close());
  for (const [lang, theme, width] of [['ru', 'dark', 1366], ['en', 'light', 390]]) {
    const page = await browser.newPage({viewport: {width, height: 844}, reducedMotion: 'reduce',
      colorScheme: theme === 'light' ? 'dark' : 'light'});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(value => localStorage.setItem('theme', value), theme);
    let gate;
    await page.route('**/*', async route => {
      if (!route.request().url().startsWith(origin + '/')) return route.abort();
      if (route.request().resourceType() === 'script') await gate.promise;
      return route.continue();
    });
    const catalogue = origin + '/' + lang + '/projects/';
    let detail;
    for (const listing of [true, false]) {
      gate = Promise.withResolvers();
      const deadline = setTimeout(gate.resolve, 12000);
      const target = page.locator(listing ? '.project-card__top' : '.case-copy h1').first();
      let initial;
      try {
        await page.goto(listing ? catalogue : detail, {waitUntil:'commit'});
        await target.waitFor({state:'visible'});
        await page.evaluate(() => Promise.all([...document.querySelectorAll('h1,button')].map(node => {
          const style = getComputedStyle(node);
          return document.fonts.load(style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily, node.textContent);
        })));
        const bg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
        assert.equal(bg, theme === 'dark' ? 'rgb(3, 3, 5)' : 'rgb(243, 246, 255)');
        assert.equal(await page.locator('#service-shell header').count(), 0);
        initial = await target.boundingBox();
        assert.ok(initial.width > 100 && initial.height >= (listing ? 200 : 36));
        if (listing) {
          assert.equal(await target.evaluate(node => getComputedStyle(node).display), 'grid');
          await page.locator('.project-card__icon').first().evaluate(image => image.decode());
          detail = await page.locator('.project-card a').first().evaluate(link => link.href);
        }
      } finally {
        clearTimeout(deadline);
        gate.resolve();
      }
      await page.waitForSelector('#service-shell header');
      const final = await target.boundingBox();
      assert.deepEqual(final, initial);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (listing) {
        const cards = page.locator('.projects-grid > li');
        const total = await cards.count();
        const kind = await cards.first().getAttribute('data-kind');
        const expected = await page.locator('.projects-grid > [data-kind="' + kind + '"]').count();
        await page.click('.project-filter[value="' + kind + '"]');
        assert.equal(await cards.count(), expected);
        assert.equal(new URL(page.url()).searchParams.get('type'), kind);
        await page.click('.project-filter[value="all"]');
        assert.equal(await cards.count(), total);
        if (await page.locator('.project-year').isEnabled()) {
          for (const year of ['2025', '2026']) {
            await page.selectOption('.project-year', year);
            await page.reload();
            assert.equal(await page.locator('.projects-grid > li:not([data-year~="' + year + '"])').count(), 0);
            for (const id of ['reserve-vpn', 'monetrix', 'qusad-prod', 'sing-box']) {
              const card = cards.filter({has: page.locator('a[href$="/' + id + '/"]')});
              assert.match(await card.innerText(), /2025–2026/);
            }
          }
        }
      }
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
});
