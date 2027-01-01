import { discuss, founderFocus, offerRole, roleEmail } from '../src/domain/collaboration.ts';
import { productPath } from '../src/data/independent.ts';
import { excludedCases, filterServiceCases, productEntries, visibleCases, withPlacement } from './caseSettings.ts';
import { inquiryPage, inquiryPaths, policyPage, policyPaths } from './inquiry.ts';
import { mapPath, searchPage, searchPath, visitorMap, type SearchItem } from './search.ts';
import { siteData } from '../src/data/data.ts';
import { studio, roles, directions } from '../src/domain/studio.ts';
import { studioPage, studioPaths, type Page } from './studioPages.ts';
import { teamPage, teamTemplate, withTeam } from './team.ts';
import { createHash } from 'node:crypto';
import { servicePage } from './services.ts';
import { projectPage } from './projects.ts';
import MarkdownIt from 'markdown-it';
import translations from '../src/i18n/static.en.json' with { type: 'json' };
import { categories, locales, type Locale, type Publication } from './model.ts';

import { languageHead, site, structuredData, studioSchema, website } from './seo.ts';
import { strings } from '../src/i18n/strings.ts';
import { featuredProjects } from '../src/data/derived.ts';
const md = new MarkdownIt({ html: false });
const escape = md.utils.escapeHtml;
const dictionary: Record<string, string> = translations;

export function fingerprint(post: Publication) {
  return createHash('sha256').update(JSON.stringify([post.slug, post.published, ...locales.map(lang => {
    const { title, summary, markdown, category, author, topic } = post[lang];
    const fields=[title,summary,markdown];
    if(category || author || topic) fields.push(category??'article',author??'studio',topic??'');
    return fields;
  })])).digest('hex');
}

export function imageIds(markdown: string) {
  return [...renderMarkdown(markdown).matchAll(/<img src="\/media\/([a-f0-9]{64})\.webp"/g)].map(m => m[1]);
}

export function renderMarkdown(markdown: string) {
  return md.render(markdown).replace(/<(\/?)h1>/g,'<$1h2>');
}

function translate(text: string) {
  const key = text.trim();
  if (!/[а-яё]/i.test(key)) return text;
  if (!dictionary[key]) throw new Error('Missing static.en.json translation for ' + key);
  return text.replace(key, () => escape(dictionary[key]));
}

function english(html: string) {
  // Translate only complete text nodes and the two translatable attributes
  // used by our static templates. Never edit script bodies as prose.
  return html.replace(/<!--[^]*?-->|<script\b[^]*?<\/script>|<style\b[^]*?<\/style>|<[^>]+>|[^<]+/gi, part => {
    if (!part.startsWith('<')) return translate(part);
    if (/^<(script|style|!)/i.test(part)) return part;
    return part.replace(/\blang="ru"/g, 'lang="en"')
      .replace(/(aria-label|content)="([^"]*)"/g, (_, attr, value) => `${attr}="${translate(value)}"`);
  }).replace(/(property="og:locale(?::alternate)?" content=")(ru_RU|en_US)/g,
    (_, prefix, locale) => prefix + (locale === 'ru_RU' ? 'en_US' : 'ru_RU'))
    .replace('"name": "Дмитрий Островский"', '"name": "Dmitry Ostrovsky"')
    .replace('"Dmitry Ostrovsky",\n            "QUSAD.prod"', '"Дмитрий Островский",\n            "QUSAD.prod"')
    .replace('"Основатель и фулстек-разработчик"', '"Founder and Full-Stack Developer"');
}

function alternates(path: string) {
  return [...locales, 'x-default'].map(lang =>
    `<link rel="alternate" hreflang="${lang}" href="${site}${lang === 'x-default' ? '' : '/' + lang}${path}">`
  ).join('\n');
}

export function legacy(path: string, source: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">${languageHead(path, source)}
${alternates(path)}
${path === '/' ? website : ''}
<script>
  // The language redirect must not turn a fresh landing into an internal visit.
  ${path === '/' ? `if (!document.referrer || new URL(document.referrer).origin !== location.origin) {
    const policy = document.createElement('meta');
    policy.name = 'referrer';
    policy.content = 'no-referrer';
    document.head.append(policy);
  }` : ''}
  let lang;
  try { lang = localStorage.getItem('language'); } catch {}
  if (lang !== 'ru' && lang !== 'en') lang = /^ru(-|$)/i.test(navigator.language) ? 'ru' : 'en';
  location.replace('/' + lang + '${path}' + location.search + location.hash);
</script></head><body><a href="/ru${path}" lang="ru">Русский</a> · <a href="/en${path}">English</a></body></html>`;
}

export function page(template: string, path: string, lang: Locale, posts: Publication[], override?: Page, entries:SearchItem[]=[], placement?:Page, fields: Record<string, Page['title']> = {}, team?: Page, serviceOverride?: (slug:string)=>Page|undefined) {
  if (path==='/team/') {
    const target='/'+lang+'/studio/#team';
    const teamLabel=escape(override?.title[lang] ?? (lang==='ru'?'Команда':'Team'));
    return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
      <meta http-equiv="refresh" content="0;url=${target}">
      <link rel="canonical" href="${site}/${lang}/studio/"><title>${teamLabel}</title>
      </head><body><main><a href="${target}">${teamLabel}</a></main></body></html>`;
  }
  const url = site + '/' + lang + path;
  let html = (lang === 'en' ? english(template) : template)
    .replace('</head>', `<script>
      // Preserve project bookmarks saved before project pages had their own URLs.
      function followProjectHash() {
        const match = /^#project\\/([a-z0-9-]+)$/.exec(location.hash);
        if (match) location.replace('/${lang}/projects/' + match[1] + '/' + location.search);
      }
      followProjectHash();
      addEventListener('hashchange', followProjectHash);
    </script></head>`)
    .replace(/href="\/(?=(?:services|projects|articles|team|studio|products|industries)\/|#|")/g, `href="/${lang}/`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}">\n${alternates(path)}`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}">`)
    .replace(/(<meta property="og:image" content="https:\/\/qusad-prod\.com\/)avatar\.(jpg|webp)"/,
      (original,prefix)=>path==='/'+studio.founder?original:prefix+'reel-media/qusad-current-home.webp"')
    .replaceAll('"url": "https://qusad-prod.com/"', `"url": "${url}"`);
  if (Object.keys(fields).length) {
    const attribute = escape(JSON.stringify(fields));
    html = html.replace('<html ', () => '<html data-copy="' + attribute + '" ');
  }
  if (policyPaths.includes(path)) return policyPage(html,lang,path==='/cookies/');
  if (inquiryPaths.includes(path)) return inquiryPage(html,lang,path==='/contact/');
  if (path === mapPath) return visitorMap(html,lang,entries,escape);
  if (path === searchPath) return searchPage(html,lang);
  function withPosts(source:string,personal=false) {
    const list=personal?posts.filter(post=>post[lang].author==='founder'):posts.slice(0,3);
    if(!list.length)return source;
    const links=list.map(post=>`<li><a href="/${lang}/articles/${post.slug}/" data-date="${post.published.slice(0,10)}">${escape(post[lang].title)}</a></li>`);
    return source.replace('</main>',()=>'<ul data-post-links>'+links.join('')+'</ul></main>');
  }
  if (path.startsWith('/team/') && path !== '/team/' && path !== '/' + studio.founder) {
    return teamPage(html, path, lang, escape, team ?? teamTemplate, placement);
  }
  if (path === '/' + studio.founder) {
    const { personalInfo, workExperience, education, highlights } = siteData;
    const displayName = fields['profile.name']?.[lang] ?? personalInfo.fullName[lang];
    const role = fields['profile.position']?.[lang];
    if (displayName !== personalInfo.fullName[lang]) {
      const title = escape(displayName) + (lang === 'ru' ? ' — основатель ' : ' — Founder of ') + studio.name;
      const description = escape(displayName + (lang === 'ru'
        ? ' — основатель QUSAD.prod Studio. Проекты, опыт разработки сайтов и мобильных приложений, технологии и контакты.'
        : ' founded QUSAD.prod Studio. Explore web and mobile projects, experience, technologies and contact details.'));
      html = html.replace(/<h1>[^]*?<\/h1>/, () => '<h1>'+escape(displayName)+'</h1>')
        .replace(/<title>[^<]*<\/title>/, () => '<title>'+title+'</title>')
        .replace(/((?:name="description"|property="og:(?:title|description)")\s+content=")[^"]*/g,
          (_, prefix) => prefix + (prefix.includes('og:title') ? title : description));
    }
    html = html.replace(/<script type="application\/ld\+json">([^]*?)<\/script>/, (tag, raw) => {
      const schema = JSON.parse(raw);
      if (schema['@type'] !== 'ProfilePage') return tag;
      schema.inLanguage = lang;
      schema.mainEntity.name = displayName;
      schema.mainEntity.knowsAbout = siteData.skills.flatMap(group=>group.items);
      if (role) schema.mainEntity.jobTitle = role;
      return structuredData(schema);
    });
    const profile = [
      '<p><a href="/'+lang+'/studio/">QUSAD.prod Studio</a></p>',
      '<p>' + escape((fields['profile.summary'] ?? personalInfo.summary)[lang]) + '</p>',
      '<p><a href="/'+lang+'/brief/">'+discuss[lang]+' ↗</a> <a href="'+escape(roleEmail(displayName,lang))+'">'+offerRole[lang]+' ↗</a></p>',
      ...founderFocus.map(({title,text})=>'<h2>'+escape(title[lang])+'</h2><p>'+escape(text[lang])+'</p>'),
      ...highlights.map(h => '<p><a href="/'+lang+'/projects/'+h.projectId+'/">'+escape(h.value+' '+h.label[lang])+'</a></p>'),
      ...workExperience.map(job => '<h2>'+escape(job.company[lang])+'</h2><p>'+escape(job.position[lang])+'</p>'),
      ...education.map(item => '<h2>'+escape(item.institution[lang])+'</h2><p>'+escape(item.specialization[lang])+'</p>'),
    ];
    return withPosts(html.replace('</main>', () => profile.join('')+'</main>'),true);
  }
  if (path === '/') {
    const heading = (['hero.line1','hero.line2','hero.line3'] as const)
      .map(key => (fields[key] ?? strings[key])[lang]).join(' ');
    html = html.replace(/<h1>[^]*?<\/h1>\s*<p>[^]*?<\/p>/, () => '<h1>'+escape(heading)+'</h1><p>'+escape((fields.tagline ?? studio.tagline)[lang])+'</p>');
    const base = '/' + lang + '/';
    const members = (team ?? teamTemplate).rows.flatMap(row =>
      row.path && !row.hidden ? [{ path: row.path, title: row.title }] : []);
    const products = productEntries(override).map(({project}) => ({path:productPath(project.id), title:project.title}));
    const sections = [...directions, {path:'studio/#team', title:{ru:'Команда',en:'Team'}}, ...members,
      {path:'studio/process/',title:fields['home.process'] ?? strings['home.process']},
      {path:'studio/technologies/',title:fields['home.technologies'] ?? strings['home.technologies']},
      {path:'brief/',title:fields['nav.brief'] ?? strings['nav.brief']}, ...products,
      {path:'products/',title:{ru:'Продукты',en:'Products'}}, {path:'studio/',title:{ru:'Студия',en:'Studio'}},
      {path:'industries/',title:{ru:'Отрасли',en:'Industries'}}, {path:'contact/',title:{ru:'Контакты',en:'Contact'}},
      {path:'sitemap/',title:{ru:'Карта сайта',en:'Site map'}}];
    const founder = team?.rows.find(row=>row.person==='founder')?.title ?? roles[0].detail;
    const organization = studioSchema(lang, founder, (fields.tagline ?? studio.tagline)[lang]);
    // Mirror the published reel in the initial document, including CMS ordering and visibility.
    const cases = new Map(visibleCases(override).map(entry=>[entry.project.id,entry.project]));
    const ids = override ? override.rows.filter(row=>row.layout==='highlight' && !row.hidden).map(row=>row.path!.split('/')[1])
      : featuredProjects.map(entry=>entry.project.id);
    const work = ids.flatMap(id=>{
      const project=cases.get(id);
      return project ? [`<li><a href="${base}projects/${id}/">${escape(project.title[lang])}</a><p>${escape(project.description[lang])}</p></li>`] : [];
    });
    const summary = (work.length ? '<h2>'+escape((fields['projects.featured'] ?? strings['projects.featured'])[lang])+'</h2><ul>'+work.join('')+'</ul>' : '')
      + '<h2><a href="'+base+'studio/">'+escape((fields['home.studio'] ?? strings['home.studio'])[lang])+'</a></h2><p>'+escape((fields['home.story'] ?? strings['home.story'])[lang])+'</p>';
    return withPlacement(withPosts(withTeam(html, team)),override)
      .replace('</head>',()=>website+organization+'</head>')
      .replace('</ul>', () => sections.map(item =>
        '<li><a href="'+base+escape(item.path)+'">'+escape(item.title[lang])+'</a></li>').join('')+'</ul>')
      .replace('</nav>',()=>'</nav>'+summary);
  }
  if (studioPaths.includes(path) || path.startsWith('/products/')) return studioPage(html,path,lang,escape,override,excludedCases(placement),placement,team);
  if (path.startsWith('/services/')) return servicePage(filterServiceCases(html,excludedCases(placement)), url, lang, escape, serviceOverride);
  if (path.startsWith('/projects/')) return projectPage(path==='/projects/'?withPlacement(html,override):html, path, lang, escape, override, team);
  if (!path.startsWith('/articles/')) return html;
  const label=(post:Publication)=>{
    const copy=post[lang];
    return escape([categories[copy.category??'article'][lang],copy.topic?.trim()].filter(Boolean).join(' · '));
  };
  if (path === '/articles/') {
    const rows = posts.map(post => `<li><a href="/${lang}/articles/${post.slug}/">
      ${label(post)} · <time datetime="${post.published}">${post.published.slice(0,10)}</time>
      <h2>${escape(post[lang].title)}</h2><p>${escape(post[lang].summary)}</p></a></li>`).join('');
    const empty = lang === 'ru' ? 'Публикаций пока нет.' : 'No articles published yet.';
    return html.replace('<div id="article-list"></div>', () => rows
      ? `<ul class="reading-list">${rows}</ul>` : `<p class="reading-empty">${empty}</p>`);
  }
  const post = posts.find(item => path === '/articles/' + item.slug + '/');
  if (!post) throw new Error('Unknown article');
  const copy = post[lang];
  const title = escape(copy.title);
  const person=copy.author==='founder';
  const authorName = team?.rows.find(row=>row.person==='founder')?.title ?? roles[0].detail;
  const author={ '@type': person?'Person':'Organization', '@id':site+(person?'/#person':'/#studio'),
    name:person?authorName[lang]:studio.name,
    url:site+'/'+lang+'/'+(person?studio.founder:'studio/') };
  const firstImage = imageIds(copy.markdown)[0];
  const image = firstImage ? site + '/media/' + firstImage + '.webp' : undefined;
  const schema=JSON.stringify({'@context':'https://schema.org','@type':'Article',headline:copy.title,
    url, image, publisher:{'@type':'Organization','@id':site+'/#studio',name:studio.name},
    description:copy.summary,author,datePublished:post.published,inLanguage:lang,mainEntityOfPage:url,
    articleSection:categories[copy.category??'article'][lang],keywords:copy.topic?.trim()||undefined}).replaceAll('<','\\u003c');
  const back = lang === 'ru' ? 'В блог' : 'Back to blog';
  return html.replace('data-page="articles"', `data-page="articles" data-article data-release="${fingerprint(post)}"`)
    .replace(/<title>.*?<\/title>/, () => `<title>${title} | QUSAD.prod</title>`)
    .replace('</head>',()=>`<script type="application/ld+json">${schema}</script></head>`)
    .replace('property="og:type" content="website"', 'property="og:type" content="article"')
    .replace(/<meta property="og:image"[^>]*>/, original => image ? '<meta property="og:image" content="'+image+'">' : original)
    .replace('</head>', () => '<meta property="article:published_time" content="'+escape(post.published)+'"></head>')
    .replace(/((?:name="description"|property="og:(?:title|description)")\s+content=")[^"]*/g,
      (_, prefix) => prefix + (prefix.includes('og:title') ? title : escape(copy.summary)))
    .replace(/<main\b[^]*?<\/main>/, () => `<main id="main" class="container reading" tabindex="-1">
      <a class="reading-home" href="/${lang}/articles/">← ${back}</a>
      <article class="prose"><h1>${title}</h1><p class="article-byline">${label(post)} · <a href="${author.url.slice(site.length)}">${escape(author.name)}</a> · <time datetime="${post.published}">${post.published.slice(0,10)}</time></p>
      ${renderMarkdown(copy.markdown)}</article></main>`);
}

export function sitemap(paths: string[]) {
  const entries = paths.flatMap(path => locales.map(lang =>
    `  <url><loc>${site}/${lang}${path}</loc>${[...locales,'x-default'].map(alternate=>
      `<xhtml:link rel="alternate" hreflang="${alternate}" href="${site}${alternate==='x-default'?'':'/'+alternate}${path}"/>`).join('')}</url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>\n`;
}
