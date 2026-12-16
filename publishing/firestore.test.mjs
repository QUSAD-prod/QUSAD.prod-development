import sharp from 'sharp';
import { distributor } from './distribute.mjs';
import { encodeImage } from './media.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { release } from './jobs.mjs';
import { entries } from './backup.mjs';
import { firestoreStore } from './firestore.ts';

test('Firestore emulator only: version conflicts, atomic releases and withdrawals', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async t => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(127\.0\.0\.1|localhost):\d+$/);
  const store = firestoreStore();
  t.after(() => store.close());
  const copy = { author:'founder', category:'guide', topic:'x', title: '1', summary: '2', markdown: '3', ready: true };
  const draft = { slug: randomUUID(), ru: copy, en: { ...copy, ready: false } };
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: '#112233' } }).png().toBuffer();
  const bytes = await encodeImage(png);
  const id = await store.putImage(bytes);
  assert.deepEqual(await store.getImage(id), bytes);
  draft.ru = { ...copy, markdown: '3\n\n![1](/media/' + id + '.webp)' };
  const live = async () => (await store.published()).find(p => p.slug === draft.slug);
  await assert.rejects(store.save(draft, 0, 'publish'));
  await store.save(draft, 0, 'save');
  assert.equal(await live(), undefined);
  draft.en.ready = true;
  const results = await Promise.allSettled([1, 2].map(() => store.save(draft, 1, 'publish')));
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal((await live()).en.markdown, '3');
  draft.en = { ...copy, markdown: '4', ready: false };
  await store.save(draft, 2, 'save');
  assert.equal((await live()).en.markdown, '3');
  const archive = await store.archive();
  const recovered = entries(archive).find(e => e.draft.slug === draft.slug);
  assert.equal(recovered.live.en.markdown, '3');
  assert.equal(recovered.draft.en.markdown, '4');
  const root = await mkdtemp(join(tmpdir(), 'editor-site-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await release(root);
  for (const lang of ['ru', 'en']) {
    const html = await readFile(join(root, 'current', lang, 'articles', draft.slug, 'index.html'), 'utf8');
    const profile=await readFile(join(root,'current',lang,'team/dmitry-ostrovsky/index.html'),'utf8');
    assert.ok(profile.includes('/'+lang+'/articles/'+draft.slug+'/'));
    assert.ok(html.includes('"keywords":"x"'));
    assert.match(html, /<p>3<\/p>/);
    assert.doesNotMatch(html, /<p>4<\/p>/);
  }
  assert.deepEqual(await readFile(join(root, 'current/media', id + '.webp')), bytes);
  const jobs = { status: { site: new Date().toISOString() } };
  const env = { ENABLE_DISTRIBUTION: 'true', TELEGRAM_RU: '1', TELEGRAM_TOKEN: '2' };
  let count = 0;
  const mock = async (url, opts) => {
    if (opts.method === 'POST') {
      count++;
      return Response.json({ result: { message_id: 1 } });
    }
    return new Response(await readFile(join(root, 'current', new URL(url).pathname, 'index.html')));
  };
  const data = { slug: draft.slug, channel: 'tg-ru', action: 'channelPreview' };
  const local = distributor(store, jobs, 'http://localhost:5190', env, mock);
  assert.equal((await local(data)).confirmation, null);
  const send = distributor(store, jobs, 'https://qusad-prod.com', env, mock);
  const { confirmation } = await send(data);
  const command = { ...data, action: 'channelSend', confirmation };
  await assert.rejects(send({ ...command, confirmation: '0' }));
  const attempts = await Promise.allSettled([send(command), send(command)]);
  assert.equal(attempts.filter(r => r.value?.status === 'sent').length, 1);
  assert.equal(count, 1);
  assert.equal((await send(data)).status, 'sent');
  const snapshot = await store.archive();
  assert.ok(snapshot.media.some(item => item.id === id));
  assert.ok(snapshot.deliveries.some(item => item.slug === draft.slug && item.reference === '1'));
  await store.save(draft, 3, 'withdraw');
  await release(root);
  await assert.rejects(readFile(join(root, 'current/media', id + '.webp')));
  await assert.rejects(send(command));
  assert.ok(!(await readFile(join(root, 'current/sitemap.xml'), 'utf8')).includes(draft.slug));
  assert.equal(await live(), undefined);
  assert.equal((await store.read()).find(e => e.draft.slug === draft.slug).draft.en.markdown, '4');
});

test('emulator denies anonymous client access including nested revisions', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  assert.match(host, /^(127\.0\.0\.1|localhost):\d+$/);
  const base = 'http://' + host + '/v1/projects/demo-qusad-editor/databases/(default)/documents/editorial';
  for (const path of ['', '/x', '/x/revisions/1-ru']) {
    assert.equal((await fetch(base + path)).status, 403);
  }
  const response = await fetch(base + '/x', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"fields":{}}',
  });
  assert.equal(response.status, 403);
});
