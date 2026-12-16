import { useState } from 'react';
import { api } from '../utils/editorApi';
import type { Entry,Locale } from '../../publishing/model';

type Props={entries:Entry[];lang:Locale;insert:(images:{path:string;alt:string}[])=>void};
export function MediaPicker({entries,lang,insert}:Props) {
  const [images,list]=useState<string[]>();
  const [selected,select]=useState<string[]>([]);
  const [captions,describe]=useState<Record<string,string>>({});
  const [error,report]=useState('');
  async function load() {
    report('');
    try {list(await api<string[]>('images'));}
    catch {report('Не удалось открыть медиатеку. Повторите попытку.');}
  }
  return <details onToggle={e=>{if(e.currentTarget.open)void load();}}>
    <summary>Медиатека {images && ' · '+images.length}</summary>
    {error && <p role="alert">{error}</p>}
    {!images && !error && <p>Загружаем…</p>}
    {images?.length===0 && <p>После вставки фотографии появятся здесь.</p>}
    <div className="media-grid">{images?.map(id=>{
      const uses=entries.filter(item=>[item.draft,item.live].some(post=>post && (post.ru.markdown.includes(id)||post.en.markdown.includes(id))));
      const position=selected.indexOf(id);
      return <div key={id}>
        <button type="button" aria-pressed={position>=0} onClick={()=>select(position>=0?selected.filter(s=>s!==id):[...selected,id])}>
          <img alt="" loading="lazy" src={'/admin/media/'+id+'.webp'}/>
          {position>=0?'Выбрано · '+(position+1):'Выбрать'}
        </button>
        <small>{uses.map(item=>item.draft.slug).join(', ')||'Нет в статьях'}</small>
        {position>=0 && <label>Описание · {lang.toUpperCase()}
          <input value={captions[lang+id]??''} maxLength={400} onChange={e=>describe({...captions,[lang+id]:e.target.value})}/>
        </label>}
      </div>;
    })}</div>
    <div className="toolbar">
      <button type="button" onClick={load}>Обновить</button>
      <button className="primary" type="button" disabled={!selected.length} onClick={()=>{
        insert(selected.map(id=>({path:'/media/'+id+'.webp',alt:captions[lang+id]??''})));
        select([]);
      }}>Вставить выбранные ({selected.length})</button>
    </div>
  </details>;
}
