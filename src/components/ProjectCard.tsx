import { cardTech } from '../utils/cardTech';
import type { Project } from '../types';
import { IconArrowUpRight } from './icons';
import { ProjectBadge } from './ProjectBadge';
import './ProjectCard.scss';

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

export function ProjectTech({ project }: { project: Project }) {
  const chips = cardTech(project.technologies);
  if (!chips.length) return null;
  return (
    <ul className="chips project-card__tech">
      {chips.map((item) => <li className="chip" key={item}>{item}</li>)}
    </ul>
  );
}
