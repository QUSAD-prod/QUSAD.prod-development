import { publishedCopy } from '../data/publishedCopy';
import { createContext, useCallback, useContext } from 'react';
import type { Language } from '../types';
import { strings, type StringKey } from '../i18n/strings';

export interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

/** Возвращает функцию перевода для текущего языка. */
export function useT(): (key: StringKey) => string {
  const { language } = useLanguage();
  return useCallback((key: StringKey) => publishedCopy(key,strings[key])[language], [language]);
}
