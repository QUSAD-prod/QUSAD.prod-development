import { useT } from '../context/language';
import { useTheme } from '../context/theme';
import { IconMoon, IconSun } from './icons';

export function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const t = useT();
  const label = theme === 'dark' ? t('theme.toLight') : t('theme.toDark');

  return (
    <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={label} title={label}>
      {theme === 'dark' ? <IconSun /> : <IconMoon />}
    </button>
  );
}
