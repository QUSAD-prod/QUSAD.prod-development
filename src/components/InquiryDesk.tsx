import { useEffect, useState } from 'react';
import { currencies, proposalFields, stages, type Inquiry, type Proposal, type Version } from '../domain/inquiries';
import { api } from '../utils/editorApi';

const fields=Object.keys(proposalFields) as (keyof typeof proposalFields)[];
const when=(date:string)=>new Date(date).toLocaleString('ru');
const blank=(item:Inquiry):Proposal=>({
  contractor:'QUSAD.prod Studio',client:'',goal:'',scope:'',excluded:'',schedule:'',payment:'',expires:'',
  amount:0,currency:item.currency,lang:item.lang,
});

function ProposalSheet({value,id}:{value:Version;id:string}) {
  const ru=value.lang==='ru';
  return <article className="proposal-sheet" lang={value.lang}>
    <small>QUSAD.prod Studio · {id} / v{value.number} · {value.created.slice(0,10)}</small>
    <h1>{ru?'Коммерческое предложение':'Project proposal'}</h1>
    <strong>{new Intl.NumberFormat(value.lang,{style:'currency',currency:value.currency}).format(value.amount)}</strong>
    {fields.map(key=><section key={key}><h3>{proposalFields[key][ru?0:1]}</h3><p>{value[key]}</p></section>)}
    <small>{ru?'Тестовый документ · Не для отправки':'Sample document · Internal use only'}</small>
  </article>;
}

type FormName='record'|'proposal';
type Changes=Record<FormName,boolean>;
const clean={record:false,proposal:false};

function RecordEditor({item,onSave,changes,mark,lock,busy}:{
  item:Inquiry;onSave:(item:Inquiry)=>void;changes:Changes;mark:(name:FormName,dirty:boolean)=>void;
  busy:boolean;lock:(value:boolean)=>void;
}) {
  const [proposal,edit]=useState<Proposal>(item.proposals[0]??blank(item));
  const [preview,show]=useState(item.proposals[0]);

  const [error,report]=useState('');
  async function save(action:string,data:object) {
    lock(true);
    report('');
    try {
      const updated=await api<Inquiry>(action,{id:item.id,version:item.version,...data});
      onSave(updated);
      mark(action==='saveProposal'?'proposal':'record',false);
      if(action==='saveProposal') {show(updated.proposals[0]);edit(updated.proposals[0]);}
      return true;
    } catch(e) { report(String(e));return false; }
    finally { lock(false); }
  }
  return <fieldset disabled={busy}>
    <div className="toolbar">
      <strong>{item.id} · {item.subject}</strong>
      <small>{item.origin} · {item.lang.toUpperCase()} · {item.currency} · {when(item.created)}</small>
    </div>
    <form className="inquiry-edit" onChange={()=>mark('record',true)} onSubmit={async e=>{
      e.preventDefault();
      const form=e.currentTarget;
      const saved=await save('saveInquiry',Object.fromEntries(new FormData(form)));
      if(saved) form.querySelector('textarea')!.value='';
    }}>
      <label>Статус<select name="status" defaultValue={item.status}>{stages.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Ответственный<input name="owner" defaultValue={item.owner} maxLength={80} required/></label>
      <label>Напомнить в списке<input name="reminder" type="date" defaultValue={item.reminder}/></label>
      <label>Внутренняя заметка<textarea name="note" maxLength={2000}/></label>
      <button className="primary">Сохранить изменения</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <details>
      <summary>История · {item.history.length}</summary>
      {item.history.map(h=><p key={h.time}>{when(h.time)} · {h.status} · {h.owner} {h.reminder} {h.note}</p>)}
    </details>
    <h2>Коммерческое предложение</h2>
    <form className="inquiry-edit" onChange={()=>mark('proposal',true)} onSubmit={e=>{e.preventDefault();void save('saveProposal',{proposal});}}>
      <div className="toolbar">
        <select aria-label="Язык предложения" value={proposal.lang} onChange={e=>edit({...proposal,lang:e.target.value==='en'?'en':'ru'})}>
          <option value="ru">Русский</option><option value="en">English</option>
        </select>
        <input aria-label="Сумма" required type="number" placeholder="Сумма" min={1} max={999999999999} value={proposal.amount||''}
          onChange={e=>edit({...proposal,amount:Number(e.target.value)})}/>
        <select aria-label="Валюта" value={proposal.currency} onChange={e=>edit({...proposal,currency:e.target.value as Proposal['currency']})}>
          {currencies.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>
      {fields.map(key=><label key={key}>{proposalFields[key][0]}
        {key==='expires'?<input type="date" required value={proposal[key]} onChange={e=>edit({...proposal,expires:e.target.value})}/>:
        <textarea required maxLength={3000} rows={2} value={proposal[key]} onChange={e=>edit({...proposal,[key]:e.target.value})}/>}
      </label>)}
      <button className="primary">Сохранить новую версию</button>
      {error && <p>{error}</p>}
    </form>
    {preview && <>
      <div className="toolbar">
        <select aria-label="Версия предложения" value={preview.number} onChange={e=>show(item.proposals.find(p=>p.number===Number(e.target.value))!)}>
          {item.proposals.map(p=><option key={p.number} value={p.number}>№{p.number} · {when(p.created)} · {p.amount} {p.currency}</option>)}
        </select>
        <button onClick={()=>{
          if(changes.proposal&&!confirm('Заменить несохранённый текст выбранной версией?'))return;
          edit(preview);mark('proposal',preview.number!==item.proposals[0].number);
        }}>В редактор</button>
        <button onClick={()=>window.print()}>Печать / PDF</button>
      </div>
      <ProposalSheet value={preview} id={item.id}/>
    </>}
  </fieldset>;
}

export function InquiryDesk({active}:{active:boolean}) {
  const [items,set]=useState<Inquiry[]>();
  const [current,select]=useState('');
  const [status,filter]=useState('');
  const [error,report]=useState('');
  const [refresh,reload]=useState(0);
  const [changes,change]=useState(clean);
  const [busy,lock]=useState(false);
  const dirty=changes.record||changes.proposal;
  const [epoch,reset]=useState(0);
  function discard() {
    if(busy || (dirty && !confirm('Отменить несохранённые изменения в заявке и предложении?')))return false;
    change(clean);reset(n=>n+1);return true;
  }
  useEffect(()=>{
    if(!dirty)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[dirty]);
  useEffect(()=>{
    if(!active||dirty||busy)return;
    const controller=new AbortController();
    api<Inquiry[]>('inquiries',{},controller.signal).then(result=>{
      if(!controller.signal.aborted){set(result);report('');reset(n=>n+1);}
    }).catch(e=>{
      if(!controller.signal.aborted)report(String(e));
    });
    return ()=>controller.abort();
  },[active,refresh,dirty,busy]);
  const visible=items?.filter(i=>!status||i.status===status);
  const chosen=visible?.find(i=>i.id===current)??visible?.[0];
  const today=new Date().toLocaleDateString('sv-SE');
  return <section className="screen inquiry-desk" hidden={!active}>
    <div className="toolbar">
      <h2>Заявки</h2>
      <select aria-label="Фильтр по статусу" value={status} disabled={busy} onChange={e=>{if(discard())filter(e.target.value);}}>
        <option value="">Все статусы</option>{stages.map(s=><option key={s}>{s}</option>)}
      </select>
      <button disabled={busy} onClick={()=>{if(discard())reload(refresh+1);}}>Обновить</button>
      <a target="_blank" rel="noreferrer" href="/ru/contact/">Короткая форма ↗</a>
      <a target="_blank" rel="noreferrer" href="/ru/brief/">Бриф ↗</a>
    </div>
    {dirty && <p role="status">Есть несохранённые изменения{changes.record?' в заявке':''}{changes.record&&changes.proposal?' и':''}{changes.proposal?' в предложении':''}.</p>}
    <p>Локальная проверка. Используйте вымышленные данные. Внешние уведомления отключены.</p>
    {error && <p role="alert">{error}</p>}
    {!items && !error && <p role="status">Загружаем заявки…</p>}
    {visible?.length===0 && <p>{status?'Нет заявок с таким статусом.':'Создайте тестовую заявку на последнем шаге формы.'}</p>}
    <div className="inquiry-columns">
      <div>{visible?.map(i=><button key={i.id} disabled={busy} onClick={()=>{if(i!==chosen&&discard())select(i.id);}} aria-pressed={i===chosen}>
        {i.id} · {i.subject}<br/>{i.status} {i.reminder && i.reminder<=today && ' · Напоминание'}
      </button>)}</div>
      {chosen && <RecordEditor key={chosen.id+epoch} item={chosen} busy={busy} lock={lock} changes={changes}
        mark={(name,value)=>change(old=>({...old,[name]:value}))}
        onSave={updated=>{
          if(status && status!==updated.status)filter('');
          select(updated.id);
          set(prev=>prev?.map(i=>i.id===updated.id?updated:i));
        }}/>}
    </div>
  </section>;
}
