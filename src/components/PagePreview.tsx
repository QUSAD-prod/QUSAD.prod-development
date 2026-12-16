import { useEffect, useRef, useState } from 'react';
import { api } from '../utils/editorApi';
import type { Page } from '../../publishing/studioPages';
import type { Locale } from '../../publishing/model';

export function PagePreview({path,value,lang}:{path:string;value:Page;lang:Locale}) {
  const [width,resize]=useState(0);
  const [html,set]=useState('');
  const [error,report]=useState('');
  const holder=useRef<HTMLDivElement>(null);
  const [scale,zoom]=useState(1);
  useEffect(()=>{
    if(!width || !holder.current)return;
    const watch=new ResizeObserver(([entry])=>zoom(Math.min(1,entry.contentRect.width/width)));
    watch.observe(holder.current);
    return ()=>watch.disconnect();
  },[width]);
  useEffect(()=>{
    if (!width) return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try {
        const [markup,services,studio]=await Promise.all([
          api<string>('previewPage',{path,value,lang},controller.signal),
          import('../styles/services.scss?inline'),import('../styles/studioSite.scss?inline'),
        ]);
        if(controller.signal.aborted)return;
        set(`<!doctype html><html lang="${lang}" data-theme="dark"><head><meta charset="utf-8">
          <style>${services.default}\n${studio.default}\n.services-main{padding-top:20px}a,select{pointer-events:none}</style>
          </head><body>${markup}</body></html>`);
        report('');
      } catch(e) { if(!controller.signal.aborted)report(String(e)); }
    },240);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[width,path,value,lang]);
  return <section className="preview page-proof">
    <div className="toolbar">
      {([['Текст',0],['Телефон',390],['Десктоп',1280]] as const).map(([label,size])=>
        <button key={size} type="button" aria-pressed={width===size} onClick={()=>resize(size)}>{label}</button>)}
    </div>
    {width?<div ref={holder} className="proof-frame">
      {error?<p role="status">{error}</p>:html?
        <iframe title="Предпросмотр страницы" sandbox="" srcDoc={html}
          style={{width,height:Math.round(580/scale),transform:'scale('+scale+')'}}/>:<p>Подготовка…</p>}
    </div>:<div lang={lang}>
      <small>Предпросмотр текста · {value.group[lang]}</small>
      <h1>{value.title[lang]}</h1><p>{value.lead[lang]}</p>
      {value.rows.map((row,i)=>!row.hidden && <div key={i}><h2>{row.title[lang]} {row.path && '↗'}</h2><p>{row.lead?.[lang]}</p></div>)}
    </div>}
  </section>;
}
