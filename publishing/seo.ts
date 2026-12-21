import { roles, studio } from '../src/domain/studio.ts';
import type { Locale } from './model.ts';

export const site = 'https://qusad-prod.com';

export function structuredData(data: Record<string, unknown>) {
  const json = JSON.stringify({'@context':'https://schema.org', ...data}).replaceAll('<', '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

const aliases = ['QUSAD.prod', 'QUSAD', 'QUSAD Studio'];

export function studioSchema(lang: Locale, founder = roles[0].detail, description = studio.tagline[lang]) {
  return structuredData({
    '@type':'Organization', '@id':site+'/#studio', name:studio.name, alternateName:aliases,
    foundingDate:String(studio.founded), url:site+'/', email:studio.email, description,
    founder:{'@type':'Person','@id':site+'/#person',name:founder[lang],url:site+'/'+lang+'/'+studio.founder},
  });
}

export const website = structuredData({
  '@type': 'WebSite', name: studio.name, alternateName: aliases, url: site + '/',
  inLanguage: ['ru','en'], publisher: {'@id': site + '/#studio'},
});

export function breadcrumbs(lang: Locale, items: [string, string][]) {
  const base = site + '/' + lang + '/';
  const trail = [[lang === 'ru' ? 'Главная' : 'Home', ''], ...items];
  return structuredData({
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: base + path,
    })),
  });
}
