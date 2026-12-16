import { createHash, createHmac, randomBytes } from 'node:crypto';
import { slugPattern } from './model.ts';
import { fingerprint } from './pages.ts';

const site = 'https://qusad-prod.com';
const secret = randomBytes(32);
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function outgoing(channel, post, env) {
  const lang = channel === 'tg-ru' ? 'ru' : 'en';
  const { title, summary, markdown } = post[lang];
  const url = site + '/' + lang + '/articles/' + post.slug + '/';
  const text = [title, summary, url].join('\n\n');
  const bearer = token => ({ Authorization: 'Bearer ' + token });
  switch (channel) {
    case 'tg-ru': case 'tg-en': {
      const account = lang === 'ru' ? env.TELEGRAM_RU : env.TELEGRAM_EN;
      return { account, token: env.TELEGRAM_TOKEN, text,
        endpoint: 'https://api.telegram.org/bot' + env.TELEGRAM_TOKEN + '/sendMessage',
        body: { chat_id: account, text } };
    }
    case 'dev': {
      const body_markdown = markdown.replace(/\]\(\/media\//g, '](' + site + '/media/');
      return { account: env.DEV_USERNAME, token: env.DEV_TOKEN, endpoint: 'https://dev.to/api/articles',
        headers: { 'api-key': env.DEV_TOKEN, accept: 'application/vnd.forem.api-v1+json' },
        text: [title, summary, body_markdown, url].join('\n\n'),
        body: { article: { title, description: summary, body_markdown, published: true, canonical_url: url } } };
    }
    case 'linkedin':
      return { account: env.LINKEDIN_PERSON_ID, token: env.LINKEDIN_TOKEN, text,
        endpoint: 'https://api.linkedin.com/v2/ugcPosts',
        headers: { ...bearer(env.LINKEDIN_TOKEN), 'X-Restli-Protocol-Version': '2.0.0' },
        body: { author: 'urn:li:person:' + env.LINKEDIN_PERSON_ID, lifecycleState: 'PUBLISHED',
          specificContent: { 'com.linkedin.ugc.ShareContent': { shareCommentary: { text }, shareMediaCategory: 'NONE' } },
          visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' } } };
    case 'daily':
      return { account: env.DAILY_SQUAD, token: env.DAILY_TOKEN, text: title + '\n\n' + url,
        endpoint: 'https://api.daily.dev/public/v1/squads/' + encodeURIComponent(env.DAILY_SQUAD) + '/posts',
        headers: bearer(env.DAILY_TOKEN), body: { url, commentary: title } };
    default: throw Error('Для этой площадки доступна ручная публикация.');
  }
}

export function distributor(store, jobs, origin, env = process.env, request = fetch) {
  return async ({ slug, channel, confirmation, action }) => {
    if (typeof slug !== 'string' || !slugPattern.test(slug)) throw Error('Неверный адрес.');
    const { post, version } = await store.liveRevision(slug);
    if (!post) throw Error('Нет опубликованной версии.');
    const { account, token, endpoint, body, headers, text } = outgoing(channel, post, env);
    const id = hash([channel, account, slug, version]);
    const receipt = (await store.delivery(id).get()).data();
    const enabled = origin === site && env.ENABLE_DISTRIBUTION === 'true' && Boolean(account && token)
      && Number.isFinite(Date.parse(jobs.status.site));
    const signature = createHmac('sha256', secret).update(hash([id, body, token, post.published])).digest('hex');
    if (action === 'channelPreview') return {
      account, text, status: receipt?.status, reference: receipt?.reference,
      confirmation: enabled && !receipt ? signature : null,
    };
    if (action !== 'channelSend' || !enabled || receipt || confirmation !== signature) throw Error('Повторите предпросмотр или проверьте настройки отправки.');
    for (const lang of ['ru', 'en']) {
      const response = await request(site + '/' + lang + '/articles/' + slug + '/', {
        redirect: 'error', signal: AbortSignal.timeout(10000), cache: 'no-store',
      });
      if (!response.ok || !(await response.text()).includes('data-release="' + fingerprint(post) + '"')) {
        throw Error('Обе страницы этого выпуска ещё не доступны на сайте.');
      }
    }
    if (channel === 'dev') {
      const profile = await request('https://dev.to/api/users/me', { headers, redirect: 'error', signal: AbortSignal.timeout(10000) });
      if (!profile.ok || (await profile.json()).username !== account) throw Error('Проверьте аккаунт DEV.to.');
    }
    await store.reserve(id, slug, version, { channel, account, digest: hash(body), text });
    const ref = store.delivery(id);
    try {
      const response = await request(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      const reference = result.result?.message_id ?? result.id ?? result.data?.id ?? response.headers.get('x-restli-id');
      const status = !response.ok || !reference ? 'unknown'
        : channel !== 'daily' || result.data?.status === 'published' ? 'sent'
        : result.data?.status === 'pending' ? 'moderation' : 'unknown';
      await ref.update({ status, reference: String(reference ?? ''), httpStatus: response.status });
      return { status };
    } catch {
      await ref.update({ status: 'unknown' });
      return { status: 'unknown' };
    }
  };
}
