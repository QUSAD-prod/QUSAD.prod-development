import assert from 'node:assert/strict';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { proposalPdf } from './proposal.mjs';

const id = 'Q-0123456789abcdef01234567';
const version = {
  number: 1, created: '2026-12-17T16:00:00Z', lang: 'ru', amount: 500000, currency: 'RUB',
  contractor: 'QUSAD.prod Studio', client: 'Бюро «Север»', goal: 'Разработка сайта',
  scope: 'Дизайн, вёрстка и запуск', excluded: 'Сопровождение', schedule: 'Две недели',
  payment: 'Половина суммы при подписании договора', expires: '2027-01-31',
};

// Inspect the embedded fonts’ Unicode maps, not just the title in the PDF metadata.
function unicodeMaps(pdf) {
  return Array.from(pdf.matchAll(/\/Filter \/FlateDecode\n>>\nstream\n(.*?)\nendstream/gs),
    ([, data]) => inflateSync(Buffer.from(data, 'latin1')).toString('latin1'))
    .filter(stream => stream.includes('begincmap')).join('');
}

test('concurrent first downloads share two intact decoded fonts', async () => {
  const results = await Promise.all(['ru', 'en', 'ru'].map(lang =>
    proposalPdf({id, proposals: [{ ...version, lang }]}, 1)));
  assert.deepEqual(results[0], results[2]);
  for (const pdf of results) {
    const text = pdf.toString('latin1');
    assert.equal(text.match(/\/FontFile2 /g).length, 2);
    assert.match(unicodeMaps(text), /<0411>/); // Б in the client's name
  }
});

test('Russian proposal embeds Cyrillic, composite glyphs and the ruble sign on one A4 page', async () => {
  const pdf = (await proposalPdf({ id, proposals: [version] }, 1)).toString('latin1');
  assert.match(pdf, /^%PDF-/);
  assert.match(pdf, /\/Lang \(ru\)/);
  assert.equal(pdf.match(/\/Type \/Page\b/g).length, 1);
  assert.equal(pdf.match(/\/FontFile2 /g).length, 2);
  const maps = unicodeMaps(pdf);
  for (const letter of new Set('Коммерческое предложение Бюро «Север» Дизайн, вёрстка ₽')) {
    const code = letter.codePointAt(0).toString(16).padStart(4, '0');
    assert.ok(maps.includes('<' + code + '>'), 'Missing glyph for ' + letter);
  }
});

test('PDF only includes the requested snapshot and rejects a missing version', async () => {
  const latest = { ...version, number: 2, client: 'New client', lang: 'en', currency: 'USD' };
  const item = { id, proposals: [latest, version], details: { contact: 'private@example.com' },
    history: [{ note: 'Private editorial notes' }] };
  const previous = await proposalPdf(item, 1);
  assert.deepEqual(previous, await proposalPdf({ id, proposals: [version] }, 1));
  const english = (await proposalPdf(item, 2)).toString('latin1');
  assert.match(english, /\/Lang \(en\)/);
  assert.match(unicodeMaps(english), /<0024>/); // $
  await assert.rejects(proposalPdf(item, 3), /не найдена/);
});

test('A long section flows across pages and preserves the final section', async () => {
  const long = { ...version, scope: 'Прототипирование и дизайн.\n'.repeat(90), payment: 'Ждём оплату' };
  const pdf = (await proposalPdf({ id, proposals: [long] }, 1)).toString('latin1');
  assert.equal(pdf.match(/\/Type \/Page\b/g).length, 3);
  assert.match(unicodeMaps(pdf), /<0416>/); // Ж appears only in the payment terms
});
