import { imageId } from './media.ts';
import { readdirSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validate, type Draft, type Entry, type Publication } from './model.ts';

import { localPages } from './pageContent.ts';

export function collection(directory: string) {
  const file = join(directory, 'entries.json');
  function read(): Entry[] {
    if (!existsSync(file)) return [];
    const items: Entry[] = JSON.parse(readFileSync(file, 'utf8'));
    const seen = new Set<string>();
    for (const { draft, live, version } of items) {
      validate(draft, false);
      if (seen.has(draft.slug) || !Number.isSafeInteger(version) || version < 1) throw new Error('Некорректная версия архива.');
      seen.add(draft.slug);
      if (live) {
        validate(live, true);
        if (live.slug !== draft.slug || new Date(live.published).toISOString() !== live.published) {
          throw new Error('Некорректная публикация в архиве.');
        }
      }
    }
    return items;
  }
  function published(): Publication[] {
    return read().flatMap(item => item.live ? [item.live] : [])
      .sort((a, b) => b.published.localeCompare(a.published));
  }
  function save(draft: Draft, version: number, action: 'save' | 'publish' | 'withdraw') {
    validate(draft, action === 'publish');
    const entries = read();
    const previous = entries.find(entry => entry.draft.slug === draft.slug);
    if ((previous?.version ?? 0) !== version) throw new Error('Версия изменилась или адрес занят. Обновите список.');
    const live = action === 'withdraw' ? null : action === 'publish'
      ? { ...draft, published: previous?.live?.published ?? new Date().toISOString() }
      : previous?.live ?? null;
    const updated = { draft, live, version: version + 1 };
    const next = [updated, ...entries.filter(entry => entry !== previous)];
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    writeFileSync(file + '.tmp', JSON.stringify(next, null, 2), { mode: 0o600 });
    renameSync(file + '.tmp', file);
    return next;
  }
  const media=join(directory,'media');
  function listImages() {
    return existsSync(media)?readdirSync(media).filter(name=>/^[a-f0-9]{64}\.webp$/.test(name)).map(name=>name.slice(0,64)):[];
  }
  function putImage(bytes:Buffer) {
    mkdirSync(media,{recursive:true,mode:0o700});
    const id=imageId(bytes);
    const path=join(media,id+'.webp');
    if(!existsSync(path)) {
      writeFileSync(path+'.tmp',bytes,{mode:0o600});
      renameSync(path+'.tmp',path);
    }
    return id;
  }
  function getImage(id:string) {
    if(!/^[a-f0-9]{64}$/.test(id)) throw Error('Неверный адрес изображения.');
    const path=join(media,id+'.webp');
    if(!existsSync(path)) throw Error('Изображение не найдено.');
    const bytes=readFileSync(path);
    if(imageId(bytes)!==id) throw Error('Изображение повреждено.');
    return bytes;
  }
  return { pages: localPages(directory), read, published, save, getImage, putImage, listImages };
}
