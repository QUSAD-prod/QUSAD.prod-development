import { publishedProducts } from '../data/publishedProducts';
import { useEffect, useRef, useState } from 'react';
import { useLanguage, useT } from '../context/language';
import { productPath } from '../data/independent';
import { splitTitle } from '../utils/format';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { HOME_URL } from './navigation';
import './ProductShowcase.scss';

export function ProductShowcase() {
  const { language } = useLanguage();
  const t = useT();
  const ru = language === 'ru';
  const track = useRef<HTMLDivElement>(null);
  const [index, select] = useState(0);
  const count = publishedProducts.length;
  const reduced = useReducedMotion();
  const [manual, setManual] = useState(false);
  const stop = () => setManual(true);

  useEffect(() => {
    const node = track.current;
    if (!node || reduced || manual || count < 2) return;
    let timer: number | undefined;
    let visible = !('IntersectionObserver' in window);
    const advance = () => {
      const width = node.clientWidth;
      if (!width || document.hidden) return;
      const current = Math.round(node.scrollLeft / width);
      node.scrollTo({ left: width * ((current + 1) % count), behavior: 'smooth' });
    };
    const sync = () => {
      window.clearInterval(timer);
      if (visible && !document.hidden) timer = window.setInterval(advance, 3500);
    };
    const observer = visible ? null : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer?.observe(node);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.clearInterval(timer);
    };
  }, [count, manual, reduced]);

  function go(i: number) {
    const node = track.current;
    if (!node) return;
    stop();
    node.scrollTo({ left: node.clientWidth * i, behavior: reduced ? 'instant' : 'smooth' });
  }
  return <>
    <div className="product-showcase" ref={track}
      onPointerDown={stop} onFocus={stop}
      onWheel={e => { if (e.deltaX || e.shiftKey) stop(); }}
      onScroll={({currentTarget: node})=>{
      select(Math.max(0, Math.min(count-1, Math.round(node.scrollLeft / node.clientWidth))));
    }} onKeyDown={e=>{
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const next = Math.max(0, Math.min(count-1,index + (e.key==='ArrowRight' ? 1 : -1)));
      if (next !== index) {
        go(next);
        track.current?.children[next].querySelector('a')?.focus({preventScroll:true});
      }
    }}>
      {publishedProducts.map(product=>{
        const {name,subtitle} = splitTitle(product.title[language]);
        const link = product.links?.[0];
        return <article key={product.id}>
          <div>
            <small>{[product.attribution[language],subtitle].filter(Boolean).join(' · ')}</small>
            <h3>{name}</h3>
            <p>{product.description[language]}</p>
            <div className="studio-links">
              <a className="btn btn--primary" href={HOME_URL+productPath(product.id)}>{ru?'О продукте':'Product overview'} →</a>
              <a href={HOME_URL+'projects/'+product.id+'/'}>{ru?'Кейс разработки':'Case study'} →</a>
              {link && <a href={link.url} target="_blank" rel="noreferrer">{typeof link.label==='string'?link.label:link.label[language]} ↗</a>}
            </div>
          </div>
          <img width="220" height="220" src={product.icon ?? '/project-icons/default.webp'} loading="lazy" alt="" />
        </article>;
      })}
    </div>
    <div className="product-controls">
      <a href={HOME_URL+'products/'}>{t('products.all')} ↗</a>
      {count>1 && <>
        {!reduced && <button className="icon-btn" onClick={() => setManual(!manual)}
          aria-label={manual ? (ru ? 'Включить автопрокрутку' : 'Play') : (ru ? 'Остановить автопрокрутку' : 'Pause')}>
          {manual ? '▶' : 'Ⅱ'}
        </button>}
        <span aria-live={manual ? 'polite' : 'off'}>{index+1} / {count}</span>
        <button className="icon-btn" disabled={!index} aria-label={ru?'Предыдущий продукт':'Previous product'} onClick={()=>go(index-1)}>←</button>
        <button className="icon-btn" disabled={index===count-1} aria-label={ru?'Следующий продукт':'Next product'} onClick={()=>go(index+1)}>→</button>
      </>}
    </div>
  </>;
}
