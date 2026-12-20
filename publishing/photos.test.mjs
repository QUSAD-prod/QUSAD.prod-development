import test from 'node:test';
import assert from 'node:assert/strict';
import { insertImages } from '../src/utils/markdownImages.ts';
import { imageIds, renderMarkdown } from './pages.ts';

const ids = ['1', '2', '3'].map(digit => digit.repeat(64));
const photos = ids.map((id, i) => ({ alt: ['[1]', '2 *3*', ''][i], path: '/media/' + id + '.webp' }));

test('batch insertion preserves order, adjacent text, literal alt text and cursor', () => {
  const { markdown, cursor } = insertImages('12', 1, photos);
  assert.deepEqual(imageIds(markdown), ids);
  assert.ok(markdown.startsWith('1\n\n!['));
  assert.equal(markdown.slice(cursor), '2');
  const html = renderMarkdown(markdown);
  for (const alt of ['[1]', '2 *3*', '']) assert.ok(html.includes('alt="' + alt + '"'));
  assert.equal(html.match(/<p><img/g).length, 3);
});

test('one image per insertion, no extra blank lines, invalid paths and overflow rejected', () => {
  const first = insertImages('', 0, [photos[0]]);
  const second = insertImages(first.markdown, first.cursor, [photos[1]]);
  assert.equal(second.markdown, insertImages('', 0, photos.slice(0, 2)).markdown);
  assert.throws(() => insertImages('', 0, [{ alt: '', path: ')' }]));
  assert.throws(() => insertImages('1'.repeat(160000), 0, photos));
});

test('Local library stores optimized images once and checks the content hash',async t=>{
  const {collection}=await import('./store.ts');
  const {encodeImage}=await import('./media.ts');
  const {mkdtempSync,rmSync,writeFileSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'qs-media-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const store=collection(dir);
  const bytes=await encodeImage(await (await import('sharp')).default({create:{width:10,height:10,channels:3,background:'#ff0033'}}).png().toBuffer());
  const id=store.putImage(bytes);
  assert.equal(id,store.putImage(bytes));
  assert.deepEqual(store.listImages(),[id]);
  assert.deepEqual(store.getImage(id),bytes);
  writeFileSync(join(dir,'media',id+'.webp'),'broken');
  assert.throws(()=>store.getImage(id));
  assert.throws(()=>store.getImage('../invalid'));
});

import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { backup, entries } from './backup.mjs';
import { collection } from './store.ts';
import { encodeImage, imageId, mediaAction, uploadImage } from './media.ts';
import { fitCrop, positionCrop, resizeCrop } from '../src/domain/imageCrop.ts';

async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), 'private-photos-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

const info = (store, id) => mediaAction(store, { action: 'imageInfo', id });
const original = (store, id) => mediaAction(store, { action: 'imageOriginal', id });
const crop = (store, id, area) => mediaAction(store, { action: 'cropImage', id, crop: area });

async function verifySourceConflict(store) {
  const background = '#' + randomBytes(3).toString('hex');
  const inputs = await Promise.all(['first', 'second'].map(Artist =>
    sharp({ create: { width: 80, height: 80, channels: 3, background } })
      .jpeg().withExif({ IFD0: { Artist } }).toBuffer()));
  assert.notDeepEqual(inputs[0], inputs[1]);
  assert.deepEqual(await encodeImage(inputs[0]), await encodeImage(inputs[1]));
  const attempts = await Promise.allSettled(inputs.map(input => uploadImage(store, input)));
  assert.equal(attempts.filter(attempt => attempt.status === 'fulfilled').length, 1);
  const winner = attempts.findIndex(attempt => attempt.status === 'fulfilled');
  const id = attempts[winner].value;
  const accepted = inputs[winner];
  assert.match(attempts[1 - winner].reason.message, /Этот кадр уже связан/);
  assert.equal(await uploadImage(store, accepted), id);
  await assert.rejects(uploadImage(store, inputs[1 - winner]), /Этот кадр уже связан/);
  assert.deepEqual(Buffer.from((await original(store, id)).data, 'base64'), accepted);
  const area = { left: 0, top: 0, width: 32, height: 32 };
  const result = await crop(store, id, area);
  assert.equal(await crop(store, id, area), result);
  await assert.rejects(crop(store, id, { ...area, left: 8 }), /Этот кадр уже связан/);
  assert.deepEqual((await info(store, result)).crop, area);
  const archive = await store.originals.archive([id, result]);
  assert.deepEqual(archive.files, [{ id: imageId(accepted), data: accepted.toString('base64') }]);
}

test('matching WebP uploads and crops cannot overwrite another source, even concurrently', async t => {
  await verifySourceConflict(collection(await temp(t)));
});

test('crop presets, drag and resizing stay within the image', () => {
  const size = { width: 400, height: 200 };
  const square = resizeCrop(size, { left: 0, top: 0, ...size }, fitCrop(size, 1));
  assert.deepEqual(square, { left: 100, top: 0, width: 200, height: 200 });
  assert.deepEqual(positionCrop(size, { ...square, left: 312, top: -1 }), { ...square, left: 200 });
  assert.deepEqual(fitCrop(size, 4 / 5), { width: 160, height: 200 });
});

test('new uploads keep the source private and recrop from the full oriented photo', async t => {
  const dir = await temp(t);
  const store = collection(dir);
  const input = await sharp({ create: { width: 2400, height: 160, channels: 3, background: '#fc4200' } })
    .jpeg().withMetadata({ orientation: 6 }).toBuffer();
  const id = await uploadImage(store, input);
  const master = imageId(input);
  assert.notEqual(master, id);
  assert.deepEqual(store.listImages(), [id]);
  assert.throws(() => store.getImage(master));
  assert.equal((await stat(join(dir, 'originals', master))).mode & 0o777, 0o600);
  const image = store.getImage(id);
  const meta = await sharp(image).metadata();
  assert.equal(meta.height, 2048);
  assert.equal(meta.exif, undefined);
  assert.deepEqual(await info(store, id), {
    original: true, preview: id, width: 160, height: 2400, crop: { left: 0, top: 0, width: 160, height: 2400 },
  });
  const first = await crop(store, id, { left: 0, top: 0, width: 32, height: 32 });
  const area = { left: 75, top: 2100, width: 60, height: 250 };
  const second = await crop(store, first, area);
  assert.notEqual(second, first);
  assert.deepEqual((await info(store, second)).crop, area);
  assert.equal((await info(store, second)).preview, id);
  assert.equal((await sharp(store.getImage(second)).metadata()).height, 250);
  assert.deepEqual(Buffer.from((await original(store, second)).data, 'base64'), input);
  assert.deepEqual(store.getImage(id), image);
  assert.equal(await crop(store, second, (await info(store, id)).crop), id);
  for (const invalid of [null, {}, { ...area, top: -1 }, { ...area, top: 2400 }, { ...area, width: 0 },
    { ...area, height: 10.1 }, { ...area, left: '70' }, { ...area, left: Infinity }]) {
    await assert.rejects(crop(store, id, invalid), /Выберите кадр/);
  }
  await assert.rejects(info(store, '../foo'), /Неверный адрес/);
  await assert.rejects(original(store, [id]), /Неверный адрес/);
  await assert.rejects(uploadImage(store, Buffer.alloc(10 * 1024 * 1024 + 1)));
  await assert.rejects(uploadImage(store, Buffer.from('bad')));
  assert.equal(store.listImages().length, 3);
  await writeFile(join(dir, 'originals', master), 'tampered');
  await assert.rejects(original(store, second), /повреждён/);
  await assert.rejects(crop(store, id, area), /повреждён/);
});

test('legacy WebP photos remain editable without claiming they have original data', async t => {
  const store = collection(await temp(t));
  const input = await sharp({ create: { width: 80, height: 120, channels: 3, background: '#112233' } }).png().toBuffer();
  const id = store.putImage(await encodeImage(input));
  assert.equal((await info(store, id)).original, false);
  const result = await crop(store, id, { left: 20, top: 0, width: 50, height: 50 });
  assert.equal((await info(store, result)).original, false);
  await assert.rejects(original(store, result), /веб-версия/);
  assert.equal(await crop(store, result, { left: 0, top: 0, width: 80, height: 120 }), id);
});

test('encrypted backup restores one original shared by several WebP files', async t => {
  const dir = await temp(t);
  const store = collection(dir);
  const data = await sharp({ create: { width: 32, height: 48, channels: 3, background: '#aa4411' } }).png().toBuffer();
  const id = await uploadImage(store, data);
  const result = await crop(store, id, { left: 3, top: 2, width: 20, height: 17 });
  const media = store.listImages().map(id => ({ id, data: store.getImage(id).toString('base64') }));
  const originals = await store.originals.archive(store.listImages());
  assert.equal(originals.files.length, 1);
  assert.equal(originals.links.length, 2);
  const archive = { schema: 1, records: [], media, originals };
  const key = join(dir, 'key');
  await writeFile(key, randomBytes(32));
  const file = await backup({ archive: () => archive }, dir, key);
  assert.equal((await readFile(file)).includes(data), false);
  const destination = join(dir, 'recovered');
  await promisify(execFile)(process.execPath, ['publishing/backup.mjs', file, destination], {
    env: { ...process.env, BACKUP_KEY_FILE: key },
  });
  assert.deepEqual(Buffer.from((await original(collection(destination), result)).data, 'base64'), data);
  assert.throws(() => entries({ ...archive, media: [] }), /Неполная/);
  originals.files[0].data = 'bad';
  assert.throws(() => entries(archive), /повреждён/);
});

test('Firestore emulator only: chunked private originals and immutable crop outputs', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  assert.match(host, /^(127\.0\.0\.1|localhost):\d+$/);
  const { firestoreStore } = await import('./firestore.ts');
  const store = firestoreStore();
  t.after(() => store.close());
  await verifySourceConflict(store);
  const input = await sharp(randomBytes(1800 * 1900 * 3), {
    raw: { width: 1800, height: 1900, channels: 3 },
  }).png().toBuffer();
  assert.ok(input.length > 10_000_000 && input.length <= 10 * 1024 * 1024);
  const id = await uploadImage(store, input);
  const area = { left: 800, top: 1010, width: 300, height: 300 };
  const result = await crop(store, id, area);
  assert.deepEqual((await info(store, result)).crop, area);
  assert.deepEqual(Buffer.from((await original(store, result)).data, 'base64'), input);
  await assert.rejects(store.getImage(imageId(input)));
  const archive = await store.archive();
  assert.ok(archive.originals.files.some(file => file.id === imageId(input)));
  entries(archive);
  const base = 'http://' + host + '/v1/projects/demo-qusad-editor/databases/(default)/documents/';
  for (const path of ['editorImageSources/' + id, 'editorOriginals/' + imageId(input) + '/parts/0']) {
    assert.equal((await fetch(base + path)).status, 403);
  }
});
