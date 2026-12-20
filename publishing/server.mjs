import { startBlogSchedule } from './blogSchedule.ts';
import { startSchedule } from './pageContent.ts';
import express from 'express';
import { resolve } from 'node:path';
import { editor } from './app.mjs';
import { firestoreStore } from './firestore.ts';
import { release, scheduler } from './jobs.mjs';
import { backup } from './backup.mjs';
import { inquiryDelivery, inquiryEmailEnabled, startInquiryWorker } from './inquiryDelivery.mjs';

const { EDITOR_ORIGIN: origin = 'http://localhost:5190', GOOGLE_CLIENT_ID: client,
  BACKUP_DIR, BACKUP_KEY_FILE, BACKUP_REMOTE } = process.env;
const root = resolve('.editorial.local/site');
const store = firestoreStore({inquiryEmail: inquiryEmailEnabled(process.env)});
if (process.env.ENABLE_BACKUPS === 'true' && (!BACKUP_DIR || !BACKUP_KEY_FILE)) throw Error('Configure both backup settings');
const jobs = scheduler(() => release(root), process.env.ENABLE_BACKUPS === 'true' && BACKUP_DIR ? () => backup(store, BACKUP_DIR, BACKUP_KEY_FILE, BACKUP_REMOTE) : null);
const container = process.env.EDITOR_CONTAINER === 'true';
const deliver = inquiryDelivery(process.env);
if (deliver && (!container || process.env.FIRESTORE_EMULATOR_HOST)) throw Error('Real intake requires the production container');
const editors = (process.env.EDITOR_DRAFT_EMAILS ?? '').split(',').map(address => address.trim()).filter(Boolean);
const app = editor({ origin, client, store, jobs, editors, acceptInquiries: Boolean(deliver), behindCaddy: container });
app.use((_, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  next();
});
app.get('/healthz', (_, res) => {
  const ready = Number.isFinite(Date.parse(jobs.status.site));
  res.status(ready ? 200 : 503).send(ready ? 'ok' : 'not ready');
});
app.use(express.static(root + '/current', { maxAge: 0 }));
app.use((_, res) => res.status(404).sendFile('404.html', { root: root + '/current' }, error => {
  if (error && !res.headersSent) res.status(503).send('Сайт готовится к запуску.');
}));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  res.sendStatus(error.status === 400 ? 400 : 500);
});
if (container && (origin !== 'https://qusad-prod.com' || !client || process.env.FIRESTORE_EMULATOR_HOST)) {
  throw Error('Incomplete production configuration');
}
const server = app.listen(container ? 8080 : 5190, container ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(origin + '/admin/', client ? 'Google' : 'Google client missing');
  const schedule=startSchedule(store.pages,()=>jobs.publish());
  jobs.reschedule=schedule.refresh;
  const blog=startBlogSchedule(store,()=>jobs.publish());
  jobs.rescheduleBlog=blog.refresh;
  const stopWorker = container ? startInquiryWorker(store.inquiries, deliver, jobs.status) : undefined;
  async function shutdown() {
    schedule.stop();
    blog.stop();
    await Promise.all([stopWorker?.(), new Promise(resolve => server.close(resolve))]);
    await store.close();
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  jobs.publish();
});
