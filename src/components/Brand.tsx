import { sectionHref } from './navigation';
import { siteData } from '../data/data';
import { useT } from '../context/language';
import './Brand.scss';

export function Brand({ onClick }: { onClick?: () => void }) {
  const t = useT();
  const { nickname } = siteData.personalInfo;
  const dot = nickname.indexOf('.');
  const main = dot === -1 ? nickname : nickname.slice(0, dot);
  const suffix = dot === -1 ? '' : nickname.slice(dot);

  return (
    <a href={sectionHref('top')} className="brand" aria-label={`${nickname} — ${t('nav.home')}`} onClick={onClick}>
      <span className="brand__text" aria-hidden="true">
        {main}
        <span className="brand__suffix">{suffix}</span>
      </span>
    </a>
  );
}
