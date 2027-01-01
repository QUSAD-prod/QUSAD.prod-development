import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { chromium, webkit } from 'playwright-core';

const pages = [...readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)]
  .map(match=>new URL(match[1]).pathname);
pages.push('/ru/search/', '/en/search/');

test('public pages after JavaScript, in both themes and viewport sizes', async t => {
  const app = express();
  app.get('/api/inquiries', (_,res)=>res.json({ enabled:false, demo:false }));
  app.use(express.static('dist'));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = process.argv[2] === 'chrome' ? await chromium.launch({channel:'chrome'}) : await webkit.launch();
  t.after(() => browser.close());

  for (const width of [390,1440]) {
    for (const colorScheme of ['light','dark']) {
      const page = await browser.newPage({ viewport:{width,height:900}, colorScheme, reducedMotion:'reduce' });
      page.setDefaultTimeout(10000);
      const failures = [];
      page.on('pageerror',error=>failures.push(error.message));
      page.on('response',response=>{
        if (response.url().startsWith(origin+'/') && response.status() >= 400) failures.push(response.status()+' '+response.url());
      });
      await page.route('**/*',route=>route.request().url().startsWith(origin+'/') ? route.continue() : route.abort());
      for (const path of pages) {
        await t.test(width+' '+colorScheme+' '+path, async () => {
          failures.length = 0;
          const response = await page.goto(origin+path);
          assert.equal(response.status(),200);
          await page.locator('h1').waitFor({state:'visible'});
          if (path.endsWith('/search/')) {
            await page.locator('input[type=search]').fill('Flutter');
            await page.locator('#search-results a').first().waitFor();
          }
          if (path.endsWith('/studio/')) {
            const summary = page.locator('.studio-origin details:not([open]) summary').first();
            await summary.click();
            await page.locator('.studio-origin details[open] p').last().waitFor();
          }
          const layout = await page.evaluate(async () => {
            await document.fonts.ready;
            const frame = () => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            let overflow = 0;
            for (const ratio of [0,0.5,1]) {
              scrollTo({top: document.documentElement.scrollHeight * ratio, behavior:'instant'});
              await frame();
              overflow = Math.max(overflow, document.documentElement.scrollWidth - innerWidth);
            }
            return { overflow, lang: document.documentElement.lang, headings:document.querySelectorAll('h1').length,
              broken: [...document.images].filter(img=>img.complete && img.currentSrc && !img.naturalWidth).map(img=>img.currentSrc) };
          });
          assert.equal(layout.lang,path.split('/')[1]);
          assert.equal(layout.headings,1);
          assert.ok(layout.overflow<=1,'horizontal overflow: '+layout.overflow);
          assert.deepEqual(layout.broken,[]);
          assert.deepEqual(failures,[]);
        });
      }
      await page.close();
    }
  }
});
