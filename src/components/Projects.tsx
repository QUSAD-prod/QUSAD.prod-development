import { useState } from 'react';
import { flushSync } from 'react-dom';
import { useT } from '../context/language';
import { projectKinds, type ProjectKind } from '../data/derived';
import { studioCases } from '../data/placement';
import { reducedMotion } from '../utils/motion';
import { IconArrowUp } from './icons';
import { ProjectCard } from './ProjectCard';
import { sectionHref } from './navigation';

type Kind = ProjectKind | 'all';
const kinds = ['all', ...projectKinds] as const;
const inGroup = (kind: Kind) => studioCases.filter(entry => kind === 'all' || entry.kind === kind);
const yearsFor = (kind: Kind) => [...new Set(inGroup(kind).map(entry => String(entry.project.year)))];

function initialFilters() {
  const params = new URLSearchParams(location.search);
  const kind = kinds.find(value => value === params.get('type')) ?? 'all';
  const year = yearsFor(kind).find(value => value === params.get('year')) ?? '';
  return { kind, year };
}

export function Projects() {
  const t = useT();
  const [{ kind, year }, setFilters] = useState(initialFilters);
  const years = yearsFor(kind);
  const visible = inGroup(kind).filter(({ project }) => !year || String(project.year) === year);

  function change(next: Kind, selectedYear = '') {
    if (kind === next && year === selectedYear) return;
    const commit = () => {
      const url = new URL(location.href);
      if (next === 'all') url.searchParams.delete('type');
      else url.searchParams.set('type', next);
      if (selectedYear) url.searchParams.set('year', selectedYear);
      else url.searchParams.delete('year');
      history.replaceState(history.state, '', url);
      flushSync(() => setFilters({ kind: next, year: selectedYear }));
    };
    if (document.startViewTransition && !reducedMotion()) document.startViewTransition(commit);
    else commit();
  }

  return (
    <section id="projects" className="section projects-page" aria-labelledby="projects-title">
      <div className="container project-catalog">
        <a className="projects-back" href={sectionHref('top')}>
          <IconArrowUp aria-hidden="true" />
          {t('nav.home')}
        </a>
        <div className="project-catalog__index">
          <h1 data-reveal="title" className="section-title" id="projects-title">{t('projects.title')}</h1>
          <div className="project-controls">
            <div className="project-filters" role="group" aria-label={t('projects.kind')}>
              {kinds.map(value => (
                <button key={value} type="button" className="project-filter" aria-pressed={kind === value}
                  onClick={() => change(value, value === kind ? year : '')}>
                  {t(`projects.${value}`)}
                  <span className="project-filter__count">{inGroup(value).length}</span>
                </button>
              ))}
            </div>
            <select className="project-year" aria-label={t('projects.filter')} value={year}
              disabled={years.length === 1} onChange={event => change(kind, event.target.value)}>
              <option value="">{years.length === 1 ? years[0] : t('projects.years')}</option>
              {years.length > 1 && years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <ul className="projects-grid">
          {visible.map((entry) => (
            <li key={entry.project.id} style={{ viewTransitionName: `project-${entry.project.id}` }}>
              <ProjectCard entry={entry} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
