import type { ReactNode } from 'react';

interface SectionHeaderProps {
  index: number;
  titleId: string;
  title: string;
  lead?: ReactNode;
}

export function SectionHeader({ index, titleId, title, lead }: SectionHeaderProps) {
  return (
    <div className="section-head reveal">
      <span className="section-eyebrow" aria-hidden="true">
        {String(index).padStart(2, '0')}
      </span>
      <h2 className="section-title" id={titleId}>
        {title}
      </h2>
      {lead && <p className="section-lead">{lead}</p>}
    </div>
  );
}
