import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, readlink, rm, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { editor } from './app.mjs';
import { localOriginals } from './media.ts';
import { backup, decrypt, entries } from './backup.mjs';
import { release } from './jobs.mjs';

async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), 'editor-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('editor rejects missing auth, wrong owner, unverified email, replay and CSRF', async t => {
  const origin = 'http://localhost:5190';
  const client = '1.apps.googleusercontent.com';
  let claims, published = 0;
  let uploaded;
  const events = [];
  const id = 'Q-' + 'a'.repeat(24);
  const proposal = { number:1, created:new Date().toISOString(), lang:'ru', amount:75000, currency:'RUB',
    contractor:'QUSAD.prod',client:'Тест',goal:'Проверка',scope:'Сайт',excluded:'Поддержка',schedule:'Неделя',
    payment:'Аванс',expires:'2027-02-01' };
  const store = {
    audit: { record: async event => events.push(event), list: async () => events },
    inquiries: { admin: async input => input.action==='deleteInquiry'?{id}:[], summary: async()=>[], get: async key => key===id ? {id, proposals:[proposal]} : undefined },
    read: async () => [],
    async save(_draft, version, _action, _scheduled, _draftOnly, committed) {
      if (version === -1) throw Error('Rejected before commit');
      committed();
      if (version === 2) throw Error('List read failed');
      return [];
    },
    originals: localOriginals(await temp(t)),
    putImage: async bytes => { uploaded = bytes; return '1'.repeat(64); },
    getImage: async () => uploaded,
  };
  const jobs = { publish() { published++; } };
  const server = editor({ origin, client, store, jobs, editors:['author@example.org'], verifyToken: async (_, aud) => {
    assert.equal(aud, client);
    return claims;
  } }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/admin/';
  const { request } = await import('node:http');
  function send(path, cookie = '', data, source = origin) {
    return new Promise((resolve, reject) => {
      const req = request(base + path, { method: data ? 'POST' : 'GET',
        headers: { host: 'localhost:5190', origin: source, cookie, 'content-type': Buffer.isBuffer(data) ? 'application/octet-stream' : 'application/json' } }, res => {
        res.resume();
        resolve([res.statusCode, res.headers['set-cookie']?.at(-1).split(';')[0]]);
      });
      req.on('error', reject);
      req.end(Buffer.isBuffer(data) ? data : JSON.stringify(data));
    });
  }
  assert.equal((await send('api', '', { action: 'list' }))[0], 401);
  const credentials = { credential: '1' };
  for (const bad of [{ email: '2' }, { email_verified: false }, { nonce: '2' }, null]) {
    const [, cookie] = await send('');
    claims = { sub: '1', email: 'qusad.prod@gmail.com', email_verified: true, nonce: cookie.split('=')[1], ...bad };
    const [status, session] = await send('login', cookie, credentials);
    assert.equal(status, bad ? 403 : 204);
    assert.equal((await send('login', cookie, credentials))[0], 401);
    if (bad) continue;
    const { default: sharp } = await import('sharp');
    const png = await sharp({ create: { width: 3, height: 3, channels: 3, background: '#123456' } }).png().toBuffer();
    assert.equal((await send('upload', '', png))[0], 401);
    assert.equal((await send('upload', session, png, 'https://example.org'))[0], 403);
    assert.equal((await send('upload', session, png))[0], 200);
    const original = {action:'imageOriginal',id:'1'.repeat(64)};
    assert.equal((await send('api','',original))[0],401);
    assert.equal((await send('api',session,original))[0],200);
    assert.equal((await sharp(uploaded).metadata()).format, 'webp');
    const url = 'media/' + '1'.repeat(64) + '.webp';
    assert.equal((await send(url))[0], 401);
    assert.equal((await send(url, session))[0], 200);
    assert.equal((await send('proposal','',{id,number:1}))[0],401);
    assert.equal((await send('proposal',session,{id,number:2}))[0],404);
    assert.equal((await send('proposal',session,{id,number:1}))[0],200);
    assert.equal((await send('api',session,{action:'demoInquiry'}))[0],400);
    assert.equal((await send('api',session,{action:'inquiries'}))[0],200);
    assert.equal((await send('api',session,{action:'inquirySummary'}))[0],200);
    assert.equal((await send('api',session,{action:'deleteInquiry',id,version:1}))[0],200);
    assert.equal((await send('api',session,{action:'audit'}))[0],200);
    const data = { action: 'publish' };
    assert.equal((await send('api', session, data, 'https://example.org'))[0], 403);
    assert.equal((await send('api', session, data))[0], 200);
    assert.equal(published, 1);
    assert.equal((await send('api', session, {action:'withdraw',version:-1}))[0],400);
    assert.equal(published, 1);
    assert.equal((await send('api', session, {action:'withdraw',version:2}))[0],400);
    assert.equal(published, 2);
    assert.equal((await send('logout', session, {}))[0], 204);
    assert.equal((await send('api', session, data))[0], 401);
    assert.ok(events.some(event => event.action==='proposal' && event.status===200));
    assert.doesNotMatch(JSON.stringify(events),new RegExp(id));
  }
  const [, challenge] = await send('');
  claims = {sub:'2',email:'author@example.org',email_verified:true,nonce:challenge.split('=')[1]};
  const [status, session] = await send('login',challenge,credentials);
  assert.equal(status,204);
  for (const action of ['publish','schedule','withdraw','inquiries','inquirySummary','deleteInquiry','saveProposal','saveInquiry','channelSend','connections','audit','imageOriginal']) {
    assert.equal((await send('api',session,{action}))[0],403,action);
  }
  assert.equal((await send('proposal',session,{id,number:1}))[0],403);
  assert.equal((await send('api',session,{action:'savePage',publish:true}))[0],403);
  assert.equal((await send('api',session,{action:'save'}))[0],200);
  assert.equal((await send('api',session,{action:'list'}))[0],200);
  assert.equal(published,2);
});

test('encrypted recovery keeps a newer draft separate and detects tampering', async t => {
  const dir = await temp(t);
  const key = randomBytes(32);
  await writeFile(join(dir, 'key'), key);
  const pair = n => {
    const copy = { title: '1', summary: '2', markdown: n, ready: true };
    return { slug: '1', ru: copy, en: copy };
  };
  const records = [{ version: 2, liveVersion: 1, published: new Date().toISOString(), revisions: [pair('3'), pair('4')] }];
  const data = await readFile(await backup({ archive: () => ({ schema: 1, records }) }, dir, join(dir, 'key')));
  const [entry] = entries(decrypt(data, key));
  assert.equal(entry.draft.ru.markdown, '4');
  assert.equal(entry.live.en.markdown, '3');
  data[30] ^= 1;
  assert.throws(() => decrypt(data, key));
});

test('invalid build keeps previous site', async t => {
  const dir = await temp(t);
  await release(dir, target => cp('dist', target, { recursive: true }));
  const current = await readlink(join(dir, 'current'));
  await assert.rejects(release(dir, async () => {}));
  assert.equal(await readlink(join(dir, 'current')), current);
});

test('rejects invalid image uploads and SVG', async () => {
  const { encodeImage } = await import('./media.ts');
  for (const input of ['1', '<svg width="2" height="2" xmlns="http://www.w3.org/2000/svg"></svg>']) {
    await assert.rejects(encodeImage(Buffer.from(input)));
  }
});

test('outgoing payloads preserve locale and canonical without network', async () => {
  const { outgoing } = await import('./distribute.mjs');
  const copy = { title: '1', summary: '2', markdown: '![3](/media/4.webp)' };
  const post = { slug: '5', en: copy, ru: copy };
  for (const channel of ['tg-ru', 'tg-en', 'dev', 'linkedin', 'daily']) {
    const { body } = outgoing(channel, post, {});
    assert.ok(JSON.stringify(body).includes('https://qusad-prod.com/' + (channel === 'tg-ru' ? 'ru' : 'en') + '/articles/5/'));
  }
  assert.ok(outgoing('dev', post, {}).body.article.body_markdown.includes('https://qusad-prod.com/media/'));
  assert.throws(() => outgoing('other', post, {}));
});

test('connection verification uses reads only, keeps previous credentials private on error', async t => {
  const { connections } = await import('./connections.mjs');
  const file = join(await temp(t), 'channels.json');
  const mock = async (url, opts) => {
    assert.equal(opts.method, undefined);
    assert.equal(opts.redirect, 'error');
    if (url === 'https://dev.to/api/users/me') return Response.json({ username: 'owner' });
    if (url.endsWith('getMe')) return Response.json({ result: { id: 8, username: 'bot' } });
    if (url.includes('getChat?')) return Response.json({ result: { type: 'channel', id: url.endsWith('ru') ? -10 : -11, title: '1' } });
    if (url.includes('getChatMember?')) return Response.json({ result: { can_post_messages: true } });
    throw Error('unexpected request');
  };
  const local = connections('http://localhost:5190', {}, mock, file);
  await assert.rejects(local.check({ key: 'dev', values: ['private-token', 'QUSAD.prod'] }), /@owner/);
  const result = await local.check({ key: 'dev', values: ['private-token', ''] });
  assert.deepEqual(result.accounts.dev.targets, ['owner']);
  assert.equal((await local.check({ key: 'dev', values: ['', '@Owner'] })).message, '@owner');
  assert.equal(result.accounts.dev.hasToken, true);
  assert.ok(!JSON.stringify(result).includes('private-token'));
  await assert.rejects(local.check({ key: 'dev', values: ['other', 'wrong'] }));
  assert.equal(JSON.parse(await readFile(file)).DEV_TOKEN, 'private-token');
  await assert.rejects(local.check({ key: 'telegram', values: ['8:secret', '@ru', '@ru'] }));
  const telegram = await local.check({ key: 'telegram', values: ['8:secret', '@ru', '@en'] });
  assert.deepEqual(telegram.accounts.telegram.targets, ['-10','-11']);
  assert.ok(!JSON.stringify(telegram).includes('secret'));
  const server = connections('https://qusad-prod.com', {}, mock, file);
  assert.equal(server.list().accounts.dev.hasToken, false);
  await assert.rejects(server.check({ key: 'dev', values: ['private-token','owner'] }));
});

test('daily resolves handles and IDs, verifies role and posting before saving', async t => {
  const { connections } = await import('./connections.mjs');
  const file = join(await temp(t), 'channels.json');
  const data = { id: 'squad-id', handle: 'qusadprod', name: 'QUSAD.prod',
    currentMember: { role: 'admin' }, memberPostingRole: 'moderator', features: { apiPosting: null } };
  const local = connections('http://localhost:5190', {}, async url => {
    assert.ok(['qusadprod', 'squad-id'].includes(url.split('/').pop()));
    return Response.json({ data });
  }, file);
  const check = value => local.check({ key: 'daily', values: ['mock', value] });
  await assert.rejects(check('qusadprod'), /apiPosting/);
  assert.equal(local.list().accounts.daily.hasToken, false);
  await assert.rejects(readFile(file), { code: 'ENOENT' });
  data.features.apiPosting = true;
  data.currentMember.role = 'member';
  await assert.rejects(check('qusadprod'), /Недостаточно прав/);
  data.currentMember.role = 'admin';
  for (const name of ['qusadprod', '@qusadprod', 'squad-id']) {
    assert.deepEqual((await check(name)).accounts.daily.targets, ['squad-id']);
  }
  data.handle = 'other';
  await assert.rejects(check('qusadprod'), /не совпадает/);
});

test('Rollback verifies the last good release and keeps invalid links out',async t=>{
  const {rollback}=await import('./jobs.mjs');
  const dir=await temp(t);
  const build=target=>cp('dist',target,{recursive:true});
  await release(dir,build);
  const first=await readlink(join(dir,'current'));
  await release(dir,build);
  const second=await readlink(join(dir,'current'));
  assert.notEqual(first,second);
  await assert.rejects(release(dir,async target=>{
    await build(target);
    const path=join(target,'ru/index.html');
    await writeFile(path,(await readFile(path,'utf8')).replace('</main>','<a href="/ru/missing/">?</a></main>'));
  }));
  assert.equal(await readlink(join(dir,'current')),second);
  assert.equal(await rollback(dir),first);
  assert.equal(await readlink(join(dir,'current')),first);
  assert.equal(await readlink(join(dir,'previous')),second);
});

test('Compose owner can log in, publish to persistent storage and log out', async t => {
  const { ownerAccess } = await import('./access.mjs');
  const { collection } = await import('./store.ts');
  const { request } = await import('node:http');
  const directory = await temp(t);
  const origin = 'https://qusad-prod.com';
  const password = ownerAccess(directory);
  const key = (await readFile(join(directory, 'admin-password'), 'utf8')).trim();
  assert.ok(ownerAccess(directory)(key));
  let published = 0;
  const server = editor({ origin, files: true, password, store: collection(directory),
    jobs: { publish() { published++; } } }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  function send(path, cookie = '', data, source = origin) {
    return new Promise((resolve, reject) => {
      const req = request('http://127.0.0.1:' + server.address().port + '/admin/' + path,
        { method: data ? 'POST' : 'GET', headers: { host: 'qusad-prod.com', origin: source, cookie, 'content-type': 'application/json' } },
        async res => {
          let body = '';
          for await (const chunk of res) body += chunk;
          const header = res.headers['set-cookie']?.at(-1);
          resolve({ status: res.statusCode, body, header, cookie: header?.split(';')[0] });
        });
      req.on('error', reject);
      req.end(JSON.stringify(data));
    });
  }
  const login = await send('');
  assert.match(login.body, /data-password="yes"/);
  assert.ok(!login.body.includes(key));
  assert.equal((await send('api', '', { action: 'list' })).status, 401);
  assert.equal((await send('login', login.cookie, { credential: 'invalid' })).status, 403);
  const credential = { credential: key };
  assert.equal((await send('login', login.cookie, credential)).status, 401);
  const challenge = (await send('')).cookie;
  assert.equal((await send('login', challenge, credential, 'https://other.example')).status, 403);
  const session = await send('login', challenge, credential);
  assert.equal(session.status, 204);
  assert.match(session.header, /HttpOnly; Secure; SameSite=Strict/);
  assert.match((await send('', session.cookie)).body, /data-backend="Сервер" data-role="owner"/);
  const copy = { title: 'Release', summary: 'Test', markdown: 'Hello', ready: true };
  const draft = { slug: 'test-release', ru: copy, en: copy };
  assert.equal((await send('api', session.cookie, { action: 'publish', draft, version: 0 })).status, 200);
  assert.equal(published, 1);
  assert.equal(collection(directory).published()[0].slug, draft.slug);
  assert.equal((await send('logout', session.cookie, {})).status, 204);
  assert.equal((await send('api', session.cookie, { action: 'list' })).status, 401);
});
