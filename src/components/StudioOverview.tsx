import { useEffect, useState } from 'react';
import type { Inquiry } from '../domain/inquiries';
import { locales, type Entry } from '../../publishing/model';
import type { PageRecord } from '../../publishing/pageContent';
import { api } from '../utils/editorApi';

function InquirySummary({open}:{open:()=>void}) {
  const [items,set]=useState<Inquiry[]>();
  const [failed,fail]=useState(false);
  useEffect(()=>{
    const request=new AbortController();
    api<Inquiry[]>('inquiries',{},request.signal).then(set).catch(()=>{if(!request.signal.aborted)fail(true);});
    return ()=>request.abort();
  },[]);
  const today=new Date().toLocaleDateString('sv-SE');
  return <section><h2>Заявки · локально</h2>
    <button onClick={open}>{failed?'Не удалось получить заявки':items?
      'Новых — '+items.filter(i=>i.status==='Новая').length+' · Напоминаний на сегодня и раньше — '+items.filter(i=>i.reminder&&i.reminder<=today).length:'Загрузка…'} →</button>
  </section>;
}

type Props={
  entries:Entry[]; blogStatus:string; site:string; editing:boolean;
  openPost:(entry:Entry)=>void; resume:()=>void; inquiries:()=>void;
};
export function StudioOverview({entries,blogStatus,site,editing,openPost,resume,inquiries}:Props) {
  const drafts=entries.filter(({draft,live})=>!live || locales.some(lang=>{
    return JSON.stringify(draft[lang])!==JSON.stringify(live[lang]);
  }));
  return <div className="screen studio-overview">
    <h1>Обзор</h1>
    <p>{site}</p>
    <section><h2>Блог</h2>
      {editing && <button onClick={resume}>Продолжить работу в редакторе →</button>}
      {blogStatus?<p role="status">{blogStatus}</p>:<>
        <p>На сайте — {entries.filter(entry=>entry.live).length} · Черновиков — {drafts.length}</p>
        {drafts.map(entry=><button key={entry.draft.slug} onClick={()=>openPost(entry)}>
          {entry.draft.ru.title||entry.draft.en.title||entry.draft.slug} →</button>)}
      </>}
    </section>
    {import.meta.env.MODE==='studio' && <InquirySummary open={inquiries}/>}
  </div>;
}

export function PageQueue({records,open,editing}:{records:Record<string,PageRecord>;open:(path:string)=>void;editing?:string}) {
  const pending=Object.entries(records).filter(([,r])=>!r.draft.published)
    .sort(([,a],[,b])=>(a.draft.scheduled??'z').localeCompare(b.draft.scheduled??'z')||b.draft.date.localeCompare(a.draft.date));
  return <section className="studio-overview">
    <h2>Страницы и расписание</h2>
    {editing && <button onClick={()=>open(editing)}>Продолжить правки · /{editing} →</button>}
    {!pending.length && <p>Нет сохранённых черновиков и запланированных публикаций.</p>}
    {pending.map(([path,{draft}])=><button key={path} onClick={()=>open(path)}>
      <span>{draft.value.title.ru||path} →</span>
      <small>{draft.scheduled?new Date(draft.scheduled).toLocaleString('ru'):'Черновик'} · /{path}</small>
    </button>)}
  </section>;
}
