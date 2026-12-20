import { createHash, randomUUID } from 'node:crypto';
import { link, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Firestore } from '@google-cloud/firestore';
import { cropWithin, type Crop, type ImageSize } from '../src/domain/imageCrop.ts';

export const maxBytes = 10 * 1024 * 1024;
export const imageId = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

export function checkedId(id: string) {
  if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) throw Error('Неверный адрес изображения.');
  return id;
}

type Source = ImageSize & { original: string | null; preview: string; crop: Crop };
type Storage = {
  save: (id: string, data: Buffer) => Promise<void>;
  read: (id: string) => Promise<Buffer>;
  link: (id: string, source: Source) => Promise<boolean>;
  source: (id: string) => Promise<Source | undefined>;
};
type Manifest<T = { id: string }> = {
  files: T[];
  links: { id: string; source: Source }[];
};

function checkedSource({ width, height, original, preview, crop }: Source): Source {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 1 || height < 1 || width * height > 32000000) throw Error('Неверный размер оригинала.');
  return { width, height, preview: checkedId(preview), original: original === null ? null : checkedId(original),
    crop: cropWithin(crop, { width, height }) };
}

function checkedBytes(id: string, data: Buffer) {
  if (!Buffer.isBuffer(data) || !data.length || data.length > maxBytes || imageId(data) !== id) {
    throw Error('Оригинал повреждён или недоступен.');
  }
  return data;
}

function originals(storage: Storage) {
  async function read(id: string) {
    return checkedBytes(id, await storage.read(checkedId(id)));
  }
  async function source(id: string) {
    const item = await storage.source(checkedId(id));
    return item && checkedSource(item);
  }
  async function manifest(media: string[]): Promise<Manifest> {
    const links: Manifest['links'] = [];
    const ids = new Set<string>();
    for (const id of media) {
      const item = await source(id);
      if (item) {
        links.push({ id, source: item });
        if (item.original) ids.add(item.original);
      }
    }
    return { links, files: Array.from(ids, id => ({ id })) };
  }
  async function archive(media: string[]) {
    const { links, files: ids } = await manifest(media);
    const files = [];
    for (const { id } of ids) files.push({ id, data: (await read(id)).toString('base64') });
    return { links, files };
  }
  return {
    read, source, manifest, archive,
    async save(data: Buffer) {
      const id = imageId(data);
      await storage.save(id, checkedBytes(id, data));
      return id;
    },
    async link(id: string, item: Source, data?: Buffer) {
      const next = checkedSource(item);
      // Avoid storing a second original if a different file produced this WebP.
      const existing = await source(id);
      if (!existing) {
        if (data && next.original) await storage.save(next.original, checkedBytes(next.original, data));
        if (await storage.link(id, next)) return;
      }
      // A concurrent upload can win between the lookup and the exclusive create.
      if (JSON.stringify(existing ?? await source(id)) !== JSON.stringify(next)) {
        throw Error('Этот кадр уже связан с другим оригиналом или областью. Выберите фото из медиатеки или измените границы кадра.');
      }
    },
  };
}
export type Originals = ReturnType<typeof originals>;

export function localOriginals(directory: string): Originals {
  // Outside the media directory. Only the latter can be used by the public build.
  const root = join(directory, 'originals');
  async function put(name: string, data: Buffer | string) {
    await mkdir(root, { recursive: true, mode: 0o700 });
    const file = join(root, name);
    const temp = file + '.' + randomUUID();
    await writeFile(temp, data, { mode: 0o600, flag: 'wx' });
    // A hard link publishes the complete file exclusively, without a partial JSON read.
    try {
      await link(temp, file);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
      throw error;
    } finally { await unlink(temp); }
  }
  return originals({
    async save(id, data) { await put(id, data); },
    read: id => readFile(join(root, id)),
    link: (id, item) => put(id + '.json', JSON.stringify(item)),
    async source(id) {
      try { return JSON.parse(await readFile(join(root, id + '.json'), 'utf8')); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
        throw error;
      }
    },
  });
}

export function cloudOriginals(db: Firestore): Originals {
  const links = db.collection('editorImageSources');
  const files = db.collection('editorOriginals');
  // Firestore limits each document to 1 MiB and each commit to 10 MiB.
  // Parts are immutable by content hash. Commit the manifest only after all parts exist.
  const size = 850000;
  return originals({
    async save(id, data) {
      const file = files.doc(id);
      if ((await file.get()).get('bytes') === data.length) return;
      const parts = file.collection('parts');
      const writes = [];
      for (let i = 0; i * size < data.length; i++) {
        writes.push(parts.doc(String(i)).set({ data: data.subarray(i * size, (i + 1) * size) }));
      }
      await Promise.all(writes);
      await file.set({ bytes: data.length });
    },
    async read(id) {
      const file = files.doc(id);
      const bytes = (await file.get()).get('bytes');
      if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > maxBytes) throw Error('Оригинал не найден.');
      const parts = file.collection('parts');
      const refs = Array.from({ length: Math.ceil(bytes / size) }, (_, i) => parts.doc(String(i)));
      const chunks = (await db.getAll(...refs)).map(doc => doc.get('data'));
      if (chunks.some((chunk, i) => !Buffer.isBuffer(chunk) || chunk.length !== Math.min(size, bytes - i * size))) {
        throw Error('Оригинал повреждён или недоступен.');
      }
      return Buffer.concat(chunks);
    },
    async link(id, item) {
      try {
        await links.doc(id).create(item);
        return true;
      } catch (error) {
        if ((error as { code?: number }).code === 6) return false; // gRPC ALREADY_EXISTS
        throw error;
      }
    },
    async source(id) { return (await links.doc(id).get()).data() as Source | undefined; },
  });
}

export function validateOriginals(archive: Manifest<{ id: string; data: string }>, media: string[]) {
  for (const { id, data } of archive.files) checkedBytes(id, Buffer.from(data, 'base64'));
  validateManifest(archive, media);
}

export function validateManifest(archive: Manifest, media: string[]) {
  const photos = new Set(media);
  const originals = new Set(archive.files.map(({ id }) => checkedId(id)));
  const linked = new Set<string>();
  for (const { id, source } of archive.links) {
    const item = checkedSource(source);
    if (linked.has(id) || !photos.has(id) || !photos.has(item.preview) || (item.original && !originals.has(item.original))) {
      throw Error('Неполная копия медиатеки.');
    }
    linked.add(id);
  }
}
