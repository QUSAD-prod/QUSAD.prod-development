import { readFileSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

const fields = new Map([
  ['telegram', ['TELEGRAM_TOKEN', 'TELEGRAM_RU', 'TELEGRAM_EN']],
  ['dev', ['DEV_TOKEN', 'DEV_USERNAME']],
  ['daily', ['DAILY_TOKEN', 'DAILY_SQUAD']],
  ['linkedin', ['LINKEDIN_TOKEN', 'LINKEDIN_PERSON_ID']],
]);

export async function inspectAccount(key, config, request = fetch) {
  const [secret, target, second] = fields.get(key);
  const token = config[secret];
  const account = config[target];
  if (!token || (!account && key !== 'dev') || (second && !config[second])) throw Error('Заполните все поля подключения.');
  async function get(url, headers = {}) {
    const response = await request(url, { headers, signal: AbortSignal.timeout(9000), redirect: 'error' });
    if (!response.ok) throw Error('Площадка вернула HTTP ' + response.status + '. Проверьте токен, адрес и права.');
    return response.json();
  }
  if (key === 'telegram') {
    if (!/^\d+:[\w-]+$/.test(token)) throw Error('Проверьте токен бота.');
    const base = 'https://api.telegram.org/bot' + token + '/';
    const bot = (await get(base + 'getMe')).result;
    const ids = [];
    const names = [];
    for (const field of [target, second]) {
      const chat = (await get(base + 'getChat?chat_id=' + encodeURIComponent(config[field]))).result;
      if (chat?.type !== 'channel' || !chat.id) throw Error('Нужен Telegram-канал.');
      const member = (await get(base + 'getChatMember?chat_id=' + chat.id + '&user_id=' + bot.id)).result;
      if (!member?.can_post_messages) throw Error('У бота нет права публикации в канале ' + field + '.');
      ids.push(String(chat.id));
      names.push(chat.title);
    }
    if (ids[0] === ids[1]) throw Error('Укажите разные каналы для RU и EN.');
    config[target] = ids[0];
    config[second] = ids[1];
    return '@' + bot.username + ' · RU — ' + names[0] + ' · EN — ' + names[1];
  }
  if (key === 'dev') {
    const profile = await get('https://dev.to/api/users/me', { 'api-key': token, accept: 'application/vnd.forem.api-v1+json' });
    if (typeof profile.username !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(profile.username)) {
      throw Error('Не удалось определить логин DEV.to по ключу.');
    }
    const expected = account?.replace(/^@/, '').toLowerCase();
    if (expected && expected !== profile.username.toLowerCase()) {
      throw Error('Ключ выдан для @' + profile.username + '. Проверьте поле Username в DEV.to.');
    }
    config[target] = profile.username;
    return '@' + profile.username;
  }
  const headers = { Authorization: 'Bearer ' + token };
  if (key === 'linkedin') {
    const user = await get('https://api.linkedin.com/v2/userinfo', headers);
    if (user.sub !== account) throw Error('ID профиля LinkedIn не совпадает.');
    return (user.name || account) + ' · Для отправки нужно право w_member_social';
  }
  const squad = account.replace(/^@/, '');
  if (!/^[a-zA-Z0-9_-]+$/.test(squad)) throw Error('Введите короткое имя или ID Squad.');
  const { data } = await get('https://api.daily.dev/public/v1/squads/' + encodeURIComponent(squad), headers);
  if (!data?.id || (data.id !== squad && data.handle?.toLowerCase() !== squad.toLowerCase())) {
    throw Error('Ответ daily.dev не совпадает с указанным Squad.');
  }
  const roles = ['member', 'moderator', 'admin'];
  const role = roles.indexOf(data.currentMember?.role);
  if (role < 0) throw Error('Аккаунт токена не состоит в этом Squad или его роль неизвестна.');
  const minimum = roles.indexOf(data.memberPostingRole ?? 'member');
  if (minimum < 0 || role < minimum) throw Error('Недостаточно прав для публикации в этом Squad.');
  if (data.features?.apiPosting !== true) {
    throw Error('Доступ к Squad подтверждён. Автопубликация (apiPosting) отключена. Новый токен не сохранён. Доступна ручная публикация.');
  }
  config[target] = data.id;
  return data.name + (data.moderationRequired ? ' · С модерацией' : ' · Участие подтверждено');
}

export function connections(origin, env = process.env, request = fetch, file = join(homedir(), '.config/qusad-editor/channels.json')) {
  const local = origin === 'http://localhost:5190' && env.EDITOR_CONTAINER !== 'true';
  let saved = {};
  if (local) {
    try { saved = JSON.parse(readFileSync(file, 'utf8')); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  const config = { ...env };
  for (const names of fields.values()) for (const name of names) if (saved[name]) config[name] = saved[name];
  function list() {
    return { local, accounts: Object.fromEntries([...fields].map(([key, [secret, ...targets]]) =>
      [key, { hasToken: Boolean(config[secret]), targets: targets.map(field => config[field] || '') }])) };
  }
  async function check({ key, values = [] }) {
    const names = fields.get(key);
    if (!names || !Array.isArray(values) || (!local && values.length)) throw Error('Недоступная настройка.');
    const draft = {};
    names.forEach((name, i) => {
      const value = values[i]?.trim() || config[name] || '';
      if (value.length > 4096 || /[\r\n]/.test(value)) throw Error('Проверьте формат настроек.');
      draft[name] = value;
    });
    let message;
    try { message = await inspectAccount(key, draft, request); }
    catch (error) {
      // Network exceptions can contain a Telegram URL including its secret.
      throw Error(/^[А-ЯЁ]/.test(error.message) ? error.message : 'Не удалось проверить подключение. Проверьте сеть и реквизиты.');
    }
    if (local && values.some(Boolean)) {
      const next = { ...saved, ...draft };
      mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
      const tmp = file + '.' + randomUUID();
      writeFileSync(tmp, JSON.stringify(next), { mode: 0o600, flag: 'wx' });
      renameSync(tmp, file);
      saved = next;
      Object.assign(config, draft);
    }
    return { message, ...list() };
  }
  return { config, list, check };
}
