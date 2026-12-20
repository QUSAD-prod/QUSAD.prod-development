import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { editor } from './app.mjs';
import { inquiryDelivery, inquiryEmailEnabled, startInquiryWorker } from './inquiryDelivery.mjs';

async function endpoint(t, acceptInquiries) {
  const origin = 'https://qusad-prod.com';
  const store = { inquiries: { async submit(input) {
    if (input.fail) throw Object.assign(Error('private contact'), { code: input.fail });
    return { id: 'Q-1', contact: 'private contact' };
  } } };
  const server = editor({ origin, acceptInquiries, store, jobs: {}, client: 'test.apps.googleusercontent.com' }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return (body, headers = {}) => new Promise((resolve, reject) => {
    const req = request('http://127.0.0.1:' + server.address().port + '/api/inquiries', {
      method: body === undefined ? 'GET' : 'POST',
      headers: { host: 'qusad-prod.com', origin, 'content-type': 'application/json', ...headers },
    }, res => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve([res.statusCode, JSON.parse(data), res.headers['cache-control']]));
    });
    req.on('error', reject);
    req.end(body);
  });
}
test('intake defaults off even when storage and login are ready', async t => {
  const send = await endpoint(t);
  assert.deepEqual(await send(), [200, { enabled: false, demo: false }, 'no-store']);
  assert.equal((await send('{}'))[0], 503);
});
test('intake gates and limits writes and returns only a reference', async t => {
  const send = await endpoint(t, true);
  assert.deepEqual(await send(), [200, { enabled: true, demo: false }, 'no-store']);
  assert.equal((await send('{}', { origin: 'https://example.org' }))[0], 403);
  assert.equal((await send('{}', { host: 'example.org' }))[0], 403);
  assert.equal((await send('{}', { 'content-type': 'text/plain' }))[0], 415);
  assert.equal((await send('{'))[0], 400);
  assert.equal((await send('x'.repeat(51000)))[0], 413);
  for (const [fail, expected] of [['INVALID_INPUT',400],['REQUEST_CONFLICT',409],['OFFLINE',503]]) {
    const [status, body] = await send(JSON.stringify({ fail }));
    assert.equal(status, expected);
    assert.doesNotMatch(body, /private/);
  }
  for (let i=0; i<3; i++) assert.deepEqual(await send('{}'), [201, {id:'Q-1'}, 'no-store']);
  assert.equal((await send('{}'))[0], 429);
});
const id = 'Q-' + 'a'.repeat(24);
const telegram = { ENABLE_INQUIRIES:'true', INQUIRY_TELEGRAM_TOKEN:'1:demo', INQUIRY_TELEGRAM_CHAT_ID:'42' };
const mail = { INQUIRY_RESEND_KEY:'test', INQUIRY_EMAIL_TO:'to@example.org', INQUIRY_EMAIL_FROM:'from@example.org' };

test('private Telegram is mandatory and email is off by default even with Resend credentials', async () => {
  assert.equal(inquiryDelivery({}), undefined);
  const paused = {...telegram, ...mail, ENABLE_INQUIRIES:'false', ENABLE_INQUIRY_EMAIL:'true'};
  assert.equal(inquiryDelivery(paused), undefined);
  assert.equal(inquiryEmailEnabled(paused), false);
  for (const config of [telegram, {...telegram, ...mail}, {...telegram, ...mail, ENABLE_INQUIRY_EMAIL:'false'},
    {...telegram, ...mail, ENABLE_INQUIRY_EMAIL:'1'}, {...telegram, ...mail, ENABLE_INQUIRY_EMAIL:true}]) {
    assert.equal(inquiryEmailEnabled(config), false);
    const calls = [];
    const deliver = inquiryDelivery(config, async (url, options) => {
      calls.push([new URL(url).hostname, JSON.parse(options.body).chat_id]);
      return Response.json({ok:true, result:{chat:{type:'private'}}});
    });
    await assert.rejects(deliver('email', id));
    await deliver('telegram', id);
    assert.deepEqual(calls, [['api.telegram.org', '42']]);
  }
  for (const bad of ['-1001', '@channel', '', undefined]) {
    assert.throws(() => inquiryDelivery({...telegram, INQUIRY_TELEGRAM_CHAT_ID:bad}));
  }
  assert.throws(() => inquiryDelivery({...telegram, INQUIRY_TELEGRAM_TOKEN:''}));
  await assert.rejects(inquiryDelivery(telegram, async () => Response.json({ok:true, result:{chat:{type:'group'}}}))('telegram',id));
});

test('private notice adapters send to both channels only with explicit email opt-in', async () => {
  const config = { ...telegram, ...mail, ENABLE_INQUIRY_EMAIL:'true' };
  assert.equal(inquiryEmailEnabled(config), true);
  for (const key of [...Object.keys(mail), 'INQUIRY_TELEGRAM_TOKEN']) {
    assert.throws(() => inquiryDelivery({...config, [key]:''}));
  }
  for (const bad of ['-1001', '@channel', '', undefined]) {
    assert.throws(() => inquiryDelivery({...config, INQUIRY_TELEGRAM_CHAT_ID:bad}));
  }
  const sent = [];
  const deliver = inquiryDelivery(config, async (url, opts) => {
    sent.push([new URL(url).hostname, JSON.parse(opts.body), opts.headers]);
    return Response.json({id:'ok', ok:true, result:{chat:{type:'private'}}});
  });
  await deliver('email',id);
  await deliver('telegram',id);
  assert.deepEqual(sent.map(s => s[0]), ['api.resend.com','api.telegram.org']);
  assert.equal(sent[0][2]['Idempotency-Key'], id);
  assert.equal(sent[1][1].chat_id, '42');
  assert.equal(sent[1][1].text, 'Новая заявка ' + id + '\nhttps://qusad-prod.com/admin/');
  await assert.rejects(inquiryDelivery(config, async () => Response.json({ok:false}))('telegram',id));
  await assert.rejects(inquiryDelivery(config, async () => new Response('',{status:503}))('email',id));
  const status = {};
  await startInquiryWorker({process: async fn => { assert.equal(fn,deliver);return {failed:1}; }},deliver,status)();
  assert.equal(status.inquiries,'retry');
});
