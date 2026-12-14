import { useState } from 'react';
import { flushSync } from 'react-dom';
import { useT } from '../context/language';
import { projectEntries, projectYears } from '../data/derived';
import { reducedMotion } from '../utils/motion';
import { IconArrowUp } from './icons';
import { ProjectCard } from './ProjectCard';
import { sectionHref } from './navigation';
import './Projects.scss';

type YearFilter = number | 'all';

export function Projects() {
  const t = useT();
  const [year, setYear] = useState<YearFilter>('all');

  const changeYear = (next: YearFilter) => {
    if (next === year) return;
    const commit = () => flushSync(() => setYear(next));
    if (typeof document.startViewTransition === 'function' && !reducedMotion()) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  };

  const visible = projectEntries.filter(({ project }) => year === 'all' || project.year === year);

  return (
    <section id="projects" className="section projects-page" aria-labelledby="projects-title">
      <div className="container project-catalog">
        <a className="projects-back" href={sectionHref('top')}>
          <IconArrowUp aria-hidden="true" />
          {t('nav.home')}
        </a>
        <div className="project-catalog__index">
          <h1 data-reveal="title" className="section-title" id="projects-title">{t('projects.title')}</h1>
          <ProjectFilters year={year} onChange={changeYear} />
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

function ProjectFilters({ year, onChange }: { year: YearFilter; onChange: (year: YearFilter) => void }) {
  const t = useT();
  const filters: { value: YearFilter; label: string; count: number }[] = [
    { value: 'all', label: t('projects.all'), count: projectEntries.length },
    ...projectYears.map((y) => ({
      value: y,
      label: String(y),
      count: projectEntries.filter(({ project }) => project.year === y).length,
    })),
  ];

  return (
    <div className="project-filters" role="group" aria-label={t('projects.filter')}>
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          className="project-filter"
          aria-pressed={year === filter.value}
          onClick={() => onChange(filter.value)}
        >
          {filter.label}
          <span className="project-filter__count">{filter.count}</span>
        </button>
      ))}
    </div>
  );
}
