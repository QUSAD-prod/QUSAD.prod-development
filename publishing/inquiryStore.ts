import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { DocumentReference, Firestore, Query, Transaction } from '@google-cloud/firestore';
import { editInquiry, invalidInput, parseInquiry, requestConflict } from './inquiries.ts';

const channels = ['email', 'telegram'] as const;
type Channel = typeof channels[number];
export type NoticeDelivery = { created: string; channel: Channel; status: 'sent' | 'retry' };
export function noticeHistoryCutoff(now = Date.now()) {
  return new Date(now - 30 * 86_400_000).toISOString();
}

type Deliver = (channel: Channel, id: string) => Promise<void>;
type RecordData = ReturnType<typeof parseInquiry>;
type Notice = {
  id: string;
  channel: Channel;
  emailOptIn?: true;
  attempts: number;
  nextAttempt: number;
  expiresAt: string;
};

function validId(id: unknown): id is string {
  return typeof id === 'string' && /^Q-[a-f0-9]{24}$/.test(id);
}

function sameRequest(a: RecordData, b: RecordData) {
  return a.requestId === b.requestId && a.terms === b.terms && a.lang === b.lang && a.origin === b.origin &&
    a.currency === b.currency && a.subject === b.subject && isDeepStrictEqual(a.details, b.details);
}

export function inquiryStore(db: Firestore, {emailEnabled = false} = {}) {
  const items = db.collection('inquiries');
  const notices = db.collection('inquiryNotices');
  const deliveries = db.collection('inquiryDeliveries');
  const notice = (id: string, channel: Channel) => notices.doc(id + '-' + channel);
  const active = () => items.where('expiresAt', '>', new Date().toISOString());

  function removeInquiry(tx: Transaction, ref: DocumentReference) {
    tx.delete(ref);
    for (const channel of channels) tx.delete(notice(ref.id, channel));
  }

  async function submit(input: unknown) {
    // One document per request key. A replay never resets the retention period,
    // overwrites an editor's work or creates a second set of notices.
    const item = parseInquiry(input);
    const {id, expiresAt} = item;
    const ref = items.doc(id);
    await db.runTransaction(async tx => {
      const existing = (await tx.get(ref)).data() as RecordData | undefined;
      if (existing) {
        if (existing.expiresAt <= item.created || !sameRequest(existing, item)) throw requestConflict();
        return;
      }
      tx.create(ref, item);
      for (const channel of channels) {
        if (channel === 'email' && !emailEnabled) continue;
        tx.create(notice(id, channel), {id, channel, attempts: 0, nextAttempt: Date.now(), expiresAt,
          ...(channel === 'email' && {emailOptIn: true})});
      }
    });
    return {id};
  }

  async function get(id: unknown) {
    if (!validId(id)) return undefined;
    const item = (await items.doc(id).get()).data() as RecordData | undefined;
    return item && item.expiresAt > new Date().toISOString() ? item : undefined;
  }

  async function summary() {
    const snapshot = await active().select('status', 'reminder').get();
    return snapshot.docs.map(doc => doc.data() as Pick<RecordData, 'status' | 'reminder'>);
  }

  async function admin(input: Record<string, unknown>) {
    if (input.action === 'inquiries') {
      const snapshot = await active().get();
      return snapshot.docs.map(doc => doc.data() as RecordData).sort((a, b) => b.created.localeCompare(a.created));
    }
    if (!validId(input.id) || (input.action !== 'saveInquiry' && input.action !== 'saveProposal' &&
        input.action !== 'deleteInquiry')) throw invalidInput();
    const ref = items.doc(input.id);
    return db.runTransaction(async tx => {
      const item = (await tx.get(ref)).data() as RecordData | undefined;
      const now = new Date().toISOString();
      if (!item || item.expiresAt <= now) throw invalidInput('Заявка не найдена.');
      if (input.action === 'deleteInquiry') {
        if (item.version !== input.version) throw requestConflict('Заявка изменилась. Обновите список.');
        removeInquiry(tx, ref);
        return {id: ref.id};
      }
      const updated = editInquiry(item, input, now);
      // Allow room for field names and Firestore metadata below the 1 MiB document limit.
      if (Buffer.byteLength(JSON.stringify(updated)) > 960 * 1024) {
        throw invalidInput('Превышен допустимый объём заявки. Сократите новую запись. Сохранённые версии не изменились.');
      }
      tx.set(ref, updated);
      return updated;
    });
  }

  async function purge(query: Query, batchSize: number,
    remove: (tx: Transaction, ref: DocumentReference) => void = (tx, ref) => tx.delete(ref)) {
    const selected = query.select().limit(batchSize);
    let total = 0;
    for (;;) {
      const count = await db.runTransaction(async tx => {
        const batch = await tx.get(selected);
        for (const doc of batch.docs) remove(tx, doc.ref);
        return batch.size;
      });
      total += count;
      if (count < batchSize) return total;
    }
  }

  async function send(ref: DocumentReference, deliver: Deliver) {
    // A crashed worker's lease becomes due again after one minute. Provider
    // calls stay outside retried transactions and receive only the receipt ID.
    const lease = randomUUID();
    const job = await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data() as Notice | undefined;
      if (!current || current.nextAttempt > Date.now()) return;
      // Pre-opt-in jobs must never be mailed, even on a first start with email enabled.
      if (!channels.includes(current.channel) || !validId(current.id) ||
          (current.channel === 'email' && (!emailEnabled || current.emailOptIn !== true))) {
        tx.delete(ref);
        return;
      }
      // A record may have been removed independently of the queue. Check it
      // under the same lease transaction, without reading any contact details.
      const [parent] = await tx.getAll(items.doc(current.id), {fieldMask: ['expiresAt']});
      const now = Date.now();
      if (parent.get('expiresAt') !== current.expiresAt || !(Date.parse(current.expiresAt) > now)) {
        tx.delete(ref);
        return;
      }
      tx.update(ref, {lease, nextAttempt: now + 60_000, attempts: current.attempts + 1});
      return current;
    });
    if (!job) return;
    let sent = true;
    try {
      await deliver(job.channel, job.id);
    } catch {
      sent = false;
    }
    await db.runTransaction(async tx => {
      if ((await tx.get(ref)).get('lease') !== lease) return;
      // Random document IDs keep attempts independent of inquiry and queue IDs.
      const result: NoticeDelivery = {created: new Date().toISOString(), channel: job.channel, status: sent ? 'sent' : 'retry'};
      tx.create(deliveries.doc(), result);
      if (sent) tx.delete(ref);
      else {
        const delay = 60_000 * Math.min(60, 2 ** job.attempts);
        tx.update(ref, {nextAttempt: Date.now() + delay, lease: null});
      }
    });
    return sent ? 'sent' : 'failed';
  }

  async function process(deliver?: Deliver) {
    const now = Date.now();
    const cutoff = new Date(now).toISOString();
    // Large proposals count towards the transaction limit even on deletion.
    const purged = await purge(items.where('expiresAt', '<=', cutoff), 5, removeInquiry);
    // Cancel all email retries, including future jobs, before limiting the due
    // queue. Re-enabling email only affects newly submitted inquiries.
    if (!emailEnabled) await purge(notices.where('channel', '==', 'email'), 100);
    await purge(notices.where('expiresAt', '<=', cutoff), 100);
    await purge(deliveries.where('created', '<=', noticeHistoryCutoff(now)), 100);
    const result = {purged, sent: 0, failed: 0};
    if (!deliver) return result;
    const due = await notices.where('nextAttempt', '<=', Date.now()).select().limit(10).get();
    const outcomes = await Promise.all(due.docs.map(doc => send(doc.ref, deliver)));
    for (const outcome of outcomes) if (outcome) result[outcome]++;
    return result;
  }

  return {submit, admin, get, summary, process};
}
