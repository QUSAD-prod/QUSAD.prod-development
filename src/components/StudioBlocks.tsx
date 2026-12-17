import { RecentPosts } from './RecentPosts';
import { useState } from 'react';
import { useLanguage } from '../context/language';
import { directions, roles, studio, processSteps, technologies } from '../domain/studio';
import { ProductShowcase } from './ProductShowcase';
import { Section } from './Section';
import { HOME_URL } from './navigation';
import '../styles/studioSite.scss';

export function Directions() {
  const { language: l } = useLanguage();
  const ru = l === 'ru';
  const [selected,select] = useState(0);
  const current = directions[selected];
  return <Section id="services" title={ru ? 'Услуги' : 'Services'}>
    <div className="service-explorer">
      <div>
        {directions.map((item,index)=><div key={item.id} className="service-choice" data-active={index===selected}
          onPointerEnter={event=>{if(event.pointerType==='mouse')select(index);}}
          onFocus={event=>{if(event.target.matches(':focus-visible'))select(index);}}>
          <button type="button" aria-pressed={index===selected} aria-controls="service-detail" onClick={()=>select(index)}>
            <small>{String(index+1).padStart(2,'0')}</small>{item.title[l]}
          </button>
          <a href={HOME_URL+item.path} aria-label={item.title[l]+' ↗'}>↗</a>
          {selected===index && <p>{item.tasks[l]}</p>}
        </div>)}
      </div>
      <aside id="service-detail">
        <div key={current.id}>
          <h3>{current.lead[l]}</h3>
          <p>{current.tasks[l]}</p>
          <a href={HOME_URL+current.path}>{ru?'Подробнее об услуге':'Explore service'} ↗</a>
        </div>
      </aside>
    </div>
    <div className="studio-links">
      <a className="btn btn--secondary" href={HOME_URL+'services/'}>{ru ? 'Все услуги' : 'All services'} ↗</a>
      <a href={HOME_URL+'industries/'}>{ru ? 'Решения по отраслям' : 'Industry solutions'} ↗</a>
    </div>
  </Section>;
}

function TechnologyPicker() {
  const {language}=useLanguage();
  const [active,choose]=useState(0);
  const current=technologies[active];
  return <>
    <div className="tech-picker" role="group" aria-label={language==='ru'?'Направление':'Area'}>
      {technologies.map((tech,i)=><button key={tech.path} aria-pressed={i===active} onClick={()=>choose(i)}>{tech.title[language]}</button>)}
    </div>
    <div className="studio-story" aria-live="polite">
      <p>{current.lead[language]}</p>
      <a href={HOME_URL+current.path}>{directions.find(d=>d.path===current.path)?.title[language]} ↗</a>
      <a href={HOME_URL+'studio/technologies/'}>{language==='ru'?'Все технологии':'All technologies'} ↗</a>
    </div>
  </>;
}

export function StudioBlocks() {
  const { language: l } = useLanguage();
  const ru = l === 'ru';
  return <>
    <Section id="studio" title={ru ? 'О студии' : 'About us'}>
      <div className="studio-story">
        <p data-reveal="rise">{ru ? 'Мы основали QUSAD.prod Studio в 2026 году. Работаем с командами по всему миру, от первого прототипа до запуска и поддержки.' : 'We founded QUSAD.prod Studio in 2026. We work with teams worldwide from their first prototype through launch and ongoing support.'}</p>
        <a href={HOME_URL+'studio/'}>{ru ? 'Знакомство со студией' : 'Our studio'} ↗</a>
      </div>
    </Section>
    <Section id="products" title={ru ? 'Открытые продукты' : 'Open source products'}>
      <ProductShowcase />
    </Section>
    <Section id="technologies" title={ru ? 'Технологии' : 'Technologies'}>
      <TechnologyPicker />
    </Section>
    <Section id="process" title={ru ? 'Как работаем' : 'How we work'}>
      <ol className="studio-steps">{processSteps.map(([title, detail], i) =>
        <li key={title.en} data-reveal="rise"><small>0{i+1}</small><h3>{title[l]}</h3><p>{detail[l]}</p></li>)}</ol>
      <div className="studio-links"><a href={HOME_URL+'studio/process/'}>{ru?'Этапы работы':'Delivery process'} ↗</a></div>
    </Section>
    <Section id="team" title={ru ? 'Команда' : 'Team'}>
      <ul className="studio-steps studio-people">{roles.map((role,i) => <li key={role.title.en}>
        {role.href ? <img loading="lazy" src="/avatar.webp" width="104" height="104" alt="" /> :
          <span aria-hidden="true">{i === 1 ? 'ML' : 'QA'}</span>}
        <small>{role.title[l]}</small>
        <h3>{role.href ? <a href={HOME_URL+studio.founder}>{role.detail[l]} ↗</a> : role.detail[l]}</h3>
        <p>{role.expertise[l]}</p>
      </li>)}</ul>
      <div className="studio-links"><a href={HOME_URL+'team/'}>{ru?'О команде':'Meet the team'} ↗</a></div>
    </Section>
    <RecentPosts />
  </>;
}
