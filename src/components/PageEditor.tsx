import { pageMeta } from '../domain/pageMeta';
import { PageQueue } from './StudioOverview';
import { CaseEditor } from './CaseEditor';
import { TeamEditor } from './TeamEditor';
import { PriceEditor } from './PriceEditor';
import { PagePreview } from './PagePreview';
import { useEffect, useState } from 'react';
import type { PageRecord, Revision } from '../../publishing/pageContent';
import type { Page } from '../../publishing/studioPages';
import { locales, type Locale } from '../../publishing/model';
import { api } from '../utils/editorApi';

type Library = { templates: Record<string, Page>, records: Record<string, PageRecord> };
const owner = document.documentElement.dataset.role !== 'editor';
const unchecked = { ru: false, en: false };
const empty = () => ({ru: '', en: ''});

export function PageEditor({active,overview,show}: {active:boolean; overview:boolean; show:()=>void}) {
  const [library, setLibrary] = useState<Library>();
  const [path, select] = useState('studio/');
  const [edited, edit] = useState<Page>();
  const [lang, language] = useState<Locale>('ru');
  const [approved, approve] = useState(unchecked);
  const [scheduled, schedule] = useState('');
  const [conflict, compare] = useState<PageRecord>();
  const [history, versions] = useState<Revision[]>([]);
  const [notice, report] = useState('');
  const [busy, lock] = useState(false);
  const [retry, reload] = useState(0);
  const record = library?.records[path];
  const value = edited ?? record?.draft.value ?? library?.templates[path];
  const locked = !owner && !!record?.draft.scheduled;
  const fetchPages=overview || (active && !library);
  const preserve=!!edited || busy;
  const [refreshError,failRefresh]=useState(false);
  useEffect(() => {
    if (!fetchPages) return;
    const controller = new AbortController();
    api<Library>('pages', {}, controller.signal).then(next=>{
      if(controller.signal.aborted)return;
      failRefresh(false);
      if(!preserve){approve(unchecked);versions([]);schedule('');compare(undefined);}
      setLibrary(old=>{
        if(!old||!preserve)return next;
        const records={...next.records};
        if(old.records[path])records[path]=old.records[path];else delete records[path];
        return {...next,records};
      });
    }).catch(error => {
      if (!controller.signal.aborted) {failRefresh(true); report(String(error));}
    });
    return () => controller.abort();
  }, [fetchPages, retry, preserve, path]);
  useEffect(() => {
    if (!edited) return;
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [edited]);
  if (!active && !overview) return null;
  if (!library || !value) return <p role="status">{notice || 'Загрузка страниц…'} {notice &&
    <button onClick={()=>{report('');reload(retry+1);}}>Повторить</button>}</p>;

  const seo=value.seo??{title:empty(),description:empty()};
  const snippet=pageMeta(value,lang);
  function change(next?: Page) {
    edit(next);
    approve(unchecked);
    report('');
  }
  function navigate(next:string) {
    if (path!==next) {
      if(edited && !confirm('Отменить несохранённые изменения?'))return;
      select(next); change(); versions([]); schedule('');compare(undefined);
    }
    show();
  }
  if(overview) return <fieldset disabled={busy}>
    {refreshError && <p role="alert">Не удалось обновить список страниц. <button onClick={()=>reload(retry+1)}>Повторить</button></p>}
    <PageQueue records={library.records} open={navigate} editing={edited?path:undefined}/></fieldset>;
  function rearrange(i: number, offset: number) {
    const rows = [...value!.rows];
    const [item] = rows.splice(i, 1);
    if (offset) rows.splice(i + offset, 0, item);
    change({...value!, rows});
  }
  async function submit(action: 'history' | 'draft' | 'publish') {
    const publish = action === 'publish';
    if (publish && scheduled && !(Date.parse(scheduled)>Date.now())) return report('Выберите время в будущем.');
    if (publish && !confirm('Опубликовать обе версии раздела «'+library!.templates[path].title.ru+'» '+(scheduled?new Date(scheduled).toLocaleString('ru'):'сейчас')+'?')) return;
    if (action==='draft' && record?.draft.scheduled && !confirm('Отменить запланированную публикацию и сохранить черновик?')) return;
    lock(true);
    report('');
    try {
      if (action === 'history') {
        const list = await api<Revision[]>('pageHistory', {path});
        versions(list);
        if (!list.length) report('Нет сохранённых версий.');
        return;
      }
      const result = await api<PageRecord>('savePage', {path, value, approved, publish, scheduled:publish&&scheduled?new Date(scheduled).toISOString():undefined, version: record?.draft.version ?? 0});
      setLibrary({...library!, records:{...library!.records, [path]:result}});
      change();
      versions([]);
      schedule('');
      compare(undefined);
      report(result.draft.scheduled ? 'Публикация запланирована.' : publish ? 'Версия передана на публикацию.' : 'Черновик сохранён.');
    } catch (error) {
      report(String(error));
      if(String(error).includes('Версия изменилась')) {
        const updated=await api<Library>('pages').catch(()=>undefined);
        if(updated?.records[path])compare(updated.records[path]);
      }
    }
    finally { lock(false); }
  }
  function field(label: string, text: Page['title'], max: number, update: (next: Page['title'])=>void) {
    return <label>{label}<textarea rows={max===120 ? 2 : 4} maxLength={max} value={text[lang]}
      onChange={e=>update({...text, [lang]:e.target.value})}/></label>;
  }
  return <fieldset className="screen page-editor" disabled={busy}>
    <div className="toolbar">
      <select aria-label="Страница" value={path} onChange={e=>navigate(e.target.value)}>{Object.entries(library.templates).map(([key,page])=>
        <option key={key} value={key}>{page.title.ru}{!key.startsWith('@') && ' · /'+key}</option>)}</select>
      {locales.map(l=><button key={l} aria-pressed={lang===l} onClick={()=>language(l)}>{l.toUpperCase()}</button>)}
      <a target="_blank" rel="noreferrer" href={'/'+lang+'/'+(path.startsWith('@')?'':path==='team/'?'studio/#team':path)}>На сайте ↗</a>
    </div>
    <div className="toolbar">
      <span>{edited ? 'Есть изменения' : record ? 'Версия '+record.draft.version : 'Исходная версия'}</span>
      <button disabled={locked} onClick={()=>submit('history')}>История</button>
      <button disabled={(!edited && !record?.draft.scheduled) || locked} onClick={()=>submit('draft')}>{record?.draft.scheduled?'Снять с расписания':'Сохранить черновик'}</button>
      {owner && <>
      <label>Дата выпуска · {Intl.DateTimeFormat().resolvedOptions().timeZone} <input type="datetime-local" value={scheduled} onChange={e=>schedule(e.target.value)}/></label>
      {locales.map(l=><label key={l}><input type="checkbox" checked={approved[l]}
        onChange={e=>approve({...approved,[l]:e.target.checked})}/> {l.toUpperCase()} проверен</label>)}
      <button className="primary" disabled={!approved.ru || !approved.en} onClick={()=>submit('publish')}>{scheduled?'Запланировать':'Опубликовать сейчас'}</button>
      </>}
    </div>
    {record?.draft.scheduled && <p>Публикация версии №{record.draft.version} · {new Date(record.draft.scheduled).toLocaleString('ru')}</p>}
    {locked && <p role="status">Запланированную страницу может изменить только владелец. Доступен просмотр обеих версий.</p>}
    <fieldset disabled={locked} className="page-content">
    {conflict && <section className="version-conflict">
      <h2>Появилась версия №{conflict.draft.version}</h2>
      <p>Слева ваши изменения, справа сохранённое содержимое. После выбора понадобится повторное подтверждение публикации.</p>
      <div className="workspace" data-layout="Вместе">{[value,conflict.draft.value].map((v,i)=>
        <pre key={i}>{JSON.stringify(v,null,2)}</pre>)}</div>
      <div className="toolbar">{['Оставить мой текст','Открыть сохранённый'].map((label,i)=><button key={label} onClick={()=>{
        setLibrary({...library,records:{...library.records,[path]:conflict}});
        change(i===0?value:undefined);compare(undefined);versions([]);schedule('');
      }}>{label}</button>)}</div>
    </section>}
    {notice && <p role="status">{notice}</p>}
    {!!history.length && <div className="toolbar">
      <select aria-label="Восстановить версию" value="" onChange={e=>{
        const item = history.find(r=>String(r.version)===e.target.value);
        if (confirm('Заменить содержимое редактора? Публикация на сайте не изменится.')) change(item?.value ?? library.templates[path]);
      }}>
        <option value="" disabled>Загрузить в редактор…</option>
        <option value="initial">Исходная версия</option>
        {history.map(r=><option key={r.version} value={r.version}>№{r.version} · {new Date(r.date).toLocaleString('ru')} · {r.published?'Публикация':r.scheduled?'По расписанию':'Черновик'}</option>)}
      </select>
    </div>}
    {path.startsWith('@') || path==='team/dmitry-ostrovsky/' ? <div className="workspace" data-layout="Вместе">
      <section>
        <h2>{value.title.ru}</h2>
        {value.rows.map((row,index)=><div key={row.path}>
          {field(row.lead!.ru,row.title,row.path?.startsWith('hero.line')?24:row.path?.startsWith('nav.')?30:800,
            title=>change({...value,rows:value.rows.map((r,i)=>index===i?{...r,title}:r)}))}
        </div>)}
      </section>
      <section className="preview" lang={lang}>
        <h2>{value.title[lang]}</h2>
        {value.rows.map(row=><p key={row.path}>{row.title[lang]}</p>)}
      </section>
    </div> : path==='projects/'?<CaseEditor value={value} team={library.records['team/']?.draft.value ?? library.templates['team/']} lang={lang} change={change} move={rearrange}/>
      : path==='team/'?<TeamEditor value={value} lang={lang} change={change} move={rearrange}/>
      :<div className="workspace" data-layout="Вместе">
      <section>
        {field('Заголовок страницы',value.title,120,title=>change({...value,title}))}
        {field('Вступление',value.lead,400,lead=>change({...value,lead}))}
        <details className="page-seo">
          <summary>Поиск и соцсети · {lang.toUpperCase()}</summary>
          <p>Пустые поля берут текст из заголовка и вступления. Поисковики могут изменить подпись в выдаче.</p>
          {field('Заголовок в выдаче',seo.title,120,title=>change({...value,seo:{...seo,title}}))}
          {field('Описание в выдаче',seo.description,320,description=>change({...value,seo:{...seo,description}}))}
          <div lang={lang}>
            <small>qusad-prod.com/{lang}/{path==='team/'?'studio/#team':path}</small>
            <strong>{snippet.title}</strong>
            <p>{snippet.description}</p>
          </div>
        </details>
        {path.startsWith('services/') && <PriceEditor prices={value.prices} update={prices=>change({...value,prices})}/>}
        {value.rows.map((row,i)=>{
          const patch = (data:Partial<typeof row>)=>change({...value,rows:value.rows.map((r,j)=>i===j?{...row,...data}:r)});
          return <div key={i} className="page-block">
            <div className="toolbar">
              <strong>Блок {i+1}</strong>
              <select aria-label="Вид блока" value={row.layout??'row'} onChange={e=>patch({layout:e.target.value as typeof row.layout})}>
                <option value="row">Строка</option><option value="highlight">Выделение</option>
                {!row.path && row.lead && !(path==='studio/' && row.person) && <option value="faq">Вопрос и ответ</option>}
              </select>
              <button aria-label="Поднять блок" disabled={!i} onClick={()=>rearrange(i,-1)}>↑</button>
              <button aria-label="Опустить блок" disabled={i===value.rows.length-1} onClick={()=>rearrange(i,1)}>↓</button>
              <button onClick={()=>patch({hidden:!row.hidden})}>{row.hidden?'Показать':'Скрыть'}</button>
              {!row.path && <button disabled={value.rows.length===1} onClick={()=>{if(confirm('Удалить блок на обоих языках?')) rearrange(i,0);}}>Удалить</button>}
            </div>
            {field('Название',row.title,120,title=>patch({title}))}
            {row.lead && field('Описание',row.lead,1200,lead=>patch({lead}))}
            {row.path && <small>/{lang}/{row.path}</small>}
          </div>;
        })}
        <button disabled={value.rows.length>=24} onClick={()=>change({...value,rows:[...value.rows,{title:empty(),lead:empty()}]})}>Добавить блок</button>
      </section>
      <PagePreview path={path} value={value} lang={lang}/>
    </div>}
    </fieldset>
  </fieldset>;
}
