import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { privacyTerms } from '../src/domain/inquiries.ts';
import { studio } from '../src/domain/studio.ts';
import { inquiryPaths } from './inquiry.ts';
import { page } from './pages.ts';
import { searchEntry } from './search.ts';

const template = readFileSync('studio/index.html', 'utf8');
for (const lang of ['ru', 'en']) {
  const root = '/' + lang;
  const render = path => page(template, path, lang, []);
  test('Contact and brief link to the localized policies · ' + lang, () => {
    for (const [path, mode] of [['/contact/', 'short'], ['/brief/', 'full']]) {
      const html = render(path);
      assert.ok(html.includes(`id="brief-form" data-mode="${mode}"`));
      assert.ok(html.includes(`href="mailto:${studio.email}"`));
      assert.ok(html.includes('href="https://t.me/QUSADprod"'));
      for (const policy of ['/privacy/', '/cookies/']) {
        assert.ok(html.includes(`href="${root}${policy}"`));
      }
    }
  });
  test('Privacy and cookies are static, localized and discoverable · ' + lang, () => {
    for (const path of ['/privacy/', '/cookies/']) {
      assert.ok(inquiryPaths.includes(path));
      const html = render(path);
      assert.ok(html.includes(`rel="canonical" href="https://qusad-prod.com${root}${path}"`));
      assert.doesNotMatch(html, /STUDIO_LEAD|STUDIO_TITLE|brief-form/);
      const entry = searchEntry(path, html);
      assert.ok(entry?.title);
      if (lang === 'en') assert.doesNotMatch(entry.body, /[а-яё]/i);
      if (path === '/privacy/') {
        assert.ok(html.includes(`data-terms="${privacyTerms}"`));
        assert.match(entry.body, /Firestore/);
        assert.doesNotMatch(entry.body, /Resend/);
        assert.match(entry.body, /Telegram/);
        assert.match(entry.body, /календарн[а-яё]* год|one calendar year/i);
        assert.ok(html.includes(`href="mailto:${studio.email}"`));
        assert.ok(html.includes(`href="${root}/cookies/"`));
      } else {
        assert.match(entry.body, /localStorage/);
        assert.match(entry.body, /sessionStorage/);
        assert.ok(html.includes(`href="${root}/privacy/"`));
      }
    }
  });
}
