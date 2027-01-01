import { startBlogSchedule } from './blogSchedule.ts';
import { startSchedule } from './pageContent.ts';
import { serveSite } from './publicSite.mjs';
import { resolve } from 'node:path';
import { editor } from './app.mjs';
import { firestoreStore } from './firestore.ts';
import { ownerAccess } from './access.mjs';
import { collection } from './store.ts';
import { buildSite, release, scheduler } from './jobs.mjs';
import { backup } from './backup.mjs';
import { inquiryDelivery, inquiryEmailEnabled, startInquiryWorker } from './inquiryDelivery.mjs';

const { EDITOR_ORIGIN: origin = 'http://localhost:5190', GOOGLE_CLIENT_ID: client,
  BACKUP_DIR, BACKUP_KEY_FILE, BACKUP_REMOTE } = process.env;
const root = resolve('.editorial.local/site');
const storage = process.env.EDITOR_STORAGE ?? 'firestore';
if (!['files', 'firestore'].includes(storage)) throw Error('Invalid EDITOR_STORAGE');
const files = storage === 'files';
const container = process.env.EDITOR_CONTAINER === 'true';
if (container && (!origin.startsWith('https://') || process.env.FIRESTORE_EMULATOR_HOST ||
    (!files && (origin !== 'https://qusad-prod.com' || !client)))) {
  throw Error('Incomplete production configuration');
}
if (files && (process.env.ENABLE_BACKUPS === 'true' || process.env.ENABLE_INQUIRIES === 'true' ||
    process.env.ENABLE_DISTRIBUTION === 'true')) throw Error('Cloud features require Firestore');
const password = files && !client ? ownerAccess('.editorial.local') : undefined;
const store = files ? collection('.editorial.local') : firestoreStore({inquiryEmail: inquiryEmailEnabled(process.env)});
if (process.env.ENABLE_BACKUPS === 'true' && (!BACKUP_DIR || !BACKUP_KEY_FILE)) throw Error('Configure both backup settings');
const jobs = scheduler(
  () => release(root, dir => buildSite(dir, files ? 'production' : 'firestore')),
  process.env.ENABLE_BACKUPS === 'true' && BACKUP_DIR
    ? () => backup(store, BACKUP_DIR, BACKUP_KEY_FILE, BACKUP_REMOTE) : null,
);
const deliver = inquiryDelivery(process.env);
if (deliver && (!container || process.env.FIRESTORE_EMULATOR_HOST)) throw Error('Real intake requires the production container');
const editors = (process.env.EDITOR_DRAFT_EMAILS ?? '').split(',').map(address => address.trim()).filter(Boolean);
const app = editor({ origin, client, password, files, store, jobs, editors, acceptInquiries: Boolean(deliver), behindCaddy: container });
serveSite(app, root);
const server = app.listen(container ? 8080 : 5190, container ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(origin + '/admin/', password ? 'docker compose exec web cat .editorial.local/admin-password' : 'Google');
  const schedule=startSchedule(store.pages,()=>jobs.publish());
  jobs.reschedule=schedule.refresh;
  const blog=startBlogSchedule(store,()=>jobs.publish());
  jobs.rescheduleBlog=blog.refresh;
  const stopWorker = container && !files ? startInquiryWorker(store.inquiries, deliver, jobs.status) : undefined;
  async function shutdown() {
    schedule.stop();
    blog.stop();
    await Promise.all([stopWorker?.(), new Promise(resolve => server.close(resolve))]);
    await store.close?.();
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  jobs.publish();
});
