import { useEffect } from 'react';
import { useReducedMotion } from './useReducedMotion';

const QUERY = '(animation-timeline: view()) and (animation-range: entry 0% exit 100%) and (view-timeline: --test block)';

export function useDepthScenes(enabled: boolean) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!enabled || reduced || (typeof CSS !== 'undefined' && CSS.supports(QUERY))) return;
    const system = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scenes = [...document.querySelectorAll<HTMLElement>('[data-scroll-story] [data-depth-scene]')];
    if (!scenes.length) return;
    let frame = 0;
    const nearby = new Set(scenes);
    const last = new Map<HTMLElement, number>();

    function update() {
      frame = 0;
      if (document.hidden) return;
      const viewport = window.innerHeight;
      // All reads precede writes, and there are at most three scene bounds.
      const active = [...nearby];
      const progress = active.map((scene) => {
        const { top, height } = scene.getBoundingClientRect();
        const value = scene.dataset.depthScene === 'hero'
          ? (viewport - height - 2 * top) / (height + viewport)
          : (viewport - top) / (height + viewport);
        return Math.round(1000 * Math.min(1, Math.max(0, value))) / 1000;
      });
      active.forEach((scene, index) => {
        if (last.get(scene) === progress[index]) return;
        last.set(scene, progress[index]);
        scene.style.setProperty('--depth-progress', String(progress[index]));
      });
    }

    function schedule() {
      if (nearby.size && !frame && !system.matches && !document.hidden) frame = requestAnimationFrame(update);
    }

    // On browsers without view timelines, read layout only near the scene.
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        const scene = entry.target as HTMLElement;
        if (entry.isIntersecting) nearby.add(scene);
        else nearby.delete(scene);
      }
      schedule();
    }, { rootMargin: '360px 0px' }) : null;
    scenes.forEach(scene => observer?.observe(scene));
    const events = ['scroll', 'resize', 'pageshow'];
    events.forEach(event => window.addEventListener(event, schedule, { passive: true }));
    document.addEventListener('visibilitychange', schedule);
    system.addEventListener('change', schedule);
    schedule();
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      events.forEach(event => window.removeEventListener(event, schedule));
      document.removeEventListener('visibilitychange', schedule);
      system.removeEventListener('change', schedule);
      scenes.forEach(scene => scene.style.removeProperty('--depth-progress'));
    };
  }, [enabled, reduced]);
}
