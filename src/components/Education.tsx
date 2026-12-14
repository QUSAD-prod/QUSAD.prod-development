import { useLanguage, useT } from '../context/language';
import { sortedEducation } from '../data/derived';
import type { Education as EducationItem } from '../types';
import { IconArrowUpRight, IconCode, IconGraduation, IconMapPin, IconTrophy } from './icons';
import { Section } from './Section';
import './Education.scss';

export function Education() {
  const t = useT();

  return (
    <Section id="education" title={t('education.title')}>

      <ul className="education-grid">
        {sortedEducation.map((item) => (
          <li key={item.id}>
            <EducationCard item={item} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function EducationCard({ item }: { item: EducationItem }) {
  const { language } = useLanguage();
  const t = useT();
  const Icon = item.type === 'hackathon' ? IconCode : IconGraduation;
  const institution = item.institution[language];

  return (
    <article data-reveal="from-right" className={`edu-card${item.url ? ' edu-card--link' : ''}`}>
      <div className="edu-card__top">
        <span className="edu-card__icon">
          <Icon />
        </span>
        <span className="edu-card__period">{item.period}</span>
      </div>

      <h3 className="edu-card__title">
        {item.url ? (
          <a className="stretched-link" href={item.url} target="_blank" rel="noopener noreferrer">
            {institution}
            <IconArrowUpRight className="edu-card__arrow" />
          </a>
        ) : (
          institution
        )}
      </h3>
      <p className="edu-card__spec">{item.specialization[language]}</p>
      {item.description && <p className="edu-card__desc">{item.description[language]}</p>}

      <div className="edu-card__footer">
        <span className="edu-card__location">
          <IconMapPin />
          {item.location[language]}
        </span>
        {item.award && (
          <span className="badge badge--award">
            <IconTrophy />
            {item.award[language]}
          </span>
        )}
        {item.certificateNumber && (
          <span className="edu-card__cert">
            {t('education.certificate')} <code>{item.certificateNumber}</code>
          </span>
        )}
      </div>
    </article>
  );
}
