import { AuditLog } from './AuditLog';
import { StudioOverview } from './StudioOverview';
import { MediaPicker } from './MediaPicker';
import { InquiryDesk } from './InquiryDesk';
import { SetkaLink } from './SetkaLink';
import { Connections } from './Connections';
import ribbon from '../assets/images/optical-loop.webp';
import { PhotoQueue } from './PhotoQueue';
import { insertImages, uploadImage, type Attachment } from '../utils/markdownImages';
import { useEffect, useRef, useState } from 'react';
import { categories, emptyDraft, hasDraft, locales, sameContent, slugPattern, validateArticle, type ArticleAction, type Copy, type Entry, type Locale, type Publication } from '../../publishing/model';
import '../styles/studio.scss';

import { api } from '../utils/editorApi';
import { PageEditor } from './PageEditor';

const backend = document.documentElement.dataset.backend ?? 'Локальный файл';


const cloud = backend === 'Firestore';
const files = backend === 'Сервер';
const server = cloud || files;
const owner = !server || document.documentElement.dataset.role === 'owner';
function jobLabel(value: string) {
  if (value === 'pending') return 'в процессе';
  if (value === 'disabled') return 'не настроено';
  if (value === 'failed') return 'ошибка, повтор через 5 минут';
  return new Date(value).toLocaleString('ru');
}

const channels = [
  ['Telegram RU + Сетка', 'ru', 'Анонс через бота и «Телепорт»'],
  ['Telegram EN', 'en', 'Анонс через бота'],
  ['DEV.to', 'en', 'Markdown и ссылка на оригинал'],
  ['LinkedIn', 'en', 'Пост от личного профиля'],
  ['daily.dev', 'en', 'Ссылка для Squad'],
  ['Хабр', 'ru', 'Ручная подача в редактор'],
  ['Tproger', 'ru', 'Ручная подача на модерацию'],
  ['Medium', 'en', 'Импорт по адресу оригинала'],
] as const;

function downloadJson(name: string, data: unknown) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const channelIds = ['tg-ru', 'tg-en', 'dev', 'linkedin', 'daily'];
type ChannelPreview = { account?: string; text: string; confirmation: string | null; status?: string; reference?: string };

function ChannelCard({ slug, item }: { slug: string; item: { index: number; name: string; text: string; url: string } }) {
  const channel = channelIds[item.index];
  const [preview, show] = useState<ChannelPreview | null>(null);
  const [message, report] = useState('');
  const [sending, lock] = useState(false);
  useEffect(() => {
    if (!cloud || !channel) return;
    const controller = new AbortController();
    api<ChannelPreview>('channelPreview', { slug, channel }, controller.signal)
      .then(show).catch(() => { if (!controller.signal.aborted) report('Не удалось проверить подключение.'); });
    return () => controller.abort();
  }, [channel, slug]);
  const text = preview?.text ?? item.text;
  const manualDaily = channel === 'daily' && !preview?.account;
  async function copyText(value: string) {
    try { await navigator.clipboard.writeText(value); report('Скопировано'); }
    catch { report('Скопируйте текст вручную.'); }
  }
  async function send() {
    if (!preview?.confirmation || !confirm(`Опубликовать этот материал в ${item.name} через ${preview.account}?`)) return;
    lock(true);
    try {
      await api('channelSend', { slug, channel, confirmation: preview.confirmation });
      show(await api<ChannelPreview>('channelPreview', { slug, channel }));
      report('');
    } catch {
      show(null);
      report('Проверьте результат на площадке и обновите предпросмотр перед повторной отправкой.');
    } finally { lock(false); }
  }
  return <section>
    <h3>{item.name}</h3>
    {channel === 'tg-ru' && <p>Проверить перенос через «Телепорт» → <SetkaLink /></p>}
    <p>{preview?.account || (manualDaily ? 'QUSAD.prod · Ручная публикация' : channel ? 'Аккаунт не подключён' : 'Ручная публикация')}
      {preview?.status === 'sent' ? ' · Отправлено · ' + preview.reference :
        preview?.status === 'moderation' ? ' · На модерации' : preview?.status ? ' · Проверьте результат на площадке' : preview && !preview.confirmation ? ' · Отправка отключена' : ''}</p>
    <pre>{text}</pre>
    <button onClick={() => copyText(text)}>Скопировать</button>
    {manualDaily && <>
      <button onClick={() => copyText(item.url)}>Скопировать ссылку EN</button>{' '}
      <a href="https://daily.dev/squads/qusadprod" target="_blank" rel="noreferrer">Открыть Squad ↗</a>
    </>}
    {preview?.confirmation && <button className="primary" disabled={sending} onClick={send}>Подтвердить отправку</button>}
    <p role="status">{message}</p>
  </section>;
}

function Distribution({ post }: { post: Publication }) {
  const [selected, select] = useState<number[]>([]);

  function payload(index: number) {
    const [name, lang, mode] = channels[index];
    const { title, summary, markdown } = post[lang];
    const url = `https://qusad-prod.com/${lang}/articles/${post.slug}/`;
    const body = ['Хабр', 'Tproger', 'DEV.to'].includes(name) ? markdown.replaceAll('](/media/', '](https://qusad-prod.com/media/') : summary;
    return { index, name, mode, lang, url, text: name === 'Medium' ? url : [title, body, url].join('\n\n') };
  }
  function exportSelected() {
    const data = selected.map(payload);
    if (!confirm('Скачать материалы для выбранных площадок? Внешней отправки не будет.')) return;
    downloadJson(post.slug + '-channels.json', data);
  }
  return <section className="distribution">
    <h2>Площадки</h2>
    <p>Материалы из опубликованной версии. Выбор площадки открывает предпросмотр. Для каждой отправки нужно отдельное подтверждение.</p>
    <div className="channels">{channels.map(([name, , mode], index) =>
      <label key={name}><input type="checkbox" checked={selected.includes(index)} onChange={event => {
        select(event.target.checked ? [...selected, index] : selected.filter(item => item !== index));
      }} /><span>{name}<small>{mode}</small></span></label>)}</div>
    {selected.map(payload).map(item => <ChannelCard key={item.name} item={item} slug={post.slug} />)}
    <button disabled={!selected.length} onClick={exportSelected}>Скачать выбранные материалы</button>
  </section>;
}

export function Studio() {
  const [view, setView] = useState<'Обзор' | 'Блог' | 'Редактор' | 'Страницы' | 'Заявки' | 'Площадки' | 'Журнал'>('Блог');
  const [query, search] = useState('');
  const [filter, choose] = useState('Все');
  const [loading, setLoading] = useState(true);
  const [mode, layout] = useState('Вместе');
  const [listError, setListError] = useState('');
  const listRequest = useRef<AbortController | null>(null);
  const [jobs, setJobs] = useState<{ site: string; backup: string } | null>(null);
  useEffect(() => {
    if (!server) return;
    const poll = () => api<{ site: string; backup: string }>('status').then(setJobs).catch(() => setJobs(null));
    void poll();
    const timer = setInterval(poll, 5000);
    return () => clearInterval(timer);
  }, []);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [current, setCurrent] = useState<Entry | null>(null);
  const [releaseTime, setReleaseTime] = useState('');
  const [draft, setDraft] = useState(emptyDraft);
  const [lang, setLang] = useState<Locale>('ru');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState({ source: '', html: '' });
  const copy = draft[lang];
  const editor = useRef<HTMLTextAreaElement>(null);
  const [queues, setQueues] = useState<Record<Locale, Attachment[]>>({ ru: [], en: [] });
  const photos = queues[lang];
  function changePhotos(files: Attachment[]) {
    setQueues(previous => ({ ...previous, [lang]: files }));
  }
  async function insertPhotos(selected: Attachment[]) {
    const position = editor.current?.selectionStart ?? copy.markdown.length;
    const updated = new Map<number, Attachment>();
    setBusy(true);
    try {
      const images = [];
      for (const [index, item] of selected.entries()) {
        setNotice(`Загрузка фото ${index + 1} из ${selected.length} · ${item.file.name}`);
        try {
          const path = item.path ?? await uploadImage(item.file);
          updated.set(item.id, { ...item, path, error: undefined });
          images.push({ path, alt: item.alt });
        } catch (error) {
          updated.set(item.id, { ...item, error: error instanceof Error ? error.message : 'Ошибка загрузки' });
        }
      }
      if (images.length !== selected.length) throw Error('Не все файлы загрузились. Повторите вставку или уберите фото с ошибкой. Текст сохранён без изменений.');
      const { markdown, cursor } = insertImages(copy.markdown, position, images);
      update({ markdown });
      changePhotos(photos.filter(item => !updated.has(item.id)));
      setNotice(`Вставлено фото — ${images.length}. Сохраните черновик.`);
      requestAnimationFrame(() => {
        editor.current?.focus();
        editor.current?.setSelectionRange(cursor, cursor);
      });
    } catch (error) {
      changePhotos(photos.map(item => updated.get(item.id) ?? item));
      setNotice(error instanceof Error ? error.message : 'Не удалось вставить фото.');
    } finally { setBusy(false); }
  }
  const pendingPhotos = queues.ru.length + queues.en.length > 0;
  const dirty = JSON.stringify(draft) !== JSON.stringify(current?.draft ?? emptyDraft());
  const ready = locales.every(key => draft[key].ready) && slugPattern.test(draft.slug);
  const live = current?.live;
  const unchanged = live && sameContent(live, draft);
  const locked = !owner && !!current?.scheduled;

  useEffect(() => {
    const controller = new AbortController();
    listRequest.current = controller;
    api<Entry[]>('list', {}, controller.signal)
      .then(items => { if (!controller.signal.aborted) setEntries(items); })
      .catch(() => { if (!controller.signal.aborted) setListError('Не удалось загрузить блог. Обновите страницу.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (busy) return;
    const next = Math.min(...entries.map(item => item.scheduled ? Date.parse(item.scheduled) : Infinity));
    if (!Number.isFinite(next)) return;
    const controller = new AbortController();
    // Check for the released version without replacing edits in progress.
    async function refresh() {
      try {
        const items = await api<Entry[]>('list', {}, controller.signal);
        if (controller.signal.aborted) return;
        setEntries(items);
        if (current?.scheduled) {
          const updated = items.find(item => item.draft.slug === current.draft.slug);
          const released = updated?.live && !updated.scheduled && updated.version === current.version + 1 &&
            sameContent(updated.live, current.draft) && sameContent(updated.draft, current.draft);
          if (updated && updated.version !== current.version && (!dirty || released)) {
            setCurrent(updated);
            if (!dirty) setDraft(updated.draft);
            setNotice('');
          }
        }
      } catch {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 60_000);
      }
    }
    const delay = next - Date.now();
    let timer = setTimeout(refresh, delay > 0 ? Math.min(delay + 1500, 86_400_000) : 15_000);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [entries, busy, current, dirty]);
  useEffect(() => {
    if (!dirty && !pendingPhotos) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, pendingPhotos]);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      api<string>('preview', { markdown: copy.markdown }, controller.signal)
        .then(html => setPreview({ source: copy.markdown, html }))
        .catch(() => {
          if (!controller.signal.aborted) setPreview({ source: copy.markdown, html: 'Предпросмотр недоступен' });
        });
    }, 160);
    return () => { controller.abort(); clearTimeout(timeout); };
  }, [copy.markdown]);

  function open(entry: Entry | null) {
    if ((dirty || pendingPhotos) && !confirm('Отменить несохранённые изменения и очистить очередь фото?')) return;
    setQueues({ ru: [], en: [] });
    setView('Редактор');
    layout('Вместе');
    setCurrent(entry);
    setReleaseTime('');
    setDraft(entry?.draft ?? emptyDraft());
    setNotice('');
    setLang('ru');
  }
  function shared(patch:Pick<Copy,'author'|'category'>) {
    setDraft({...draft,ru:{...draft.ru,...patch,ready:false},en:{...draft.en,...patch,ready:false}});
    setNotice('Автор и рубрика общие для RU и EN. Проверьте обе версии.');
  }
  function update(patch: Partial<Copy>) {
    setDraft({ ...draft, [lang]: { ...copy, ready: false, ...patch } });
    setNotice('');
  }
  async function commit(action: ArticleAction) {
    try {
      if (pendingPhotos && (action === 'publish' || action === 'schedule')) throw Error('Вставьте или уберите отложенные фото в обеих версиях.');
      const scheduled = action === 'schedule' && Number.isFinite(Date.parse(releaseTime)) ? new Date(releaseTime).toISOString() : undefined;
      validateArticle(draft, action, scheduled);
      if (scheduled && !confirm(`Запланировать выпуск RU и EN в блоге на ${new Date(scheduled).toLocaleString('ru')}? Отправки на площадки подтверждаются отдельно.`)) return;
      if (action === 'save' && current?.scheduled && !confirm('Отменить запланированный выпуск и сохранить черновик?')) return;
      if (action === 'publish' && !confirm(`Опубликовать обе версии в хранилище «${backend}»? ${server ? 'Сайт обновится автоматически после проверки сборки.' : 'Изменения попадут в следующую сборку.'}`)) return;
      if (action === 'withdraw' && !confirm(`Снять обе версии с публикации в хранилище «${backend}» и сохранить черновик?`)) return;
      setBusy(true);
      const next = await api<Entry[]>(action, { draft, version: current?.version ?? 0, scheduled });
      if (server && (action === 'publish' || action === 'withdraw')) setJobs(null);
      listRequest.current?.abort();
      setLoading(false);
      setListError('');
      setEntries(next);
      setCurrent(next[0]);
      setDraft(next[0].draft);
      setReleaseTime('');
      if (scheduled) return setNotice('Выпуск запланирован. Сохранение нового черновика отменит расписание.');
      setNotice(action === 'save' ? (pendingPhotos ? 'Текст сохранён. Невставленные фото останутся только в этой вкладке.' : 'Черновик сохранён') : server ? 'База обновлена. Дождитесь сборки сайта.' : action === 'publish' ? 'Обе версии готовы к сборке' : 'Публикация снята');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Не удалось сохранить');
    } finally { setBusy(false); }
  }
  const results = entries.filter(entry =>
    (filter === 'Все' || (filter === 'Опубликованы' && entry.live) || (filter === 'Запланированы' && entry.scheduled) ||
      (filter === 'Черновики' && hasDraft(entry))) &&
    [entry.draft.slug, entry.draft.ru.title, entry.draft.en.title].some(value => value.toLowerCase().includes(query.trim().toLowerCase())));
  const words = copy.markdown.trim().split(/\s+/).filter(Boolean).length;
  function format(left: string, right = left) {
    const field = editor.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    if (copy.markdown.length + left.length + right.length > 160000) return setNotice('Достигнут лимит текста.');
    update({ markdown: copy.markdown.slice(0, start) + left + copy.markdown.slice(start, end) + right + copy.markdown.slice(end) });
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(start + left.length, end + left.length); });
  }
  return <main className="studio">
    <header><strong>QUSAD<span>.prod</span></strong>
      <nav>{(['Обзор', 'Блог', 'Редактор', 'Страницы', 'Заявки', 'Площадки', 'Журнал'] as const).map(page => (owner || !['Заявки','Площадки','Журнал'].includes(page)) &&
        (!files || page !== 'Заявки') && (cloud || !['Площадки','Журнал'].includes(page)) &&
        <button key={page} disabled={busy} aria-pressed={page === view} onClick={() => setView(page)}>{page}{page === 'Редактор' && (dirty || pendingPhotos) ? ' •' : ''}</button>)}</nav>
      <div className="tools">
      <a href="/ru/" target="_blank" rel="noreferrer">Сайт ↗</a>
      {server && <button disabled={busy} onClick={async () => {
        if ((dirty || pendingPhotos) && !confirm('Выйти и потерять несохранённые изменения?')) return;
        try {
          const result = await fetch('/admin/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
          if (result.ok || result.status === 401) return location.reload();
        } catch { /* Show the same message for network failures. */ }
        setNotice('Выход не выполнен. Повторите попытку.');
      }}>Выйти</button>}</div></header>
    {view !== 'Редактор' && notice && <p role="status">{notice}</p>}
    {!owner && <p>Режим редактора · Можно готовить черновики. Выпуск подтверждает владелец.</p>}
    {owner && !files && <InquiryDesk active={view==='Заявки'} cloud={cloud} />}
    {view==='Обзор' && <StudioOverview entries={entries} editing={dirty||pendingPhotos} cloud={cloud}
      blogStatus={loading?'Загрузка…':listError} openPost={open} resume={()=>setView('Редактор')} inquiries={owner && !files?()=>setView('Заявки'):undefined}
      site={server?'Сборка сайта · '+(jobs?jobLabel(jobs.site):'статус недоступен'):'Локальная редакция · Внешние отправки отключены'}/>}
    <PageEditor active={view === 'Страницы'} overview={view==='Обзор'} show={()=>setView('Страницы')} />
    {cloud && owner && view === 'Журнал' && <AuditLog />}
    {view === 'Площадки' && <div className="screen"><Connections /></div>}
    {view === 'Блог' && <section className="screen library">
      <div className="library-title"><h1>Блог <span>{loading || listError ? '…' : entries.length}</span></h1>
        <button className="primary" onClick={() => open(null)}>+ Новая статья</button></div>
      {listError ? <p role="alert">{listError}</p> : entries.length ? <div className="reveal">
        <div className="toolbar">
          <input type="search" aria-label="Поиск статей" placeholder="Заголовок или адрес" value={query} onChange={event => search(event.target.value)} />
          {['Все','Черновики','Запланированы','Опубликованы'].map(key => <button key={key} aria-pressed={filter === key} onClick={() => choose(key)}>{key}</button>)}
        </div>
        {results.map(entry => <button className="entry" key={entry.draft.slug} onClick={() => open(entry)}>
          <span>{entry.draft.ru.title || entry.draft.en.title || entry.draft.slug}<small>/{entry.draft.slug}/</small></span>
          <small>{entry.scheduled ? (entry.live ? 'Обновление' : 'Выпуск') + ' · ' + new Date(entry.scheduled).toLocaleString('ru')
            : entry.live ? 'Опубликовано' : 'Черновик'} · v{entry.version}</small>
          <small>{locales.map(key => key.toUpperCase() + (entry.draft[key].ready ? ' ✓' : ' —')).join('  ')}</small>↗
        </button>)}
        {!results.length && <p>Нет статей по этому запросу.</p>}
      </div> : <div className="empty" aria-busy={loading} aria-label={loading ? 'Загрузка блога' : undefined} role="group">
        <img src={ribbon} alt="" fetchPriority="high" onLoad={event => event.currentTarget.classList.add('loaded')} />
        <div className={loading ? 'placeholder' : 'reveal'} inert={loading}>
        <h2>Первая статья<br />начинается здесь</h2>
        <p>Подготовьте обе версии в редакторе.<br />После публикации на сайте выберите площадки.</p>
        <button onClick={() => setView('Редактор')}>{dirty ? 'Продолжить работу' : 'Открыть редактор'} →</button>
        </div>
      </div>}
      <footer>{backend} {server && jobs && <span>Сборка сайта · {jobLabel(jobs.site)}</span>}</footer>
    </section>}
    <fieldset className="screen" hidden={view !== 'Редактор'} disabled={busy}>
      <div className="toolbar editing">
        <h2>{current ? 'Редактирование' : 'Новая статья'}</h2>
        {!locked && <button disabled={!dirty && !current?.scheduled} onClick={() => commit('save')}>{current?.scheduled ? 'Снять с расписания' : 'Сохранить черновик'}</button>}
        {owner && <button className="primary" disabled={!ready || !!unchanged || pendingPhotos} onClick={() => commit(releaseTime ? 'schedule' : 'publish')}>
          {releaseTime ? 'Запланировать' : current?.live ? 'Обновить' : 'Опубликовать'} RU + EN
        </button>}
      </div>
      <div className="address">
        <label>Адрес<input placeholder="nazvanie-stati" value={draft.slug} readOnly={!!current} maxLength={100}
          onChange={e => setDraft({ ...draft, slug: e.target.value })} /></label>
        <div className="tabs">{locales.map(key => <button key={key} aria-pressed={lang === key} onClick={() => setLang(key)}>
          {key.toUpperCase()} {draft[key].ready && '✓'}</button>)}</div>
        <label><input type="checkbox" checked={copy.ready} disabled={locked || ![copy.title, copy.summary, copy.markdown].every(v => v.trim())}
          onChange={e => update({ ready: e.target.checked })} /> Версия готова</label>
        {owner && <label>Дата выпуска · {Intl.DateTimeFormat().resolvedOptions().timeZone}
          <input type="datetime-local" value={releaseTime} onChange={event => setReleaseTime(event.target.value)} />
        </label>}
        {current?.scheduled && <small>Выпуск версии №{current.version} · {new Date(current.scheduled).toLocaleString('ru')}</small>}
      </div>
      <p className="notice" role="status">{locked ? 'Изменить запланированный выпуск может только владелец.' : notice || (dirty ? 'Есть несохранённые изменения' : ready ? 'Обе версии готовы' : 'Заполните адрес и отметьте готовность RU и EN')}</p>
      <div className="toolbar modes">
        {['Текст','Вместе','Просмотр'].map(label => <button key={label} aria-pressed={mode === label} onClick={() => layout(label)}>{label}</button>)}
        <small>Слов — {words} · {copy.markdown.length.toLocaleString('ru')} / 160 000</small>
      </div>
      <div className="workspace" data-layout={mode}>
        <section inert={locked}>
          <label>Заголовок<input lang={lang} value={copy.title} maxLength={160} onChange={e => update({ title: e.target.value })} /></label>
          <div className="blog-meta">
            <label>Автор<select value={copy.author??'studio'} onChange={e=>shared({author:e.target.value as Copy['author']})}>
              <option value="studio">QUSAD.prod Studio</option><option value="founder">Дмитрий Островский</option>
            </select></label>
            <label>Рубрика<select value={copy.category??'article'} onChange={e=>shared({category:e.target.value as Copy['category']})}>
              {Object.entries(categories).map(([id,name])=><option key={id} value={id}>{name.ru}</option>)}
            </select></label>
          </div>
          <label>Тема · {lang.toUpperCase()} (необязательно)<input value={copy.topic??''} lang={lang} maxLength={80} onChange={e=>update({topic:e.target.value})}/></label>
          <label>Краткое описание<textarea lang={lang} rows={3} value={copy.summary} maxLength={400} onChange={e => update({ summary: e.target.value })} /></label>
          <PhotoQueue files={photos} change={changePhotos} insert={insertPhotos} notice={setNotice} />
          <MediaPicker entries={entries} lang={lang} insert={images=>{
            try {
              const result=insertImages(copy.markdown,editor.current?.selectionStart??copy.markdown.length,images);
              update({markdown:result.markdown});
              requestAnimationFrame(()=>{editor.current?.focus();editor.current?.setSelectionRange(result.cursor,result.cursor);});
            } catch(error){setNotice(String(error));}
          }}/>
          <div className="formats" aria-label="Форматирование">
            <button aria-label="Подзаголовок" title="Подзаголовок" onClick={() => format('## ', '')}>H2</button>
            <button title="Жирный" onClick={() => format('**')}><b>B</b></button>
            <button title="Курсив" onClick={() => format('*')}><i>I</i></button>
            <button onClick={() => format('[', '](https://)')}>Ссылка</button>
            <button onClick={() => format('```\n', '\n```')}>Код</button>
          </div>
          <label>Markdown<textarea ref={editor} className="editor" lang={lang} rows={16} maxLength={160000} value={copy.markdown}
            onChange={e => update({ markdown: e.target.value })} /></label>
          <small>Код — в тройных обратных кавычках. Изображения — ![описание](https://…).</small>
        </section>
        <section className="preview">
          <small>Предпросмотр · {lang.toUpperCase()}</small>
          <article className="prose" lang={lang}>
            <h1>{copy.title}</h1>
            {copy.title && <p>{[categories[copy.category??'article'][lang],copy.topic?.trim(),copy.author==='founder'?(lang==='ru'?'Дмитрий Островский':'Dmitry Ostrovsky'):'QUSAD.prod Studio'].filter(Boolean).join(' · ')}</p>}
            {!copy.title && !copy.markdown && <p>Здесь появится статья по мере ввода текста.</p>}
            <div dangerouslySetInnerHTML={{ __html: preview.source === copy.markdown ? preview.html : '' }} />
          </article>
        </section>
      </div>
      {current?.live && <>
        <div className="toolbar">
          {locales.map(key => <a key={key} href={`/${key}/articles/${current.live!.slug}/`} target="_blank" rel="noreferrer">Открыть {key.toUpperCase()} ↗</a>)}
          {owner && <button onClick={() => commit('withdraw')}>Снять с публикации</button>}
        </div>
        {owner && (!server || (jobs && Number.isFinite(Date.parse(jobs.site)))) &&
          <Distribution key={current.draft.slug + current.version} post={current.live} />}
      </>}
    </fieldset>
  </main>;
}
