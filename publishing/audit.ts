import type { Firestore } from '@google-cloud/firestore';
import { casePath } from './caseSettings.ts';
import { noticeHistoryCutoff, type NoticeDelivery } from './inquiryStore.ts';
import { slugPattern } from './model.ts';
import { copyTemplates } from './siteCopy.ts';
import { catalog } from './studioPages.ts';

const actions = [
  'login', 'logout', 'deleteInquiry', 'publishPage', 'schedulePage', 'upload', 'imageOriginal', 'cropImage', 'savePage', 'save', 'schedule',
  'publish', 'withdraw', 'inquiries', 'saveInquiry', 'saveProposal', 'proposal', 'checkConnection', 'channelSend', 'audit',
] as const;
const channels = ['tg-ru', 'tg-en', 'dev', 'linkedin', 'daily'] as const;
const outcomes = ['sent', 'moderation', 'pending', 'unknown'] as const;
const noticeLimit = 500;
const deliveryLimit = 100;

type Action = typeof actions[number];
type Event = { actor: string; action: Action; status: number; target?: string };
type Delivery = {
  created: string;
  channel: typeof channels[number];
  slug: string;
  version: number;
  status: typeof outcomes[number];
  httpStatus?: number;
};

function validSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 100 && slugPattern.test(value);
}

function targetFor(action: Action, value?: string) {
  if (typeof value !== 'string') return '';
  if (['savePage','publishPage','schedulePage'].includes(action)) {
    return value === casePath || Object.hasOwn(copyTemplates, value) || Object.hasOwn(catalog, value) ? value : '';
  }
  if (action === 'channelSend') return channels.some(channel => channel === value) ? value : '';
  if (action === 'checkConnection') return ['telegram', 'dev', 'linkedin', 'daily'].includes(value) ? value : '';
  if (['save', 'publish', 'schedule', 'withdraw'].includes(action) && validSlug(value)) return value;
  return '';
}

function validDate(value: string) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}

function httpCode(value?: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 100 && value < 600;
}

// Restrict fields on both write and read. In particular, no request body, receipt
// references, provider response text, inquiry ID or connection credentials belong here.
function eventFields({ actor, action, status, target }: Event, created: string) {
  if (typeof actor !== 'string' || actor.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(actor) ||
      !actions.includes(action) || !httpCode(status) || !validDate(created)) return null;
  return { created, actor, action, status, target: targetFor(action, target) };
}

function deliveryFields({ created, channel, slug, version, status, httpStatus }: Delivery): Delivery | null {
  if (!validDate(created) || !channels.includes(channel) || !validSlug(slug) || !Number.isSafeInteger(version) || version < 1) return null;
  return { created, channel, slug, version, status: outcomes.includes(status) ? status : 'unknown',
    ...(httpCode(httpStatus) && { httpStatus }) };
}

function noticeFields({ created, channel, status }: NoticeDelivery): NoticeDelivery | null {
  if (!validDate(created) || (channel !== 'email' && channel !== 'telegram') ||
      (status !== 'sent' && status !== 'retry')) return null;
  return { created, channel, status };
}

export function auditStore(db: Firestore, emailEnabled = false) {
  const log = db.collection('editorAudit');
  async function record(input: Event) {
    const event = eventFields(input, new Date().toISOString());
    if (!event) throw Error('Неверная запись журнала.');
    await log.add(event);
  }

  async function list() {
    const [actions, receipts, attempts, notices] = await Promise.all([
      log.orderBy('created', 'desc').limit(100).select('created', 'actor', 'action', 'status', 'target').get(),
      db.collection('editorDeliveries').orderBy('created', 'desc').limit(deliveryLimit)
        .select('created', 'channel', 'slug', 'version', 'status', 'httpStatus').get(),
      db.collection('inquiryDeliveries').where('created', '>', noticeHistoryCutoff())
        .orderBy('created', 'desc').limit(deliveryLimit).select('created', 'channel', 'status').get(),
      db.collection('inquiryNotices').where('expiresAt', '>', new Date().toISOString())
        .limit(noticeLimit + 1).select('channel').get(),
    ]);
    const pending = { email: 0, telegram: 0, truncated: notices.docs.length > noticeLimit };
    for (const doc of notices.docs.slice(0, noticeLimit)) {
      const channel: unknown = doc.data().channel;
      if (channel === 'email' || channel === 'telegram') pending[channel]++;
    }
    return {
      events: actions.docs.map(doc => {
        const data = doc.data();
        return eventFields(data as Event, data.created);
      }).filter(event => event !== null),
      deliveries: [
        ...receipts.docs.map(doc => deliveryFields(doc.data() as Delivery)),
        ...attempts.docs.map(doc => noticeFields(doc.data() as NoticeDelivery)),
      ].filter(item => item !== null)
        .sort((a, b) => b.created.localeCompare(a.created)).slice(0, deliveryLimit),
      pending, emailEnabled,
    };
  }
  return { record, list };
}

export type AuditSnapshot = Awaited<ReturnType<ReturnType<typeof auditStore>['list']>>;
