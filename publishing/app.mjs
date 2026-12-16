import { pageAction } from './pageContent.ts';
import { connections } from './connections.mjs';
import { distributor } from './distribute.mjs';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { OAuth2Client } from 'google-auth-library';
import { encodeImage } from './media.ts';
import { imageIds, renderMarkdown } from './pages.ts';

const google = new OAuth2Client();
const token = () => randomBytes(32).toString('hex');
async function verify(idToken, audience) {
  return (await google.verifyIdToken({ idToken, audience })).getPayload();
}

export function editor({ origin, client, store, jobs, verifyToken = verify }) {
  const secure = origin.startsWith('https://');
  if (new URL(origin).origin !== origin || (!secure && !/^http:\/\/localhost:\d+$/.test(origin))) throw Error('Invalid EDITOR_ORIGIN');
  if (client && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(client)) throw Error('Invalid Google client');
  const accounts = connections(origin);
  const distribute = distributor(store, jobs, origin, accounts.config);
  const app = express();
  app.disable('x-powered-by');
  const challenges = new Map();
  const sessions = new Map();
  const ui = '.editorial.local/ui';
  const shell = () => readFileSync(ui + '/publishing/studio.html', 'utf8')
    .replace('<html ', '<html data-backend="Firestore" ');
  const cookies = { httpOnly: true, secure, sameSite: 'strict', path: '/admin/' };
  const cookie = (req, key) => req.headers.cookie?.split(/;\s*/).find(x => x.startsWith(key + '='))?.slice(key.length + 1);
  const loggedIn = req => sessions.get(cookie(req, 'editor')) > Date.now();
  app.use('/admin', (req, res, next) => {
    res.set({
      'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Content-Security-Policy': "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; img-src 'self' https: data:; script-src 'self' https://accounts.google.com/gsi/client; frame-src https://accounts.google.com/gsi/; connect-src 'self' https://accounts.google.com/gsi/; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    });
    if (req.headers.host !== new URL(origin).host ||
        (req.method === 'POST' && (req.headers.origin !== origin || !(req.is('application/json') || (req.path === '/upload' && req.is('application/octet-stream')))))) return res.status(403).json('Доступ запрещён');
    next();
  });
  app.use('/admin/assets', express.static(ui + '/assets'));
  app.get('/admin/', rateLimit({ windowMs: 60000, limit: 60 }), (req, res) => {
    if (loggedIn(req)) return res.send(shell());
    for (const map of [sessions, challenges]) for (const [id, until] of map) if (until <= Date.now()) map.delete(id);
    const nonce = token();
    if (client) {
      challenges.set(nonce, Date.now() + 300000);
      res.cookie('challenge', nonce, { ...cookies, maxAge: 300000 });
    }
    res.send(readFileSync(ui + '/publishing/login.html', 'utf8')
      .replace('CLIENT_ID', client || '').replace('NONCE_VALUE', nonce));
  });
  app.post('/admin/login', rateLimit({ windowMs: 60000, limit: 12 }), express.json({ limit: '12kb' }), async (req, res) => {
    const nonce = cookie(req, 'challenge');
    const valid = challenges.get(nonce) > Date.now();
    challenges.delete(nonce);
    if (!client || !valid || typeof req.body?.credential !== 'string') return res.sendStatus(401);
    const claims = await verifyToken(req.body.credential, client).catch(() => null);
    if (!claims?.sub || claims.nonce !== nonce || claims.email_verified !== true ||
        claims.email !== 'qusad.prod@gmail.com') return res.sendStatus(403);
    const id = token();
    const maxAge = 8 * 3600000;
    sessions.set(id, Date.now() + maxAge);
    res.clearCookie('challenge', cookies).cookie('editor', id, { ...cookies, maxAge }).sendStatus(204);
  });
  app.use('/admin', (req, res, next) => loggedIn(req) ? next() : res.status(401).json('Войдите заново в другой вкладке.'));
  app.post('/admin/upload', express.raw({ type: 'application/octet-stream', limit: '10mb' }), async (req, res) => {
    const id = await store.putImage(await encodeImage(req.body));
    res.json('/media/' + id + '.webp');
  });
  app.get('/admin/media/:id.webp', async (req, res) => {
    res.type('image/webp').send(await store.getImage(req.params.id));
  });
  app.post('/admin/logout', (req, res) => {
    sessions.delete(cookie(req, 'editor'));
    res.clearCookie('editor', cookies).sendStatus(204);
  });
  app.post('/admin/api', express.json({ limit: '2mb' }), async (req, res) => {
    const { action, draft, version, markdown } = req.body ?? {};
    switch (action) {
      case 'pages': case 'previewPage': case 'pageHistory': case 'savePage': {
        const result = await pageAction(store.pages, req.body);
        if (action === 'savePage') {
          if(result.draft.published) jobs.publish();
          jobs.reschedule?.();
        }
        return res.json(result);
      }
      case 'connections': return res.json(accounts.list());
      case 'checkConnection': return res.json(await accounts.check(req.body));
      case 'channelPreview': case 'channelSend': return res.json(await distribute(req.body));
      case 'status': return res.json(jobs.status);
      case 'images': return res.json(await store.listImages());
      case 'list': return res.json(await store.read());
      case 'preview':
        if (typeof markdown === 'string' && markdown.length <= 160000) return res.json(
          renderMarkdown(markdown).replaceAll('<img src="/media/', '<img src="/admin/media/'));
        break;
      case 'save': case 'publish': case 'withdraw': {
        if (action === 'publish' && draft) {
          for (const id of new Set(['ru', 'en'].flatMap(lang => imageIds(draft[lang].markdown)))) await store.getImage(id);
        }
        const entries = await store.save(draft, version, action);
        if (action !== 'save') jobs.publish();
        return res.json(entries);
      }
    }
    res.status(400).json('Проверьте запрос.');
  });
  app.use('/admin', (_, res) => res.sendStatus(404));
  app.use('/admin', (err, _req, res, _next) => {
    console.error('editor', err.code || err.name);
    res.status(400).json(/^[А-ЯЁ]/.test(err.message) ? err.message : 'Ошибка редакции. Проверьте состояние сервера.');
  });
  return app;
}
