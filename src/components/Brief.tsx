import { currencies, terms } from '../domain/inquiries';
import { api } from '../utils/editorApi';
import { useRef, useState } from 'react';
import { directions, telegramService } from '../domain/studio';
import { readStorage, writeStorage } from '../utils/storage';

const lang=document.documentElement.lang==='ru'?'ru':'en';
const tr=(ru:string,en:string)=>lang==='ru'?ru:en;
const params=new URLSearchParams(location.search);
const services=[...directions,telegramService].map(d=>[d.id,d.title[lang]]).concat(
  ['flutter','android','ios','react','vue'].map((id,i)=>[id,['Flutter','Android','iOS','React','Vue'][i]]),
  [['other',tr('Другая задача','Other')],['unsure',tr('Нужна консультация','Help me decide')]]);
const source=['case','industry'].map(k=>{
  const id=params.get(k);
  return id && /^[a-z0-9-]{1,80}$/.test(id) ? 'https://qusad-prod.com/'+lang+'/'+(k==='case'?'projects':'industries')+'/'+id+'/' : '';
}).find(Boolean);

const platforms=['Web','iOS','Android','Desktop','Telegram','API',tr('Нужна рекомендация','Recommend a platform')];
const stages=[tr('Идея','Idea'),tr('Есть макеты','Designs ready'),tr('Есть прототип','Prototype'),tr('Продукт работает','Live product')];
const labels=[tr('Задача','Goal'),tr('Платформы','Platforms'),tr('Стадия','Stage'),tr('Бюджет','Budget'),tr('Сроки','Timeline'),tr('Контакты','Contact details'),tr('Проверка','Review')];

export function Brief({short}:{short:boolean}) {
  const [receipt,confirm]=useState('');
  const [pending,wait]=useState(false);
  const requestId=useRef('');
  const [step,move]=useState(0);
  const [selected,choose]=useState<string[]>([]);
  const [draft,setDraft]=useState({
    service:services.find(([id])=>id===params.get('service'))?.[0]??'unsure',
    goal:'',stage:stages[0],budget:'',date:'',contact:'',name:'',materials:'',
    currency:currencies.find(c=>c===readStorage('brief-currency'))??tr('RUB','USD'),
  });
  const [unknown,setUnknown]=useState(true);
  const [message,setMessage]=useState('');
  const heading=useRef<HTMLHeadingElement>(null);
  const steps=short?[0,6]:[0,1,2,3,4,5,6];
  const at=steps[step];
  const review=at===6;
  function go(next:number){
    move(next);
    setMessage('');
    requestAnimationFrame(()=>heading.current?.focus());
  }
  function field(key:keyof typeof draft) {
    return {value:draft[key],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>{
      const value=e.target.value;
      if(key==='currency') writeStorage('brief-currency',value);
      setDraft(prev=>({...prev,[key]:value}));
    }};
  }
  const contacts=<>
    <label>{tr('Как с вами связаться?','How can we reach you?')}<input required pattern=".*\S.*" maxLength={150} placeholder={tr('Почта или Telegram','Email or Telegram')} {...field('contact')}/></label>
    <label>{tr('Имя, если хотите','Name (optional)')}<input maxLength={100} {...field('name')}/></label>
  </>;
  const unknownLabel=tr('Пока не знаю','Not sure yet');
  const summary=[
    source,
    !short && services.find(([id])=>id===draft.service)?.[1],
    draft.goal.trim(),
    !short && labels[1]+' · '+selected.join(', '),
    !short && labels[2]+' · '+draft.stage,
    !short && labels[3]+' · '+(unknown?unknownLabel:draft.budget+' '+draft.currency),
    !short && labels[4]+' · '+(draft.date.trim()||unknownLabel),
    draft.materials.trim(),draft.name.trim(),draft.contact.trim(),
  ].filter(Boolean).join('\n\n');
  async function demo(){
    if(pending||receipt) return;
    wait(true);
    try {
      requestId.current ||= crypto.randomUUID();
      const result=await api<{id:string}>('demoInquiry',{
        lang,terms,origin:short?'contact':'brief',service:draft.service,currency:draft.currency,requestId:requestId.current,
      });
      confirm(result.id);
    } catch (error) {setMessage(String(error));}
    finally {wait(false);}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([summary],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='QUSAD-prod-brief-'+lang+'.txt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  return <form className="brief" autoComplete="off" onSubmit={e=>{
    e.preventDefault();
    if (review) return;
    if (at===0 && !draft.goal.trim()) return setMessage(tr('Опишите задачу.','Please describe your goal.'));
    if (at===1 && !selected.length) return setMessage(tr('Выберите хотя бы один вариант.','Choose at least one option.'));
    go(step+1);
  }}>
    <small>{step+1} / {steps.length}</small>
    <h2 tabIndex={-1} ref={heading}>{labels[at]}</h2>
    <div key={at}>
      {at===0 && <>
        {source && <p>{tr('По теме','Related page')} · <a href={new URL(source).pathname} target="_blank" rel="noreferrer">{source.split('/').at(-2)} ↗</a></p>}
        {!short && <label>{tr('Направление','Service')}<select {...field('service')}>{services.map(([id,text])=><option key={id} value={id}>{text}</option>)}</select></label>}
        <label>{tr('Что хотите сделать?','What would you like to build?')}<textarea required rows={4} maxLength={4000} {...field('goal')}/></label>
        {short && contacts}
      </>}
      {at===1 && <div className="brief-options">{platforms.map(option=><button type="button" key={option} aria-pressed={selected.includes(option)} onClick={()=>{
        choose(selected.includes(option)?selected.filter(v=>v!==option):option===platforms.at(-1)?[option]:[...selected.filter(v=>v!==platforms.at(-1)),option]);
      }}>{option}</button>)}</div>}
      {at===2 && <div className="brief-options">{stages.map(option=><button type="button" key={option} aria-pressed={draft.stage===option} onClick={()=>setDraft({...draft,stage:option})}>{option}</button>)}</div>}
      {at===3 && <>
        <label>{tr('Валюта','Currency')}<select {...field('currency')}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
        <label><input type="checkbox" checked={unknown} onChange={e=>setUnknown(e.target.checked)}/> {unknownLabel}</label>
        {!unknown && <label>{tr('Ориентировочная сумма','Budget estimate')}<input required type="number" min="1" max="999999999999" {...field('budget')}/></label>}
      </>}
      {at===4 && <label>{tr('Когда нужен результат? Можно пропустить.','When do you need it? (optional)')}<input maxLength={200} {...field('date')}/></label>}
      {at===5 && <>{contacts}<label>{tr('Ссылки на материалы без паролей, если есть','Public links to materials (optional)')}<textarea rows={3} maxLength={1200} {...field('materials')}/></label></>}
      {review && <p className="brief-summary">{summary}</p>}
    </div>
    <p role="status">{message}</p>
    <div className="studio-links">
      {step>0 && <button className="btn btn--secondary" type="button" onClick={()=>go(step-1)}>← {tr('Назад','Back')}</button>}
      {review ? <button className="btn btn--primary" key="download" type="button" onClick={download}>{tr('Скачать бриф','Download brief')} ↓</button> :
        <button className="btn btn--primary" key="next" type="submit">{steps[step+1]===6?labels[6]:tr('Далее','Next')} →</button>}
    </div>
    {review && import.meta.env.MODE==='studio' && <aside className="demo-inquiry">
      {receipt?<p role="status">{tr('Тестовая заявка создана','Demo inquiry created')} · {receipt}</p>:<>
        <p>{tr('В локальную админку попадут только направление, язык, валюта и тип формы. Текст и контакты не передаются.','Only service, language, currency and form type go to the local admin. No contact details or free text are sent.')}</p>
        <button type="button" className="btn btn--secondary" disabled={pending} onClick={demo}>{tr('Создать тестовую заявку','Create demo inquiry')}</button>
      </>}
    </aside>}
    <p className="brief-note">{tr('Данные остаются в этой вкладке. Скачайте бриф и отправьте его студии удобным способом.','Your details stay in this tab. Download the brief and share it with the studio when ready.')}</p>
  </form>;
}
