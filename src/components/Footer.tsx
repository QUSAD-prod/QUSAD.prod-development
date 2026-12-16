import { useState, useId, type ReactNode } from 'react';
import { useLanguage, useT } from '../context/language';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { toggleMotion } from '../utils/motion';
import { directions, studio, studioLinks } from '../domain/studio';
import { IconArrowUp } from './icons';
import './Footer.scss';

const START_YEAR = studio.founded;
const CURRENT_YEAR = new Date().getFullYear();
const COPYRIGHT_YEARS = START_YEAR < CURRENT_YEAR ? `${START_YEAR}–${CURRENT_YEAR}` : String(CURRENT_YEAR);

function FooterGroup({title,children}: {title:string; children:ReactNode}) {
  const [open, toggle] = useState(false);
  const id = useId();
  return <div className="footer__group">
    <h3>
      <span>{title}</span>
      <button type="button" aria-controls={id} aria-expanded={open} onClick={()=>toggle(!open)}>
        {title}<span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
    </h3>
    <div id={id} data-expanded={open}>{children}</div>
  </div>;
}

export function Footer({ extraControls }: { extraControls?: ReactNode }) {
  const { language } = useLanguage();
  const t = useT();
  const reduced = useReducedMotion();
  const root = '/' + language + '/';
  const ru = language === 'ru';
  const motion = (
    <button type="button" className="footer__motion" role="switch" aria-checked={reduced} onClick={toggleMotion}>
      <span aria-hidden="true" />
      {t('footer.noMotion')}
    </button>
  );

  return (
    <footer className="footer">
      <div className="container footer__map">
        <div><h2>{t('nav.discuss')}</h2>
          <a href={'mailto:'+studio.email}>{studio.email}</a>
          <a href={'https://t.me/'+studio.telegram.slice(1)}>Telegram ↗</a>
        </div>
        <FooterGroup title={t('nav.services')}>
          <a href={root+'services/'}>{ru?'Все услуги':'All services'}</a>
          {directions.slice(0,5).map(d=><a key={d.id} href={root+d.path}>{d.title[language]}</a>)}
        </FooterGroup>
        <FooterGroup title={ru?'Направления':'Capabilities'}>
          {directions.slice(5).map(d=><a key={d.id} href={root+d.path}>{d.title[language]}</a>)}
        </FooterGroup>
        <FooterGroup title={t('nav.studio')}>
          {studioLinks.map(([path,label])=><a key={path} href={root+path}>{label[language]}</a>)}
          <a href={root+'industries/'}>{ru?'Отрасли':'Industries'}</a>
        </FooterGroup>
        <FooterGroup title={ru?'Ресурсы':'Explore'}>
          <a href={root+'projects/'}>{t('nav.projects')}</a>
          <a href={root+'products/'}>{t('nav.products')}</a>
          <a href={root+'contact/'}>{ru?'Контакты':'Contact'}</a>
          <a href={root+'brief/'}>{ru?'Составить бриф':'Prepare a brief'}</a>
          <a href={root+'sitemap/'}>{ru?'Карта сайта':'Site map'}</a>
          <a href={root+'articles/'}>{t('nav.articles')}</a>
        </FooterGroup>
      </div>
      <div className="container footer__inner">
        <p>
          © {COPYRIGHT_YEARS} {studio.name}
        </p>
        <p className="footer__built">{t('footer.built')} · <a href={`/${language}/services/`}>{t('nav.services')}</a></p>
        {extraControls ? <div className="footer__settings">{motion}{extraControls}</div> : motion}
        <a href="#top" className="footer__top">
          {t('footer.top')}
          <IconArrowUp />
        </a>
      </div>
      <div className="footer__signature" aria-hidden="true">QUSAD<span>.prod</span></div>
    </footer>
  );
}
