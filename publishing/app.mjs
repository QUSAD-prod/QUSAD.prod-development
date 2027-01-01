import { expiringEntries } from './access.mjs';
import { pageAction } from './pageContent.ts';
import { connections } from './connections.mjs';
import { distributor } from './distribute.mjs';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { OAuth2Client } from 'google-auth-library';
import { uploadImage, mediaAction } from './media.ts';
import { imageIds, renderMarkdown } from './pages.ts';
import { proposalPdf } from './proposal.mjs';

const google = new OAuth2Client();
const token = () => randomBytes(32).toString('hex');
async function verify(idToken, audience) {
  return (await google.verifyIdToken({ idToken, audience })).getPayload();
}

export function editor({ origin, client, password, files = false, store, jobs, verifyToken = verify, acceptInquiries = false, behindCaddy = false, editors = [] }) {
  const secure = origin.startsWith('https://');
  if (new URL(origin).origin !== origin || (!secure && !/^http:\/\/localhost:\d+$/.test(origin))) throw Error('Invalid EDITOR_ORIGIN');
  if (client && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(client)) throw Error('Invalid Google client');
  if (password && (!files || client)) throw Error('Invalid editor login configuration');
  const accounts = connections(origin);
  const distribute = distributor(store, jobs, origin, accounts.config);
  const app = express();
  app.disable('x-powered-by');
  // The dedicated container has exactly one reverse proxy and no public port.
  if (behindCaddy) app.set('trust proxy', 1);
  const enabled = Boolean(acceptInquiries && store.inquiries && client);
  const intake = express.Router();
  intake.use((req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.headers.host !== new URL(origin).host || (req.method === 'POST' && req.headers.origin !== origin)) {
      return res.status(403).json('Forbidden');
    }
    next();
  });
  intake.get('/', (_req, res) => res.json({ enabled, demo: false }));
  intake.post('/', (req, res, next) => {
    if (!enabled) return res.status(503).json('Unavailable');
    if (!req.is('application/json')) return res.status(415).json('Expected JSON');
    next();
  }, rateLimit({ windowMs: 60000, limit: 8, standardHeaders: true, legacyHeaders: false,
    handler: (_req, res) => res.status(429).json('Retry later') }),
  express.json({ limit: '48kb', inflate: false }), async (req, res) => {
    try {
      const { id } = await store.inquiries.submit(req.body);
      res.status(201).json({ id });
    } catch (error) {
      if (error.code === 'INVALID_INPUT') return res.status(400).json('Invalid inquiry');
      if (error.code === 'REQUEST_CONFLICT') return res.status(409).json('Conflict');
      res.status(503).json('Unavailable');
    }
  });
  intake.use((error, _req, res, _next) => {
    res.status([413, 415].includes(error.status) ? error.status : 400).json('Invalid request');
  });
  app.use('/api/inquiries', intake);
  const challengeAge = 5 * 60_000;
  const maxAge = 8 * 3600_000;
  const challenges = expiringEntries(4096, challengeAge);
  const sessions = expiringEntries(512, maxAge);
  const ui = process.env.EDITOR_UI || '.editorial.local/ui';
  const templates = new Map();
  function template(name) {
    if (!templates.has(name)) templates.set(name, readFileSync(ui + '/publishing/' + name + '.html', 'utf8'));
    return templates.get(name);
  }
  const shell = role => template('studio')
    .replace('<html ', '<html data-backend="' + (files ? 'Сервер' : 'Firestore') + '" data-role="' + role + '" ');
  const cookies = { httpOnly: true, secure, sameSite: 'strict', path: '/admin/' };
  const cookie = (req, key) => req.headers.cookie?.split(/;\s*/).find(x => x.startsWith(key + '='))?.slice(key.length + 1);
  function session(req) {
    return sessions.get(cookie(req, 'editor'));
  }
  function audit(res, user, action, target = '') {
    if (!store.audit) return;
    res.once('finish', () => {
      void store.audit.record({ actor: user.email, action, status: res.statusCode, target })
        .catch(() => console.error('editor audit unavailable'));
    });
  }
  const draftActions = new Set(['images','imageInfo','cropImage','preview','list','save','pages','previewPage','pageHistory','status']);
  const loggedActions = new Set(['publish','withdraw','schedule','save','savePage','inquiries','saveInquiry','saveProposal',
    'checkConnection','channelSend','imageOriginal','cropImage','audit','deleteInquiry']);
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
  app.get('/admin', (req, res, next) => req.path === '/admin' ? res.redirect(308, '/admin/') : next());
  app.use('/admin/assets', express.static(ui + '/assets'));
  app.get('/admin/', rateLimit({ windowMs: 60000, limit: 60 }), (req, res) => {
    const user = session(req);
    if (user) return res.send(shell(user.role));
    const nonce = token();
    if (client || password) {
      challenges.put(nonce, true);
      res.cookie('challenge', nonce, { ...cookies, maxAge: challengeAge });
    }
    res.send(template('login')
      .replace('CLIENT_ID', client || '').replace('PASSWORD_ENABLED', password ? 'yes' : 'no').replace('NONCE_VALUE', nonce));
  });
  app.post('/admin/login', rateLimit({ windowMs: 60000, limit: 12 }), express.json({ limit: '12kb' }), async (req, res) => {
    const nonce = cookie(req, 'challenge');
    const valid = challenges.get(nonce);
    challenges.delete(nonce);
    if (!valid || typeof req.body?.credential !== 'string') return res.sendStatus(401);
    let email = 'qusad.prod@gmail.com';
    if (password) {
      if (!password(req.body.credential)) return res.sendStatus(403);
    } else {
      if (!client) return res.sendStatus(401);
      const claims = await verifyToken(req.body.credential, client).catch(() => null);
      if (!claims?.sub || claims.nonce !== nonce || claims.email_verified !== true ||
          (claims.email !== email && !editors.includes(claims.email))) return res.sendStatus(403);
      email = claims.email;
    }
    const id = token();
    const user = { email, role: email === 'qusad.prod@gmail.com' ? 'owner' : 'editor' };
    sessions.put(id, user);
    audit(res, user, 'login');
    res.clearCookie('challenge', cookies).cookie('editor', id, { ...cookies, maxAge }).sendStatus(204);
  });
  app.use('/admin', (req, res, next) => {
    const user = session(req);
    if (!user) return res.status(401).json('Войдите заново в другой вкладке.');
    res.locals.user = user;
    if (['/proposal','/upload','/logout'].includes(req.path)) audit(res, user, req.path.slice(1));
    if (user.role !== 'owner' && !['/upload','/logout','/api'].includes(req.path) && !req.path.startsWith('/media/')) {
      return res.status(403).json('Доступно только владельцу.');
    }
    next();
  });
  app.post('/admin/proposal', express.json({ limit: '1kb' }), async (req, res) => {
    const { id, number } = req.body ?? {};
    if (typeof id !== 'string' || !/^[A-Za-z0-9-]{1,80}$/.test(id) || !Number.isSafeInteger(number) || number < 1) {
      return res.sendStatus(400);
    }
    if (!store.inquiries) return res.sendStatus(404);
    const inquiry = await store.inquiries.get(id);
    if (!inquiry?.proposals.some(version => version.number === number)) return res.sendStatus(404);
    const pdf = await proposalPdf(inquiry, number);
    res.attachment(id + '-v' + number + '.pdf').send(pdf);
  });
  app.post('/admin/upload', express.raw({ type: 'application/octet-stream', limit: '10mb' }), async (req, res) => {
    const id = await uploadImage(store, req.body);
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
    const user = res.locals.user;
    if (loggedActions.has(action)) {
      const target = action === 'savePage' ? req.body.path : action === 'channelSend' ? req.body.channel : action === 'checkConnection' ? req.body.key : draft?.slug;
      const event = action === 'savePage' && req.body.publish === true
        ? (req.body.scheduled ? 'schedulePage' : 'publishPage') : action;
      audit(res, user, event, typeof target === 'string' ? target : '');
    }
    if (user.role !== 'owner' && !draftActions.has(action) &&
        !(action === 'savePage' && req.body.publish === false && req.body.scheduled === undefined)) {
      return res.status(403).json('Доступно только владельцу.');
    }
    if (files && ['audit','inquirySummary','inquiries','deleteInquiry','saveInquiry','saveProposal',
      'connections','checkConnection','channelPreview','channelSend'].includes(action)) return res.sendStatus(404);
    switch (action) {
      case 'audit': return res.json(await store.audit.list());
      case 'imageInfo': case 'cropImage': case 'imageOriginal': return res.json(await mediaAction(store, req.body));
      case 'inquirySummary': return res.json(await store.inquiries.summary());
      case 'inquiries': case 'deleteInquiry': case 'saveInquiry': case 'saveProposal':
        return res.json(await store.inquiries.admin(req.body));
      case 'pages': case 'previewPage': case 'pageHistory': case 'savePage': {
        const result = await pageAction(store.pages, {...req.body, draftOnly: user.role === 'editor'});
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
      case 'save': case 'publish': case 'schedule': case 'withdraw': {
        if ((action === 'publish' || action === 'schedule') && draft) {
          for (const id of new Set(['ru', 'en'].flatMap(lang => imageIds(draft[lang].markdown)))) await store.getImage(id);
        }
        const entries = await store.save(draft, version, action, req.body.scheduled, user.role === 'editor', () => {
          if (action === 'publish' || action === 'withdraw') jobs.publish();
          jobs.rescheduleBlog?.();
        });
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
