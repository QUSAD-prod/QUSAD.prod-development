import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { ecosystem } from '../data/derived';
import { Section } from './Section';
import './Skills.scss';

export function Skills() {
  const { language } = useLanguage();
  const t = useT();

  return (
    <Section id="skills" title={t('skills.title')}>
      <div className="skills-grid">
        <article className="skills-card">
          <h3 className="skills-card__title">{t('skills.languages')}</h3>
          <div className="skill-groups">
            {siteData.skills.map((group) => (
              <div key={group.id} data-reveal="from-left">
                <h4 className="skill-group__title">{group.title[language]}</h4>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </article>

        <article className="skills-card" data-reveal="float">
          <h3 className="skills-card__title">{t('skills.ecosystem')}</h3>
          <p className="skills-card__hint">{t('skills.ecosystemHint')}</p>
          <ol className="skill-rank">
            {ecosystem.slice(0, 5).map(({ name, count }) => (
              <li key={name}>
                <span>{name}</span>
                <meter min={0} max={ecosystem[0].count} value={count} aria-label={name} />
                <b>{count}</b>
              </li>
            ))}
          </ol>
          {ecosystem.length > 5 && <details className="skill-library">
            <summary>{language === 'ru' ? 'Другие технологии' : 'More technologies'} ({ecosystem.length - 5})</summary>
            <ul className="chips">
            {ecosystem.slice(5).map(({ name, count }) => (
              <li key={name} className="chip">
                {name}
                <span className="chip__count">{count}</span>
              </li>
            ))}
            </ul>
          </details>}
        </article>
      </div>
    </Section>
  );
}
