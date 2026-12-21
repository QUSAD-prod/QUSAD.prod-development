import type { StringKey } from '../i18n/strings';

export const HOME_URL = `/${document.documentElement.lang}/`;
export const PROJECTS_URL = HOME_URL + 'projects/';
export const ARTICLES_URL = HOME_URL + 'articles/';
const page = document.documentElement.dataset.page;
const internal = Boolean(page);
const isDetail = document.documentElement.matches('[data-article], [data-project]');

export function projectHref(id: string) {
  return PROJECTS_URL + encodeURIComponent(id) + '/';
}

export const catalog = page === 'projects' || page === 'articles' ? page : null;

export function sectionHref(id: string) {
  // Keep #top on internal home links even when the browser strips the referrer.
  if (id === catalog && !isDetail) return '#top';
  if (id === 'services') return HOME_URL + 'services/';
  if (id === 'projects') return PROJECTS_URL;
  if (id === 'articles') return ARTICLES_URL;
  return internal ? `${HOME_URL}#${id}` : `#${id}`;
}

export const ARTICLES_LINK = { id: 'articles', label: 'nav.articles' } as const;

export const MOBILE_NAV_ITEMS = [
  { id: 'services', label: 'nav.services' },
  { id: 'projects', label: 'nav.projects' },
  { id: 'studio', label: 'nav.studio' },
  ARTICLES_LINK,
  { id: 'contact', label: 'nav.discuss' },
] as const satisfies readonly { id: string; label: StringKey }[];

// На широком экране «Блог» живёт отдельно от навигации по секциям.
export const NAV_ITEMS = MOBILE_NAV_ITEMS.filter(({ id }) => id !== ARTICLES_LINK.id);

// Scroll order follows the page, independently of the order of the menu.
const homeSections = {
  top: null, services: 'services', projects: 'projects', studio: 'studio',
  products: 'products', technologies: 'studio', process: 'studio', team: 'studio',
  articles: 'articles', contact: 'contact',
};
export const SPY_IDS = internal ? [] : Object.keys(homeSections);

export function activeMenuItem(section: string | null) {
  if (!internal) return section ? homeSections[section as keyof typeof homeSections] : null;
  if (catalog) return catalog;
  switch (location.pathname.split('/')[2]) {
    case 'services': case 'industries': return 'services';
    case 'products': return 'products';
    case 'team': case 'studio': return 'studio';
    case 'contact': case 'brief': return 'contact';
    default: return null;
  }
}

export const currentMarker = catalog && !isDetail ? 'page' : 'location';
