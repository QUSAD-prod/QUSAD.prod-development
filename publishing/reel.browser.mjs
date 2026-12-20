import { once } from 'node:events';
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { webkit, chromium } from 'playwright-core';
import { featuredProjects } from '../src/data/derived.ts';

const browsers = { webkit, chrome: chromium };
const engine = process.argv[2] || 'webkit';
const sizes = [[970,640],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1257],[768,1024],[390,844]];

async function measure(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    const reel = document.querySelector('.work-reel');
    const bounds = selector => Array.from(reel.querySelectorAll(selector), item => item.getBoundingClientRect());
    const [panel] = bounds('.work-reel__pin');
    const [status] = bounds('.work-reel__status');
    const captions = bounds('.work-index__intro, .chip');
    const images = Array.from(reel.querySelectorAll('img.project-card__icon'));
    return {
      mode: reel.dataset.reel,
      height: Math.round(panel.height + parseFloat(getComputedStyle(reel.querySelector('.work-reel__pin')).top)),
      covers: bounds('.work-index__frame').map(item => Math.round(item.height)),
      art: bounds('.project-card__top').map(item => Math.round(item.height)),
      indicators: status.height > 0,
      gap: Math.floor(status.top - Math.max(...captions.map(item => item.bottom))),
      overflow: document.documentElement.scrollWidth - innerWidth,
      copyOverflow: Math.max(...Array.from(reel.querySelectorAll('.work-index__intro'), item => item.scrollWidth - item.clientWidth)),
      icons: images.length,
      brokenIcons: images.filter(image => !image.naturalWidth).length,
    };
  });
}

test('featured covers, captions and scroll indicator in ' + engine, async t => {
  const server = express().use(express.static('dist')).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await browsers[engine].launch(engine === 'chrome' ? { channel: 'chrome' } : {});
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  for (const lang of ['ru', 'en']) {
    await page.goto(origin + '/' + lang + '/#projects');
    await page.waitForSelector('.work-index__frame');
    await page.evaluate(() => Promise.all([...document.querySelectorAll('.work-index img')].map(img => img.decode())));
    // Check every card in the published selection, including sites with a custom order.
    const count = await page.locator('.work-index__frame').count();
    const customized = await page.locator('html[data-featured], html[data-copy]').count();
    if (!customized) assert.equal(count, featuredProjects.length);
    assert.ok(count >= 3 && count <= 5);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const result = await measure(page);
      const where = lang + ' ' + width + 'x' + height + ' ' + JSON.stringify(result);
      assert.equal(result.brokenIcons, 0, where);
      assert.equal(result.icons, count, where);
      assert.equal(result.art.length, count, where);
      assert.equal(new Set([...result.covers, ...result.art]).size, 1, where);
      assert.ok(result.covers[0] >= 200 && result.overflow <= 1, where);
      if (!customized || width < 970) assert.equal(result.indicators, width >= 970, where);
      if (result.indicators) {
        assert.ok(result.gap >= 6, where);
        assert.equal(result.height, height, where);
      }
    }
  }
  await page.setViewportSize({ width: 970, height: 640 });
  const baseline = await measure(page);
  const caption = page.locator('.work-index__intro').last();
  const original = await caption.textContent();
  await caption.evaluate(item => { item.textContent = 'W'.repeat(800); });
  const long = await measure(page);
  assert.ok(long.copyOverflow <= 1, JSON.stringify(long));
  assert.equal(long.indicators, false);
  assert.equal(new Set(long.covers).size, 1);
  await caption.evaluate((item, text) => { item.textContent = text; }, original);
  assert.equal((await measure(page)).indicators, baseline.indicators);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await measure(page);
  assert.equal(reduced.indicators, false);
  assert.equal(new Set(reduced.covers).size, 1);
  if (!await page.locator('html[data-copy]').count()) {
    await page.locator('.header__menu-btn').click();
    await page.locator('#mobile-menu[open]').waitFor();
    await page.setViewportSize({width:1440, height:900});
    await page.locator('#mobile-menu[open]').waitFor({state:'hidden',timeout:4000});
    assert.ok(await page.locator('.header .nav').isVisible());
  }
  // Exercise the longest permitted top-level menu labels without saving CMS edits.
  await page.setViewportSize({ width: 1160, height: 850 });
  await page.route(origin + '/en/', async route => {
    const response = await route.fetch();
    const labels = ['products','services','studio','articles','projects','discuss'];
    const fields = Object.fromEntries(labels.map(key => ['nav.'+key,{ru:'W'.repeat(30),en:'W'.repeat(30)}]));
    const html = (await response.text()).replace(/ data-copy="[^"]*"/,'')
      .replace('<html ', '<html data-copy="'+JSON.stringify(fields).replaceAll('"','&quot;')+'" ');
    await route.fulfill({response,body:html});
  });
  await page.goto(origin + '/en/');
  await page.waitForSelector('.header__menu-btn', {timeout:4000});
  for (const width of [1160, 768, 390]) {
    await page.setViewportSize({width, height:850});
    const right = await page.locator('.header__menu-btn').evaluate(button => button.getBoundingClientRect().right);
    assert.ok(right > 0 && right <= width);
    await page.locator('.header__menu-btn').click();
    const menu = page.locator('#mobile-menu[open]');
    await menu.waitFor();
    assert.ok(await menu.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1));
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
  }
  assert.deepEqual(errors, []);
});
