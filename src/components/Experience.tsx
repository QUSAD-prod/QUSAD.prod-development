import defaultIcon from '@/assets/images/projects/default.png';
import { useLanguage, useT } from '../context/language';
import { sortedExperience } from '../data/derived';
import type { WorkExperience } from '../types';
import { formatDuration, formatYearMonth, monthsBetween, splitTitle } from '../utils/format';
import { projectHref } from '../utils/projectHash';
import { IconCheck } from './icons';
import { SectionHeader } from './SectionHeader';
import './Experience.css';

export function Experience() {
  const t = useT();

  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <div className="container">
        <SectionHeader index={4} titleId="experience-title" title={t('experience.title')} />

        <ol className="timeline">
          {sortedExperience.map((experience) => (
            <TimelineItem key={experience.id} experience={experience} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function TimelineItem({ experience }: { experience: WorkExperience }) {
  const { language } = useLanguage();
  const t = useT();
  const isCurrent = !experience.end;
  const period = `${formatYearMonth(experience.start, language)} — ${
    experience.end ? formatYearMonth(experience.end, language) : t('experience.present')
  }`;
  const duration = formatDuration(monthsBetween(experience.start, experience.end), language);
  const responsibilities = experience.responsibilities?.[language] ?? [];

  return (
    <li className="timeline__item reveal" data-current={isCurrent}>
      <div className="timeline__aside">
        <p className="timeline__period">{period}</p>
        <p className="timeline__duration">{duration}</p>
        {isCurrent && <span className="badge badge--live">{t('experience.current')}</span>}
      </div>

      <div className="timeline__rail" aria-hidden="true">
        <span className="timeline__dot" />
      </div>

      <article className="card timeline__card">
        <header className="timeline__header">
          <h3 className="timeline__position">{experience.position[language]}</h3>
          <p className="timeline__company">{experience.company[language]}</p>
        </header>

        <p className="timeline__desc">{experience.description[language]}</p>

        {responsibilities.length > 0 && (
          <div className="timeline__block">
            <h4 className="timeline__label">{t('experience.responsibilities')}</h4>
            <ul className="checklist">
              {responsibilities.map((item) => (
                <li key={item}>
                  <IconCheck />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {experience.techStack && experience.techStack.length > 0 && (
          <ul className="chips timeline__block">
            {experience.techStack.map((tech) => (
              <li key={tech} className="chip">
                {tech}
              </li>
            ))}
          </ul>
        )}

        {experience.projects && experience.projects.length > 0 && (
          <div className="timeline__block">
            <h4 className="timeline__label">{t('experience.projects')}</h4>
            <ul className="timeline__projects">
              {experience.projects.map((project) => (
                <li key={project.id}>
                  <a className="mini-project" href={projectHref(project.id)} aria-haspopup="dialog">
                    <img src={project.icon ?? defaultIcon} alt="" width={22} height={22} loading="lazy" />
                    {splitTitle(project.title[language]).name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </li>
  );
}
