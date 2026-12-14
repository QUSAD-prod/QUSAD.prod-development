import type { ReactNode } from 'react';
import { useLanguage, useT } from '../context/language';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { toggleMotion } from '../utils/motion';
import { siteData } from '../data/data';
import { IconArrowUp } from './icons';
import './Footer.scss';

// Диапазон © — от начала карьеры до текущего года
const START_YEAR = Number(siteData.personalInfo.careerStart.slice(0, 4));
const CURRENT_YEAR = new Date().getFullYear();
const COPYRIGHT_YEARS = START_YEAR < CURRENT_YEAR ? `${START_YEAR}–${CURRENT_YEAR}` : String(CURRENT_YEAR);

export function Footer({ extraControls }: { extraControls?: ReactNode }) {
  const { language } = useLanguage();
  const t = useT();
  const reduced = useReducedMotion();
  const { fullName, nickname } = siteData.personalInfo;
  const motion = (
    <button type="button" className="footer__motion" role="switch" aria-checked={reduced} onClick={toggleMotion}>
      <span aria-hidden="true" />
      {t('footer.noMotion')}
    </button>
  );

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p>
          © {COPYRIGHT_YEARS} {fullName[language]} · {nickname}
        </p>
        <p className="footer__built">{t('footer.built')}</p>
        {extraControls ? <div className="footer__settings">{motion}{extraControls}</div> : motion}
        <a href="#top" className="footer__top">
          {t('footer.top')}
          <IconArrowUp />
        </a>
      </div>
    </footer>
  );
}
