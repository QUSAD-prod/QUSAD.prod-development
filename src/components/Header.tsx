import { useCallback, useState } from 'react';
import { useT } from '../context/language';
import { useActiveSection } from '../hooks/useActiveSection';
import { useScrolled } from '../hooks/useScrolled';
import { Brand } from './Brand';
import { IconBookOpen, IconMenu } from './icons';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileMenu } from './MobileMenu';
import { ARTICLES_LINK, catalog, sectionHref, SPY_IDS } from './navigation';
import { Navigation } from './SiteNavigation';
import { ThemeSwitcher } from './ThemeSwitcher';
import './Header.scss';

export function Header() {
  const t = useT();
  const scrolled = useScrolled();
  const activeSection = useActiveSection(SPY_IDS);
  const activeId = catalog ?? activeSection;
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <a className="skip-link" href="#main">
        {t('nav.skip')}
      </a>

      <header className="header" data-scrolled={catalog !== null || scrolled}>
        <div className="container header__inner">
          <Brand />

          <Navigation activeId={activeId} />

          <div className="header__actions">
            <a
              className="nav__link header__articles"
              href={sectionHref(ARTICLES_LINK.id)}
              aria-current={activeId === ARTICLES_LINK.id ? 'page' : undefined}
            >
              <IconBookOpen />
              {t(ARTICLES_LINK.label)}
            </a>
            <LanguageSwitcher className="header__lang" />
            <ThemeSwitcher />
            <button
              type="button"
              className="icon-btn header__menu-btn"
              aria-label={t('nav.openMenu')}
              aria-haspopup="dialog"
              aria-controls="mobile-menu"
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
