import { analytics } from '../domain/analytics';
import { AnalyticsConsent } from './AnalyticsConsent';
import { publishedCopy } from '../data/publishedCopy';
import { useState, useId, type ReactNode } from 'react';
import { useLanguage, useT } from '../context/language';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { toggleMotion } from '../utils/motion';
import { studio, studioLinks, studioMenuKey } from '../domain/studio';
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
          <a href={root+'brief/'}>{t('nav.brief')} ↗</a>
          <a href={root+'contact/'}>{t('nav.short')} ↗</a>
          <a href={'mailto:'+studio.email}>{studio.email}</a>
          <a href={'https://t.me/'+studio.telegram.slice(1)}>Telegram ↗</a>
        </div>
        <FooterGroup title={t('nav.studio')}>
          <a href={root+'services/'}>{t('nav.services')}</a>
          {studioLinks.map(([path,label])=><a key={path} href={root+path}>{publishedCopy(studioMenuKey(path),label)[language]}</a>)}
          <a href={root+'industries/'}>{publishedCopy('footer.industries',{ru:'Отрасли',en:'Industries'})[language]}</a>
        </FooterGroup>
        <FooterGroup title={publishedCopy('footer.resources',{ru:'Ресурсы',en:'Explore'})[language]}>
          <a href={root+'projects/'}>{t('nav.projects')}</a>
          <a href={root+'products/'}>{t('nav.products')}</a>
          <a href={root+'sitemap/'}>{publishedCopy('footer.map',{ru:'Карта сайта',en:'Site map'})[language]}</a>
          <a href={root+'articles/'}>{t('nav.articles')}</a>
          <a href={root+'privacy/'}>{t('footer.privacy')}</a>
          <a href={root+'cookies/'}>{t('footer.cookies')}</a>
        </FooterGroup>
      </div>
      <div className="container footer__inner">
        <p>
          © {COPYRIGHT_YEARS} {studio.name}
        </p>
        {extraControls ? <div className="footer__settings">{motion}{extraControls}</div> : motion}
        {analytics && <AnalyticsConsent service={analytics} />}
        <a href="#top" className="footer__top">
          {t('footer.top')}
          <IconArrowUp />
        </a>
      </div>
      <div className="footer__signature" aria-hidden="true">QUSAD<span>.prod</span></div>
    </footer>
  );
}
