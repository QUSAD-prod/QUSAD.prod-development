import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { checkedId, imageId, localOriginals, maxBytes, validateManifest, validateOriginals } from './originals.ts';
import { imageIds } from './pages.ts';
import { locales, validate, validateSchedule } from './model.ts';

export function entries(archive) {
  return inlineEntries(archive, false);
}

function inlineEntries(archive, framed) {
  for (const { id, data } of archive.media ?? []) {
    if (imageId(Buffer.from(data, 'base64')) !== id) throw Error('Invalid image');
  }
  if (archive.originals) validateOriginals(archive.originals, (archive.media ?? []).map(item => item.id));
  return checkedHistory(archive, framed);
}

// Historical page layouts can predate today's templates. Check the stored
// revision structure without rewriting old content or rescheduling anything.
function validatePages(pages) {
  if (!pages || typeof pages !== 'object' || Array.isArray(pages)) throw Error('Invalid pages');
  const pair = field => locales.every(lang => typeof field?.[lang] === 'string');
  for (const [path, revisions] of Object.entries(pages)) {
    if (!/^(?:@[a-z0-9-]+|(?:[a-z0-9-]+\/)+)$/.test(path) || !Array.isArray(revisions) || !revisions.length) {
      throw Error('Invalid page history');
    }
    for (const [i, { version, date, published, scheduled, value }] of revisions.entries()) {
      if (version !== revisions.length - i || typeof published !== 'boolean' || (published && scheduled !== undefined) ||
          !pair(value?.title) || !pair(value.lead) || !pair(value.group) || !Array.isArray(value.rows) || !value.rows.length ||
          value.rows.some(row => !pair(row?.title))) throw Error('Invalid page revision');
      validateSchedule(date);
      if (scheduled !== undefined) validateSchedule(scheduled);
    }
  }
}

function checkedHistory(archive, framed) {
  if (archive.schema !== 1 || !Array.isArray(archive.records)) throw Error('Invalid archive');
  if (archive.pages !== undefined) validatePages(archive.pages);
  // Pre-media snapshots never had a list against which to check references.
  const checkImages = framed || archive.media !== undefined;
  const media = new Set((archive.media ?? []).map(item => item.id));
  function released(item) {
    validate(item, true);
    if (checkImages && locales.some(lang => imageIds(item[lang].markdown).some(id => !media.has(id)))) {
      throw Error('Missing article image');
    }
  }
  const seen = new Set();
  return archive.records.map(({ version, liveVersion, published, revisions, scheduled }) => {
    const draft = revisions.at(-1);
    if (!draft || seen.has(draft.slug) || revisions.length !== version) throw Error('Invalid history');
    seen.add(draft.slug);
    for (const item of revisions) {
      validate(item, false);
      if (item.slug !== draft.slug) throw Error('Invalid slug');
    }
    let live = null;
    if (liveVersion !== null) {
      if (!Number.isSafeInteger(liveVersion) || new Date(published).toISOString() !== published) throw Error('Invalid release');
      released(revisions[liveVersion - 1]);
      live = { ...revisions[liveVersion - 1], published };
    } else if (published !== null) throw Error('Invalid withdrawal');
    if (scheduled !== undefined) {
      validateSchedule(scheduled);
      released(draft);
    }
    return { version, draft, live, ...(scheduled && { scheduled }) };
  });
}

// A single portable file. The authenticated manifest lists all WebP hashes,
// then all unique original hashes. Each following frame contains one raw file.
const magic = Buffer.from('QUSAD-2\n');
const privateFile = { mode: 0o600, flag: 'wx' };

function* frame(key, label, bytes) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(Buffer.from('QUSAD-2/' + label));
  const encrypted = cipher.update(bytes);
  cipher.final();
  const length = Buffer.alloc(4);
  length.writeUInt32BE(encrypted.length + 28);
  yield Buffer.concat([length, nonce, cipher.getAuthTag()]);
  yield encrypted;
}

function decipherFor(data, key, label) {
  if (data.length < 28) throw Error('Incomplete archive');
  const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  if (label) cipher.setAAD(Buffer.from('QUSAD-2/' + label));
  cipher.setAuthTag(data.subarray(12, 28));
  return cipher;
}

function unpack(data, key, label) {
  const cipher = decipherFor(data, key, label);
  const bytes = cipher.update(data.subarray(28));
  cipher.final();
  return bytes;
}

async function* encode(store, key) {
  const archive = await store.archive({ manifestOnly: true });
  // Also accept callers supplying a complete schema 1 archive.
  const ids = files => files.map(({ id }) => ({ id }));
  const manifest = { ...archive };
  if (archive.media) manifest.media = ids(archive.media);
  if (archive.originals) manifest.originals = { ...archive.originals, files: ids(archive.originals.files) };
  yield magic;
  yield* frame(key, 'manifest', JSON.stringify(manifest));
  for (const { id, data } of archive.media ?? []) {
    yield* frame(key, id, data === undefined ? await store.getImage(id) : Buffer.from(data, 'base64'));
  }
  for (const { id, data } of archive.originals?.files ?? []) {
    yield* frame(key, id, data === undefined ? await store.originals.read(id) : Buffer.from(data, 'base64'));
  }
}

// The synchronous API still returns a complete, inline schema 1 archive.
export function decrypt(data, key) {
  let offset = magic.length;
  function next(label) {
    const size = data.readUInt32BE(offset);
    offset += 4;
    const bytes = data.subarray(offset, offset + size);
    offset += size;
    return unpack(bytes, key, label);
  }
  const framed = data.subarray(0, offset).equals(magic);
  const archive = JSON.parse((framed ? next('manifest') : unpack(data, key)).toString());
  if (framed) {
    for (const files of [archive.media, archive.originals?.files]) {
      for (const item of files ?? []) item.data = next(item.id).toString('base64');
    }
    if (offset !== data.length) throw Error('Invalid archive size');
  }
  inlineEntries(archive, framed);
  return archive;
}

// Verify and optionally extract without ever assembling the inline JSON in memory.
async function restore(file, key, destination) {
  const input = await open(file, 'r');
  let offset = 0;
  const { size } = await input.stat();
  async function read(length) {
    if (offset + length > size) throw Error('Incomplete archive');
    const bytes = Buffer.allocUnsafe(length);
    for (let done = 0; done < length;) {
      const { bytesRead } = await input.read(bytes, done, length - done, offset);
      if (!bytesRead) throw Error('Incomplete archive');
      done += bytesRead;
      offset += bytesRead;
    }
    return bytes;
  }
  async function next(label) {
    const length = label ? (await read(4)).readUInt32BE() : size;
    if (length > maxBytes + 28) {
      if (label && label !== 'manifest') throw Error('Invalid image size');
      // A damaged length or magic must not cause a whole library allocation.
      // Authenticate large legacy JSON or metadata in chunks before loading it.
      const start = offset;
      if (start + length > size) throw Error('Incomplete archive');
      const cipher = decipherFor(await read(28), key, label);
      while (offset < start + length) cipher.update(await read(Math.min(start + length - offset, maxBytes)));
      cipher.final();
      offset = start;
    }
    return unpack(await read(length), key, label);
  }
  let output;
  try {
    const framed = (await read(magic.length)).equals(magic);
    if (!framed) offset = 0;
    const archive = JSON.parse((await next(framed ? 'manifest' : undefined)).toString());
    const { media, originals, ...metadata } = archive;
    const posts = checkedHistory(archive, framed);
    const ids = (media ?? []).map(item => checkedId(item.id));
    if (new Set(ids).size !== ids.length) throw Error('Duplicate image');
    if (originals) validateManifest(originals, ids);
    if (destination) {
      await mkdir(destination, { mode: 0o700 });
      output = await open(join(destination, 'history.json'), 'wx', 0o600);
      await mkdir(join(destination, 'media'), { mode: 0o700 });
      await output.writeFile(JSON.stringify(metadata).slice(0, -1));
    }
    const library = destination && localOriginals(destination);
    async function files(items, original) {
      let comma = '';
      for (const { id, data } of items) {
        const bytes = framed ? await next(checkedId(id)) : Buffer.from(data, 'base64');
        if (!bytes.length || bytes.length > maxBytes || imageId(bytes) !== id) throw Error('Invalid image');
        if (!destination) continue;
        if (original) await library.save(bytes);
        else await writeFile(join(destination, 'media', id + '.webp'), bytes, privateFile);
        await output.writeFile(comma + JSON.stringify({ id, data: bytes.toString('base64') }));
        comma = ',';
      }
    }
    if (media) {
      await output?.writeFile(',"media":[');
      await files(media, false);
      await output?.writeFile(']');
    }
    if (originals) {
      await output?.writeFile(',"originals":{"links":' + JSON.stringify(originals.links) + ',"files":[');
      await files(originals.files, true);
      await output?.writeFile(']}');
      if (library) for (const { id, source } of originals.links) await library.link(id, source);
    }
    if (offset !== size) throw Error('Invalid archive size');
    await output?.writeFile('}');
    if (destination) await writeFile(join(destination, 'entries.json'), JSON.stringify(posts), privateFile);
    if (destination && archive.pages) await writeFile(join(destination, 'pages.json'), JSON.stringify(archive.pages), privateFile);
    return metadata;
  } catch (error) {
    if (output) await rm(destination, { recursive: true, force: true });
    throw error;
  } finally {
    await output?.close();
    await input.close();
  }
}

export async function backup(store, directory, keyFile, remote) {
  const key = await readFile(keyFile);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const name = new Date().toISOString().replaceAll(':', '-') + '-' + randomBytes(12).toString('hex') + '.enc';
  const file = join(directory, name);
  const part = file + '.part';
  const output = await open(part, 'wx', 0o600);
  try {
    try { await output.writeFile(encode(store, key)); }
    finally { await output.close(); }
    await restore(part, key);
    await rename(part, file);
  } catch (error) {
    await rm(part, { force: true });
    throw error;
  }
  if (remote) {
    if (!/^[a-zA-Z0-9_][a-zA-Z0-9_-]*:[^\r\n]+$/.test(remote)) throw Error('Invalid rclone destination');
    await promisify(execFile)('rclone', ['copyto', file, remote.replace(/\/$/, '') + '/' + name, '--immutable'], { timeout: 180000 });
  }
  return file;
}

if (import.meta.main) {
  const [, , file, destination] = process.argv;
  const archive = await restore(file, await readFile(process.env.BACKUP_KEY_FILE), destination);
  console.log(archive.created, archive.records.length, 'OK');
}
