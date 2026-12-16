import { useLayoutEffect, type ReactNode } from 'react';
import type { Language } from '../types';
import { writeStorage } from '../utils/storage';
import { LanguageContext } from './language';

// Each locale has its own HTML, metadata and static content. Only legacy
// entry points consult storage to choose a language.
const language: Language = document.documentElement.lang === 'en' ? 'en' : 'ru';

function setLanguage(next: Language) {
  writeStorage('language', next);
  if (next === language) return;
  const url = new URL(location.href);
  url.pathname = url.pathname.replace(/^\/(ru|en)\//, `/${next}/`);
  try {
    sessionStorage.setItem('switch-language', url.pathname);
    sessionStorage.setItem('switch-position', JSON.stringify({ href: url.href, y: scrollY }));
  } catch { /* Navigation still works without storage. */ }
  location.assign(url);
}

const value = { language, setLanguage };

export function LanguageProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    try {
      const position = JSON.parse(sessionStorage.getItem('switch-position') || 'null');
      sessionStorage.removeItem('switch-position');
      sessionStorage.removeItem('switch-language');
      if (position?.href === location.href && !location.hash) {
        window.scrollTo({ top: position.y, behavior: 'instant' });
      }
    } catch { /* Ignore blocked storage. */ }
  }, []);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
