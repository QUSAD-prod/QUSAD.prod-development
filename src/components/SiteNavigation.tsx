import { MenuGroup } from './ProductMenu';
import { useT } from '../context/language';
import { catalog, isServices, MOBILE_NAV_ITEMS, NAV_ITEMS, sectionHref } from './navigation';

interface NavigationProps {
  activeId: string | null;
  mobile?: boolean;
  onNavigate?: () => void;
}

export function Navigation({ activeId, mobile, onNavigate }: NavigationProps) {
  const t = useT();
  const items = mobile ? MOBILE_NAV_ITEMS : NAV_ITEMS;
  const current = catalog || (isServices && location.pathname.endsWith('/services/')) ? 'page' : 'location';

  return (
    <nav className={mobile ? undefined : 'nav'} aria-label={t('nav.label')}>
      <ul className={mobile ? 'menu-sheet__nav' : 'nav__list'}>
        <MenuGroup group="products" number={1} mobile={mobile} onNavigate={onNavigate} />
        {items.map(({ id, label }, index) => (
          (id === 'services' || id === 'studio') ?
          <MenuGroup key={id} group={id} number={index+2} mobile={mobile} onNavigate={onNavigate} /> :
          <li key={id}>
            <a
              href={sectionHref(id)}
              className={mobile ? 'menu-sheet__link' : 'nav__link'}
              aria-current={activeId === id ? current : undefined}
              onClick={onNavigate}
            >
              {mobile && <span className="menu-sheet__number" aria-hidden="true">{String(index + 2).padStart(2, '0')}</span>}
              {t(label)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
