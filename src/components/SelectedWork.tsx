import type { CSSProperties } from 'react';
import { useLanguage, useT } from '../context/language';
import { creditKey } from '../data/derived';
import { studioCases, featuredProjects } from '../data/placement';
import { reelMedia } from '../data/reelMedia';
import { useWorkReel } from '../hooks/useWorkReel';
import { splitTitle } from '../utils/format';
import { IconArrowUp, IconArrowUpRight } from './icons';
import { projectHref, PROJECTS_URL } from './navigation';
import { ProjectCover, ProjectTech } from './ProjectCard';
import './SelectedWork.scss';

export function SelectedWork() {
  const { language } = useLanguage();
  const t = useT();
  const { stage, pin, clip, track, select } = useWorkReel();
  const steps = Math.max(1, featuredProjects.length - 1);

  return (
    <section id="projects" className="section selected-work" aria-labelledby="projects-title">
      <div className="work-reel" ref={stage}>
        <div className="work-reel__pin" ref={pin}>
          <div className="container selected-work__head">
            <h2 data-reveal="lines" className="section-title" id="projects-title">
              <span className="motion-line"><span>{t('projects.featured')}</span></span>
            </h2>
            <a className="selected-work__all" href={PROJECTS_URL}>
              {t('projects.viewAll')} <sup>{studioCases.length}</sup>
              <IconArrowUpRight aria-hidden="true" />
            </a>
          </div>

          <div className="work-reel__window" ref={clip}>
            {/* The same ordered links are used in both reel and static layouts. */}
            <ol className="work-index" ref={track}>
              {featuredProjects.map((entry, index) => {
                const { project } = entry;
                const shots = reelMedia[project.id];
                const style = {
                  '--reel-zoom-in': `${Math.max(0, (index - .76) / steps * 100)}%`,
                  '--reel-zoom-out': `${Math.min(100, (index + .76) / steps * 100)}%`,
                } as CSSProperties;
                return (
                  <li key={project.id} style={style}>
                    <a
                      className="work-index__link"
                      href={projectHref(project.id)}
                      aria-labelledby={`work-${project.id}`}
                      aria-describedby={`intro-${project.id}`}
                    >
                      <div className="work-index__copy" data-reveal="from-left">
                        <span className="work-index__number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                        <div>
                          <p className="work-index__credit">{entry.role ? entry.attribution[language] + ' · ' + entry.role[language] : t(creditKey(entry))} · {project.year}</p>
                          <h3 id={`work-${project.id}`}>{splitTitle(project.title[language]).name}</h3>
                          <p className="work-index__intro" id={`intro-${project.id}`}>{project.description[language]}</p>
                        </div>
                        <IconArrowUpRight aria-hidden="true" className="work-index__arrow" />
                      </div>
                      <div className="work-index__media">
                        <div className="work-index__frame" data-reveal="fade" data-shots={shots?.length}>
                          <ProjectCover project={project} reveal={false} loading="eager" />
                          {shots && (
                            <ul className="work-shots" aria-label={t('projects.exampleScreens')}>
                              {shots.map((shot) => (
                                <li key={shot.src}>
                                  <figure className="work-shot">
                                    <div className="work-shot__mask">
                                      <span className="work-shot__picture" style={{ '--shot-ratio': shot.width / shot.height } as CSSProperties}>
                                        <img
                                          src={shot.src}
                                          width={shot.width}
                                          height={shot.height}
                                          alt={shot.alt[language]}
                                          loading="eager"
                                          fetchPriority="low"
                                          decoding="async"
                                        />
                                      </span>
                                    </div>
                                    <figcaption>{shot.caption[language]}</figcaption>
                                  </figure>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="work-index__shutter" aria-hidden="true">
                            <i /><i /><i /><i /><i />
                          </div>
                        </div>
                        <ProjectTech project={project} />
                      </div>
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="container work-reel__status">
            <span className="work-reel__bar" aria-hidden="true"><span /></span>
            <div className="work-reel__steps" role="group" aria-label={t('projects.select')}>
              {featuredProjects.map(({ project }, index) => (
                <button key={project.id} type="button" onClick={() => select(index)}
                  aria-label={`${t('projects.show')} ${splitTitle(project.title[language]).name}`}>
                  {String(index + 1).padStart(2, '0')}
                </button>
              ))}
            </div>
            <span className="work-reel__hint" aria-hidden="true">{t('projects.scroll')} <IconArrowUp /></span>
          </div>
        </div>
      </div>

    </section>
  );
}
