import { discuss, founderFocus, offerRole, roleEmail } from './domain/collaboration';
import { publishedCopy } from './data/publishedCopy';
import { roles } from './domain/studio';
import { RecentPosts } from './components/RecentPosts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Experience } from './components/Experience';
import { Education } from './components/Education';
import { Skills } from './components/Skills';
import { FounderHighlights } from './components/FounderHighlights';
import { personalInfo } from './data/profile';
import { independentProjects } from './data/independent';
import { useLanguage } from './context/language';
import { Section } from './components/Section';
import { HOME_URL, projectHref } from './components/navigation';
import './styles/studioSite.scss';

export function Founder() {
  const { language: l } = useLanguage();
  return <>
    <div className="container person-header">
      <a href={HOME_URL+'studio/#team'}>← {l === 'ru' ? 'Команда' : 'Team'}</a>
      <h1 className="section-title">{publishedCopy('profile.name',personalInfo.fullName)[l]}</h1>
      <p>{l === 'ru' ? 'Основатель QUSAD.prod Studio' : 'Founder of QUSAD.prod Studio'}</p>
      <p>Full-stack · {roles[0].expertise[l]}</p>
      <div className="studio-links">
        <a className="btn btn--primary" href={'/'+l+'/brief/'}>{discuss[l]} ↗</a>
        <a href={roleEmail(publishedCopy('profile.name',personalInfo.fullName)[l],l)}>{offerRole[l]} ↗</a>
      </div>
    </div>
    <About />
    <Section id="collaboration" title={l==='ru'?'Как я подключаюсь к проекту':'How I work with you'}>
      <div className="studio-chapter"><div>
        {founderFocus.map(({title,text})=><article key={title.en}><h3>{title[l]}</h3><p>{text[l]}</p></article>)}
      </div></div>
    </Section>
    <FounderHighlights />
    <Experience />
    <Skills />
    <Education />
    <Section id="development" title={l === 'ru' ? 'Собственные разработки' : 'Independent projects'}>
      {independentProjects.map(item => <a key={item.id} className="studio-row" href={projectHref(item.id)}>
        <img width="44" height="44" loading="lazy" src={item.icon} alt="" />
        <span>{item.title[l]}</span><span aria-hidden="true">↗</span>
      </a>)}
    </Section>
    <RecentPosts personal />
    <Contact />
  </>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App><Founder /></App></StrictMode>);
