import { useRef, useState } from 'react';
import { useLanguage } from '../context/language';
import { productPath, publicProducts } from '../data/independent';
import { splitTitle } from '../utils/format';
import { reducedMotion } from '../utils/motion';
import { HOME_URL } from './navigation';
import './ProductShowcase.scss';

export function ProductShowcase() {
  const { language } = useLanguage();
  const ru = language === 'ru';
  const track = useRef<HTMLDivElement>(null);
  const [index, select] = useState(0);
  const count = publicProducts.length;
  function go(i: number) {
    const node = track.current;
    if (!node) return;
    node.scrollTo({ left: node.clientWidth * i, behavior: reducedMotion() ? 'instant' : 'smooth' });
  }
  return <>
    <div className="product-showcase" ref={track} onScroll={({currentTarget: node})=>{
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
      {publicProducts.map(product=>{
        const {name,subtitle} = splitTitle(product.title[language]);
        const link = product.links?.[0];
        return <article key={product.id}>
          <div>
            <small>Open Source · {subtitle}</small>
            <h3>{name}</h3>
            <p>{product.description[language]}</p>
            <div className="studio-links">
              <a className="btn btn--primary" href={HOME_URL+productPath(product.id)}>{ru?'О продукте':'Product overview'} →</a>
              <a href={HOME_URL+'projects/'+product.id+'/'}>{ru?'Кейс разработки':'Case study'} →</a>
              {link && <a href={link.url} target="_blank" rel="noreferrer">{typeof link.label==='string'?link.label:link.label[language]} ↗</a>}
            </div>
          </div>
          <img width="220" height="220" src={product.icon} loading="lazy" alt="" />
        </article>;
      })}
    </div>
    <div className="product-controls">
      <a href={HOME_URL+'products/'}>{ru?'Все продукты':'All products'} ↗</a>
      {count>1 && <>
        <span aria-live="polite">{index+1} / {count}</span>
        <button className="icon-btn" disabled={!index} aria-label={ru?'Предыдущий продукт':'Previous product'} onClick={()=>go(index-1)}>←</button>
        <button className="icon-btn" disabled={index===count-1} aria-label={ru?'Следующий продукт':'Next product'} onClick={()=>go(index+1)}>→</button>
      </>}
    </div>
  </>;
}
