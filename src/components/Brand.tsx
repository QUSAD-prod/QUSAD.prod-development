import { siteData } from '../data/data';
import { useT } from '../context/language';
import './Brand.css';

export function Brand({ onClick }: { onClick?: () => void }) {
  const t = useT();
  const { nickname } = siteData.personalInfo;
  const dot = nickname.indexOf('.');
  const main = dot === -1 ? nickname : nickname.slice(0, dot);
  const suffix = dot === -1 ? '' : nickname.slice(dot);

  return (
    <a href="#top" className="brand" aria-label={`${nickname} — ${t('nav.home')}`} onClick={onClick}>
      <span className="brand__mark" aria-hidden="true">
        {main.charAt(0)}
      </span>
      <span className="brand__text" aria-hidden="true">
        {main}
        <span className="brand__suffix">{suffix}</span>
      </span>
    </a>
  );
}
