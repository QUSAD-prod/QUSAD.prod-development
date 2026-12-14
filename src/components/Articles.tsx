import { useState } from 'react';
import { useLanguage, useT } from '../context/language';
import { articles, feature, snapshotDate, sources } from '../data/articles';
import { findProjectEntry } from '../data/derived';
import { openProjectLink, projectHref } from '../utils/projectHash';
import { IconArrowUp, IconArrowUpRight } from './icons';
import { sectionHref } from './navigation';
import { Section } from './Section';
import './Articles.scss';

const project = findProjectEntry(feature.projectId)?.project;

function InPractice() {
  const { language } = useLanguage();
  const t = useT();
  return (
    <article className="reading-feature">
      <div className="reading-feature__art" aria-hidden="true" />
      <div className="reading-feature__copy">
        <p className="reading-feature__label">{t('articles.featured')} / WebGL</p>
        <h2>{feature.title[language]}</h2>
        <p>{feature.note[language]}</p>
        <div className="reading-feature__links">
          <a className="btn btn--primary" href={feature.url} target="_blank" rel="noopener noreferrer">
            {t('articles.original')} {feature.source} <IconArrowUpRight />
          </a>
          {project && (
            <a className="btn btn--secondary" href={projectHref(project.id)} onClick={openProjectLink}>
              {t('articles.related')}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function Articles() {
  const t = useT();
  const { language } = useLanguage();
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('');
  const term = query.trim().toLowerCase();
  const visible = articles.filter((item) =>
    (!source || item.source === source) &&
    [item.title, item.source].some((text) => text.toLowerCase().includes(term)),
  );
  const formatter = new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });

  return (
    <Section id="articles">
      <a className="reading-home" href={sectionHref('top')}><IconArrowUp /> {t('nav.home')}</a>
      <h1 className="section-title" id="articles-title" data-reveal="title">{t('nav.articles')}</h1>
      <a className="reading-race" href="/articles/request-race/">
        <svg className="reading-race__paths" viewBox="0 0 124 64" aria-hidden="true" fill="none" strokeWidth="3" strokeLinecap="round">
          <path d="M5 10H32C60 10 64 54 92 54H118M109 45L118 54L109 63" stroke="var(--rose)" />
          <path d="M5 54H32C60 54 64 10 92 10H118M109 1L118 10L109 19" stroke="var(--emerald)" />
        </svg>
        <div>
          <p>{t('race.teaser')}</p>
          <h2>{t('race.title')}</h2>
          <span>{t('race.challenge')}</span>
        </div>
        <IconArrowUpRight />
      </a>
      <InPractice />

      <div className="reading-head">
        <h2>{t('articles.feed')}</h2>
        <p>{snapshotDate ? (
          <>{t('articles.snapshot')} <time dateTime={snapshotDate}>{formatter.format(new Date(snapshotDate))}</time></>
        ) : t('articles.demo')}</p>
      </div>

      <div className="reading-tools">
        <div role="group" aria-label={t('articles.filter')}>
          {['', ...sources].map((name) => (
            <button type="button" key={name} onClick={() => setSource(name)} aria-pressed={source === name}>
              {name || t('articles.all')}
            </button>
          ))}
        </div>
        <label>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <circle cx="10" cy="10" r="6.8" /><path d="m15 15 6 6" />
          </svg>
          <input type="search" value={query} aria-label={t('articles.search')} placeholder={t('articles.search')}
            onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>
      <p className="reading-count" role="status">{t('articles.count')} {visible.length}</p>
      {visible.length ? (
        <ul className="reading-list">
          {visible.map((item) => (
            <li key={item.url}>
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                <span className="reading-list__meta">
                  <strong>{item.source}</strong>
                  {item.published && <time dateTime={item.published}>{formatter.format(new Date(item.published))}</time>}
                </span>
                <span className="reading-list__title" dir="auto">{item.title}</span>
                <IconArrowUpRight />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="reading-empty">
          <p>{t('articles.empty')}</p>
          <button type="button" className="btn btn--secondary" onClick={() => { setQuery(''); setSource(''); }}>
            {t('articles.reset')}
          </button>
        </div>
      )}
    </Section>
  );
}
