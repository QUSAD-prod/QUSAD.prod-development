import { useEffect, useState } from 'react';
import type { AuditSnapshot } from '../../publishing/audit';
import { api } from '../utils/editorApi';

type Event = AuditSnapshot['events'][number];
type Delivery = AuditSnapshot['deliveries'][number];

const actions: Record<Event['action'], string> = {
  deleteInquiry: 'Удаление заявки', publishPage: 'Публикация страницы', schedulePage: 'Планирование страницы',
  login: 'Вход', logout: 'Выход', upload: 'Загрузка фото', cropImage: 'Кадрирование фото',
  imageOriginal: 'Просмотр оригинала', save: 'Сохранение статьи', publish: 'Публикация статьи',
  schedule: 'Планирование статьи', withdraw: 'Снятие статьи с публикации', savePage: 'Сохранение страницы',
  inquiries: 'Просмотр заявок', saveInquiry: 'Изменение заявки', saveProposal: 'Сохранение КП',
  proposal: 'Скачивание КП', checkConnection: 'Проверка подключения', channelSend: 'Запрос на отправку',
  audit: 'Просмотр журнала',
};
const channels: Record<string, string> = {
  telegram: 'Telegram', 'tg-ru': 'Telegram RU', 'tg-en': 'Telegram EN',
  dev: 'DEV.to', linkedin: 'LinkedIn', daily: 'daily.dev',
};
const states: Record<Delivery['status'], string> = {
  sent: 'Отправлено', moderation: 'На модерации', pending: 'Ожидание подтверждения',
  retry: 'Не удалось отправить. Запланирована повторная попытка.',
  unknown: 'Результат неизвестен, проверьте площадку',
};
const filters = ['Все', 'Действия', 'Интеграции'] as const;
const timestamp = new Intl.DateTimeFormat('ru', { dateStyle: 'short', timeStyle: 'medium' });
function integration(item: Event | Delivery) {
  return !('actor' in item) || item.action === 'checkConnection' || item.action === 'channelSend';
}

function Details({ item }: { item: Event | Delivery }) {
  if ('actor' in item) {
    const result = item.status === 403 ? 'Доступ запрещён' : item.status >= 400 ? 'Ошибка' : 'Выполнено';
    return <>
      {actions[item.action]} {item.target && '· ' + (integration(item) ? channels[item.target] : item.target)}
      <br /><small>{item.actor} · {result} · HTTP {item.status}</small>
    </>;
  }
  if (!('slug' in item)) return <>
    Уведомление о заявке · {item.channel === 'email' ? 'Электронная почта' : 'Личный Telegram'}
    <br /><small>{states[item.status]}</small>
  </>;
  return <>
    {channels[item.channel]} · {item.slug} · v{item.version}
    <br /><small>{states[item.status]}{item.httpStatus && ' · HTTP ' + item.httpStatus}</small>
  </>;
}

export function AuditLog() {
  const [data, setData] = useState<AuditSnapshot | null>();
  const [reload, refresh] = useState(0);
  const [filter, choose] = useState<typeof filters[number]>('Все');
  useEffect(() => {
    const controller = new AbortController();
    api<AuditSnapshot>('audit', {}, controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(() => { if (!controller.signal.aborted) setData(null); });
    return () => controller.abort();
  }, [reload]);

  const items = data ? [...data.events, ...data.deliveries]
    .filter(item => filter === 'Все' || (filter === 'Действия' ? 'actor' in item : integration(item)))
    .sort((a, b) => b.created.localeCompare(a.created)) : [];
  return <section className="screen library">
    <div className="library-title">
      <h1>Журнал</h1>
      <button disabled={data === undefined} onClick={() => { setData(undefined); refresh(value => value + 1); }}>Обновить</button>
    </div>
    <div className="toolbar">
      {filters.map(key => <button key={key} aria-pressed={key === filter} onClick={() => choose(key)}>{key}</button>)}
    </div>
    {data === undefined ? <p role="status">Загрузка журнала…</p> :
      data === null ? <p role="alert">Не удалось загрузить журнал. Попробуйте обновить его.</p> : <>
        {filter !== 'Действия' && <>
          <h2>Уведомления о заявках в очереди</h2>
          <p className="tabs">
            <span>Личный Telegram · {data.pending.telegram}</span>
            <span>Электронная почта · {data.emailEnabled ? data.pending.email : 'выключена'}</span>
          </p>
          {data.pending.truncated && <p>В очереди больше 500 уведомлений. Показаны первые 500.</p>}
        </>}
        <h2>Последние события</h2>
        <p>До 100 действий и 100 результатов отправки статей и уведомлений. История уведомлений хранится 30 дней.</p>
        {items.length ? <dl className="inquiry-details" style={{ overflowWrap: 'anywhere' }}>
          {items.map((item, index) => <div key={item.created + '-' + index}>
            <dt><time dateTime={item.created}>{timestamp.format(new Date(item.created))}</time></dt>
            <dd><Details item={item} /></dd>
          </div>)}
        </dl> : <p>Событий пока нет.</p>}
      </>}
  </section>;
}
