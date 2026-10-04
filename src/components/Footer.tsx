import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { IconArrowUp } from './icons';
import './Footer.css';

// Диапазон © — от начала карьеры до текущего года
const START_YEAR = Number(siteData.personalInfo.careerStart.slice(0, 4));
const CURRENT_YEAR = new Date().getFullYear();
const COPYRIGHT_YEARS = START_YEAR < CURRENT_YEAR ? `${START_YEAR}–${CURRENT_YEAR}` : String(CURRENT_YEAR);

export function Footer() {
  const { language } = useLanguage();
  const t = useT();
  const { fullName, nickname } = siteData.personalInfo;

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p>
          © {COPYRIGHT_YEARS} {fullName[language]} · {nickname}
        </p>
        <p className="footer__built">{t('footer.built')}</p>
        <a href="#top" className="footer__top">
          {t('footer.top')}
          <IconArrowUp />
        </a>
      </div>
    </footer>
  );
}
