import type { ReactNode } from 'react';
import { SectionHeader } from './SectionHeader';

interface SectionProps {
  id: string;
  /** При собственном заголовке в children задайте ему id «{id}-title». */
  title?: string;
  lead?: ReactNode;
  depthScene?: string;
  children: ReactNode;
}

export function Section({ id, title, lead, depthScene, children }: SectionProps) {
  const titleId = `${id}-title`;
  return (
    <section id={id} className="section" aria-labelledby={titleId} data-depth-scene={depthScene}>
      <div className="container">
        {title && <SectionHeader titleId={titleId} title={title} lead={lead} />}
        {children}
      </div>
    </section>
  );
}
