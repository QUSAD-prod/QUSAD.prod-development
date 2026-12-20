import type { ScheduledArticle } from './model.ts';

interface BlogRepository {
  scheduledPosts(): ScheduledArticle[] | Promise<ScheduledArticle[]>;
  publishScheduled(post: ScheduledArticle, now: number): boolean | Promise<boolean>;
}

const retryDelay = 60_000;

export async function publishDuePosts(store: BlogRepository, now = Date.now(), onPublish = () => {}) {
  let next = Infinity;
  let changed = false;
  for (const post of await store.scheduledPosts()) {
    const due = Date.parse(post.scheduled);
    if (due > now) {
      next = Math.min(next, due);
      continue;
    }
    try {
      if (await store.publishScheduled(post, now)) changed = true;
    } catch {
      // An unavailable revision must not hold up other articles.
      next = Math.min(next, now + retryDelay);
    }
  }
  if (changed) onPublish();
  return next;
}

export function startBlogSchedule(store: BlogRepository, onPublish: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  let generation = 0;
  async function refresh() {
    const token = ++generation;
    clearTimeout(timer);
    const next = await publishDuePosts(store, Date.now(), onPublish).catch(() => Date.now() + retryDelay);
    if (generation !== token || !Number.isFinite(next)) return;
    timer = setTimeout(refresh, Math.min(86_400_000, Math.max(1, next - Date.now())));
    timer.unref();
  }
  void refresh();
  return { refresh, stop() { generation++; clearTimeout(timer); } };
}
