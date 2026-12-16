import type { Page } from '../../publishing/studioPages';
import type { Locale } from '../../publishing/model';
import { publicProducts } from '../data/independent';

type Props={value:Page;lang:Locale;change:(next:Page)=>void;move:(index:number,offset:number)=>void};

export function CaseEditor({value,lang,change,move}:Props) {
  const featured=value.rows.filter(r=>r.layout==='highlight'&&!r.hidden);
  function mode(index:number,next:string) {
    const rows=value.rows.map((r,i)=>i===index?{...r,hidden:next==='profile',layout:next==='featured'?'highlight' as const:'row' as const}:r);
    change({...value,rows});
  }
  return <div className="workspace case-editor" data-layout="Вместе">
    <section>
      <h2>Где показывать работы</h2>
      <p>Профиль и прямые ссылки сохраняются для всех работ. Публичные продукты остаются в каталоге.</p>
      {value.rows.map((row,i)=><div className="case-setting" key={row.path}>
        <a href={'/'+lang+'/'+row.path} target="_blank" rel="noreferrer">{row.title[lang]} ↗</a>
        <p>{row.lead?.[lang]}</p>
        <div className="toolbar">
          <select aria-label={'Размещение · '+row.title[lang]} value={row.hidden?'profile':row.layout==='highlight'?'featured':'catalog'} onChange={e=>mode(i,e.target.value)}>
            <option value="featured">Главная и каталог</option>
            <option value="catalog">Каталог</option>
            {!publicProducts.some(p=>row.path==='projects/'+p.id+'/') && <option value="profile">Только профиль</option>}
          </select>
          {row.layout==='highlight' && <>
            <button disabled={featured.indexOf(row)<=0} aria-label="Выше на главной" onClick={()=>move(i,value.rows.indexOf(featured[featured.indexOf(row)-1])-i)}>↑</button>
            <button disabled={featured.indexOf(row)===featured.length-1} aria-label="Ниже на главной" onClick={()=>move(i,value.rows.indexOf(featured[featured.indexOf(row)+1])-i)}>↓</button>
          </>}
        </div>
      </div>)}
    </section>
    <section className="preview">
      <small>Каталог · {value.rows.filter(r=>!r.hidden).length} из {value.rows.length}</small>
      <h2>Избранные кейсы · {featured.length}</h2>
      <p>Выберите от трёх до пяти работ. Стрелки меняют порядок на главной.</p>
      <ol>{featured.map(row=><li key={row.path}>{row.title[lang]}</li>)}</ol>
    </section>
  </div>;
}
