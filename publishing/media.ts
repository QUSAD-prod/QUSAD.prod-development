import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const imageId = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

export async function encodeImage(input: Buffer) {
  try {
    if (!input?.length || input.length > 10 * 1024 * 1024) throw Error();
    const source = sharp(input, { limitInputPixels: 32000000, failOn: 'warning' });
    const meta = await source.metadata();
    if (!['png', 'jpeg', 'webp'].includes(meta.format) || (meta.pages ?? 1) !== 1) throw Error();
    for (const width of [2048, 1440, 960]) {
      const bytes = await source.clone().rotate().resize(width, width, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 }).toBuffer();
      if (bytes.length <= 900000) return bytes;
    }
  } catch { /* Do not return decoder details. */ }
  throw Error('Нужен статичный JPEG, PNG или WebP до 10 МБ и 32 Мп.');
}
