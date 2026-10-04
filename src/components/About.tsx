import type { ComponentType, ReactNode, SVGProps } from 'react';
import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { age, experienceYears } from '../data/derived';
import type { Advantage } from '../types';
import { plural } from '../utils/format';
import { IconEye, IconShieldCheck, IconZap } from './icons';
import { SectionHeader } from './SectionHeader';
import './About.css';

const ADVANTAGE_ICONS: Record<Advantage['id'], ComponentType<SVGProps<SVGSVGElement>>> = {
  reliability: IconShieldCheck,
  transparency: IconEye,
  'product-focus': IconZap,
};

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
    { label: t('about.location'), value: `${info.city[language]}, ${info.country[language]}` },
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
    <section id="about" className="section" aria-labelledby="about-title">
      <div className="container">
        <SectionHeader index={1} titleId="about-title" title={t('about.title')} />

        <div className="about-grid">
          <article className="card about-summary reveal">
            <p className="about-summary__text">{info.summary[language]}</p>
          </article>

          <article className="card about-facts reveal">
            <dl className="about-facts__list">
              {facts.map((fact) => (
                <div key={fact.label} className="about-fact">
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </article>

          {advantages.map((advantage) => {
            const Icon = ADVANTAGE_ICONS[advantage.id];
            return (
              <article key={advantage.id} className="card advantage reveal">
                <span className="advantage__icon">
                  <Icon />
                </span>
                <h3 className="advantage__title">{advantage.title[language]}</h3>
                <p className="advantage__text">{advantage.description[language]}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
