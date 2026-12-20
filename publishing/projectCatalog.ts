import { projectPeriod, projectYears } from '../src/utils/projectYears.ts';
import { creditKey, projectKinds, type ProjectEntry } from '../src/data/derived.ts';
import { strings, type StringKey } from '../src/i18n/strings.ts';
import { cardTech } from '../src/utils/cardTech.ts';
import { splitTitle } from '../src/utils/format.ts';
import type { Locale } from './model.ts';

function arrow(path: string, className = '') {
  return `<svg aria-hidden="true" class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

// Publish the final grid in the document. JavaScript only filters these existing nodes.
export function projectCatalog(html: string, lang: Locale, escape: (text: string) => string, entries: ProjectEntry[]) {
  const t = (key: StringKey) => escape(strings[key][lang]);
  const kinds = ['all', ...projectKinds] as const;
  const filters = kinds.map(kind => {
    const count = kind === 'all' ? entries.length : entries.filter(entry => entry.kind === kind).length;
    return `<button type="button" class="project-filter" value="${kind}" aria-pressed="${kind === 'all'}"${count ? '' : ' disabled'}>
      ${t(`projects.${kind}`)} <span class="project-filter__count">${count}</span></button>`;
  }).join('');
  const years = [...new Set(entries.flatMap(entry => projectYears(entry.project)))].sort((a,b) => b-a);
  const options = years.map(year => `<option value="${year}">${year}</option>`).join('');
  const cards = entries.map((entry, index) => {
    const { project, attribution, kind } = entry;
    const { name } = splitTitle(project.title[lang]);
    const credit = strings[creditKey(entry)][lang];
    const meta = [...new Set([credit, attribution[lang]])].filter(Boolean).map(escape).join(' · ');
    const icon = escape(project.icon ?? '/project-icons/default.webp');
    const loading = index < 3 ? 'eager' : 'lazy';
    const badges = project.badges?.map(badge =>
      `<span class="badge badge--${badge}">${t(`badge.${badge}`)}</span>`).join('');
    const chips = cardTech(project.technologies).map(tech => `<li class="chip">${escape(tech)}</li>`).join('');
    const id = escape(project.id);
    return `<li data-kind="${kind}" data-year="${projectYears(project).join(' ')}" style="view-transition-name:project-${id}">
      <article class="project-card">
        <div class="project-card__top">
          <img class="project-card__glow" src="${icon}" alt="" loading="${loading}">
          <img class="project-card__icon" src="${icon}" alt="" width="96" height="96" loading="${loading}" decoding="async">
          ${badges ? `<div class="project-card__badges">${badges}</div>` : ''}
          ${arrow('M5.5 5.5h13v13M5.5 18.5l13-13', 'project-card__arrow')}
        </div>
        <div class="project-card__body">
          <p class="project-card__meta">${meta} · ${projectPeriod(project)}</p>
          <h2 class="project-card__title"><a href="/${lang}/projects/${id}/" class="stretched-link">${escape(name)}</a></h2>
          <p class="project-card__desc">${escape(project.description[lang])}</p>
          ${chips ? `<ul class="chips project-card__tech">${chips}</ul>` : ''}
        </div>
      </article>
    </li>`;
  }).join('');

  const content = `<div id="service-shell"></div>
    <main id="main" tabindex="-1">
      <section id="projects" class="section projects-page" aria-labelledby="projects-title">
        <div class="container project-catalog">
          <a class="projects-back" href="/${lang}/#top">${arrow('m4.5 11 7.5-7.5 7.5 7.5M12 21V4')}${t('nav.home')}</a>
          <div class="project-catalog__index">
            <h1 class="section-title" id="projects-title">${t('projects.title')}</h1>
            <div class="project-controls">
              <div class="project-filters" role="group" aria-label="${t('projects.kind')}">${filters}</div>
              <select class="project-year" aria-label="${t('projects.filter')}"${years.length <= 1 ? ' disabled' : ''}>
                <option value="">${years.length === 1 ? years[0] : t('projects.years')}</option>${options}
              </select>
            </div>
          </div>
          <ul class="projects-grid">${cards}</ul>
        </div>
      </section>
    </main>
    <div id="service-footer"></div>`;
  return html.replace(/<div id="root">[^]*?<\/noscript>/, () => content);
}
