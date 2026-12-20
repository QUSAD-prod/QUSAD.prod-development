import { useEffect, useState } from 'react';
import type { Inquiry } from '../domain/inquiries';
import { locales, type Entry } from '../../publishing/model';
import type { PageRecord } from '../../publishing/pageContent';
import { api } from '../utils/editorApi';

type Summary = Pick<Inquiry,'status'|'reminder'>;
function InquirySummary({open,cloud}:{open:()=>void;cloud:boolean}) {
  const [items,set]=useState<Summary[]>();
  const [failed,fail]=useState(false);
  useEffect(()=>{
    const request=new AbortController();
    api<Summary[]>(cloud?'inquirySummary':'inquiries',{},request.signal).then(set).catch(()=>{if(!request.signal.aborted)fail(true);});
    return ()=>request.abort();
  },[cloud]);
  const today=new Date().toLocaleDateString('sv-SE');
  return <section><h2>Заявки{!cloud && ' · локально'}</h2>
    <button onClick={open}>{failed?'Не удалось получить заявки':items?
      'Новых — '+items.filter(i=>i.status==='Новая').length+' · Напоминаний на сегодня и раньше — '+items.filter(i=>i.reminder&&i.reminder<=today).length:'Загрузка…'} →</button>
  </section>;
}

type Props={
  entries:Entry[]; blogStatus:string; site:string; editing:boolean; cloud:boolean;
  openPost:(entry:Entry)=>void; resume:()=>void; inquiries?:()=>void;
};
export function StudioOverview({entries,blogStatus,site,editing,openPost,resume,inquiries,cloud}:Props) {
  const planned=entries.filter(entry=>entry.scheduled)
    .sort((a,b)=>a.scheduled!.localeCompare(b.scheduled!));
  const drafts=entries.filter(({draft,live,scheduled})=>!scheduled && (!live || locales.some(lang=>{
    return JSON.stringify(draft[lang])!==JSON.stringify(live[lang]);
  })));
  return <div className="screen studio-overview">
    <h1>Обзор</h1>
    <p>{site}</p>
    <section><h2>Блог</h2>
      {editing && <button onClick={resume}>Продолжить работу в редакторе →</button>}
      {blogStatus?<p role="status">{blogStatus}</p>:<>
        <p>На сайте — {entries.filter(entry=>entry.live).length} · Запланировано — {planned.length} · Черновиков — {drafts.length}</p>
        {planned.map(entry=><button key={entry.draft.slug} onClick={()=>openPost(entry)}>
          <span>{entry.draft.ru.title} →</span>
          <small>{entry.live?'Обновление':'Выпуск'} · {new Date(entry.scheduled!).toLocaleString('ru')}</small>
        </button>)}
        {drafts.map(entry=><button key={entry.draft.slug} onClick={()=>openPost(entry)}>
          {entry.draft.ru.title||entry.draft.en.title||entry.draft.slug} →</button>)}
      </>}
    </section>
    {inquiries && <InquirySummary open={inquiries} cloud={cloud}/>}
  </div>;
}

export function PageQueue({records,open,editing}:{records:Record<string,PageRecord>;open:(path:string)=>void;editing?:string}) {
  const pending=Object.entries(records).filter(([,r])=>!r.draft.published)
    .sort(([,a],[,b])=>(a.draft.scheduled??'z').localeCompare(b.draft.scheduled??'z')||b.draft.date.localeCompare(a.draft.date));
  return <section className="studio-overview">
    <h2>Страницы и расписание</h2>
    {editing && <button onClick={()=>open(editing)}>Продолжить правки{!editing.startsWith('@') && ' · /'+editing} →</button>}
    {!pending.length && <p>Нет сохранённых черновиков и запланированных публикаций.</p>}
    {pending.map(([path,{draft}])=><button key={path} onClick={()=>open(path)}>
      <span>{draft.value.title.ru||path} →</span>
      <small>{draft.scheduled?new Date(draft.scheduled).toLocaleString('ru'):'Черновик'}{!path.startsWith('@') && ' · /'+path}</small>
    </button>)}
  </section>;
}
