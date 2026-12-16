export type Attachment = { file: File; alt: string; path?: string; error?: string; id: number };

export function insertImages(source: string, position: number, images: { alt: string; path: string }[]) {
  const block = images.map(({ alt, path }) => {
    if (!/^\/media\/[a-f0-9]{64}\.webp$/.test(path)) throw Error('Неверный адрес изображения.');
    const description = alt.replace(/[\r\n]+/g, ' ').trim().replace(/[\\[\]*_`!<>&~]/g, '\\$&');
    return '![' + description + '](' + path + ')';
  }).join('\n\n');
  const before = source.slice(0, position);
  const after = source.slice(position);
  const gap = (text: string) => !text || text.endsWith('\n\n') ? '' : text.endsWith('\n') ? '\n' : '\n\n';
  const prefix = before + gap(before) + block;
  const suffix = !after || after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const markdown = prefix + suffix + after;
  if (markdown.length > 160000) throw Error('Недостаточно места в тексте. Сократите текст или вставьте меньше фото.');
  return { markdown, cursor: prefix.length + suffix.length };
}

export async function uploadImage(file: File): Promise<string> {
  const response = await fetch('/admin/upload', {
    method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file,
  });
  const result = await response.json();
  if (!response.ok) throw Error(result);
  return result;
}
