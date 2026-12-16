import { SetkaLink } from './SetkaLink';
import { useEffect, useState } from 'react';

const telegramDefaults = ['@qusadprod_ru', '@qusadprod_en'];
const services = [
  { key: 'telegram', title: 'Telegram', mark: '↗', lang: 'RU + EN', link: 'https://t.me/BotFather', action: 'Открыть BotFather',
    hint: 'Создайте бота и добавьте его администратором в оба канала с правом публикации. Подойдут @имена или числовые ID.',
    fields: ['Токен бота', 'Канал RU', 'Канал EN'] },
  { key: 'dev', title: 'DEV.to', mark: 'DEV', lang: 'EN', link: 'https://dev.to/settings/extensions', action: 'Получить ключ',
    hint: 'Логин указан в поле Username и в адресе dev.to/qusad-prod. Оставьте поле пустым при первом подключении, чтобы определить логин по ключу.',
    fields: ['API Key', 'Логин DEV.to (Username)'] },
  { key: 'linkedin', title: 'LinkedIn', mark: 'in', lang: 'EN', link: 'https://www.linkedin.com/developers/apps', action: 'Открыть Developer Portal',
    hint: 'Подключите Share on LinkedIn и OpenID Connect. Для проверки нужны openid и profile, для публикации — w_member_social. Укажите sub из userinfo.',
    fields: ['OAuth-токен', 'ID личного профиля'] },
  { key: 'daily', title: 'daily.dev', mark: '>_', lang: 'EN', link: 'https://daily.dev/squads/qusadprod', action: 'Открыть QUSAD.prod',
    hint: 'После публикации на сайте выберите daily.dev в редакторе и скопируйте ссылку на английскую версию. В Squad добавьте её как ссылку. Токен для этого не нужен.',
    fields: ['Персональный токен', 'Имя или ID Squad'] },
];
type Accounts = { local: boolean; accounts: Record<string, { hasToken: boolean; targets: string[] }>; message?: string };
async function access(action: string, key?: string, values?: string[]): Promise<Accounts> {
  const response = await fetch('/admin/api', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, key, values }) });
  const result = await response.json();
  if (!response.ok) throw Error(result);
  return result;
}

export function Connections() {
  const [apiVisible, toggleApi] = useState(false);
  const [data, setData] = useState<Accounts>();
  const [error, fail] = useState('');
  const [messages, report] = useState<Record<string, string>>({});
  const [busy, checking] = useState('');
  useEffect(() => {
    access('connections').then(setData).catch(() => fail('Не удалось получить настройки. Обновите страницу для повторного входа.'));
  }, []);
  return <section className="connections">
    <h1>Площадки</h1>
    <p className="connection-info">
      <span className={data?.local ? 'reveal' : 'reserved'}>Проверка без публикаций. Реквизиты сохраняются на этом Mac вне проекта.</span>
      <span className={data && !data.local ? 'reveal' : 'reserved'}>Проверка без публикаций. Реквизиты задаются на сервере.</span>
      {!data && !error && <span role="status">Загружаем настройки…</span>}
    </p>
    {error && <p role="alert">{error}</p>}
    <div className="services" aria-busy={!data && !error}>{!error && services.map(service => {
      const { key, title, mark, fields, link, action, hint, lang } = service;
      if (!data) return <details key={key} className={key + ' placeholder'} inert>
        <summary><b /><span>{title} <small>{lang}</small><small>Загрузка…</small></span></summary>
      </details>;
      const { hasToken, targets } = data.accounts[key];
      return <details key={key} className={key + ' reveal'}>
        <summary><b>{mark}</b><span>{title} <small>{lang}</small>
          <small>{hasToken && targets.every(Boolean) ? targets.join(' · ') : key === 'daily' ? 'QUSAD.prod · Вручную' : 'Не настроено'}</small></span></summary>
        <p>{hint}</p>
        <a href={link} target="_blank" rel="noreferrer">{action} ↗</a>
        {key === 'daily' && <p>Автоотправка требует функции apiPosting на платном тарифе Squad.</p>}
        {key === 'daily' && !hasToken && <button type="button" aria-expanded={apiVisible} onClick={() => toggleApi(!apiVisible)}>Настройки API</button>}
        {(key !== 'daily' || hasToken || apiVisible) && <form autoComplete="off" onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = data.local ? Array.from(new FormData(form).values(), String) : [];
          checking(key);
          try {
            const result = await access('checkConnection', key, values);
            setData(result);
            form.reset();
            report(old => ({ ...old, [key]: 'Проверено · ' + result.message }));
          } catch (reason) {
            report(old => ({ ...old, [key]: reason instanceof Error ? reason.message : 'Ошибка проверки' }));
          } finally { checking(''); }
        }}>
          {data.local && fields.map((field, i) => <label key={field}>{field}
            <input key={targets[i - 1]} defaultValue={i && !targets[i - 1] ? (key === 'telegram' ? telegramDefaults[i - 1] : key === 'dev' ? 'qusad-prod' : key === 'daily' ? 'qusadprod' : undefined) : undefined}
              name={String(i)} type={i ? 'text' : 'password'} disabled={!!busy}
              autoComplete={i ? 'off' : 'new-password'} spellCheck={false}
              placeholder={i ? targets[i - 1] : hasToken ? 'Сохранён · оставьте пустым для проверки' : 'Введите токен'} required={i ? key !== 'dev' && !targets[i - 1] : !hasToken} />
          </label>)}
          <button disabled={!!busy} className="primary">{busy === key ? 'Проверяем…' : data.local ? 'Проверить и сохранить' : 'Проверить доступ'}</button>
          <p role="status">{messages[key]}</p>
        </form>}
      </details>;
    })}</div>
    <h2>Сетка</h2>
    <p><a href="https://t.me/qusadprod_ru" target="_blank" rel="noreferrer">@qusadprod_ru</a> → «Телепорт» → <SetkaLink /></p>
    <p>Перенос проверен на <a href="https://setka.ru/posts/01a27b9f-6cda-79d1-9561-347a842c7b61" target="_blank" rel="noreferrer">тестовом посте ↗</a>. Статус новых публикаций в Сетке проверяйте отдельно.</p>
    <h2>Ручная публикация</h2>
    <p>Для Хабра и Tproger редактор подготовит русский текст, для Medium — ссылку на английскую статью. Материалы появятся под опубликованной статьёй.</p>
  </section>;
}
