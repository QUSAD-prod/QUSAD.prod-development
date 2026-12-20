import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createCipheriv, randomBytes } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { backup, decrypt, entries } from './backup.mjs';
import { imageId, localOriginals } from './originals.ts';
import { localPages, pageAction, publishDue } from './pageContent.ts';

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'backup-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const key = randomBytes(32);
  const keyFile = join(dir, 'key');
  await writeFile(keyFile, key);
  const restore = (file, ...args) => promisify(execFile)(process.execPath, ['publishing/backup.mjs', file, ...args], {
    env: { ...process.env, BACKUP_KEY_FILE: keyFile },
  });
  return { dir, key, keyFile, restore };
}

test('backup streams deduplicated media and restores inline history and private files', async t => {
  const { dir, key, keyFile, restore } = await fixture(t);
  const originals = localOriginals(dir);
  const source = randomBytes(123456);
  const original = await originals.save(source);
  const previews = [Buffer.from('preview'), Buffer.from('crop')];
  const ids = previews.map(imageId);
  for (const id of ids) {
    await originals.link(id, { original, preview: ids[0], width: 40, height: 40,
      crop: { left: 0, top: 0, width: id === ids[0] ? 40 : 20, height: 40 } });
  }
  const reads = [];
  const store = {
    async archive({ manifestOnly }) {
      assert.equal(manifestOnly, true);
      return { schema: 1, records: [], media: ids.map(id => ({ id })), originals: await originals.manifest(ids) };
    },
    getImage(id) { reads.push(id); return previews[ids.indexOf(id)]; },
    originals: { read(id) { reads.push(id); return originals.read(id); } },
  };
  const file = await backup(store, dir, keyFile);
  assert.deepEqual(reads, [...ids, original]);
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  const encrypted = await readFile(file);
  assert.equal(encrypted.includes(source), false);
  assert.equal(encrypted.includes(original), false);
  const expected = { schema: 1, records: [], media: ids.map((id, i) => ({ id, data: previews[i].toString('base64') })),
    originals: await originals.archive(ids) };
  assert.deepEqual(decrypt(encrypted, key), expected);
  const target = join(dir, 'restored');
  await restore(file, target);
  assert.deepEqual(JSON.parse(await readFile(join(target, 'history.json'), 'utf8')), expected);
  assert.deepEqual(await localOriginals(target).read(original), source);
  await assert.rejects(restore(file, target));
  assert.deepEqual(await localOriginals(target).read(original), source);

  for (const damaged of [encrypted.subarray(0, -1), Buffer.concat([encrypted, Buffer.of(0)])]) {
    assert.throws(() => decrypt(damaged, key));
  }
  encrypted[encrypted.length - 1] ^= 1;
  await writeFile(file, encrypted);
  assert.throws(() => decrypt(encrypted, key));
  await assert.rejects(restore(file, join(dir, 'partial')));
  assert.ok(!(await readdir(dir)).includes('partial'));
});

test('failed image verification leaves no final archive or temporary file', async t => {
  const { dir, keyFile } = await fixture(t);
  const store = {
    archive: () => ({ schema: 1, records: [], media: [{ id: '0'.repeat(64) }] }),
    getImage: () => Buffer.from('damaged'),
  };
  await assert.rejects(backup(store, dir, keyFile), /Invalid image/);
  assert.deepEqual(await readdir(dir), ['key']);
});

test('legacy AES-GCM archives still decrypt and extract through the CLI', async t => {
  const { dir, key, restore } = await fixture(t);
  const image = Buffer.from('legacy');
  const id = imageId(image);
  const archive = { schema: 1, records: [], media: [{ id, data: image.toString('base64') }] };
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const payload = Buffer.concat([cipher.update(JSON.stringify(archive)), cipher.final()]);
  const legacy = Buffer.concat([nonce, cipher.getAuthTag(), payload]);
  assert.deepEqual(decrypt(legacy, key), archive);
  const file = join(dir, 'legacy.enc');
  await writeFile(file, legacy);
  const target = join(dir, 'extracted');
  await restore(file, target);
  assert.deepEqual(await readFile(join(target, 'media', id + '.webp')), image);
  assert.deepEqual(JSON.parse(await readFile(join(target, 'history.json'), 'utf8')), archive);
  assert.ok(!(await readdir(target)).includes('pages.json'));
});

test('page recovery preserves the live copy, private drafts, project rows and scheduled changes', async t => {
  const { dir, key, keyFile, restore } = await fixture(t);
  const repo = localPages(dir);
  const { templates } = await pageAction(repo, { action: 'pages' });
  const approved = { ru: true, en: true };
  const scheduled = new Date(Date.now() + 3600000).toISOString();
  for (const path of ['@home', 'projects/', 'services/ai/']) {
    const value = structuredClone(templates[path]);
    await repo.save({ path, version: 0, value, publish: true, approved });
    value.rows[0].title.ru = 'Следующая версия';
    const publish = path === '@home';
    await repo.save({ path, version: 1, value, publish, approved, ...(publish && { scheduled }) });
  }
  const pages = JSON.parse(await readFile(join(dir, 'pages.json'), 'utf8'));
  const archive = { schema: 1, records: [], pages };
  const file = await backup({ archive: () => archive }, dir, keyFile);
  assert.deepEqual(decrypt(await readFile(file), key), archive);
  const target = join(dir, 'restored');
  await restore(file, target);
  assert.equal((await stat(join(target, 'pages.json'))).mode & 0o777, 0o600);
  const recovered = localPages(target);
  assert.deepEqual(await recovered.read(), await repo.read());
  for (const path of Object.keys(pages)) assert.deepEqual(await recovered.history(path), pages[path]);
  await publishDue(recovered, Date.parse(scheduled));
  const records = await recovered.read();
  assert.equal(records['@home'].live.value.rows[0].title.ru, 'Следующая версия');
  assert.equal(records['projects/'].live.version, 1);
  assert.equal(records['projects/'].draft.version, 2);

  const missingGroup = structuredClone(archive);
  delete missingGroup.pages['services/ai/'][0].value.group;
  assert.throws(() => entries(missingGroup), /page revision/);
  const [pending] = pages['@home'];
  pending.published = true;
  assert.throws(() => entries(archive), /page revision/);
  pending.published = false;
  pages['@home'].pop();
  await assert.rejects(backup({ archive: () => archive }, dir, keyFile), /page revision/);
});

test('only released or scheduled article revisions require local images in the archive', () => {
  const copy = { title: 'Post', summary: 'Summary', markdown: 'Body', ready: true };
  const data = Buffer.from('image');
  const id = imageId(data);
  const draft = { slug: 'test', ru: copy, en: { ...copy, markdown: '![x](/media/' + id + '.webp)' } };
  const record = { revisions: [draft], version: 1, liveVersion: null, published: null };
  const archive = { schema: 1, records: [record], media: [] };
  assert.equal(entries(archive).length, 1);
  record.scheduled = new Date().toISOString();
  assert.throws(() => entries(archive), /Missing article image/);
  delete record.scheduled;
  record.liveVersion = 1;
  record.published = new Date().toISOString();
  assert.throws(() => entries(archive), /Missing article image/);
  assert.equal(entries({ schema: 1, records: [record] })[0].live.slug, draft.slug);
  archive.media.push({ id, data: data.toString('base64') });
  assert.equal(entries(archive)[0].live.slug, draft.slug);
});

test('Firestore emulator only: backup includes page revisions beyond the editor history limit', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async t => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(127\.0\.0\.1|localhost):\d+$/);
  const { firestoreStore } = await import('./firestore.ts');
  const store = firestoreStore();
  t.after(() => store.close());
  const { dir, keyFile, restore } = await fixture(t);
  const path = '@footer';
  const { templates, records } = await pageAction(store.pages, { action: 'pages' });
  const start = records[path]?.draft.version ?? 0;
  const change = { path, value: templates[path], approved: { ru: true, en: true } };
  for (let version = start; version <= start + 50; version++) {
    await store.pages.save({ ...change, version, publish: version === start });
  }
  assert.equal((await store.pages.history(path)).length, 50);
  const file = await backup(store, dir, keyFile);
  const target = join(dir, 'restored');
  await restore(file, target);
  const recovered = localPages(target);
  assert.equal((await recovered.history(path)).length, start + 51);
  assert.deepEqual((await recovered.read())[path], (await store.pages.read())[path]);
});
