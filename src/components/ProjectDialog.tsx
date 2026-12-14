import { useLayoutEffect, useRef } from 'react';
import defaultIcon from '@/assets/images/projects/default.webp';
import { useLanguage, useT } from '../context/language';
import type { ProjectEntry } from '../data/derived';
import { reelMedia } from '../data/reelMedia';
import { splitTitle } from '../utils/format';
import { IconArrowUpRight, IconClose } from './icons';
import { ProjectBadge } from './ProjectBadge';
import './ProjectDialog.scss';

interface ProjectDialogProps {
  entry: ProjectEntry | null;
  onRequestClose: () => void;
}

/** Модальное окно проекта. Открыто/закрыто определяется только `entry` — закрытие идёт через onRequestClose. */
export function ProjectDialog({ entry, onRequestClose }: ProjectDialogProps) {
  const t = useT();
  const { language } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // layout-эффект: открываем/закрываем до отрисовки, чтобы не мелькало пустое окно
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (entry && !dialog.open) dialog.showModal();
    if (!entry && dialog.open) dialog.close();
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [entry]);

  const project = entry?.project;
  const title = project ? splitTitle(project.title[language]) : null;
  const media = project ? reelMedia[project.id] : undefined;

  return (
    <dialog
      ref={dialogRef}
      className="project-dialog"
      aria-labelledby="project-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      // Страховка: если браузер закрыл окно сам, синхронизируем состояние
      onClose={() => {
        if (entry) onRequestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onRequestClose();
      }}
    >
      {project && title && entry && (
        <div className="project-dialog__panel">
          <header className="project-dialog__header">
            <img
              className="project-dialog__icon"
              src={project.icon ?? defaultIcon}
              alt=""
              width={64}
              height={64}
            />
            <div className="project-dialog__heading">
              <p className="project-dialog__meta">
                {project.year} · {entry.attribution[language]}
              </p>
              <h2 id="project-dialog-title" className="project-dialog__title">
                {title.name}
              </h2>
              {title.subtitle && <p className="project-dialog__subtitle">{title.subtitle}</p>}
            </div>
            <button
              type="button"
              className="icon-btn project-dialog__close"
              aria-label={t('projects.close')}
              onClick={onRequestClose}
            >
              <IconClose />
            </button>
          </header>

          <div ref={bodyRef} className="project-dialog__body">
            {project.badges && (
              <div className="project-dialog__badges">
                {project.badges.map((badge) => (
                  <ProjectBadge key={badge} badge={badge} />
                ))}
              </div>
            )}

            <p className="project-dialog__lead">
              {(project.detailedDescription ?? project.description)[language]}
            </p>

            {media && media.length > 0 && (
              <section className="project-dialog__section">
                <h3>{language === 'ru' ? 'Галерея проекта' : 'Project gallery'}</h3>
                <ul className="project-dialog__gallery" data-single={media.length === 1 || undefined}>
                  {media.map((item) => (
                    <li key={item.src} data-portrait={item.height > item.width || undefined}>
                      <figure>
                        <img
                          src={item.src}
                          width={item.width}
                          height={item.height}
                          alt={item.alt[language]}
                          loading="lazy"
                          decoding="async"
                        />
                        <figcaption>{item.caption[language]}</figcaption>
                      </figure>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {project.technicalChallenges && (
              <section className="project-dialog__section">
                <h3>{t('projects.technical')}</h3>
                <p>{project.technicalChallenges[language]}</p>
              </section>
            )}

            {project.problemSolved && (
              <section className="project-dialog__section">
                <h3>{t('projects.impact')}</h3>
                <p>{project.problemSolved[language]}</p>
              </section>
            )}

            {project.technologies && project.technologies.length > 0 && (
              <section className="project-dialog__section">
                <h3>{t('projects.technologies')}</h3>
                <ul className="chips">
                  {project.technologies.map((tech) => (
                    <li key={tech} className="chip">
                      {tech}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {project.links && project.links.length > 0 && (
              <section className="project-dialog__section">
                <h3>{t('projects.links')}</h3>
                <ul className="project-dialog__links">
                  {project.links.map((link) => (
                    <li key={link.url}>
                      <a className="btn btn--secondary" href={link.url} target="_blank" rel="noopener noreferrer">
                        {typeof link.label === 'string' ? link.label : link.label[language]}
                        <IconArrowUpRight />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
