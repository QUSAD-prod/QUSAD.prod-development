import { useEffect, useRef, useState } from 'react';
import { useLanguage, useT } from '../context/language';
import { publicProducts, productPath } from '../data/independent';
import { splitTitle } from '../utils/format';
import { directions, studioLinks } from '../domain/studio';
import { HOME_URL } from './navigation';
import { IconArrowUpRight } from './icons';

export function MenuGroup({ group, number, mobile, onNavigate }: {
  group: 'products' | 'services' | 'studio'; number: number; mobile?: boolean; onNavigate?: () => void }) {
  const t = useT();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLLIElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = (mobile ? 'mobile-' : 'desktop-') + group;

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    const dialog = root.current?.closest('dialog');
    dialog?.addEventListener('close', close);
    document.addEventListener('pointerdown', outside);
    return () => {
      dialog?.removeEventListener('close', close);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  return <li className="product-menu" ref={root}
    onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
    <button ref={trigger} type="button" className={mobile ? 'menu-sheet__link' : 'nav__link'}
      aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      {mobile && <span className="menu-sheet__number" aria-hidden="true">{String(number).padStart(2,'0')}</span>}
      {t(`nav.${group}`)}<span className="product-menu__chevron" aria-hidden="true" />
    </button>
    <div id={id} className="product-menu__panel" data-group={group} hidden={!open}>
      {group === 'services' && <>
        {directions.map(item => <a key={item.id} href={HOME_URL+item.path} onClick={onNavigate}>
          <span>{item.title[language]}<small>{item.lead[language]}</small></span>
        </a>)}
        <a href={HOME_URL+'industries/'} onClick={onNavigate}>{language==='ru'?'Отрасли':'Industries'} ↗</a>
        <a href={HOME_URL+'brief/'} onClick={onNavigate}>{language==='ru'?'Составить бриф':'Prepare a brief'} ↗</a>
        <a href={HOME_URL+'services/'} onClick={onNavigate}>{t('about.services')} ↗</a>
      </>}
      {group === 'studio' && studioLinks.map(([url,label]) =>
        <a key={url} href={HOME_URL+url} onClick={onNavigate}>{label[language]}<IconArrowUpRight aria-hidden="true" /></a>)}
      {group === 'products' && <>{publicProducts.map(project => {
        const { name, subtitle } = splitTitle(project.title[language]);
        return <a key={project.id} href={HOME_URL+productPath(project.id)} onClick={onNavigate}>
          <img width="40" height="40" src={project.icon} alt="" />
          <span>{name}<small>{subtitle} · Open Source</small></span>
          <IconArrowUpRight aria-hidden="true" />
        </a>;
      })}
      <a href={HOME_URL + 'products/'} onClick={onNavigate}>
        {t('products.all')}<IconArrowUpRight aria-hidden="true" />
      </a></>}
    </div>
  </li>;
}
