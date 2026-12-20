import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { entries } from './backup.mjs';
import { publishDuePosts, startBlogSchedule } from './blogSchedule.ts';
import { firestoreStore } from './firestore.ts';
import { collection } from './store.ts';

async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), 'blog-schedule-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function article() {
  const copy = { title: 'Title', summary: 'Summary', markdown: 'Text', ready: true };
  return { slug: randomUUID(), ru: { ...copy }, en: { ...copy } };
}

async function lifecycle(store) {
  const draft = article();
  const due = Date.now() + 3_600_000;
  const scheduled = new Date(due).toISOString();
  const live = async () => (await store.published()).find(post => post.slug === draft.slug);
  const current = async () => (await store.read()).find(entry => entry.draft.slug === draft.slug);
  const pending = async () => (await store.scheduledPosts()).find(post => post.slug === draft.slug);
  for (const invalid of [undefined, '', 'tomorrow', new Date(0).toISOString(), scheduled.slice(0, -1)]) {
    await assert.rejects(async () => store.save(draft, 0, 'schedule', invalid));
  }
  for (const lang of ['ru', 'en']) {
    const incomplete = { ...draft, [lang]: { ...draft[lang], ready: false } };
    await assert.rejects(async () => store.save(incomplete, 0, 'schedule', scheduled), /готовност/);
  }
  await assert.rejects(async () => store.save(draft, 0, 'publish', scheduled));
  const [first] = await store.save(draft, 0, 'schedule', scheduled);
  assert.equal(first.scheduled, scheduled);
  assert.equal((await current()).scheduled, scheduled);
  await assert.rejects(async () => store.save(draft, 1, 'save', undefined, true), /владелец/);
  assert.equal((await current()).scheduled, scheduled);
  assert.equal(await live(), undefined);
  assert.equal(await publishDuePosts(store, due - 1), due);
  const stale = await pending();
  assert.equal(await store.publishScheduled(stale, due - 1), false);
  await store.save(draft, 1, 'save');
  assert.equal(await store.publishScheduled(stale, due), false);
  assert.equal(await pending(), undefined);
  assert.equal(await live(), undefined);

  await assert.rejects(async () => store.save(draft, 2, 'publish', undefined, true), /владелец/);
  await store.save(draft, 2, 'publish');
  const original = await live();
  const change = { ...draft, en: { ...draft.en, markdown: 'Revision' } };
  await store.save(change, 3, 'schedule', scheduled);
  await assert.rejects(async () => store.save(change, 3, 'save'), /Версия/);
  assert.deepEqual(await live(), original);
  if (store.archive) {
    const restored = entries(await store.archive()).find(post => post.draft.slug === draft.slug);
    assert.deepEqual(restored, await current());
  }
  let releases = 0;
  const run = () => publishDuePosts(store, due, () => releases++);
  await Promise.all([run(), run()]);
  await run();
  assert.equal(releases, 1);
  assert.equal((await current()).version, 5);
  assert.equal((await live()).en.markdown, 'Revision');
  assert.equal((await live()).published, original.published);
  assert.equal((await current()).scheduled, undefined);
  await store.save(change, 5, 'schedule', scheduled);
  await store.save(change, 6, 'withdraw');
  await run();
  assert.equal(releases, 1);
  assert.equal(await live(), undefined);
}

test('scheduled blog releases protect drafts and only publish the current revision once', async t => {
  await lifecycle(collection(await temp(t)));
});

test('Firestore emulator only: blog scheduling, archive recovery and concurrent workers', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async t => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(127\.0\.0\.1|localhost):\d+$/);
  const store = firestoreStore();
  t.after(() => store.close());
  await lifecycle(store);
});

test('overdue posts survive recovery and publish at startup', { timeout: 5000 }, async t => {
  const directory = await temp(t);
  const draft = article();
  const record = { version: 1, liveVersion: null, published: null, revisions: [draft], scheduled: new Date(1).toISOString() };
  const restore = value => entries({ schema: 1, records: [value] });
  assert.throws(() => restore({ ...record, scheduled: 'invalid' }));
  assert.throws(() => restore({ ...record, revisions: [{ ...draft, en: { ...draft.en, ready: false } }] }));
  await writeFile(join(directory, 'entries.json'), JSON.stringify(restore(record)));
  const store = collection(directory);
  await new Promise(resolve => {
    const scheduler = startBlogSchedule(store, resolve);
    t.after(() => scheduler.stop());
  });
  assert.equal(store.published()[0].slug, draft.slug);
  assert.equal(store.read()[0].scheduled, undefined);
});

test('a refreshed timer respects a moved release and stops when the editor closes', async t => {
  const store = collection(await temp(t));
  const draft = article();
  const now = Date.now();
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now });
  let builds = 0;
  store.save(draft, 0, 'schedule', new Date(now + 1000).toISOString());
  const scheduler = startBlogSchedule(store, () => builds++);
  await setImmediate();
  store.save(draft, 1, 'schedule', new Date(now + 2000).toISOString());
  await scheduler.refresh();
  t.mock.timers.tick(1999);
  await setImmediate();
  assert.deepEqual(store.published(), []);
  t.mock.timers.tick(1);
  await setImmediate();
  assert.equal(store.published()[0].slug, draft.slug);
  assert.equal(builds, 1);
  store.save(article(), 0, 'schedule', new Date(now + 3000).toISOString());
  await scheduler.refresh();
  scheduler.stop();
  t.mock.timers.tick(1000);
  await setImmediate();
  assert.equal(builds, 1);
  assert.equal(store.published().length, 1);
});

test('a failed post is retried without delaying other due posts or a nearer future release', async () => {
  const now = Date.now();
  const scheduled = new Date(now).toISOString();
  const queue = [{ slug: 'unavailable', scheduled }, { slug: 'ready', scheduled }];
  const store = {
    scheduledPosts: () => queue,
    publishScheduled: ({ slug }) => {
      if (slug === 'unavailable') throw Error('Transient failure');
      return true;
    },
  };
  let releases = 0;
  assert.equal(await publishDuePosts(store, now, () => releases++), now + 60_000);
  assert.equal(releases, 1);
  queue.push({ slug: 'later', scheduled: new Date(now + 2000).toISOString() });
  assert.equal(await publishDuePosts(store, now), now + 2000);
});
