import { Firestore } from '@google-cloud/firestore';
import { privacyTerms } from '../src/domain/inquiries.ts';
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
  let committed = 0;
  const results = await Promise.allSettled([1, 2].map(() => store.save(draft, 1, 'publish', undefined, false, () => committed++)));
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(committed, 1);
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
  const base = 'http://' + host + '/v1/projects/demo-qusad-editor/databases/(default)/documents';
  for (const path of ['/editorial', '/editorial/x', '/editorial/x/revisions/1-ru', '/inquiries/x', '/inquiryNotices/x', '/inquiryDeliveries/x']) {
    assert.equal((await fetch(base + path)).status, 403);
  }
  const response = await fetch(base + '/editorial/x', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"fields":{}}',
  });
  assert.equal(response.status, 403);
});

function exampleInquiry() {
  return {
    requestId: randomUUID(), terms: privacyTerms, lang: 'en', currency: 'USD', service: 'web', origin: 'brief',
    goal: 'Example project', contact: 'inquiry@example.org', platforms: ['Web'], stage: 'Idea',
    date: '', name: '', budget: '', materials: '',
  };
}

const emulatorOnly = {skip: !process.env.FIRESTORE_EMULATOR_HOST};

function inquiryFixture(t, options) {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(127\.0\.0\.1|localhost):\d+$/);
  const store = firestoreStore(options);
  const db = new Firestore({projectId: 'demo-qusad-editor'});
  t.after(() => Promise.all([store.close(), db.terminate()]));
  return {store, db};
}

test('Firestore emulator only: private inquiry intake, concurrent edits, notices and retention', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t, {inquiryEmail: true});
  const {submit, admin, get, summary, process: run} = store.inquiries;
  const input = exampleInquiry();
  await assert.rejects(submit({...input, terms: false}), {code: 'INVALID_INPUT'});
  const [receipt, replay] = await Promise.all([submit(input), submit(input)]);
  assert.deepEqual(receipt, replay);
  const {id} = receipt;
  assert.match(id, /^Q-[a-f0-9]{24}$/);
  assert.deepEqual(Object.keys(receipt), ['id']);
  await assert.rejects(submit({...input, contact: 'other@example.org'}), {code: 'REQUEST_CONFLICT'});
  const item = await get(id);
  assert.equal(item.details.contact, input.contact);
  assert.equal(item.terms, privacyTerms);
  assert.equal((await admin({action: 'inquiries'})).filter(row => row.id === id).length, 1);
  assert.ok(!JSON.stringify(await store.archive()).includes(input.contact));
  assert.equal(await get(id + '/nested/other'), undefined);

  const change = {action: 'saveInquiry', id, version: 1, owner: 'Editor', status: 'Оценка', note: 'Sample', reminder: '2030-01-15'};
  const edits = await Promise.allSettled([admin(change), admin(change)]);
  assert.equal(edits.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(edits.find(result => result.status === 'rejected').reason.code, 'REQUEST_CONFLICT');
  const proposal = {lang: 'en', currency: 'USD', amount: 200, contractor: 'Example', client: 'Client',
    goal: 'Example', scope: 'Web', schedule: 'One month', excluded: 'None', payment: 'Deposit', expires: '2030-12-31'};
  await admin({action: 'saveProposal', id, proposal, version: 2});
  assert.deepEqual(await submit(input), receipt);
  const edited = await get(id);
  assert.equal(edited.history[0].note, 'Sample');
  assert.equal(edited.proposals[0].number, 1);
  assert.equal(edited.version, 3);
  assert.equal(edited.expiresAt, item.expiresAt);
  assert.deepEqual(await summary(), [{status: change.status, reminder: change.reminder}]);

  const notices = db.collection('inquiryNotices');
  const attempts = db.collection('inquiryDeliveries');
  const previous = new Set((await attempts.get()).docs.map(doc => doc.id));
  const recorded = async () => (await attempts.get()).docs.filter(doc => !previous.has(doc.id));
  const queue = async () => (await notices.where('id', '==', id).get()).docs;
  assert.deepEqual(await run(), {purged: 0, sent: 0, failed: 0});
  assert.equal((await queue()).length, 2);
  const calls = [];
  const deliver = async (...args) => {
    calls.push(args);
    if (args[0] === 'telegram') throw Error('Example provider failure');
  };
  const results = await Promise.all([run(deliver), run(deliver)]);
  assert.deepEqual(calls.sort(), [['email', id], ['telegram', id]]);
  assert.equal(results[0].sent + results[1].sent, 1);
  assert.equal(results[0].failed + results[1].failed, 1);
  const history = await recorded();
  assert.deepEqual(history.map(doc => [doc.get('channel'), doc.get('status')]).sort(), [['email','sent'], ['telegram','retry']]);
  const journal = (await store.audit.list()).deliveries;
  for (const doc of history) {
    assert.ok(!doc.id.includes(id));
    assert.deepEqual(Object.keys(doc.data()).sort(), ['channel', 'created', 'status']);
    assert.equal(new Date(doc.get('created')).toISOString(), doc.get('created'));
    assert.ok(journal.some(row => row.channel === doc.get('channel') && row.status === doc.get('status') && row.created === doc.get('created')));
  }
  assert.equal((await queue()).length, 1);
  const [retry] = await queue();
  assert.deepEqual(Object.keys(retry.data()).sort(), ['attempts','channel','expiresAt','id','lease','nextAttempt']);
  assert.equal(retry.get('attempts'), 1);
  assert.ok(retry.get('nextAttempt') > Date.now());
  await run(deliver);
  assert.equal(calls.length, 2);
  await retry.ref.update({nextAttempt: 0});
  // Simulate a worker finishing after its lease was taken over. It must not
  // delete a newer worker's job even if the old request eventually succeeded.
  await run(async () => {
    await retry.ref.update({lease: 'replacement', nextAttempt: Date.now() + 60_000});
  });
  assert.equal((await retry.ref.get()).get('lease'), 'replacement');
  assert.equal((await recorded()).length, 2);
  await retry.ref.update({nextAttempt: 0});
  const recovered = await run(async (...args) => { calls.push(args); });
  assert.equal(recovered.sent, 1);
  assert.deepEqual((await recorded()).map(doc => [doc.get('channel'), doc.get('status')]).sort(),
    [['email','sent'], ['telegram','retry'], ['telegram','sent']]);
  assert.deepEqual(calls[2], ['telegram', id]);
  await submit(input);
  assert.equal((await queue()).length, 0);

  const pending = await submit({...input, requestId: randomUUID()});
  const items = db.collection('inquiries');
  for (const key of [id, pending.id]) {
    await items.doc(key).update({expiresAt: new Date(0).toISOString()});
    assert.equal(await get(key), undefined);
  }
  assert.ok(!(await admin({action: 'inquiries'})).some(row => [id, pending.id].includes(row.id)));
  assert.deepEqual(await summary(), []);
  await assert.rejects(admin({...change, version: 3}), {code: 'INVALID_INPUT'});
  assert.deepEqual(await run(), {purged: 2, sent: 0, failed: 0});
  assert.ok(!(await items.doc(id).get()).exists);
  assert.ok(!(await items.doc(pending.id).get()).exists);
  assert.equal((await notices.where('id', '==', pending.id).get()).size, 0);
});

test('Firestore emulator only: large versions cannot overwrite a full inquiry', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t);
  const {submit, admin, get} = store.inquiries;
  const {id} = await submit(exampleInquiry());
  const ref = db.collection('inquiries').doc(id);
  const text = 'я'.repeat(3000);
  const proposal = {lang:'ru', currency:'RUB', amount:100, contractor:text, client:text, goal:text,
    scope:text, excluded:text, schedule:text, payment:text, expires:'2030-12-31'};
  const proposals = Array.from({length:23}, (_, i) => ({...proposal,number:23-i,created:new Date().toISOString()}));
  await ref.update({proposals});
  await assert.rejects(admin({id, version:1, action:'saveProposal', proposal}), /объём/);
  const result = await get(id);
  assert.equal(result.proposals.length,23);
  assert.equal(result.version,1);
  await admin({id, version:1, action:'deleteInquiry'});
});

test('Firestore emulator only: versioned inquiry deletion removes the record and queued notices', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t, {inquiryEmail: true});
  const {submit, admin} = store.inquiries;
  const {id} = await submit(exampleInquiry());
  const item = db.collection('inquiries').doc(id);
  const queue = db.collection('inquiryNotices').where('id', '==', id);
  const remove = {action: 'deleteInquiry', id, version: 1};
  await admin({action: 'saveInquiry', id, version: 1, owner: 'Editor', status: 'Оценка', note: 'Note', reminder: ''});
  await assert.rejects(admin(remove), {code: 'REQUEST_CONFLICT'});
  await assert.rejects(admin({...remove, version: undefined}), {code: 'REQUEST_CONFLICT'});
  assert.equal((await item.get()).get('version'), 2);
  assert.equal((await queue.get()).size, 2);
  assert.deepEqual(await admin({...remove, version: 2}), {id});
  assert.ok(!(await item.get()).exists);
  assert.equal((await queue.get()).size, 0);
  await assert.rejects(admin({...remove, version: 2}), {code: 'INVALID_INPUT'});
});

test('Firestore emulator only: failed delivery cannot requeue a deleted inquiry', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t);
  const {submit, admin, process: run} = store.inquiries;
  const {id} = await submit(exampleInquiry());
  const notices = db.collection('inquiryNotices');
  const attempts = db.collection('inquiryDeliveries');
  const before = (await attempts.get()).size;
  const result = await run(async () => {
    await admin({action: 'deleteInquiry', id, version: 1});
    throw Error('Example provider failure');
  });
  assert.equal(result.failed, 1);
  assert.equal((await attempts.get()).size, before);
  assert.equal((await notices.where('id', '==', id).get()).size, 0);
});

test('Firestore emulator only: 30 day delivery history expires even with delivery disabled', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t);
  const attempts = db.collection('inquiryDeliveries');
  const notice = {channel: 'email', status: 'retry'};
  const daysAgo = days => new Date(Date.now() - days * 86_400_000).toISOString();
  const expiredDate = daysAgo(31);
  const currentDate = daysAgo(29);
  const expired = await attempts.add({...notice, created: expiredDate});
  const current = await attempts.add({...notice, created: currentDate});
  const journal = (await store.audit.list()).deliveries;
  assert.ok(!journal.some(item => item.created === expiredDate));
  assert.ok(journal.some(item => item.created === currentDate));
  await store.inquiries.process();
  assert.ok(!(await expired.get()).exists);
  assert.ok((await current.get()).exists);
});

test('Firestore emulator only: orphan notices are discarded on claim or expiry with delivery disabled', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t, {inquiryEmail: true});
  const {submit, process: run} = store.inquiries;
  const {id} = await submit(exampleInquiry());
  const notices = db.collection('inquiryNotices');
  await db.collection('inquiries').doc(id).delete();
  await notices.doc(id + '-email').update({expiresAt: new Date(0).toISOString(), nextAttempt: Date.now() + 60_000});
  assert.deepEqual(await run(), {purged: 0, sent: 0, failed: 0});
  assert.ok(!(await notices.doc(id + '-email').get()).exists);
  assert.ok((await notices.doc(id + '-telegram').get()).exists);
  const calls = [];
  assert.deepEqual(await run(async (...args) => calls.push(args)), {purged: 0, sent: 0, failed: 0});
  assert.deepEqual(calls, []);
  assert.equal((await notices.where('id', '==', id).get()).size, 0);
});

test('Firestore emulator only: Telegram alone by default, no backlog or replay when email is enabled later', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t);
  const {store: both} = inquiryFixture(t, {inquiryEmail: true});
  const input = exampleInquiry();
  const {id} = await store.inquiries.submit(input);
  const queue = db.collection('inquiryNotices');
  const notices = async () => (await queue.where('id', '==', id).get()).docs.map(doc => doc.get('channel'));
  assert.deepEqual(await notices(), ['telegram']);

  // More old email jobs than the worker's due batch, all ahead of Telegram.
  const calls = [];
  const deliver = async (...args) => calls.push(args);
  const batch = db.batch();
  const {expiresAt} = await store.inquiries.get(id);
  for (let i = 0; i < 12; i++) {
    batch.set(queue.doc(), {id, channel: 'email', attempts: 1, nextAttempt: 0, expiresAt});
  }
  await batch.commit();
  assert.deepEqual(await store.inquiries.process(deliver), {purged: 0, sent: 1, failed: 0});
  assert.deepEqual(calls, [['telegram', id]]);
  assert.deepEqual(await notices(), []);
  assert.deepEqual(await both.inquiries.submit(input), {id});
  assert.deepEqual(await both.inquiries.process(deliver), {purged: 0, sent: 0, failed: 0});

  // A legacy job without opt-in is also rejected on an upgrade directly to both channels.
  await queue.doc(id + '-email').set({id, channel: 'email', attempts: 1, nextAttempt: 0, expiresAt});
  assert.deepEqual(await both.inquiries.process(deliver), {purged: 0, sent: 0, failed: 0});
  assert.deepEqual(await notices(), []);
  assert.deepEqual(calls, [['telegram', id]]);
  await store.inquiries.admin({action: 'deleteInquiry', id, version: 1});
});

test('Firestore emulator only: disabling email cancels deferred retries even while intake is paused', emulatorOnly, async t => {
  const {store, db} = inquiryFixture(t, {inquiryEmail: true});
  const {store: telegramOnly} = inquiryFixture(t);
  const {id} = await store.inquiries.submit(exampleInquiry());
  const queue = db.collection('inquiryNotices');
  const email = queue.doc(id + '-email');
  const telegram = queue.doc(id + '-telegram');
  await email.update({attempts: 1, nextAttempt: Date.now() + 60_000});
  await telegramOnly.inquiries.process();
  assert.ok(!(await email.get()).exists);
  assert.ok((await telegram.get()).exists);
  const calls = [];
  await store.inquiries.process(async (...args) => calls.push(args));
  assert.deepEqual(calls, [['telegram', id]]);
  await store.inquiries.admin({action: 'deleteInquiry', id, version: 1});
});
