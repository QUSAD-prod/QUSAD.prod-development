import type { StringKey } from '../i18n/strings';

export const PROJECTS_URL = '/projects/';
export const ARTICLES_URL = '/articles/';
const page = document.documentElement.dataset.page;
export const isRequestRace = document.documentElement.dataset.article === 'request-race';
export const catalog = page === 'projects' || page === 'articles' ? page : null;

export function sectionHref(id: string) {
  if (id === 'top' && catalog) return '/';
  if (id === catalog && !isRequestRace) return '#top';
  if (id === 'projects') return PROJECTS_URL;
  if (id === 'articles') return ARTICLES_URL;
  return catalog ? `/#${id}` : `#${id}`;
}

export const ARTICLES_LINK = { id: 'articles', label: 'nav.articles' } as const;

export const MOBILE_NAV_ITEMS = [
  { id: 'projects', label: 'nav.projects' },
  ARTICLES_LINK,
  { id: 'about', label: 'nav.about' },
  { id: 'skills', label: 'nav.skills' },
  { id: 'experience', label: 'nav.experience' },
  { id: 'education', label: 'nav.education' },
  { id: 'contact', label: 'nav.contact' },
] as const satisfies readonly { id: string; label: StringKey }[];

// На широком экране «Статьи» живут отдельно от навигации по секциям.
export const NAV_ITEMS = MOBILE_NAV_ITEMS.filter(({ id }) => id !== ARTICLES_LINK.id);

/** Секции для scroll-spy; `top` (hero) нужен, чтобы подсветка снималась наверху страницы. */
export const SPY_IDS: readonly string[] = ['top', ...NAV_ITEMS.map((item) => item.id)];
