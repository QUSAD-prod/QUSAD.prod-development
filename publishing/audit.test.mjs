import assert from 'node:assert/strict';
import test from 'node:test';
import { auditStore } from './audit.ts';

const actor = 'editor@example.org';
const created = '2026-10-15T12:00:00.000Z';

function fixture(emailEnabled) {
  const rows = { editorAudit: [], editorDeliveries: [], inquiryNotices: [], inquiryDeliveries: [] };
  const db = {
    collection(name) {
      const items = rows[name];
      return {
        async add(value) { items.push(value); },
        orderBy(field, direction) {
          assert.equal(direction, 'desc');
          this.sorted = field;
          return this;
        },
        where(field, op, value) {
          assert.equal(op, '>');
          this.match = item => item[field] > value;
          return this;
        },
        select(...fields) {
          if (name === 'inquiryDeliveries') assert.deepEqual(fields, ['created', 'channel', 'status']);
          assert.ok(!fields.some(field => ['id', 'text', 'contact', 'account', 'reference', 'lease'].includes(field)));
          return this;
        },
        limit(n) { this.size = n; return this; },
        async get() {
          assert.ok(this.size > 0);
          const values = items.filter(this.match ?? (() => true));
          if (this.sorted) values.sort((a, b) => b[this.sorted].localeCompare(a[this.sorted]));
          // Return extra fields even if the projection would normally omit them.
          return { docs: values.slice(0, this.size).map(item => ({ data: () => item })) };
        },
      };
    },
  };
  return { ...rows, store: auditStore(db, emailEnabled) };
}

test('journal distinguishes disabled mail from an empty queue', async () => {
  const disabled = await fixture().store.list();
  const enabled = await fixture(true).store.list();
  assert.equal(disabled.emailEnabled, false);
  assert.equal(enabled.emailEnabled, true);
  assert.equal(enabled.pending.email, 0);
});

test('audit appends verified actor and safe targets, never request bodies or inquiry identifiers', async () => {
  const { store, editorAudit } = fixture();
  const input = { actor, status: 200, created, payload: { contact: 'private' }, token: 'private' };
  for (const [action, target] of [
    ['save', 'article-name'], ['savePage', '@home'], ['savePage', 'studio/'],
    ['checkConnection', 'telegram'], ['channelSend', 'tg-en'], ['saveInquiry', 'private'],
    ['saveProposal', 'Q-0123456789abcdef01234567'], ['savePage', 'private/'],
    ['channelSend', 'private'], ['publish', 'bad?token=private'],
  ]) await store.record({ ...input, action, target });
  assert.deepEqual(editorAudit.map(row => row.target), ['article-name', '@home', 'studio/', 'telegram', 'tg-en', '', '', '', '', '']);
  const [entry] = editorAudit;
  assert.notEqual(entry.created, created);
  assert.equal(new Date(entry.created).toISOString(), entry.created);
  assert.deepEqual(entry, { actor, status: 200, created: entry.created, action: 'save', target: 'article-name' });
  assert.doesNotMatch(JSON.stringify(editorAudit), /private|Q-012345/);
});

test('journal returns only safe receipt metadata and aggregate unexpired queue counts', async () => {
  const { store, editorDeliveries, inquiryNotices, editorAudit } = fixture();
  const receipt = { created, channel: 'tg-ru', status: 'sent', slug: 'blog', version: 2, httpStatus: 200 };
  editorDeliveries.push({ ...receipt, account: 'private', reference: 'private', text: 'private', digest: 'private' });
  editorAudit.push({ created, actor, action: 'inquiries', status: 403, target: 'private', request: 'private' });
  const notice = { channel: 'email', id: 'private', expiresAt: '2999-01-01T00:00:00.000Z' };
  inquiryNotices.push(notice, { ...notice, channel: 'telegram' }, { ...notice, expiresAt: '2000-01-01T00:00:00.000Z' });
  const result = await store.list();
  assert.deepEqual(result.events, [{ created, actor, action: 'inquiries', status: 403, target: '' }]);
  assert.deepEqual(result.deliveries, [receipt]);
  assert.deepEqual(result.pending, { email: 1, telegram: 1, truncated: false });
  assert.doesNotMatch(JSON.stringify(result), /private/);
});

test('malformed records cannot leak provider values or forged event names', async () => {
  const { store, editorDeliveries, editorAudit } = fixture();
  await assert.rejects(store.record({ actor, action: 'private', status: 200 }));
  assert.equal(editorAudit.length, 0);
  editorAudit.push({ created, actor, status: 200, action: 'private' });
  const delivery = { created, channel: 'daily', slug: 'news', version: 1 };
  editorDeliveries.push(
    { ...delivery, channel: 'private' }, { ...delivery, slug: 'private@invalid' },
    { ...delivery, status: 'private', httpStatus: 'private' },
    { ...delivery, status: 'moderation' }, { ...delivery, status: 'pending' },
  );
  const result = await store.list();
  assert.deepEqual(result.events, []);
  assert.deepEqual(result.deliveries.map(item => item.status), ['unknown', 'moderation', 'pending']);
  assert.doesNotMatch(JSON.stringify(result), /private/);
});

test('journal bounds reads and lists most recent activity first', async () => {
  const { store, editorDeliveries, editorAudit, inquiryNotices } = fixture();
  for (let i = 1; i <= 501; i++) {
    const date = new Date(Date.parse(created) + i * 1000).toISOString();
    editorAudit.push({ actor, action: 'upload', status: 200, created: date });
    editorDeliveries.push({ created: date, channel: 'dev', slug: 'slug', version: i, status: 'unknown' });
    inquiryNotices.push({ channel: 'telegram', expiresAt: '2999-01-01T00:00:00.000Z' });
  }
  const result = await store.list();
  assert.equal(result.events.length, 100);
  assert.equal(result.deliveries.length, 100);
  assert.equal(result.events[0].created, editorAudit.at(-1).created);
  assert.equal(result.deliveries[0].version, 501);
  assert.deepEqual(result.pending, { email: 0, telegram: 500, truncated: true });
});

test('journal combines private notice attempts with publication receipts and removes unrelated fields', async () => {
  const { store, editorDeliveries, inquiryDeliveries } = fixture();
  const now = Date.now();
  const email = { created: new Date(now).toISOString(), channel: 'email', status: 'sent' };
  const telegram = { created: new Date(now - 2000).toISOString(), channel: 'telegram', status: 'retry' };
  const article = { created: new Date(now - 1000).toISOString(), channel: 'tg-ru', slug: 'blog', version: 1, status: 'sent' };
  editorDeliveries.push(article);
  inquiryDeliveries.push(
    { ...email, id: 'private', contact: 'private', text: 'private', reference: 'private' },
    { ...telegram, slug: 'private', version: 1, httpStatus: 400 },
    { ...email, created: new Date(now - 31 * 86400000).toISOString() },
    { ...email, channel: 'private' }, { ...telegram, status: 'private' }, { ...telegram, created: 'invalid' },
  );
  assert.deepEqual((await store.list()).deliveries, [email, article, telegram]);
});

test('recent delivery results share one limit across articles and notifications', async () => {
  const { store, editorDeliveries, inquiryDeliveries } = fixture();
  const now = Date.now();
  for (let i = 0; i < 120; i++) {
    const created = new Date(now - i * 1000).toISOString();
    if (i % 2) editorDeliveries.push({ created, channel: 'dev', slug: 'post', version: i, status: 'sent' });
    else inquiryDeliveries.push({ created, channel: 'email', status: 'retry' });
  }
  const { deliveries } = await store.list();
  assert.equal(deliveries.length, 100);
  assert.deepEqual(deliveries[0], inquiryDeliveries[0]);
  assert.deepEqual(deliveries.at(-1), editorDeliveries[49]);
});
