import { imageId, localOriginals } from './media.ts';
import { readdirSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkDraftAccess, validate, validateArticle, validateSchedule, type ArticleAction, type Draft, type Entry, type Publication, type ScheduledArticle } from './model.ts';

import { localPages } from './pageContent.ts';

export function collection(directory: string) {
  const file = join(directory, 'entries.json');
  function read(): Entry[] {
    if (!existsSync(file)) return [];
    const items: Entry[] = JSON.parse(readFileSync(file, 'utf8'));
    const seen = new Set<string>();
    for (const { draft, live, version, scheduled } of items) {
      if (scheduled !== undefined) validateSchedule(scheduled);
      validate(draft, scheduled !== undefined);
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
  function save(draft: Draft, version: number, action: ArticleAction, scheduled?: string, draftOnly = false, committed?: () => void) {
    validateArticle(draft, action, scheduled);
    const entries = read();
    const previous = entries.find(entry => entry.draft.slug === draft.slug);
    if (draftOnly) checkDraftAccess(action, previous?.scheduled);
    if ((previous?.version ?? 0) !== version) throw new Error('Версия изменилась или адрес занят. Обновите список.');
    const live = action === 'withdraw' ? null : action === 'publish'
      ? { ...draft, published: previous?.live?.published ?? new Date().toISOString() }
      : previous?.live ?? null;
    const updated = { draft, live, version: version + 1, ...(scheduled && { scheduled }) };
    const next = [updated, ...entries.filter(entry => entry !== previous)];
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    writeFileSync(file + '.tmp', JSON.stringify(next, null, 2), { mode: 0o600 });
    renameSync(file + '.tmp', file);
    committed?.();
    return next;
  }
  function scheduledPosts(): ScheduledArticle[] {
    return read().flatMap(({ draft, version, scheduled }) => scheduled ? [{ slug: draft.slug, version, scheduled }] : []);
  }
  function publishScheduled(post: ScheduledArticle, now: number) {
    const item = read().find(entry => entry.draft.slug === post.slug);
    if (!item?.scheduled || item.version !== post.version || item.scheduled !== post.scheduled || Date.parse(item.scheduled) > now) return false;
    save(item.draft, item.version, 'publish');
    return true;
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
  return { originals: localOriginals(directory), pages: localPages(directory), read, published, save, scheduledPosts, publishScheduled, getImage, putImage, listImages };
}
