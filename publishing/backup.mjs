import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { imageId } from './media.ts';
import { validate } from './model.ts';

export function entries(archive) {
  if (archive.schema !== 1 || !Array.isArray(archive.records)) throw Error('Invalid archive');
  for (const { id, data } of archive.media ?? []) {
    if (imageId(Buffer.from(data, 'base64')) !== id) throw Error('Invalid image');
  }
  const seen = new Set();
  return archive.records.map(({ version, liveVersion, published, revisions }) => {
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
      validate(revisions[liveVersion - 1], true);
      live = { ...revisions[liveVersion - 1], published };
    } else if (published !== null) throw Error('Invalid withdrawal');
    return { version, draft, live };
  });
}

export function decrypt(data, key) {
  const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  const archive = JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString());
  entries(archive);
  return archive;
}

export async function backup(store, directory, keyFile, remote) {
  const key = await readFile(keyFile);
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const payload = JSON.stringify(await store.archive());
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const name = new Date().toISOString().replaceAll(':', '-') + '-' + nonce.toString('hex') + '.enc';
  const file = join(directory, name);
  await writeFile(file + '.part', Buffer.concat([nonce, cipher.getAuthTag(), encrypted]), { mode: 0o600, flag: 'wx' });
  decrypt(await readFile(file + '.part'), key);
  await rename(file + '.part', file);
  if (remote) {
    if (!/^[a-zA-Z0-9_][a-zA-Z0-9_-]*:[^\r\n]+$/.test(remote)) throw Error('Invalid rclone destination');
    await promisify(execFile)('rclone', ['copyto', file, remote.replace(/\/$/, '') + '/' + name, '--immutable'], { timeout: 180000 });
  }
  return file;
}

if (import.meta.main) {
  const [, , file, destination] = process.argv;
  const archive = decrypt(await readFile(file), await readFile(process.env.BACKUP_KEY_FILE));
  if (destination) {
    await mkdir(destination, { mode: 0o700 });
    await mkdir(join(destination, 'media'), { mode: 0o700 });
    for (const { id, data } of archive.media ?? []) {
      await writeFile(join(destination, 'media', id + '.webp'), Buffer.from(data, 'base64'), { flag: 'wx', mode: 0o600 });
    }
    for (const [name, data] of [['history', archive], ['entries', entries(archive)]]) {
      await writeFile(join(destination, name + '.json'), JSON.stringify(data), { flag: 'wx', mode: 0o600 });
    }
  }
  console.log(archive.created, archive.records.length, 'OK');
}
