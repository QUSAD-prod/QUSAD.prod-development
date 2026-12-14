import { useId } from 'react';
import type { Advantage } from '../types';
import './ServiceIcon.scss';

// Each mark uses the same three reflective planes, from the rear to the face.
const shapes: Record<Advantage['id'], string[]> = {
  architecture: [
    'M5 42 32 29 59 42 32 56Z',
    'M5 31 32 18 59 31 32 45Z',
    'M5 20 32 7 59 20 32 34Z',
  ],
  interfaces: [
    'M6 17 36 6Q40 5 40 9V43L10 54Q6 55 6 51Z',
    'M16 21 46 10Q50 9 50 13V47L20 58Q16 59 16 55Z',
    'M32 29 54 21Q58 20 58 24V51L36 59Q32 60 32 56ZM40 52V54L50 50V48Z',
  ],
  release: [
    'M14 30 55 7 28 50 21 38Z',
    'M5 29 55 7 22 38Z',
    'M22 38 55 7 41 57Z',
  ],
};

export function ServiceIcon({ kind }: { kind: Advantage['id'] }) {
  const gradient = useId();
  return (
    <svg viewBox="0 0 64 64" className="service-icon" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" x2="1" y1="0" y2=".6">
          <stop stopColor="var(--metal-edge)" />
          <stop offset=".38" stopColor="var(--metal-face)" />
          <stop offset=".72" stopColor="var(--metal-shadow)" />
          <stop offset="1" stopColor="var(--metal-edge)" />
        </linearGradient>
      </defs>
      {shapes[kind].map((path) => (
        <path key={path} d={path} fill={`url(#${gradient})`} fillRule="evenodd" />
      ))}
    </svg>
  );
}
