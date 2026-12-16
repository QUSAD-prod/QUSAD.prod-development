import { projectHref } from './navigation';
import { useLanguage, useT } from '../context/language';
import type { Project } from '../types';
import { creditKey, type ProjectEntry } from '../data/derived';
import { splitTitle } from '../utils/format';
import { IconArrowUpRight } from './icons';
import { ProjectBadge } from './ProjectBadge';
import './ProjectCard.scss';

export function ProjectCard({ entry }: { entry: ProjectEntry }) {
  const { language } = useLanguage();
  const t = useT();
  const { project, attribution } = entry;
  const { name } = splitTitle(project.title[language]);

  return (
    <article className="project-card">
      <ProjectCover project={project} />
      <div data-reveal="fade" className="project-card__body">
        <p className="project-card__meta">{t(creditKey(entry))} · {attribution[language]} · {project.year}</p>
        <h2 className="project-card__title">
          <a href={projectHref(project.id)} className="stretched-link">
            {name}
          </a>
        </h2>
        <p className="project-card__desc">{project.description[language]}</p>
        <ProjectTech project={project} />
      </div>
    </article>
  );
}

export function ProjectCover({ project, reveal = true, loading = 'lazy' }: { project: Project; reveal?: boolean; loading?: 'eager' | 'lazy' }) {
  const icon = project.icon ?? '/project-icons/default.webp';
  return (
    <div data-reveal={reveal ? 'rise' : undefined} className="project-card__top">
      <img className="project-card__glow" src={icon} alt="" loading={loading} />
      <img
        className="project-card__icon"
        src={icon}
        alt=""
        width={96}
        height={96}
        loading={loading}
        decoding="async"
      />
      {project.badges && (
        <div className="project-card__badges">
          {project.badges.map((badge) => (
            <ProjectBadge key={badge} badge={badge} />
          ))}
        </div>
      )}
      <IconArrowUpRight className="project-card__arrow" aria-hidden="true" />
    </div>
  );
}

// На карточке — до 3 технологий, но не длиннее бюджета символов, чтобы чипы влезали в одну строку
const CARD_TECH_LIMIT = 3;
const CARD_TECH_CHAR_BUDGET = 24;

export function ProjectTech({ project }: { project: Project }) {
  const tech = project.technologies ?? [];
  const shownTech: string[] = [];
  let usedChars = 0;
  for (const item of tech) {
    if (shownTech.length === CARD_TECH_LIMIT) break;
    if (shownTech.length > 0 && usedChars + item.length > CARD_TECH_CHAR_BUDGET) break;
    shownTech.push(item);
    usedChars += item.length;
  }
  const hiddenTechCount = tech.length - shownTech.length;

  if (!shownTech.length) return null;
  return (
    <ul className="chips project-card__tech">
      {shownTech.map((item) => (
        <li key={item} className="chip">
          {item}
        </li>
      ))}
      {hiddenTechCount > 0 && <li className="chip">+{hiddenTechCount}</li>}
    </ul>
  );
}
