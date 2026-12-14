import defaultIcon from '@/assets/images/projects/default.webp';
import { useLanguage, useT } from '../context/language';
import { sortedExperience } from '../data/derived';
import type { WorkExperience } from '../types';
import { formatDuration, formatYearMonth, monthsBetween, splitTitle } from '../utils/format';
import { openProjectLink, projectHref } from '../utils/projectHash';
import { IconArrowUpRight } from './icons';
import { Section } from './Section';
import './Experience.scss';

export function Experience() {
  const t = useT();
  return (
    <Section id="experience" title={t('experience.title')}>
      <ol className="timeline">
        {sortedExperience.map((experience, index) => (
          <li key={experience.id}>
            <TimelineItem experience={experience} expanded={index === 0} />
          </li>
        ))}
      </ol>
    </Section>
  );
}

function TimelineItem({ experience, expanded }: { experience: WorkExperience; expanded: boolean }) {
  const { language } = useLanguage();
  const t = useT();
  const end = experience.end ? formatYearMonth(experience.end, language) : t('experience.present');
  const duration = formatDuration(monthsBetween(experience.start, experience.end), language);
  const responsibilities = experience.responsibilities?.[language] ?? [];

  return (
    <details className="role" open={expanded}>
      <summary data-reveal="rule">
        <span className="role__date">
          {formatYearMonth(experience.start, language)} — {end}
          <small>{duration}</small>
        </span>
        <span className="role__title">
          <strong>{experience.company[language]}</strong>
          {experience.position[language]}
        </span>
      </summary>
      <div className="role__detail">
        <div>
          <p>{experience.description[language]}</p>
          {responsibilities.length > 0 && (
            <details className="role__tasks">
              <summary>{t('experience.responsibilities')}</summary>
              <ul>
                {responsibilities.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </details>
          )}
          {!!experience.techStack?.length && (
            <ul className="chips">
              {experience.techStack.map((tech) => <li key={tech} className="chip">{tech}</li>)}
            </ul>
          )}
        </div>
        {!!experience.projects?.length && (
          <ul className="role__projects" aria-label={t('experience.projects')}>
            {experience.projects.map((project) => (
              <li key={project.id}>
                <a href={projectHref(project.id)} aria-haspopup="dialog" onClick={openProjectLink}>
                  <img src={project.icon ?? defaultIcon} alt="" width={36} height={36} loading="lazy" />
                  {splitTitle(project.title[language]).name}
                  <IconArrowUpRight />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
