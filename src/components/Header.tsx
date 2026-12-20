import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../context/language';
import { useActiveSection } from '../hooks/useActiveSection';
import { useScrolled } from '../hooks/useScrolled';
import { Brand } from './Brand';
import { IconBookOpen, IconMenu } from './icons';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileMenu } from './MobileMenu';
import { HOME_URL, ARTICLES_LINK, catalog, isServices, sectionHref, SPY_IDS } from './navigation';
import { Navigation } from './SiteNavigation';
import { ThemeSwitcher } from './ThemeSwitcher';
import './Header.scss';

export function Header() {
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const search = HOME_URL+'search/';
  useLayoutEffect(() => {
    const container = row.current!;
    const controls = container.querySelector<HTMLElement>('.header__actions')!;
    const menu = container.querySelector<HTMLElement>('.header__menu-btn')!;
    const measure = () => {
      // Measure the full row even when the previous set of labels needed a menu.
      delete container.dataset.compact;
      const bounds = container.getBoundingClientRect();
      const right = bounds.right - parseFloat(getComputedStyle(container).paddingRight);
      if (controls.getBoundingClientRect().right > right + 1) container.dataset.compact = '';
      if (!menu.offsetWidth) setMenuOpen(false);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(container);
    document.fonts.addEventListener('loadingdone', measure);
    return () => {
      resize.disconnect();
      document.fonts.removeEventListener('loadingdone', measure);
    };
  }, [t]);
  useEffect(()=>{
    function shortcut(event:KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey ||
        event.key.toLowerCase() !== 'k' && event.code !== 'KeyK' || event.defaultPrevented || event.isComposing) return;
      event.preventDefault();
      const input = document.querySelector<HTMLInputElement>('.search-page input');
      if (input) { setMenuOpen(false); requestAnimationFrame(()=>input.select()); }
      else location.assign(search);
    }
    document.addEventListener('keydown',shortcut);
    return ()=>document.removeEventListener('keydown',shortcut);
  },[search]);
  const scrolled = useScrolled();
  const activeSection = useActiveSection(SPY_IDS);
  const activeId = isServices ? 'services' : catalog ?? activeSection;
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <a className="skip-link" href="#main">
        {t('nav.skip')}
      </a>

      <header className="header" data-scrolled={Boolean(document.documentElement.dataset.page) || scrolled}>
        <div ref={row} className="container header__inner">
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
            <a href={search} className="icon-btn header__search" aria-label={t('nav.search')} aria-keyshortcuts="Meta+k Control+k" title={t('nav.search')+' (⌘/Ctrl K)'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5" strokeLinecap="round"/>
              </svg>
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
