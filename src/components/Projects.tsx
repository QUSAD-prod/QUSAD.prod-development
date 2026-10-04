import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import defaultIcon from '@/assets/images/projects/default.png';
import { useLanguage, useT } from '../context/language';
import { findProjectEntry, projectEntries, projectYears, type ProjectEntry } from '../data/derived';
import { splitTitle } from '../utils/format';
import { clearHash, projectHref, projectIdFromHash } from '../utils/projectHash';
import { IconArrowUpRight } from './icons';
import { ProjectBadge } from './ProjectBadge';
import { ProjectDialog } from './ProjectDialog';
import { SectionHeader } from './SectionHeader';
import './Projects.css';

type YearFilter = number | 'all';

// На карточке — до 3 технологий, но не длиннее бюджета символов, чтобы чипы влезали в одну строку
const CARD_TECH_LIMIT = 3;
const CARD_TECH_CHAR_BUDGET = 24;
const HIDDEN_ON_CARD = new Set(['Flutter', 'Dart']);

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Projects() {
  const t = useT();
  const [year, setYear] = useState<YearFilter>('all');
  const [openId, setOpenId] = useState<string | null>(() => projectIdFromHash());
  // true — окно открыто переходом по ссылке (есть запись в истории, закрываем через back)
  const openedViaNavigation = useRef(false);

  useEffect(() => {
    const onHashChange = () => {
      const id = projectIdFromHash();
      openedViaNavigation.current = id !== null;
      setOpenId(id);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const closeProject = useCallback(() => {
    if (openedViaNavigation.current) {
      openedViaNavigation.current = false;
      history.back(); // hashchange сбросит openId
    } else {
      clearHash();
      setOpenId(null);
    }
  }, []);

  const changeYear = (next: YearFilter) => {
    if (next === year) return;
    const commit = () => flushSync(() => setYear(next));
    if (typeof document.startViewTransition === 'function' && !prefersReducedMotion()) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  };

  const visible = year === 'all' ? projectEntries : projectEntries.filter(({ project }) => project.year === year);
  const filters: { value: YearFilter; label: string; count: number }[] = [
    { value: 'all', label: t('projects.all'), count: projectEntries.length },
    ...projectYears.map((y) => ({
      value: y,
      label: String(y),
      count: projectEntries.filter(({ project }) => project.year === y).length,
    })),
  ];

  const openEntry = openId ? findProjectEntry(openId) : undefined;

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="container">
        <SectionHeader index={3} titleId="projects-title" title={t('projects.title')} lead={t('projects.lead')} />

        <div className="project-filters reveal" role="group" aria-label={t('projects.filter')}>
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className="project-filter"
              aria-pressed={year === filter.value}
              onClick={() => changeYear(filter.value)}
            >
              {filter.label}
              <span className="project-filter__count">{filter.count}</span>
            </button>
          ))}
        </div>

        <ul className="projects-grid">
          {visible.map((entry) => (
            <li key={entry.project.id} style={{ viewTransitionName: `project-${entry.project.id}` }}>
              <ProjectCard entry={entry} />
            </li>
          ))}
        </ul>
      </div>

      <ProjectDialog entry={openEntry ?? null} onRequestClose={closeProject} />
    </section>
  );
}

function ProjectCard({ entry }: { entry: ProjectEntry }) {
  const { language } = useLanguage();
  const { project, experience } = entry;
  const { name, subtitle } = splitTitle(project.title[language]);
  const tech = (project.technologies ?? []).filter((item) => !HIDDEN_ON_CARD.has(item));
  const shownTech: string[] = [];
  let usedChars = 0;
  for (const item of tech) {
    if (shownTech.length === CARD_TECH_LIMIT) break;
    if (shownTech.length > 0 && usedChars + item.length > CARD_TECH_CHAR_BUDGET) break;
    shownTech.push(item);
    usedChars += item.length;
  }
  const hiddenTechCount = tech.length - shownTech.length;

  return (
    <article className="project-card reveal">
      <div className="project-card__top">
        <img
          className="project-card__icon"
          src={project.icon ?? defaultIcon}
          alt=""
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
        />
        {project.badges && (
          <div className="project-card__badges">
            {project.badges.map((badge) => (
              <ProjectBadge key={badge} badge={badge} />
            ))}
          </div>
        )}
      </div>

      <h3 className="project-card__title">
        <a href={projectHref(project.id)} className="stretched-link" aria-haspopup="dialog">
          {name}
        </a>
      </h3>
      {subtitle && <p className="project-card__subtitle">{subtitle}</p>}
      <p className="project-card__desc">{project.description[language]}</p>

      {shownTech.length > 0 && (
        <ul className="chips project-card__tech">
          {shownTech.map((item) => (
            <li key={item} className="chip">
              {item}
            </li>
          ))}
          {hiddenTechCount > 0 && <li className="chip">+{hiddenTechCount}</li>}
        </ul>
      )}

      <div className="project-card__footer">
        <span className="project-card__meta">
          {project.year} · {experience.company[language]}
        </span>
        <IconArrowUpRight className="project-card__arrow" />
      </div>
    </article>
  );
}
