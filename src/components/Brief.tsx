import { currencies, inquiryPlatforms, inquiryStages, privacyTerms, terms } from '../domain/inquiries';
import { useEffect, useRef, useState } from 'react';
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

const platforms=inquiryPlatforms(lang);
const stages=inquiryStages(lang);
const labels=[tr('Задача','Goal'),tr('Платформы','Platforms'),tr('Стадия','Stage'),tr('Бюджет','Budget'),tr('Сроки','Timeline'),tr('Контакты','Contact details'),tr('Проверка','Review')];

const endpoint = '/api/inquiries';
type Mode = 'download' | 'demo' | 'live';

async function deliveryMode(signal: AbortSignal): Promise<Mode> {
  try {
    const response = await fetch(endpoint, { signal, cache: 'no-store', redirect: 'error' });
    if (!response.ok) return 'download';
    const settings = await response.json();
    if (settings.enabled === true && settings.demo === false) return 'live';
    if (import.meta.env.MODE === 'studio' && settings.enabled === false && settings.demo === true) return 'demo';
  } catch {
    // A static build may have no API at all.
  }
  return 'download';
}

export function Brief({short}:{short:boolean}) {
  const [mode,setMode]=useState<Mode>();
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
  const [privacyAccepted,setPrivacyAccepted]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const steps=short?[0,6]:[0,1,2,3,4,5,6];
  const at=steps[step];
  const review=at===6;
  const live=mode==='live';
  const demo=mode==='demo';
  useEffect(()=>{
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(), 8000);
    void deliveryMode(controller.signal).then(setMode).finally(()=>clearTimeout(timeout));
    return ()=>{
      clearTimeout(timeout);
      controller.abort();
    };
  },[]);
  function go(next:number){
    move(next);
    setMessage('');
    setPrivacyAccepted(false);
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
  const budget=unknown?'':String(Number(draft.budget));
  const summary=[
    source,
    !short && services.find(([id])=>id===draft.service)?.[1],
    draft.goal.trim(),
    !short && labels[1]+' · '+selected.join(', '),
    !short && labels[2]+' · '+draft.stage,
    !short && labels[3]+' · '+(unknown?unknownLabel:budget+' '+draft.currency),
    !short && labels[4]+' · '+(draft.date.trim()||unknownLabel),
    draft.materials.trim(),draft.name.trim(),draft.contact.trim(),
  ].filter(Boolean).join('\n\n');
  async function submitInquiry(){
    if(pending || receipt || (!demo && !(live && privacyAccepted))) return;
    wait(true);
    setMessage('');
    try {
      // Reuse this key after an ambiguous failure, including a lost confirmation.
      requestId.current ||= crypto.randomUUID();
      const metadata={
        requestId:requestId.current, lang, origin:short?'contact':'brief',
        service:draft.service, currency:draft.currency,
      };
      const payload=demo ? {...metadata, action:'demoInquiry', terms} : {
        ...metadata, terms:privacyTerms, goal:draft.goal.trim(), platforms:selected,
        stage:short?'':draft.stage, budget, date:draft.date.trim(), contact:draft.contact.trim(),
        name:draft.name.trim(), materials:draft.materials.trim(), source:source??'',
      };
      const response=await fetch(demo?'/admin/api':endpoint,{
        method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error',
        body:JSON.stringify(payload), signal:AbortSignal.timeout(20000),
      });
      if(response.status===409){
        requestId.current='';
        setPrivacyAccepted(false);
        return setMessage(tr('Предыдущая версия заявки уже принята. Чтобы отправить изменения отдельной заявкой, подтвердите согласие ещё раз.',
          'We already received the earlier version. To send your edits as a separate enquiry, confirm your consent again.'));
      }
      if(!response.ok) throw Error();
      const result=await response.json();
      if(typeof result?.id!=='string'||!result.id.trim()) throw Error();
      confirm(result.id);
    } catch {
      setMessage(tr('Не удалось подтвердить отправку. Повторите попытку или скачайте бриф.',
        'We couldn’t confirm submission. Try again or download your brief.'));
    }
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
    {!review && <p role="status">{message}</p>}
    {review && (live || demo) && <div className="brief-delivery">
      {receipt ? <p className="brief-receipt" role="status">
        {demo ? tr('Тестовая заявка создана','Demo inquiry created') : tr('Заявка отправлена','Enquiry sent')} · <strong>{receipt}</strong>
      </p> : <>
        {live ? <>
          <label>
            <input type="checkbox" checked={privacyAccepted} disabled={pending} onChange={e=>setPrivacyAccepted(e.target.checked)} />
            {tr('Даю QUSAD.prod Studio согласие на обработку моих данных для ответа на заявку в течение одного календарного года.',
              'I agree that QUSAD.prod Studio may process my data for one calendar year to respond to this enquiry.')}
          </label>
          <a href={`/${lang}/privacy/`} target="_blank" rel="noreferrer">{tr('Политика конфиденциальности','Privacy policy')} ↗</a>
        </> : <p>{tr('В локальную админку попадут только направление, язык, валюта и тип формы. Текст и контакты не передаются.',
          'Only service, language, currency and form type go to the local admin. No contact details or free text are sent.')}</p>}
        <p role="status">{message}</p>
        <button type="button" className="btn btn--primary" disabled={pending||(live&&!privacyAccepted)} onClick={submitInquiry}>
          {pending ? tr('Отправляем…','Sending…') : demo ? tr('Создать тестовую заявку','Create demo inquiry') : tr('Отправить заявку','Send enquiry')}
        </button>
      </>}
    </div>}
    <div className="studio-links">
      {step>0 && !receipt && <button className="btn btn--secondary" type="button" disabled={pending} onClick={()=>go(step-1)}>← {tr('Назад','Back')}</button>}
      {review ? <button className={live||demo?'btn btn--secondary':'btn btn--primary'} key="download" type="button" onClick={download}>{tr('Скачать бриф','Download brief')} ↓</button> :
        <button className="btn btn--primary" key="next" type="submit">{steps[step+1]===6?labels[6]:tr('Далее','Next')} →</button>}
    </div>
    {!receipt && <p className="brief-note">{live ?
      tr('Можно скачать бриф без отправки в студию.','You can download your brief without submitting it.') :
      tr('Скачайте бриф и отправьте его студии удобным способом.','Download the brief and share it with the studio when ready.')}</p>}
  </form>;
}
