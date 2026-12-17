import { directions, telegramService } from '../src/domain/studio.ts';
import type { Locale } from './model.ts';

export function servicePage(html: string, url: string, lang: Locale) {
  if (url.endsWith('/services/')) {
    const groups = [
      ['Продукт и дизайн', 'Product & design', ['mobile','design','mvp']],
      ['Данные и автоматизация','Data & automation',['ai','data','telegram']],
      ['Эксплуатация','Operations',['devops','support']],
    ] as const;
    const items = [...directions, telegramService];
    const cards = groups.map(([ru,en,ids]) =>
      `<section class="service-family"><h2>${lang === 'ru' ? ru : en}</h2><ul>${ids.map(id=>{
        const item = items.find(row=>row.id === id)!;
        return `<li><a href="/${lang}/${item.path}">${item.title[lang]}</a></li>`;
      }).join('')}</ul></section>`).join('');
    html = html.replace(/(<div id="directions" class="service-families">[^]*?)(<\/div>)/, (_,start,end)=>start+cards+end);
  }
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
  const entity = url === hub ? {
    '@type': 'ItemList',
    itemListElement: [...html.matchAll(/<li><a href="(\/(?:ru|en)\/services\/[a-z]+\/)">([^<]+)<\/a>/g)]
      .map(([, path, label], index) => ({
        '@type': 'ListItem', position: index + 1, name: label, url: new URL(path, base).href,
      })),
  } : {
    '@type': 'Service', serviceType: name,
    provider: { '@type': 'Organization', name: 'QUSAD.prod Studio', url: base },
  };
  const graph = { '@context': 'https://schema.org', '@graph': [breadcrumbs, { ...entity, name, description, url }] };
  const slug = url.slice(hub.length).replace('/', '') || 'index';
  const cover = new URL(`/service-covers/${lang}-${slug}.jpg`, base).href;
  const social = `<meta property="og:image" content="${cover}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${name} — QUSAD.prod">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${cover}">`;
  return html
    .replace(/<meta property="og:image"[^>]*>/, () => social)
    .replace('<a class="btn btn--primary" href="https://t.me/prodbyqusad">', ()=>
      `<a class="btn btn--primary" href="/${lang}/brief/${slug==='index'?'':'?service='+slug}">${lang==='ru'?'Составить бриф':'Prepare a brief'} →</a>
        <a class="btn btn--secondary" href="/${lang}/contact/${slug==='index'?'':'?service='+slug}">${lang==='ru'?'Короткая форма':'Short form'}</a>
        <a class="btn btn--secondary" href="https://t.me/prodbyqusad">`)
    .replace('href="mailto:qusad.prod@gmail.com"', `href="mailto:qusad.prod@gmail.com?subject=${subject}"`)
    .replace('</head>', () =>
      '<script type="application/ld+json">' + JSON.stringify(graph).replaceAll('<', '\\u003c') + '</script>\n</head>');
}
