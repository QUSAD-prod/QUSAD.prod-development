import { useEffect, useRef } from 'react';
import { useT } from '../context/language';
import { Brand } from './Brand';
import { IconClose } from './icons';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NAV_ITEMS } from './navigation';
import { SocialLinks } from './SocialLinks';
import { ThemeSwitcher } from './ThemeSwitcher';
import './MobileMenu.css';

// Должно совпадать с брейкпоинтом в Header.css, где прячется кнопка меню
const DESKTOP_QUERY = '(min-width: 961px)';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  activeId: string | null;
}

export function MobileMenu({ open, onClose, activeId }: MobileMenuProps) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Если окно расширили до десктопа — меню больше не нужно
  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (media.matches) onClose();
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [open, onClose]);

  // Закрываем синхронно, чтобы переход по якорю шёл уже без модального окна
  const closeNow = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      className="menu-sheet"
      aria-label={t('nav.label')}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeNow();
      }}
    >
      <div className="menu-sheet__inner">
        <div className="menu-sheet__head">
          <Brand onClick={closeNow} />
          <button type="button" className="icon-btn" aria-label={t('nav.closeMenu')} onClick={closeNow}>
            <IconClose />
          </button>
        </div>

        <nav aria-label={t('nav.label')}>
          <ul className="menu-sheet__nav">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="menu-sheet__link"
                  aria-current={activeId === item.id ? 'true' : undefined}
                  onClick={closeNow}
                >
                  {t(item.label)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="menu-sheet__footer">
          <SocialLinks onNavigate={closeNow} />
          <div className="menu-sheet__settings">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </dialog>
  );
}
