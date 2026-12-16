import { cloudPages } from './pageContent.ts';
import { Firestore, type DocumentReference } from '@google-cloud/firestore';
import { locales, validate, type Copy, type Draft, type Entry, type Publication } from './model.ts';

import { imageId } from './media.ts';

interface Head {
  version: number;
  liveVersion: number | null;
  published: string | null;
}

function head(data: unknown): Head {
  const item = data as Head;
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

export function firestoreStore() {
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
      return { draft, live: await release(doc.ref, meta, draft), version: meta.version };
    }));
  }

  async function published(): Promise<Publication[]> {
    const snapshot = await articles.where('liveVersion', '>', 0).get();
    const posts = await Promise.all(snapshot.docs.map(doc => release(doc.ref, head(doc.data()))));
    return posts.filter((post): post is Publication => post !== null)
      .sort((a, b) => b.published.localeCompare(a.published));
  }

  async function save(draft: Draft, version: number, action: 'save' | 'publish' | 'withdraw') {
    validate(draft, action === 'publish');
    if (!Number.isSafeInteger(version) || version < 0) throw new Error('Неверная версия.');
    const ref = articles.doc(draft.slug);
    const saved = await db.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      const previous = snapshot.exists ? head(snapshot.data()) : null;
      if ((previous?.version ?? 0) !== version) throw new Error('Версия изменилась или адрес занят. Обновите список.');
      const next = version + 1;
      for (const lang of locales) {
        tx.create(ref.collection('revisions').doc(next + '-' + lang), fields(draft[lang]));
      }
      const meta: Head = {
        version: next,
        liveVersion: action === 'withdraw' ? null : action === 'publish' ? next : previous?.liveVersion ?? null,
        published: action === 'withdraw' ? null : previous?.published ?? (action === 'publish' ? new Date().toISOString() : null),
      };
      tx.set(ref, meta);
      return meta;
    });
    // Return the version this editor actually saved, even if another tab
    // updated the same slug while the list was being fetched.
    const live = await release(ref, saved, draft);
    const others = (await read()).filter(entry => entry.draft.slug !== draft.slug);
    return [{ draft, version: saved.version, live }, ...others];
  }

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

  async function archive() {
    // Capture all pointers first. Revisions never change, even during an export.
    const snapshot = await articles.get();
    const records = [];
    for (const doc of snapshot.docs) {
      const meta = head(doc.data());
      const revisions = [];
      for (let i = 1; i <= meta.version; i++) revisions.push(await revision(doc.ref, i));
      records.push({ ...meta, revisions });
    }
    const media = (await images.get()).docs.map(doc => ({ id: doc.id, data: doc.get('bytes').toString('base64') }));
    const deliveries = (await db.collection('editorDeliveries').get()).docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return { schema: 1, created: new Date().toISOString(), records, media, deliveries };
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
  return { pages: cloudPages(db), reserve, liveRevision, delivery, putImage, getImage, listImages, read, published, save, archive, close: () => db.terminate() };
}
