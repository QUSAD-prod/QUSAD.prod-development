import { studio } from '../src/domain/studio.ts';
import { telegramUrl } from '../src/utils/format.ts';
import type { Locale } from './model.ts';

import { priceSection } from './priceSection.ts';
import { startingPrices } from './startingPrices.ts';

import { serviceDirectory, type ServiceOverride } from './serviceDirectory.ts';

export function servicePage(html: string, url: string, lang: Locale, escape:(text:string)=>string, override?:ServiceOverride) {
  const directory=url.endsWith('/services/') ? serviceDirectory(lang,escape,override) : undefined;
  if (directory) html=html.replace('<!--SERVICE_LIST-->',()=>directory.html);
  const base = 'https://qusad-prod.com/' + lang + '/';
  const hub = base + 'services/';
  const name = html.match(/<h1>(.*?)<\/h1>/)?.[1].replace(/<[^>]*>/g, '');
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  if (!name || !description) throw new Error('Missing service heading or description: ' + url);

  const subject = encodeURIComponent(name + ' — QUSAD.prod');
  const items = [
    { name: lang === 'ru' ? 'Главная' : 'Home', item: base },
    { name: lang === 'ru' ? 'Услуги' : 'Services', item: hub },
  ];
  if (url !== hub) items.push({ name, item: url });
  const breadcrumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })),
  };
  const entity = directory ? {
    '@type': 'ItemList',
    itemListElement: directory.items.map(({path,label}, index) => ({
      '@type': 'ListItem', position: index + 1, name: label, url: new URL(path, base).href,
    })),
  } : {
    '@type': 'Service', serviceType: name,
    provider: { '@type': 'Organization', '@id': 'https://qusad-prod.com/#studio', name: 'QUSAD.prod Studio', url: base },
  };
  const graph = { '@context': 'https://schema.org', '@graph': [breadcrumbs, { ...entity, name, description, url }] };
  const slug = url.slice(hub.length).replace('/', '') || 'index';
  const prices=startingPrices[slug];
  if (prices) {
    html=html.replace(/(<a [^>]*href="#brief"[^>]*>[^<]*<\/a>)/, link =>
      link+`<a class="btn btn--secondary" href="#pricing">${lang==='ru'?'Стоимость':'Pricing'}</a>`)
      .replace('<section id="brief"',()=>priceSection(lang,escape,prices)+'<section id="brief"');
  }
  const cover = new URL(`/service-covers/${lang}-${slug}.jpg`, base).href;
  const social = `<meta property="og:image" content="${cover}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${name} — QUSAD.prod">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${cover}">`;
  return html
    .replace(/<meta property="og:image"[^>]*>/, () => social)
    .replace(/<a class="btn btn--primary" href="https:\/\/t\.me\/[a-zA-Z0-9_]+">/, ()=>
      `<a class="btn btn--primary" href="/${lang}/brief/${slug==='index'?'':'?service='+slug}">${lang==='ru'?'Составить бриф':'Prepare a brief'} →</a>
        <a class="btn btn--secondary" href="/${lang}/contact/${slug==='index'?'':'?service='+slug}">${lang==='ru'?'Короткая форма':'Short form'}</a>
        <a class="btn btn--secondary" href="${telegramUrl(studio.telegram)}">`)
    .replace('href="mailto:qusad.prod@gmail.com"', `href="mailto:qusad.prod@gmail.com?subject=${subject}"`)
    .replace('</head>', () =>
      '<script type="application/ld+json">' + JSON.stringify(graph).replaceAll('<', '\\u003c') + '</script>\n</head>');
}
