import sharp from 'sharp';
import { cropWithin, type Crop, type ImageInfo } from '../src/domain/imageCrop.ts';
import { checkedId, imageId, maxBytes, type Originals } from './originals.ts';

export { imageId, localOriginals, cloudOriginals } from './originals.ts';

type MediaStore = {
  originals: Originals;
  putImage: (bytes: Buffer) => string | Promise<string>;
  getImage: (id: string) => Buffer | Promise<Buffer>;
};

const invalid = 'Нужен статичный JPEG, PNG или WebP до 10 МБ и 32 Мп.';

async function open(input: Buffer) {
  try {
    if (!Buffer.isBuffer(input) || !input.length || input.length > maxBytes) throw Error();
    const source = sharp(input, { limitInputPixels: 32000000, failOn: 'warning' });
    const meta = await source.metadata();
    if (!['png', 'jpeg', 'webp'].includes(meta.format) || (meta.pages ?? 1) !== 1) throw Error();
    return { source: source.autoOrient(), size: meta.autoOrient, format: meta.format };
  } catch { throw Error(invalid); }
}

async function render(source: ReturnType<typeof sharp>) {
  try {
    for (const width of [2048, 1440, 960]) {
      const bytes = await source.clone().resize(width, width, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 }).toBuffer();
      if (bytes.length <= 900000) return bytes;
    }
  } catch { /* Do not return decoder details. */ }
  throw Error(invalid);
}

export async function encodeImage(input: Buffer) {
  return render((await open(input)).source);
}

export async function uploadImage(store: MediaStore, input: Buffer) {
  const { source, size } = await open(input);
  const bytes = await render(source);
  const original = imageId(input);
  const preview = await store.putImage(bytes);
  await store.originals.link(preview, { preview, original, ...size, crop: { left: 0, top: 0, ...size } }, input);
  return preview;
}

type Request = { action: 'imageInfo' | 'imageOriginal' | 'cropImage'; id: string; crop: Crop };

export async function mediaAction(store: MediaStore, { action, id, crop }: Request) {
  const item = await store.originals.source(checkedId(id));
  // Legacy files have no source link. Keep edits tied to the oldest available WebP.
  const preview = item?.preview ?? id;
  const original = item?.original ?? null;
  if (action === 'imageOriginal') {
    if (!original) throw Error('У этого снимка сохранилась только веб-версия.');
    const data = await store.originals.read(original);
    return { format: (await open(data)).format, data: data.toString('base64') };
  }
  if (action === 'imageInfo') {
    const { width, height } = item ?? (await open(await store.getImage(id))).size;
    return { preview, original: !!original, width, height,
      crop: item?.crop ?? { left: 0, top: 0, width, height } } satisfies ImageInfo;
  }
  if (action !== 'cropImage') throw Error('Неизвестная команда.');
  const data = original ? await store.originals.read(original) : await store.getImage(preview);
  const { source, size } = await open(data);
  const area = cropWithin(crop, size);
  if (area.width === size.width && area.height === size.height) return preview;
  const result = await store.putImage(await render(source.extract(area)));
  await store.originals.link(result, { preview, original, ...size, crop: area });
  return result;
}
