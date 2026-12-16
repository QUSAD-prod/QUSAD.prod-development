import { useLanguage, useT } from '../context/language';
import type { Language } from '../types';
import './LanguageSwitcher.scss';

const LANGUAGES: Language[] = ['ru', 'en'];

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { language, setLanguage } = useLanguage();
  const t = useT();

  return (
    <div className={`segmented ${className}`} role="group" aria-label={t('settings.language')}>
      {LANGUAGES.map((lang) => (
        <a
          key={lang}
          href={location.pathname.replace(/^\/(ru|en)\//, `/${lang}/`) + location.search + location.hash}
          hrefLang={lang}
          className="segmented__btn"
          lang={lang}
          aria-current={language === lang ? 'page' : undefined}
          onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            setLanguage(lang);
          }}
        >
          {lang.toUpperCase()}
        </a>
      ))}
    </div>
  );
}
