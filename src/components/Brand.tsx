import { sectionHref } from './navigation';
import { personalInfo } from '../data/profile';
import { useT } from '../context/language';
import './Brand.scss';

export function Brand({ onClick }: { onClick?: () => void }) {
  const t = useT();
  const { nickname } = personalInfo;
  const dot = nickname.indexOf('.');
  const main = dot === -1 ? nickname : nickname.slice(0, dot);
  const suffix = dot === -1 ? '' : nickname.slice(dot);

  return (
    <a href={sectionHref('top')} className="brand" aria-label={`${nickname} Studio — ${t('nav.home')}`} onClick={onClick}>
      <span className="brand__text" aria-hidden="true">
        {main}
        <span className="brand__suffix">
          {suffix && <>.<span className="brand__word">
            {suffix.slice(1)}
            <span className="brand__studio">Studio</span>
          </span></>}
        </span>
      </span>
    </a>
  );
}
