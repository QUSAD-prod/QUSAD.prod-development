import { auditStore } from './audit.ts';
import { inquiryStore } from './inquiryStore.ts';
import { isDeepStrictEqual } from 'node:util';
import { cloudPages, type PageRecord, type Revision } from './pageContent.ts';
import { Firestore, type DocumentReference } from '@google-cloud/firestore';
import { checkDraftAccess, locales, validate, validateArticle, validateSchedule, type ArticleAction, type Copy, type Draft, type Entry, type Publication, type ScheduledArticle } from './model.ts';

import { imageId, cloudOriginals } from './media.ts';

interface Head {
  version: number;
  liveVersion: number | null;
  published: string | null;
  scheduled?: string;
}

function head(data: unknown): Head {
  const item = data as Head;
  if (item.scheduled !== undefined) validateSchedule(item.scheduled);
  if (!Number.isSafeInteger(item.version) || item.version < 1 ||
      (item.liveVersion === null ? item.published !== null :
        !Number.isSafeInteger(item.liveVersion) || item.liveVersion < 1 || item.liveVersion > item.version ||
        !item.published || new Date(item.published).toISOString() !== item.published)) {
    throw new Error('Некорректная версия в Firestore.');
  }
  return item;
}

// A language occupies a separate document so long bilingual revisions fit.
// Old revisions stay immutable while the two pointers change atomically.
function fields({ title, summary, markdown, ready, category, author, topic }: Copy): Copy {
  return { title, summary, markdown, ready, ...(category && {category}), ...(author && {author}),
    ...(topic!==undefined && {topic}) };
}

export function firestoreStore({inquiryEmail = false} = {}) {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  if (emulator && !/^(127\.0\.0\.1|localhost):\d+$/.test(emulator)) throw new Error('Ожидается локальный эмулятор.');
  const db = new Firestore({ projectId: emulator ? 'demo-qusad-editor' : 'qusad-prod-web' });
  const articles = db.collection('editorial');

  async function revision(ref: DocumentReference, version: number): Promise<Draft> {
    const ids = locales.map(lang => ref.collection('revisions').doc(version + '-' + lang));
    const [ru, en] = await db.getAll(...ids);
    if (!ru.exists || !en.exists) throw new Error('Отсутствует часть перевода.');
    const draft = { slug: ref.id, ru: fields(ru.data() as Copy), en: fields(en.data() as Copy) };
    validate(draft, false);
    return draft;
  }

  async function release(ref: DocumentReference, meta: Head, draft?: Draft): Promise<Publication | null> {
    if (!meta.liveVersion || !meta.published) return null;
    const pair = draft && meta.version === meta.liveVersion ? draft : await revision(ref, meta.liveVersion);
    validate(pair, true);
    return { ...pair, published: meta.published };
  }

  async function read(): Promise<Entry[]> {
    const snapshot = await articles.get();
    return Promise.all(snapshot.docs.map(async doc => {
      const meta = head(doc.data());
      const draft = await revision(doc.ref, meta.version);
      return { draft, live: await release(doc.ref, meta, draft), version: meta.version,
        ...(meta.scheduled && { scheduled: meta.scheduled }) };
    }));
  }

  async function published(): Promise<Publication[]> {
    const snapshot = await articles.where('liveVersion', '>', 0).get();
    const posts = await Promise.all(snapshot.docs.map(doc => release(doc.ref, head(doc.data()))));
    return posts.filter((post): post is Publication => post !== null)
      .sort((a, b) => b.published.localeCompare(a.published));
  }

  async function commit(draft: Draft, version: number, action: ArticleAction,
    { scheduled, expectedSchedule, draftOnly }: { scheduled?: string; expectedSchedule?: string; draftOnly?: boolean }) {
    validateArticle(draft, action, scheduled);
    if (!Number.isSafeInteger(version) || version < 0) throw new Error('Неверная версия.');
    const ref = articles.doc(draft.slug);
    return db.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      const previous = snapshot.exists ? head(snapshot.data()) : null;
      if (draftOnly) checkDraftAccess(action, previous?.scheduled);
      if ((previous?.version ?? 0) !== version || (expectedSchedule && previous?.scheduled !== expectedSchedule)) return null;
      const next = version + 1;
      for (const lang of locales) {
        tx.create(ref.collection('revisions').doc(next + '-' + lang), fields(draft[lang]));
      }
      const meta: Head = {
        version: next,
        ...(scheduled && { scheduled }),
        liveVersion: action === 'withdraw' ? null : action === 'publish' ? next : previous?.liveVersion ?? null,
        published: action === 'withdraw' ? null : previous?.published ?? (action === 'publish' ? new Date().toISOString() : null),
      };
      tx.set(ref, meta);
      return meta;
    });
  }

  async function scheduledPosts(): Promise<ScheduledArticle[]> {
    const snapshot = await articles.orderBy('scheduled').get();
    return snapshot.docs.flatMap(doc => {
      const { version, scheduled } = head(doc.data());
      return scheduled ? [{ slug: doc.id, version, scheduled }] : [];
    });
  }

  async function publishScheduled(post: ScheduledArticle, now: number) {
    if (!(Date.parse(post.scheduled) <= now)) return false;
    // Revisions are immutable. The transaction checks that this revision is still scheduled.
    const draft = await revision(articles.doc(post.slug), post.version);
    return Boolean(await commit(draft, post.version, 'publish', { expectedSchedule: post.scheduled }));
  }

  async function save(draft: Draft, version: number, action: ArticleAction, scheduled?: string,
    draftOnly = false, committed?: () => void) {
    const saved = await commit(draft, version, action, { scheduled, draftOnly });
    if (!saved) throw new Error('Версия изменилась или адрес занят. Обновите список.');
    // Queue the site update once, outside transaction retries and before any further reads.
    committed?.();
    // Return the version this editor actually saved, even if another tab
    // updated the same slug while the list was being fetched.
    const live = await release(articles.doc(draft.slug), saved, draft);
    const others = (await read()).filter(entry => entry.draft.slug !== draft.slug);
    return [{ draft, version: saved.version, live, ...(saved.scheduled && { scheduled: saved.scheduled }) }, ...others];
  }

  const originals = cloudOriginals(db);
  const images = db.collection('editorImages');
  async function listImages() {
    return (await images.select().get()).docs.map(doc=>doc.id).filter(id=>/^[a-f0-9]{64}$/.test(id));
  }
  async function putImage(bytes: Buffer) {
    const id = imageId(bytes);
    await images.doc(id).set({ bytes });
    return id;
  }
  async function getImage(id: string): Promise<Buffer> {
    if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Неверный адрес изображения.');
    const bytes = (await images.doc(id).get()).get('bytes');
    if (!Buffer.isBuffer(bytes) || imageId(bytes) !== id) throw Error('Изображение не найдено.');
    return bytes;
  }

  async function archive({ manifestOnly = false } = {}) {
    // Capture all pointers first. Revisions never change, even during an export.
    const [snapshot, pageHeads] = await Promise.all([articles.get(), db.collection('studioPages').get()]);
    const records = [];
    for (const doc of snapshot.docs) {
      const meta = head(doc.data());
      const revisions = [];
      for (let i = 1; i <= meta.version; i++) revisions.push(await revision(doc.ref, i));
      records.push({ ...meta, revisions });
    }
    // The editor's history view stops at 50. Save every revision up to the
    // captured draft, in the same newest-first order used by localPages.
    const pages = new Map<string, Revision[]>();
    for (const doc of pageHeads.docs) {
      const path = decodeURIComponent(doc.id);
      const { draft, live } = doc.data() as PageRecord;
      const last = draft.version;
      if (!Number.isSafeInteger(last) || last < 1 || pages.has(path)) throw Error('Некорректная версия страницы.');
      const { docs } = await doc.ref.collection('revisions').where('version', '<=', last).orderBy('version', 'desc').get();
      const items = docs.map(item => item.data() as Revision);
      if (items.length !== last || items.some((item, i) => item.version !== last - i || docs[i].id !== String(item.version)) ||
          !isDeepStrictEqual(items[0], draft) || !isDeepStrictEqual(items.find(item => item.published) ?? null, live)) {
        throw Error('Неполная история страницы.');
      }
      pages.set(path, items);
    }
    const deliveries = (await db.collection('editorDeliveries').get()).docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const metadata = { schema: 1, created: new Date().toISOString(), records, deliveries, pages: Object.fromEntries(pages) };
    if (manifestOnly) {
      const ids = (await images.select().get()).docs.map(doc => doc.id);
      return { ...metadata, media: ids.map(id => ({ id })), originals: await originals.manifest(ids) };
    }
    const media = (await images.get()).docs.map(doc => ({ id: doc.id, data: doc.get('bytes').toString('base64') }));
    return { ...metadata, media, originals: await originals.archive(media.map(item => item.id)) };
  }

  const delivery = (id: string) => db.collection('editorDeliveries').doc(id);
  async function reserve(id: string, slug: string, version: number, details: Record<string, string>) {
    await db.runTransaction(async tx => {
      const doc = await tx.get(articles.doc(slug));
      if (!doc.exists || head(doc.data()).liveVersion !== version) throw Error('Выпуск изменился.');
      if ((await tx.get(delivery(id))).exists) throw Error('Отправка уже зарегистрирована.');
      tx.create(delivery(id), { ...details, slug, version, status: 'pending', created: new Date().toISOString() });
    });
  }
  async function liveRevision(slug: string) {
    const doc = await articles.doc(slug).get();
    if (!doc.exists) throw Error('Статья не найдена.');
    const meta = head(doc.data());
    return { post: await release(doc.ref, meta), version: meta.liveVersion };
  }
  return { audit: auditStore(db, inquiryEmail), originals, inquiries: inquiryStore(db, {emailEnabled: inquiryEmail}),
    pages: cloudPages(db), reserve, liveRevision, delivery, putImage, getImage, listImages, read, published, save,
    scheduledPosts, publishScheduled, archive, close: () => db.terminate() };
}
