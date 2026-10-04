import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { experienceYears, projectEntries } from '../data/derived';
import { plural, telegramUrl } from '../utils/format';
import { IconDownload, IconMapPin, IconSmartphone, IconTelegram } from './icons';
import { SocialLinks } from './SocialLinks';
import './Hero.css';

export function Hero() {
  const { language } = useLanguage();
  const t = useT();
  const { personalInfo: info, highlights } = siteData;
  const projectsCount = projectEntries.length;

  const stats = [
    {
      value: `${experienceYears}+`,
      label: plural(experienceYears, language, {
        ru: { one: 'год опыта', few: 'года опыта', many: 'лет опыта', other: 'года опыта' },
        en: { one: 'year of experience', other: 'years of experience' },
      }),
    },
    {
      value: String(projectsCount),
      label: plural(projectsCount, language, {
        ru: { one: 'проект в портфолио', few: 'проекта в портфолио', many: 'проектов в портфолио', other: 'проекта в портфолио' },
        en: { one: 'project in portfolio', other: 'projects in portfolio' },
      }),
    },
    ...highlights.map((highlight) => ({ value: highlight.value, label: highlight.label[language] })),
  ];

  return (
    <section id="top" className="hero">
      <div className="hero__bg" aria-hidden="true" />

      <div className="container">
        <div className="hero__grid">
          <div className="hero__content">
            <p className="hero__eyebrow">
              <span className="hero__eyebrow-dot" aria-hidden="true" />
              {info.nickname}
              <span className="hero__eyebrow-sep" aria-hidden="true">
                /
              </span>
              <IconMapPin />
              {info.city[language]}, {info.country[language]}
            </p>

            <h1 className="hero__title">{info.fullName[language]}</h1>
            <p className="hero__role">{info.position[language]}</p>
            <p className="hero__tagline">{info.tagline[language]}</p>

            <div className="hero__actions">
              <a
                className="btn btn--primary"
                href={telegramUrl(info.telegram)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconTelegram />
                {t('hero.telegram')}
              </a>
              {info.resumeUrl && (
                <a className="btn btn--secondary" href={info.resumeUrl} download>
                  <IconDownload />
                  {t('hero.resume')}
                </a>
              )}
              <SocialLinks exclude={['telegram']} />
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__portrait">
              {info.avatar ? (
                <img
                  src={info.avatar}
                  alt={info.fullName[language]}
                  width={360}
                  height={360}
                  fetchPriority="high"
                />
              ) : (
                <span className="hero__initials" aria-hidden="true">
                  {info.fullName[language]
                    .split(' ')
                    .map((part) => part.charAt(0))
                    .join('')}
                </span>
              )}
            </div>
            <div className="hero__float hero__float--top" aria-hidden="true">
              <span className="hero__float-icon">
                <IconSmartphone />
              </span>
              {t('hero.platforms')}
            </div>
            <div className="hero__float hero__float--bottom" aria-hidden="true">
              <span className="hero__float-icon">{'</>'}</span>
              Flutter · Dart
            </div>
          </div>
        </div>

        <dl className="hero__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="hero__stat">
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
