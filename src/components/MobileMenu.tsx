import { useEffect, useRef } from 'react';
import { useT } from '../context/language';
import { Brand } from './Brand';
import { IconClose } from './icons';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SocialLinks } from './SocialLinks';
import { Navigation } from './SiteNavigation';
import { ThemeSwitcher } from './ThemeSwitcher';
import breakpoints from '../styles/breakpoints.module.scss';
import './MobileMenu.scss';

const DESKTOP_QUERY = `(width > ${breakpoints.menu})`;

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
      id="mobile-menu"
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

        <Navigation activeId={activeId} mobile onNavigate={closeNow} />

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
