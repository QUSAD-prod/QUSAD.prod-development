import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { readStorage, writeStorage } from '../utils/storage';
import { ThemeContext, type Theme } from './theme';

// Ключ совпадает с тем, что читает inline-скрипт в index.html
const THEME_STORAGE_KEY = 'theme';
const LIGHT_QUERY = '(prefers-color-scheme: light)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// Совпадает с --bg в styles/theme.css: красит адресную строку мобильных браузеров
const THEME_COLOR: Record<Theme, string> = {
  dark: '#09090b',
  light: '#fafafa',
};

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}

function hasStoredTheme(): boolean {
  const stored = readStorage(THEME_STORAGE_KEY);
  return stored === 'dark' || stored === 'light';
}

// Стартовая тема уже применена inline-скриптом в index.html — без мигания при загрузке
function initialTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  // Пока пользователь сам не выбрал тему — следуем системной
  useEffect(() => {
    const media = window.matchMedia(LIGHT_QUERY);
    const onChange = () => {
      if (hasStoredTheme()) return;
      const next: Theme = media.matches ? 'light' : 'dark';
      applyTheme(next);
      setTheme(next);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    writeStorage(THEME_STORAGE_KEY, next);

    const commit = () => {
      applyTheme(next);
      flushSync(() => setTheme(next));
    };

    const canAnimate =
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia(REDUCED_MOTION_QUERY).matches;

    if (canAnimate) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
