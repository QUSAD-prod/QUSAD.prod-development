import { breadcrumbs } from './seo.ts';
import { projectPeriod } from '../src/utils/projectYears.ts';
import { caseShots, productEntries, resolvedEntries } from './caseSettings.ts';
import type { Page } from './studioPages.ts';
import { productNavigation } from './productNavigation.ts';
import { studio } from '../src/domain/studio.ts';
import { projectCatalog } from './projectCatalog.ts';
import { creditKey, projectEntries } from '../src/data/derived.ts';
import { strings, type StringKey } from '../src/i18n/strings.ts';
import { splitTitle } from '../src/utils/format.ts';
import type { Locale } from './model.ts';

// Include only services directly relevant to the work shown in each case.
const serviceLabels = {
  mobile: ['Мобильные приложения', 'Mobile apps'],
  support: ['Поддержка и развитие','Maintenance and support'],
  web: ['Сайты для бизнеса', 'Business websites'],
  react: ['Веб-приложения на React', 'React development'],
  flutter: ['Мобильные приложения на Flutter', 'Flutter development'],
  ios: ['Разработка для iOS', 'iOS development'],
  android: ['Разработка для Android', 'Android development'],
  systems: ['Информационные системы', 'Business systems'],
  api: ['REST API и интеграции', 'REST APIs and integrations'],
};
const relatedServices: Record<string, (keyof typeof serviceLabels)[]> = {
  'magic-flipper': ['support'],
  'intellera-online': ['web', 'react'],
  'qusad-prod': ['web', 'react'],
  'reserve-vpn': ['flutter', 'ios', 'android', 'api'],
  'rsreu-schedule': ['systems', 'api', 'react'],
  'sing-box': ['flutter', 'ios', 'android'],
};

export const projectPaths = projectEntries.map(({ project }) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.id)) throw new Error('Invalid project id: ' + project.id);
  return '/projects/' + project.id + '/';
});
if (new Set(projectPaths).size !== projectPaths.length) throw new Error('Duplicate project id');

export function projectPage(html: string, path: string, lang: Locale, escape: (text: string) => string, settings?:Page, team?:Page) {
  const entries=resolvedEntries(settings);
  const studioCases=entries.filter(entry=>!entry.project.founderOnly);
  const catalogue = '/' + lang + '/projects/';
  if (path === '/projects/') return projectCatalog(html, lang, escape, studioCases);

  const index = entries.findIndex(entry=>'/projects/'+entry.project.id+'/'===path);
  if (index < 0) throw new Error('Unknown project: ' + path);
  const { project, attribution, kind, role } = entries[index];
  const work = settings?.rows.find(row=>row.path===path.slice(1))?.work;
  const author = work ? work.author : studio.founder;
  const person = author && team?.rows.find(row=>!row.hidden&&row.path===author);
  const nameOfAuthor = person ? person.title[lang] : !team && author===studio.founder ?
    (lang === 'ru' ? 'Дмитрий Островский' : 'Dmitry Ostrovsky') : undefined;
  const byline = escape(nameOfAuthor ?? studio.name)+(role?' · '+escape(role[lang]):'');
  const credit = nameOfAuthor && author ? '<a class="reading-home" href="/'+lang+'/'+escape(author)+'">'+byline+' ↗</a>' : byline;
  const next = entries.slice(index+1).find(entry => !entry.project.founderOnly)?.project
    ?? studioCases[0]?.project ?? project;
  const title = escape(project.title[lang]);
  const { name, subtitle } = splitTitle(project.title[lang]);
  const pageTitle = subtitle ? title : (lang==='ru'?'Кейс разработки — ':'Development case study — ')+title;
  const description = escape(project.description[lang]);
  const t = (key: StringKey) => escape(strings[key][lang]);
  const shots = caseShots(project.id,settings);
  const icon = project.icon === '/project-icons/rsreu-schedule.svg'
    ? '/project-icons/rsreu-schedule-preview.png' : project.icon;
  const preview = shots[0]?.src ?? icon ?? '/project-icons/default.webp';
  const badges = project.badges?.map(badge =>
    `<span class="badge badge--${badge}">${t(`badge.${badge}`)}</span>`).join('') ?? '';
  const technologies = project.technologies?.map(tech => `<li class="chip">${escape(tech)}</li>`).join('');
  const links = project.links?.map(link => {
    const href = link.url === 'https://qusad-prod.com/' ? '/' + lang + '/' : link.url;
    if (!href.startsWith('https://') && !href.startsWith('/' + lang + '/')) throw new Error('Invalid link in ' + project.id);
    const label = escape(typeof link.label === 'string' ? link.label : link.label[lang]);
    return `<li><a class="btn btn--secondary" href="${escape(href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a></li>`;
  }).join('');
  const slides = shots.map((shot, i) => `<figure>
    <img src="${escape(shot.src)}" width="${shot.width}" height="${shot.height}" alt="${escape(shot.alt[lang])}"
      ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    <figcaption>${escape(shot.caption[lang])}</figcaption></figure>`).join('');
  const portrait = shots.length > 0 && shots.every(shot => shot.height > shot.width);
  const gallery = slides ? `<section class="case-gallery" aria-label="${lang === 'ru' ? 'Скриншоты проекта' : 'Project screenshots'}">
    <div class="case-track">${slides}</div>
  </section>` : '';
  const section = (key: StringKey, content?: string) =>
    content ? `<section class="case-row"><h2>${t(key)}</h2><div>${content}</div></section>` : '';
  const services = relatedServices[project.id] ?? (project.technologies?.includes('Flutter') ? ['mobile','flutter'] : []);
  const serviceLinks = services.map(id =>
    `<li><a class="btn btn--secondary" href="/${lang}/services/${id}/">${serviceLabels[id][lang === 'ru' ? 0 : 1]} ↗</a></li>`
  ).join('');
  const product = productEntries(settings).some(item=>item.project.id===project.id);
  const actions = product && links ? `<ul class="case-links case-product">${links}</ul>` : '';
  const back = `<a class="projects-back" href="${catalogue}">← ${t('projects.viewAll')}</a>`;
  const article = `<div id="service-shell"></div>
    <main id="main" class="container case-page" tabindex="-1">
      ${product ? `<div class="product-navigation">${back}${productNavigation(project.id,lang,'case')}</div>` : back}
      <article>
        <div class="case-intro" data-portrait="${portrait}">
          <div class="case-copy">
            <div class="case-byline">
              <img src="${escape(project.icon ?? '/project-icons/default.webp')}" alt="" width="68" height="68">
              <p><a href="${catalogue}?type=${kind}">${t(creditKey(entries[index]))}</a>${attribution[lang]===t(creditKey(entries[index]))?'':' · '+escape(attribution[lang])} · ${projectPeriod(project)}</p>
            </div>
            <h1>${escape(name)}</h1>
            ${subtitle ? `<p class="case-subtitle">${escape(subtitle)}</p>` : ''}
            ${badges ? `<div class="case-badges">${badges}</div>` : ''}
            <p>${credit}</p>
            <p class="case-lead">${escape((project.detailedDescription ?? project.description)[lang])}</p>
            ${actions}
          </div>
          ${gallery}
        </div>
        ${section('projects.technical', project.technicalChallenges && escape(project.technicalChallenges[lang]))}
        ${section('projects.impact', project.problemSolved && escape(project.problemSolved[lang]))}
        ${section('projects.technologies', technologies && '<ul class="chips">' + technologies + '</ul>')}
        ${section('projects.links', !product && links ? '<ul class="case-links">' + links + '</ul>' : undefined)}
        <section class="case-row">
          <h2>${t('nav.services')}</h2>
          <div><ul class="case-links">
            ${serviceLinks}
            <li><a class="btn btn--secondary" href="/${lang}/services/">${t('about.services')} →</a></li>
          </ul></div>
        </section>
      </article>
      <div class="case-contact">
        <h2>${lang==='ru'?'Есть похожая задача?':'Working on something similar?'}</h2>
        <div class="case-links"><a class="btn btn--primary" href="/${lang}/brief/?case=${project.id}">${lang==='ru'?'Составить бриф':'Prepare a brief'} →</a>
          <a class="btn btn--secondary" href="/${lang}/contact/?case=${project.id}">${t('nav.short')}</a></div>
      </div>
      <a class="case-next" href="${catalogue}${next.id}/">
        <span>${t('projects.next')}</span><strong>${escape(splitTitle(next.title[lang]).name)} →</strong>
      </a>
    </main>
    <div id="service-footer"></div>`;
  return html.replace('data-page="projects"', `data-page="projects" data-project="${project.id}"${studioCases.includes(entries[index])?'':' data-profile-only'}`)
    .replace('</head>',()=>breadcrumbs(lang,[[lang==='ru'?'Кейсы':'Work','projects/'],[name,path.slice(1)]])+'</head>')
    .replace(/<title>.*?<\/title>/, () => `<title>${pageTitle} | QUSAD.prod</title>`)
    .replace(/((?:name="description"|property="og:(?:title|description)")\s+content=")[^"]*/g,
      (_, prefix) => prefix + (prefix.includes('og:title') ? pageTitle : description))
    .replace(/<meta property="og:image"[^>]*>/, () => `<meta property="og:image" content="https://qusad-prod.com${escape(preview)}">
      <meta property="og:image:alt" content="${escape(shots[0]?.alt[lang] || name)}">`)
    .replace(/<div id="root">[^]*?<\/noscript>/, () => article);
}
