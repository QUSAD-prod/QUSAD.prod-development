import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { ecosystem } from '../data/derived';
import { SectionHeader } from './SectionHeader';
import './Skills.css';

export function Skills() {
  const { language } = useLanguage();
  const t = useT();

  return (
    <section id="skills" className="section" aria-labelledby="skills-title">
      <div className="container">
        <SectionHeader index={2} titleId="skills-title" title={t('skills.title')} lead={t('skills.lead')} />

        <div className="skills-grid">
          <article className="card skills-card reveal">
            <h3 className="skills-card__title">{t('skills.languages')}</h3>
            <div className="skill-groups">
              {siteData.skills.map((group) => (
                <div key={group.id}>
                  <h4 className="skill-group__title">{group.title[language]}</h4>
                  <ul className="chips">
                    {group.items.map((item) => (
                      <li key={item} className="chip chip--strong">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </article>

          <article className="card skills-card reveal">
            <h3 className="skills-card__title">{t('skills.ecosystem')}</h3>
            <p className="skills-card__hint">{t('skills.ecosystemHint')}</p>
            <ul className="chips">
              {ecosystem.map(({ name, count }) => (
                <li key={name} className="chip">
                  {name}
                  <span className="chip__count">{count}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
