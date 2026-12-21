import { publishedCopy } from '../data/publishedCopy';
import type { ReactNode } from 'react';
import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { age, experienceYears } from '../data/derived';
import { plural } from '../utils/format';
import { ServiceIcon } from './ServiceIcon';
import { SectionHeader } from './SectionHeader';
import { Section } from './Section';
import './About.scss';

export function About() {
  const { language } = useLanguage();
  const t = useT();
  const { personalInfo: info, advantages } = siteData;

  const years = (count: number) =>
    plural(count, language, {
      ru: { one: 'год', few: 'года', many: 'лет', other: 'года' },
      en: { one: 'year', other: 'years' },
    });

  const facts: { label: string; value: ReactNode }[] = [
    { label: t('about.age'), value: `${age} ${years(age)}` },
    { label: t('about.location'), value: `${publishedCopy('profile.city',info.city)[language]}, ${publishedCopy('profile.country',info.country)[language]}` },
    { label: t('about.experience'), value: `${experienceYears}+ ${years(experienceYears)}` },
    {
      label: t('about.email'),
      value: (
        <a className="about-fact__link" href={`mailto:${info.email}`}>
          {info.email}
        </a>
      ),
    },
  ];

  return (
    <Section id="about">
      <div className="about-grid">
        <div data-reveal="from-left" className="about-profile" data-depth-scene="profile">
          <span className="about-profile__rim" aria-hidden="true" />
          <span className="about-profile__mark" aria-hidden="true">{info.nickname}</span>
          <div className="about-pass">
            {info.avatar && (
              <img className="about-portrait" src={info.avatar === '/avatar.jpg' ? '/avatar.webp' : info.avatar}
                alt="" loading="lazy" decoding="async" width={640} height={640} />
            )}
            <div className="about-pass__identity">
              <p className="about-pass__name">{publishedCopy('profile.name',info.fullName)[language]}</p>
              <p className="about-pass__role">{language === 'ru' ? 'Основатель ' : 'Founder of '}<a href={`/${language}/studio/`}>QUSAD.prod Studio</a> · {publishedCopy('profile.position',info.position)[language]}</p>
            </div>
          </div>
        </div>
        <div className="about-story">
          <SectionHeader titleId="about-title" title={t('about.title')} />
          <p data-reveal="from-right" className="about-summary__text">{publishedCopy('profile.summary',info.summary)[language]}</p>
          <dl data-reveal="rise" className="about-facts">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="advantages">
        {advantages.map((advantage) => (
          <article key={advantage.id} data-reveal="float" className="advantage">
            <ServiceIcon kind={advantage.id} />
            <h3 className="advantage__title">{advantage.title[language]}</h3>
            <p className="advantage__text">{advantage.description[language]}</p>
          </article>
        ))}
      </div>
      <a className="btn btn--secondary about-services" href={`/${language}/services/`}>
        {t('about.services')} <span aria-hidden="true">↗</span>
      </a>
    </Section>
  );
}
