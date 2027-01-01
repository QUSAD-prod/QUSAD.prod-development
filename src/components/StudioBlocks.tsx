import { RecentPosts } from './RecentPosts';
import { useEffect, useRef, useState } from 'react';
import { useLanguage, useT } from '../context/language';
import { directions, roles, processSteps, technologies } from '../domain/studio';
import { ProductShowcase } from './ProductShowcase';
import { Section } from './Section';
import { HOME_URL } from './navigation';
import '../styles/studioSite.scss';

function publishedTeam(): typeof roles {
  const team = document.documentElement.dataset.team;
  if (team) {
    try { return JSON.parse(decodeURIComponent(team)); }
    catch { return roles; }
  }
  return roles;
}

export function Directions() {
  const { language: l } = useLanguage();
  const t = useT();
  const [selected,select] = useState(0);
  // Scrolling can move several links past a stationary pointer. Commit only
  // a settled hover, but respond immediately to real mouse motion and focus.
  const pending = useRef<number | undefined>(undefined);
  const cancelHover = () => {
    window.clearTimeout(pending.current);
    pending.current = undefined;
  };
  useEffect(() => cancelHover, []);
  const activate = (index: number) => {
    cancelHover();
    select(index);
  };
  const current = directions[selected];
  return <Section id="services" title={t('home.services')}>
    <div className="service-explorer">
      <div>
        {directions.map((item,index)=><a key={item.id} className="service-choice" href={HOME_URL+item.path}
          data-active={index===selected}
          onPointerEnter={event => {
            if (event.pointerType !== 'mouse') return;
            cancelHover();
            if (index !== selected) pending.current = window.setTimeout(() => activate(index), 85);
          }}
          onPointerMove={event => {
            if (pending.current !== undefined && event.pointerType === 'mouse' &&
                (event.movementX || event.movementY)) activate(index);
          }}
          onPointerLeave={cancelHover}
          onPointerCancel={cancelHover}
          onFocus={() => activate(index)}>
          <span><small aria-hidden="true">{String(index+1).padStart(2,'0')}</small>{item.title[l]}</span>
          <span aria-hidden="true">↗</span>
          <p>{item.lead[l]}</p>
        </a>)}
      </div>
      <aside id="service-detail">
        <div key={current.id}>
          <h3>{current.lead[l]}</h3>
          <p>{current.tasks[l]}</p>
          <a href={HOME_URL+current.path}>{t('home.serviceMore')} ↗</a>
        </div>
      </aside>
    </div>
    <div className="studio-links">
      <a className="btn btn--secondary" href={HOME_URL+'services/'}>{t('home.allServices')} ↗</a>
      <a href={HOME_URL+'industries/'}>{t('home.industries')} ↗</a>
    </div>
  </Section>;
}

function TechnologyPicker() {
  const {language}=useLanguage();
  const t = useT();
  const [active,choose]=useState(0);
  const current=technologies[active];
  return <>
    <div className="tech-picker" role="group" aria-label={language==='ru'?'Направление':'Area'}>
      {technologies.map((tech,i)=><button key={tech.title.en} aria-pressed={i===active} onClick={()=>choose(i)}>{tech.title[language]}</button>)}
    </div>
    <div className="studio-story" aria-live="polite">
      <p>{current.lead[language]}</p>
      <a href={HOME_URL+current.path}>{directions.find(d=>d.path===current.path)?.title[language]} ↗</a>
      <a href={HOME_URL+'studio/technologies/'}>{t('home.allTechnologies')} ↗</a>
    </div>
  </>;
}

export function StudioBlocks() {
  const { language: l } = useLanguage();
  const t = useT();
  const [members] = useState(publishedTeam);
  const empty = l === 'ru' ? 'Нет данных' : 'No data';
  return <>
    <Section id="studio" title={t('home.studio')}>
      <div className="studio-story">
        <p data-reveal="rise">{t('home.story')}</p>
        <a href={HOME_URL+'studio/'}>{t('home.studioMore')} ↗</a>
      </div>
    </Section>
    <Section id="products" title={t('home.products')}>
      <ProductShowcase />
    </Section>
    <Section id="technologies" title={t('home.technologies')}>
      <TechnologyPicker />
    </Section>
    <Section id="process" title={t('home.process')}>
      <ol className="studio-steps">{processSteps.map(([title, detail], i) =>
        <li key={title.en} data-reveal="rise"><small>0{i+1}</small><h3>{title[l]}</h3><p>{detail[l]}</p></li>)}</ol>
      <div className="studio-links"><a href={HOME_URL+'studio/process/'}>{t('home.processMore')} ↗</a></div>
    </Section>
    <Section id="team" title={t('home.team')}>
      <ul className="studio-steps studio-people">{members.map(role => <li key={role.href}>
        {role.avatar ? <img loading="lazy" src={role.avatar} width="104" height="104" alt="" /> :
          <span aria-hidden="true">{role.detail[l].split(/ +/).slice(0,2).map(word=>word[0]).join('')}</span>}
        <small>{role.title[l] || empty}</small>
        <h3><a href={HOME_URL+role.href}>{role.detail[l]} ↗</a></h3>
        <p>{role.expertise[l] || empty}</p>
      </li>)}</ul>
      <div className="studio-links"><a href={HOME_URL+'studio/#team'}>{t('home.teamMore')} ↗</a></div>
    </Section>
    <RecentPosts />
  </>;
}
