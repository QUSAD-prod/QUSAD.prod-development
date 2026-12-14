import type { ReactNode } from 'react';

interface SectionHeaderProps {
  titleId: string;
  title: string;
  lead?: ReactNode;
}

export function SectionHeader({ titleId, title, lead }: SectionHeaderProps) {
  return (
    <div className="section-head">
      <h2 data-reveal="lines" className="section-title" id={titleId}>
        <span className="motion-line"><span>{title}</span></span>
      </h2>
      {lead && <p className="section-lead">{lead}</p>}
    </div>
  );
}
