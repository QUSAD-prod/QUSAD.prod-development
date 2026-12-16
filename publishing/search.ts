import type { Locale } from './model.ts';
import { studioCases } from '../src/data/derived.ts';

export const searchPath = '/search/';
export const indexedPaths = (paths:string[]) => paths.filter(path=>path!==searchPath);

function plain(source:string) {
  return source.replace(/<(script|style|svg)\b[^]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')
    .replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<')
    .replaceAll('&gt;','>').replaceAll('&amp;','&').replace(/\s+/g,' ').trim();
}

export function searchEntry(path:string, html:string) {
  if (html.includes(' data-profile-only') || path===mapPath || path===searchPath || (path.startsWith('/projects/') && path!=='/projects/' &&
    !studioCases.some(({project})=>path==='/projects/'+project.id+'/'))) return;
  const title=plain(html.match(/<h1\b[^>]*>([^]*?)<\/h1>/i)?.[1] ?? '');
  const body=plain(html.match(/<main\b[^>]*>([^]*?)<\/main>/i)?.[1] ?? '');
  if (!title || !body) return;
  return {path,title,body};
}

export function searchPage(html:string,lang:Locale) {
  const ru=lang==='ru';
  const title=ru?'Поиск по сайту':'Site search';
  const label=ru?'Услуга, технология или проект':'Service, technology or project';
  return html.replaceAll('STUDIO_TITLE',title+' | QUSAD.prod Studio').replaceAll('STUDIO_LEAD',label)
    .replace('</head>','<meta name="robots" content="noindex,follow"></head>')
    .replace('<main></main>',`<main id="main" class="container services-main search-page" tabindex="-1">
      <h1>${title}</h1>
      <form role="search"><input type="search" name="q" maxlength="120" autocomplete="off" aria-label="${label}" placeholder="${label}"></form>
      <p role="status"></p><div id="search-results"></div>
      <div class="studio-links">
        <a href="/${lang}/services/">${ru?'Услуги':'Services'} ↗</a>
        <a href="/${lang}/projects/">${ru?'Кейсы':'Work'} ↗</a>
        <a href="/${lang}/products/">${ru?'Продукты':'Products'} ↗</a>
      </div>
    </main>`);
}

export const mapPath='/sitemap/';
export type SearchItem=NonNullable<ReturnType<typeof searchEntry>>;
export function visitorMap(html:string,lang:Locale,entries:SearchItem[],escape:(v:string)=>string) {
  const ru=lang==='ru';
  const title=ru?'Карта сайта':'Site map';
  const groups:Record<string,string>=ru ?
    {studio:'Студия',services:'Услуги',industries:'Отрасли',projects:'Кейсы',products:'Продукты',articles:'Блог'} :
    {studio:'Studio',services:'Services',industries:'Industries',projects:'Work',products:'Products',articles:'Blog'};
  const sections=Object.entries(groups).map(([id,label])=>{
    const rows=entries.filter(entry=>{
      const part=entry.path.split('/')[1];
      return id===(Object.hasOwn(groups,part)?part:'studio');
    });
    if(!rows.length)return '';
    return `<section class="visitor-group"><h2>${label}</h2><ul>${rows.map(entry=>
      `<li><a href="/${lang}${entry.path}">${entry.path==='/'?(ru?'Главная':'Home'):escape(entry.title)}</a></li>`).join('')}</ul></section>`;
  }).join('');
  return html.replaceAll('STUDIO_TITLE',title+' | QUSAD.prod Studio')
    .replaceAll('STUDIO_LEAD',ru?'Услуги, отрасли, кейсы, продукты и команда студии.':'Browse services, industries, case studies, products and the team.')
    .replace('<main></main>',()=>`<main id="main" class="container services-main search-page" tabindex="-1">
      <h1>${title}</h1><a href="/${lang}/search/">${ru?'Поиск по сайту':'Site search'} ↗</a>${sections}</main>`);
}
