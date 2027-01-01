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
  '@type': 'WebSite', '@id': site + '/#website', name: studio.name, alternateName: aliases, url: site + '/',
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

// Extract only escaped values from the rendered head, including approved CMS edits.
function meta(head: string, key: string) {
  return head.match(new RegExp('<meta\\s+(?:property|name)="' + key + '"\\s+content="([^"]*)"'))?.[1];
}

function plain(value: string) {
  return value.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>').replaceAll('&amp;', '&');
}

const collections = new Set(['/services/', '/projects/', '/products/', '/industries/', '/articles/', '/sitemap/']);

export function completeHead(html: string, path: string, lang: Locale) {
  if (path === '/team/' || path === '/search/') return html;
  const head = html.slice(0, html.indexOf('</head>'));
  const url = site + '/' + lang + path;
  const title = head.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = meta(head, 'description');
  const image = meta(head, 'og:image');
  const socialTitle = meta(head, 'og:title');
  if (!title || !description || !image || !socialTitle) throw Error('Missing metadata for ' + url);

  const homeImage = image === site + '/reel-media/qusad-current-home.webp';
  const alt = meta(head, 'og:image:alt') ?? (homeImage
    ? (lang === 'ru' ? 'Главная страница QUSAD.prod Studio' : 'QUSAD.prod Studio home page')
    : socialTitle);
  const additions: string[] = [];
  function add(key: string, value: string) {
    if (!meta(head, key)) {
      additions.push(`<meta ${key.startsWith('twitter:') ? 'name' : 'property'}="${key}" content="${value}">`);
    }
  }
  add('og:locale:alternate', lang === 'ru' ? 'en_US' : 'ru_RU');
  add('og:image:alt', alt);
  if (homeImage) {
    add('og:image:width', '1600');
    add('og:image:height', '900');
  }
  add('twitter:card', homeImage ? 'summary_large_image' : 'summary');
  add('twitter:title', socialTitle);
  add('twitter:description', description);
  add('twitter:image', image);
  add('twitter:image:alt', alt);

  if (path !== '/' && !head.includes('"BreadcrumbList"')) {
    const trail: [string, string][] = [];
    if (path.startsWith('/team/')) trail.push([lang === 'ru' ? 'Студия' : 'Studio', 'studio/']);
    if (path.startsWith('/articles/') && path !== '/articles/') trail.push([lang === 'ru' ? 'Блог' : 'Blog', 'articles/']);
    const label = html.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1] ?? title;
    trail.push([plain(label), path.slice(1)]);
    additions.push(breadcrumbs(lang, trail));
  }
  if (!path.startsWith('/team/')) {
    const type = collections.has(path) ? 'CollectionPage' : path === '/contact/' ? 'ContactPage'
      : path === '/studio/' ? 'AboutPage' : 'WebPage';
    additions.push(structuredData({
      '@type': type, '@id': url + '#page', url, inLanguage: lang,
      name: plain(title), description: plain(description), image: plain(image),
      isPartOf: { '@id': site + '/#website' },
      publisher: { '@type': 'Organization', '@id': site + '/#studio', name: studio.name },
    }));
  }
  return html.replace('</head>', () => additions.join('\n') + '\n</head>');
}

// Link preview crawlers often read the language chooser without executing JS.
// Use its English fallback and retain both language links and the saved preference.
export function languageHead(path: string, source: string) {
  if (path === '/search/' || path === '/team/') {
    return '<title>QUSAD.prod Studio</title><meta name="robots" content="noindex,follow">';
  }
  const head = source.split('</head>')[0];
  const title = head.match(/<title>([^<]+)<\/title>/)?.[1] ?? studio.name;
  const tags = head.match(/<meta\s+(?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")\s+content="[^"]*"\s*\/?>/g) ?? [];
  return [`<title>${title}</title>`, `<link rel="canonical" href="${site}${path}">`,
    ...tags.filter(tag => !tag.includes('property="og:url"')),
    `<meta property="og:url" content="${site}${path}">`].join('\n');
}
