import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language } from '../types';
import { catalog, isRequestRace } from '../components/navigation';
import { strings } from '../i18n/strings';
import { writeStorage } from '../utils/storage';
import { LanguageContext } from './language';

// Ключ совпадает с тем, что читает inline-скрипт в index.html
const LANGUAGE_STORAGE_KEY = 'language';
const meta = isRequestRace ? 'race' : catalog;

// Стартовый язык уже выбран inline-скриптом в index.html (сохранённый или язык браузера)
function initialLanguage(): Language {
  return document.documentElement.lang === 'en' ? 'en' : 'ru';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = strings[meta ? `${meta}.metaTitle` as const : 'meta.title'][language];
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', strings[meta ? `${meta}.lead` as const : 'meta.description'][language]);
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    writeStorage(LANGUAGE_STORAGE_KEY, next);
  }, []);

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
