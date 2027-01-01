import { useEffect, useState } from 'react';

export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const sections = ids.map((id) => document.getElementById(id)).filter((section) => section !== null);
    if (!sections.length) return;
    const fromBottom = [...sections].reverse();
    let bounds: { id: string; top: number }[] = [];
    let bottom = 0;
    let dirty = true;
    let frame = 0;
    let last: string | null | undefined;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (dirty) {
        dirty = false;
        bounds = fromBottom.map(item => ({ id: item.id, top: item.getBoundingClientRect().top + y }));
        bottom = document.documentElement.scrollHeight - window.innerHeight - 2;
      }
      const readingLine = y + window.innerHeight * .4;
      const section = y > 0 && y >= bottom ? bounds[0] : bounds.find(item => item.top <= readingLine);
      const next = section?.id ?? null;
      if (next !== last) {
        last = next;
        setActive(next);
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', schedule, { passive: true });
    const measure = () => {
      dirty = true;
      schedule();
    };
    window.addEventListener('resize', measure);
    window.addEventListener('pageshow', measure);
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    sections.forEach((section) => observer.observe(section));
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pageshow', measure);
    };
  }, [ids]);

  return active;
}
