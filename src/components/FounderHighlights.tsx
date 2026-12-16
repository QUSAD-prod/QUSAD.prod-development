import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { findProjectEntry } from '../data/derived';
import { projectHref } from './navigation';
import { IconArrowUpRight } from './icons';
import './SelectedWork.scss';

export function FounderHighlights() {
  const { language } = useLanguage();
  const t = useT();
  return (
      <div className="container">
        <div className="work-scale">
          <h3 id="work-scale-title">{t('projects.scale')}</h3>
          <ul aria-labelledby="work-scale-title">
            {siteData.highlights.map(({ projectId, value, label }) => {
              const entry = findProjectEntry(projectId);
              if (!entry) return null;
              return (
                <li key={projectId} data-reveal="fade">
                  <a href={projectHref(projectId)}>
                    <span className="work-scale__value"><strong>{value}</strong></span>
                    <span className="work-scale__caption">
                      <img src={entry.project.icon} width={44} height={44} loading="lazy" alt="" />
                      {label[language]}
                      <IconArrowUpRight aria-hidden="true" />
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
  );
}
