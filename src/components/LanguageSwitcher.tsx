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
        <button
          key={lang}
          type="button"
          className="segmented__btn"
          lang={lang}
          aria-pressed={language === lang}
          onClick={() => setLanguage(lang)}
        >
          {lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
