import { projectPeriod } from '../utils/projectYears.ts';
import { useState } from 'react';
import type { Page, Row } from '../../publishing/studioPages';
import type { Locale } from '../../publishing/model';
import { findProjectEntry } from '../data/derived';
import { originalDetails, requiredProduct, validCaseId, type CaseDetails } from '../data/caseDetails';
import { copy, studio } from '../domain/studio';
import { StudioImagePicker } from './StudioImagePicker';
import './CaseEditor.scss';

type Props={value:Page;team?:Page;lang:Locale;change:(next:Page)=>void;move:(index:number,offset:number)=>void};
const empty=()=>copy('','');
const imageUrl=(src:string)=>src.startsWith('/media/')?'/admin'+src:src;
const name=(row:Row,lang:Locale)=>row.title[lang]||row.title.ru||row.title.en||row.path;

function AddCase({rows,insert}:{rows:Row[];insert:(row:Row)=>void}) {
  const [slug,setSlug]=useState('');
  const [title,setTitle]=useState('');
  const [type,setType]=useState('client');
  const path='projects/'+slug+'/';
  const error=!validCaseId(slug)?'Используйте латинские буквы, цифры и дефисы.':
    rows.some(row=>row.path===path)?'Адрес занят. Выберите другой.':'';
  return <details className="case-create">
    <summary>Добавить проект</summary>
    <label>Название нового проекта<input value={title} maxLength={120} onChange={e=>setTitle(e.target.value)}/></label>
    <label>Адрес после /projects/<input value={slug} maxLength={80} placeholder="my-project" onChange={e=>setSlug(e.target.value.trim().toLowerCase())}/></label>
    <small>{error||'/'+path}</small>
    <div className="toolbar">
      <select aria-label="Вид нового проекта" value={type} onChange={e=>setType(e.target.value)}>
        <option value="client">Клиентский кейс</option>
        <option value="studio">Своя разработка</option>
        <option value="product">Продукт студии с отдельной страницей</option>
      </select>
      <button className="primary" disabled={!!error||!title.trim()} onClick={e=>{
        const label=title.trim();
        insert({path,title:copy(label,label),description:empty(),work:{year:new Date().getFullYear(),kind:type==='client'?'client':'studio',product:type==='product'}});
        setTitle('');setSlug('');
        e.currentTarget.closest('details')!.open=false;
      }}>Добавить в черновик</button>
    </div>
  </details>;
}

function CaseMedia({work,update,lang}:{work:CaseDetails;update:(work:Partial<CaseDetails>)=>void;lang:Locale}) {
  const shots=work.shots??[];
  const [warning,warn]=useState('');
  function moveShot(i:number,offset:number) {
    const next=[...shots];
    const [shot]=next.splice(i,1);
    if(offset) next.splice(i+offset,0,shot);
    update({shots:next});warn('');
  }
  return <details>
    <summary>Иконка и галерея · {shots.length}</summary>
    <div className="toolbar">
      <img width={56} height={56} src={imageUrl(work.icon??'/project-icons/default.webp')} alt="Иконка проекта"/>
      {work.icon&&<button onClick={()=>update({icon:undefined})}>Убрать иконку</button>}
    </div>
    <StudioImagePicker label="Выбрать иконку" select={image=>update({icon:image.src})}/>
    <p>До 20 снимков. Для избранных проектов первые три попадут на главную.</p>
    {shots.map((shot,i)=><div className="case-setting" key={shot.src}>
      <img className="case-shot" src={imageUrl(shot.src)} alt={shot.alt[lang]}/>
      <div className="toolbar">
        <button aria-label="Переместить снимок выше" disabled={!i} onClick={()=>moveShot(i,-1)}>↑</button>
        <button aria-label="Переместить снимок ниже" disabled={i===shots.length-1} onClick={()=>moveShot(i,1)}>↓</button>
        <button onClick={()=>moveShot(i,0)}>Удалить снимок</button>
      </div>
      {(['caption','alt'] as const).map(key=><label key={key}>{key==='caption'?'Подпись':'Описание для экранных дикторов'}
        <input maxLength={400} value={shot[key][lang]} onChange={e=>update({shots:shots.map(item=>item!==shot?item:
          {...shot,[key]:{...shot[key],[lang]:e.target.value}})})}/>
      </label>)}
    </div>)}
    {warning&&<p role="status">{warning}</p>}
    {shots.length<20&&<StudioImagePicker label="Добавить снимок" select={image=>{
      if(shots.some(item=>image.src===item.src)) return warn('Этот снимок уже в галерее.');
      warn('');update({shots:[...shots,{...image,caption:empty(),alt:empty()}]});
    }}/>}
  </details>;
}

export function CaseEditor({value,team,lang,change,move}:Props) {
  const {rows}=value;
  const [selected,select]=useState(rows[0].path);
  const [search,query]=useState('');
  const featured=rows.filter(r=>r.layout==='highlight'&&!r.hidden);
  const row=rows.find(item=>item.path===selected)??rows[0];
  const id=row.path!.split('/')[1];
  const original=findProjectEntry(id);
  const work=row.work??originalDetails(original!);
  const links=work.links??[];
  const description=row.description??original?.project.description??empty();
  const matches=rows.filter(item=>[item.path,item.title.ru,item.title.en].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const people=team?.rows.filter(item=>item.path&&!item.hidden)??[];
  function patch(edit:Partial<Row>) { change({...value,rows:rows.map(item=>item===row?{...row,...edit}:item)}); }
  function update(edit:Partial<CaseDetails>) { patch({work:{...work,...edit}}); }
  function open(item:Row){ select(item.path);query(''); }
  function field(label:string,key:'attribution'|'role'|'detailedDescription'|'technicalChallenges'|'problemSolved') {
    const text=work[key]??empty();
    const short=key==='attribution'||key==='role';
    return <label>{label}<textarea rows={short?1:5} maxLength={short?180:6000} value={text[lang]}
      onChange={e=>update({[key]:{...text,[lang]:e.target.value}})}/></label>;
  }
  return <div className="workspace case-editor" data-layout="Вместе">
    <section>
      <h2>Кейсы и свои разработки</h2>
      <AddCase rows={rows} insert={item=>{change({...value,rows:[item,...rows]});open(item);}}/>
      <div className="toolbar case-select">
        <input type="search" aria-label="Поиск проекта" placeholder="Найти по названию или адресу" value={search} onChange={e=>query(e.target.value)}/>
        <select aria-label="Редактируемый проект" value={matches.includes(row)?row.path:''} onChange={e=>{select(e.target.value);query('');}}>
          {!matches.includes(row)&&<option disabled value="">{matches.length?'Выберите из найденных · '+matches.length:'Ничего не найдено'}</option>}
          {matches.map(item=><option key={item.path} value={item.path}>{name(item,lang)} · {item.path?.split('/')[1]}</option>)}
        </select>
      </div>
      <div key={row.path} className="case-form">
        <small>Кейс · {lang.toUpperCase()} · <a href={'/'+lang+'/'+row.path} target="_blank" rel="noreferrer">/{row.path} ↗</a></small>
        <label>Название<input maxLength={120} value={row.title[lang]} onChange={e=>patch({title:{...row.title,[lang]:e.target.value}})}/></label>
        <label>Описание карточки<textarea rows={4} maxLength={800} value={description[lang]} onChange={e=>patch({description:{...description,[lang]:e.target.value}})}/></label>
        <div className="case-controls">
          <label>Год начала<input type="number" min={1900} max={2100} value={work.year||''} onChange={e=>update({year:Number(e.target.value)})}/></label>
          <label>Год окончания<input type="number" min={work.year||1900} max={2100} placeholder="Необязательно" value={work.endYear??''} onChange={e=>update({endYear:e.target.value?Number(e.target.value):undefined})}/></label>
          <label>Вид проекта<select value={work.kind} disabled={!!work.product} onChange={e=>update({kind:e.target.value==='studio'?'studio':'client'})}>
            <option value="client">Клиентский проект</option><option value="studio">Своя разработка</option>
          </select></label>
          <label>Размещение<select value={row.hidden?'profile':row.layout==='highlight'?'featured':'catalog'}
            onChange={e=>patch({hidden:e.target.value==='profile',layout:e.target.value==='featured'?'highlight':'row'})}>
            <option value="featured">Главная и каталог</option><option value="catalog">Каталог</option>
            {!work.product&&<option value="profile">Вне каталога</option>}
          </select></label>
        </div>
        {row.hidden&&<p>Страница останется доступна по прямой ссылке.</p>}
        {work.kind==='studio'&&<label className="case-product-toggle">
          <input type="checkbox" checked={!!work.product} disabled={requiredProduct(id)||!!row.hidden} onChange={e=>update({product:e.target.checked})}/>
          Отдельная страница продукта · /products/{id}/
        </label>}
        {work.product&&<details open>
          <summary>Страница продукта · {lang.toUpperCase()}</summary>
          <p>Пустые поля на странице продукта берут текст карточки кейса.</p>
          <label>Название на странице продукта<textarea rows={1} maxLength={120} value={(work.productTitle??empty())[lang]}
            onChange={e=>update({productTitle:{...(work.productTitle??empty()),[lang]:e.target.value}})}/></label>
          <label>Описание на странице продукта<textarea rows={3} maxLength={800} value={(work.productLead??empty())[lang]}
            onChange={e=>update({productLead:{...(work.productLead??empty()),[lang]:e.target.value}})}/></label>
        </details>}
        <label>Автор<select value={work.author??''} onChange={e=>update({author:e.target.value||undefined})}>
          <option value="">{studio.name}</option>
          {work.author&&!people.some(item=>item.path===work.author)&&<option value={work.author}>{work.author} · нет в команде</option>}
          {people.map(item=><option key={item.path} value={item.path}>{name(item,lang)}</option>)}
        </select></label>
        <label>Технологии через запятую<input value={work.technologies?.join(',')??''} placeholder="React, TypeScript, Sass" onChange={e=>update({technologies:e.target.value.split(',')})}/></label>
        <details>
          <summary>Текст страницы · {lang.toUpperCase()}</summary>
          <p>Заполняйте на обоих языках. Пустые разделы не показываются.</p>
          {field('Компания или тип работы','attribution')}{field('Роль в проекте','role')}
          {field('Подробное описание','detailedDescription')}{field('Технические задачи','technicalChallenges')}{field('Результат','problemSolved')}
        </details>
        <CaseMedia work={work} update={update} lang={lang}/>
        <details>
          <summary>Ссылки · {links.length}</summary>
          {links.map((link,i)=><div key={i} className="case-setting">
            <label>Подпись · {lang.toUpperCase()}<input maxLength={120} value={link.label[lang]}
              onChange={e=>update({links:links.map(item=>item===link?{...link,label:{...link.label,[lang]:e.target.value}}:item)})}/></label>
            <label>Адрес HTTPS<input type="url" maxLength={2048} value={link.url} onChange={e=>update({links:links.map(item=>item===link?{...link,url:e.target.value}:item)})}/></label>
            <button onClick={()=>update({links:links.filter(item=>item!==link)})}>Удалить ссылку</button>
          </div>)}
          <div className="toolbar"><button disabled={links.length>=15} onClick={()=>update({links:[...links,{url:'',label:empty()}]})}>Добавить ссылку</button></div>
        </details>
        {!original&&<button onClick={()=>{if(confirm('Удалить «'+name(row,lang)+'» из черновика? После публикации страницы проекта станут недоступны.')){
          move(rows.indexOf(row),0);open(rows.find(item=>item!==row)!);
        }}}>Удалить проект</button>}
      </div>
    </section>
    <section className="preview">
      <small>Каталог · {rows.filter(item=>!item.hidden).length} из {rows.length}</small>
      <img width={64} height={64} src={imageUrl(work.icon??'/project-icons/default.webp')} alt=""/>
      <h2>{name(row,lang)}</h2><p>{description[lang]||'Нет описания на '+lang.toUpperCase()}</p>
      <p>{[work.attribution?.[lang],work.role?.[lang],projectPeriod(work)].filter(Boolean).join(' · ')}</p>
      <h2>Избранные проекты · {featured.length}</h2>
      <p>Выберите от трёх до пяти работ. Стрелки меняют порядок на главной.</p>
      <ol>{featured.map((item,i)=><li key={item.path}>
        <button aria-pressed={item===row} onClick={()=>open(item)}>{name(item,lang)}</button>
        <button disabled={!i} aria-label="Выше на главной" onClick={()=>move(rows.indexOf(item),rows.indexOf(featured[i-1])-rows.indexOf(item))}>↑</button>
        <button disabled={i===featured.length-1} aria-label="Ниже на главной" onClick={()=>move(rows.indexOf(item),rows.indexOf(featured[i+1])-rows.indexOf(item))}>↓</button>
      </li>)}</ol>
    </section>
  </div>;
}
