import { useState } from 'react';
import { currencies, type Currency } from '../domain/inquiries';
import { units, type Minimum, type PriceBook } from '../domain/pricing';

export function PriceEditor({prices={},update}:{prices?:PriceBook;update:(prices:PriceBook)=>void}) {
  const [code,select]=useState<Currency>('RUB');
  const current=prices[code];
  function patch(data:Partial<Minimum>){
    update({...prices,[code]:{amount:0,scope:{ru:'',en:''},unit:'project',...current,approved:false,...data}});
  }
  return <details className="price-editor"><summary>Стоимость · {currencies.filter(c=>prices[c]?.approved).length} из 3 валют</summary>
    <div className="toolbar">{currencies.map(c=><button key={c} aria-pressed={c===code} onClick={()=>select(c)}>{c}</button>)}</div>
    <p>Если сумма не подтверждена, на сайте останется индивидуальная оценка. Каждая валюта задаётся отдельно.</p>
    <label>Минимум в {code}<input type="number" min={1} value={current?.amount||''} onChange={e=>{
      if(!e.target.value) {const next={...prices};delete next[code];update(next);}
      else patch({amount:Number(e.target.value)});
    }}/></label>
    {current && <>
      <label>Единица <select value={current.unit} onChange={e=>patch({unit:e.target.value as Minimum['unit']})}>
        {Object.entries(units).map(([key,title])=><option key={key} value={key}>{title.ru}</option>)}
      </select></label>
      {(['ru','en'] as const).map(lang=><label key={lang}>Что входит в минимум · {lang.toUpperCase()}
        <textarea maxLength={280} value={current.scope[lang]} onChange={e=>patch({scope:{...current.scope,[lang]:e.target.value}})}/>
      </label>)}
      <label><input type="checkbox" checked={current.approved} disabled={!current.scope.ru.trim()||!current.scope.en.trim()} onChange={e=>patch({approved:e.target.checked})}/> Показывать минимум в {code}</label>
    </>}
  </details>;
}
