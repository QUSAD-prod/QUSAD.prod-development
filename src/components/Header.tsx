import { useCallback, useState } from 'react';
import { useT } from '../context/language';
import { useActiveSection } from '../hooks/useActiveSection';
import { useScrolled } from '../hooks/useScrolled';
import { Brand } from './Brand';
import { IconMenu } from './icons';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileMenu } from './MobileMenu';
import { NAV_ITEMS, SPY_IDS } from './navigation';
import { ThemeSwitcher } from './ThemeSwitcher';
import './Header.css';

export function Header() {
  const t = useT();
  const scrolled = useScrolled();
  const activeId = useActiveSection(SPY_IDS);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <a className="skip-link" href="#main">
        {t('nav.skip')}
      </a>

      <header className="header" data-scrolled={scrolled}>
        <div className="container header__inner">
          <Brand />

          <nav className="nav" aria-label={t('nav.label')}>
            <ul className="nav__list">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="nav__link"
                    aria-current={activeId === item.id ? 'true' : undefined}
                  >
                    {t(item.label)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header__actions">
            <LanguageSwitcher className="header__lang" />
            <ThemeSwitcher />
            <button
              type="button"
              className="icon-btn header__menu-btn"
              aria-label={t('nav.openMenu')}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <IconMenu />
            </button>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={closeMenu} activeId={activeId} />
    </>
  );
}
