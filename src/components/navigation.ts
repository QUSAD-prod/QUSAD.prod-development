import type { StringKey } from '../i18n/strings';

export const HOME_URL = `/${document.documentElement.lang}/`;
export const PROJECTS_URL = HOME_URL + 'projects/';
export const ARTICLES_URL = HOME_URL + 'articles/';
const page = document.documentElement.dataset.page;
const internal = Boolean(page);
export const isServices = page === 'services';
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

/** Секции для scroll-spy; `top` (hero) нужен, чтобы подсветка снималась наверху страницы. */
export const SPY_IDS: readonly string[] = ['top', ...NAV_ITEMS.map((item) => item.id)];
