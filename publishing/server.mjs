import { startSchedule } from './pageContent.ts';
import express from 'express';
import { resolve } from 'node:path';
import { editor } from './app.mjs';
import { firestoreStore } from './firestore.ts';
import { release, scheduler } from './jobs.mjs';
import { backup } from './backup.mjs';

const { EDITOR_ORIGIN: origin = 'http://localhost:5190', GOOGLE_CLIENT_ID: client,
  BACKUP_DIR, BACKUP_KEY_FILE, BACKUP_REMOTE } = process.env;
const root = resolve('.editorial.local/site');
const store = firestoreStore();
if (process.env.ENABLE_BACKUPS === 'true' && (!BACKUP_DIR || !BACKUP_KEY_FILE)) throw Error('Configure both backup settings');
const jobs = scheduler(() => release(root), process.env.ENABLE_BACKUPS === 'true' && BACKUP_DIR ? () => backup(store, BACKUP_DIR, BACKUP_KEY_FILE, BACKUP_REMOTE) : null);
const app = editor({ origin, client, store, jobs });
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
const container = process.env.EDITOR_CONTAINER === 'true';
if (container && (origin !== 'https://qusad-prod.com' || !client || process.env.FIRESTORE_EMULATOR_HOST)) {
  throw Error('Incomplete production configuration');
}
app.listen(container ? 8080 : 5190, container ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(origin + '/admin/', client ? 'Google' : 'Google client missing');
  const schedule=startSchedule(store.pages,()=>jobs.publish());
  jobs.reschedule=schedule.refresh;
  jobs.publish();
});
