import { useState } from 'react';
import type { Page, Row } from '../../publishing/studioPages';
import type { Locale } from '../../publishing/model';
import { copy, studio } from '../domain/studio';
import { StudioImagePicker } from './StudioImagePicker';

type Props={value:Page;lang:Locale;change:(next:Page)=>void;move:(index:number,offset:number)=>void};
const empty=()=>copy('','');
const imageUrl=(src:string)=>src.startsWith('/media/')?'/admin'+src:src;
const profileFields = [
  ['role','Специализация',180],['expertise','Экспертиза',1200],['about','О себе',5000],
  ['collaboration','Роль в команде заказчика',5000],['approach','Разбор задачи',5000],['interests','Профессиональные интересы',5000],
  ['tasks','Задачи заказчика',5000],['deliverables','Что получит заказчик',5000],
  ['highlights','Достижения',5000],['experience','Опыт работы',5000],['skills','Навыки',5000],
  ['education','Образование',5000],['contacts','Контакты',5000],
] as const;
const validSlug=(slug:string)=>slug.length<=80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

function AddMember({rows,insert}:{rows:Row[];insert:(row:Row)=>void}) {
  const [slug,setSlug]=useState('');
  const [title,setTitle]=useState('');
  const path='team/'+slug+'/';
  const error=!validSlug(slug)?'Используйте латинские буквы, цифры и дефисы.':
    path===studio.founder?'Этот адрес занят основателем.':
    rows.some(row=>row.path===path)?'Адрес занят. Выберите другой.':'';
  return <details className="case-create">
    <summary>Добавить разработчика</summary>
    <label>Имя и фамилия<input value={title} maxLength={120} onChange={e=>setTitle(e.target.value)}/></label>
    <label>Адрес после /team/<input value={slug} maxLength={80} placeholder="ivan-petrov" onChange={e=>setSlug(e.target.value.trim().toLowerCase())}/></label>
    <small>{error||'/'+path}</small>
    <button className="primary" disabled={!!error||!title.trim()} onClick={e=>{
      const label=title.trim();
      insert({title:copy(label,label),person:slug,path,lead:empty(),
        profile:{role:empty(),expertise:empty(),about:empty(),highlights:empty(),experience:empty(),skills:empty(),education:empty(),contacts:empty()}});
      setTitle('');setSlug('');
      e.currentTarget.closest('details')!.open=false;
    }}>Добавить в черновик</button>
  </details>;
}

export function TeamEditor({value,lang,change,move}:Props) {
  const {rows}=value;
  const [selected,select]=useState<string|undefined>(rows.find(row=>row.path)?.path);
  const row=rows.find(item=>item.path===selected)??rows.find(item=>item.path);
  const members=rows.filter(item=>item.path);
  const profile=row?.profile??{};
  const founder=row?.path===studio.founder;
  function patch(edit:Partial<Row>) {
    if (!row) return;
    change({...value,rows:rows.map(item=>item===row?{...row,...edit}:item)});
  }
  function updateProfile(edit:Partial<NonNullable<Row['profile']>>) { patch({profile:{...row!.profile,...edit}}); }
  function field(label:string,text:Page['title'],max:number,update:(next:Page['title'])=>void) {
    return <label>{label}<textarea rows={max<=180?2:4} maxLength={max} value={text[lang]}
      onChange={e=>update({...text,[lang]:e.target.value})}/></label>;
  }
  const name=(item:Row)=>item.title[lang]||item.title.ru||item.title.en||item.path;
  function remove(index:number) {
    if (!confirm('Удалить «'+name(rows[index])+'»? После публикации страница участника станет недоступна.')) return;
    const next=rows.filter((_,i)=>i!==index);
    change({...value,rows:next});
    select(next.find(item=>item.path)?.path);
  }
  return <div className="workspace case-editor" data-layout="Вместе">
    <section>
      <h2>Команда</h2>
      <AddMember rows={rows} insert={item=>{change({...value,rows:[...rows,item]});select(item.path);}}/>
      {field('Заголовок страницы',value.title,120,title=>change({...value,title}))}
      {field('Вступление',value.lead,400,lead=>change({...value,lead}))}
      <details className="page-seo">
        <summary>Поиск и соцсети · {lang.toUpperCase()}</summary>
        {field('Заголовок в выдаче',(value.seo?.title??empty()),120,title=>change({...value,seo:{...(value.seo??{title:empty(),description:empty()}),title}}))}
        {field('Описание в выдаче',(value.seo?.description??empty()),320,description=>change({...value,seo:{...(value.seo??{title:empty(),description:empty()}),description}}))}
      </details>
      {!!row && <div key={row.path??row.person} className="case-form">
        <small>Участник · {lang.toUpperCase()} · {row.path && <a href={'/'+lang+'/'+row.path} target="_blank" rel="noreferrer">/{row.path} ↗</a>}</small>
        <label>Имя и фамилия<input maxLength={120} value={row.title[lang]} onChange={e=>patch({title:{...row.title,[lang]:e.target.value}})}/></label>
        <div className="case-controls">
          <label>Размещение<select value={row.hidden?'hidden':row.layout==='highlight'?'featured':'team'}
            onChange={e=>patch({hidden:e.target.value==='hidden',layout:e.target.value==='featured'?'highlight':'row'})}>
            <option value="team">В команде</option><option value="featured">Первая карточка</option>
            {!founder&&<option value="hidden">Скрыть со страницы</option>}
          </select></label>
        </div>
        <div className="toolbar">
          <img width={56} height={56} src={imageUrl(profile.avatar??(founder?'/avatar.webp':'/project-icons/default.webp'))} alt="Фото участника"/>
          {profile.avatar&&<button onClick={()=>updateProfile({avatar:undefined})}>Убрать фото</button>}
        </div>
        <StudioImagePicker label="Выбрать фото" select={image=>updateProfile({avatar:image.src})}/>
        {founder
          ? <p>Биография и опыт основателя редактируются в разделе «Профиль основателя». Здесь доступны имя, фото и карточка в команде.</p>
          : <p>Разделы без текста скрыты в профиле. Заполните обе языковые версии.</p>}
        {field('Специализация',(profile.role??empty()),180,text=>updateProfile({role:text}))}
        {field('Экспертиза',(profile.expertise??empty()),1200,text=>updateProfile({expertise:text}))}
        {!founder && profileFields.slice(2).map(([key,label,max])=>
          field(label,(profile as Record<string,Page['title']>)[key]??empty(),max,
            text=>updateProfile({[key]:text} as Partial<NonNullable<Row['profile']>>)))}
        {!founder && <button onClick={()=>remove(rows.indexOf(row))}>Удалить участника</button>}
      </div>}
    </section>
    <section className="preview">
      <small>Команда · {members.filter(item=>!item.hidden).length} из {members.length}</small>
      <h2>{value.title[lang]}</h2>
      <p>{value.lead[lang]}</p>
      <ol>{members.map((item,i)=><li key={item.path}>
        <button aria-pressed={item===row} onClick={()=>select(item.path)}>{name(item)}
          {item.hidden?' · скрыт':''}{item.layout==='highlight'?' · первая карточка':''}</button>
        <button disabled={!i} aria-label="Выше в списке" onClick={()=>move(rows.indexOf(item),-1)}>↑</button>
        <button disabled={i===members.length-1} aria-label="Ниже в списке" onClick={()=>move(rows.indexOf(item),1)}>↓</button>
      </li>)}</ol>
      <p>Каждый участник получает страницу /team/адрес/ со своим списком проектов. Новые страницы попадут в меню, поиск и карту сайта после публикации.</p>
    </section>
  </div>;
}
