import type { ComponentType, SVGProps } from 'react';
import { useT } from '../context/language';
import type { ProjectBadge as Badge } from '../types';
import { IconFlame, IconHash, IconStar } from './icons';

const BADGE_ICONS: Record<Badge, ComponentType<SVGProps<SVGSVGElement>>> = {
  favorite: IconStar,
  'first-flutter': IconHash,
  'first-freelance': IconHash,
  'most-complex': IconFlame,
};

export function ProjectBadge({ badge }: { badge: Badge }) {
  const t = useT();
  const Icon = BADGE_ICONS[badge];

  return (
    <span className={`badge badge--${badge}`}>
      <Icon />
      {t(`badge.${badge}`)}
    </span>
  );
}
