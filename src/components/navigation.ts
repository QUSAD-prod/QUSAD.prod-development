import type { StringKey } from '../i18n/strings';

export const NAV_ITEMS = [
  { id: 'about', label: 'nav.about' },
  { id: 'skills', label: 'nav.skills' },
  { id: 'projects', label: 'nav.projects' },
  { id: 'experience', label: 'nav.experience' },
  { id: 'education', label: 'nav.education' },
  { id: 'contact', label: 'nav.contact' },
] as const satisfies readonly { id: string; label: StringKey }[];

/** Секции для scroll-spy; `top` (hero) нужен, чтобы подсветка снималась наверху страницы. */
export const SPY_IDS: readonly string[] = ['top', ...NAV_ITEMS.map((item) => item.id)];
