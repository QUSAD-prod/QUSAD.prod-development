import { useLayoutEffect, useRef } from 'react';
import { reelProgress, reelStep, reelTiming } from '../utils/reelMotion';
import { useReducedMotion } from './useReducedMotion';

const REEL_MEDIA = '(min-width: 970px) and (min-height: 640px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const NATIVE_TIMELINE = '(animation-timeline: view()) and (animation-range: contain 0% contain 100%) and (view-timeline-inset: 20px 30px)';
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function useWorkReel() {
  const stage = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const seek = useRef<((index: number) => void) | null>(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const scene = stage.current;
    const panel = pin.current;
    const viewport = clip.current;
    const list = track.current;
    if (reduced || !scene || !panel || !viewport || !list) return;
    const media = window.matchMedia(REEL_MEDIA);
    const native = typeof CSS !== 'undefined' && CSS.supports(NATIVE_TIMELINE)
      && CSS.supports('animation-timing-function', 'linear(0, 0.5, 1)');
    const steps = list.children.length - 1;
    if (steps < 1) return;
    const captions = Array.from(list.querySelectorAll<HTMLElement>('.work-index__copy, .project-card__tech'));
    const bar = panel.querySelector<HTMLElement>('.work-reel__bar span');
    const timing = native ? reelTiming(steps) : '';
    const mode = native ? 'native' : 'fallback';
    let frame = 0;
    let active = false;
    let travel = 0;
    let duration = 0;
    let stickyTop = 0;
    let last = Number.NaN;

    const setMetric = (name: string, value: string) => {
      if (scene.style.getPropertyValue(name) !== value) scene.style.setProperty(name, value);
    };

    const clear = () => {
      active = false;
      seek.current = null;
      delete scene.dataset.reel;
      ['--reel-timing', '--reel-run', '--reel-inset-end', '--reel-travel', '--work-copy-height']
        .forEach((key) => scene.style.removeProperty(key));
      list.style.removeProperty('transform');
      bar?.style.removeProperty('transform');
      last = Number.NaN;
    };

    const render = (next: number) => {
      const progress = Math.round(reelProgress(next, steps) * 100000) / 100000;
      if (progress === last) return;
      last = progress;
      // Avoid invalidating inherited styles on the full reel on every frame.
      list.style.transform = `translate3d(${-travel * progress}px,0,0)`;
      if (bar) bar.style.transform = `scaleX(${progress})`;
    };

    const paint = () => {
      frame = 0;
      if (active && !native) render((stickyTop - scene.getBoundingClientRect().top) / duration);
    };

    let nearby = true;
    const onScroll = () => {
      if (nearby && active && !native && !frame) frame = requestAnimationFrame(paint);
    };

    const measure = () => {
      if (!media.matches) {
        clear();
        return;
      }
      if (scene.dataset.reel !== mode) scene.dataset.reel = mode;
      // Both caption columns size to their own content, independent of the shared row.
      const copyHeight = Math.ceil(Math.max(...captions.map(item => item.getBoundingClientRect().height)));
      const panelHeight = panel.offsetHeight;
      stickyTop = parseFloat(getComputedStyle(panel).top);
      const distance = list.scrollWidth - list.clientWidth;
      if (distance !== travel) last = Number.NaN;
      travel = distance;
      const endInset = window.innerHeight - stickyTop - panelHeight;
      // At larger text sizes the entire panel may not fit. Keep the readable
      // vertical list in that case, rather than clipping controls below it.
      if (!Number.isFinite(endInset) || endInset < -2 || viewport.clientHeight - copyHeight < 200 || travel < 1) {
        clear();
        return;
      }
      setMetric('--work-copy-height', copyHeight + 'px');
      if (native) setMetric('--reel-timing', timing);
      duration = reelStep(window.innerHeight) * steps;
      setMetric('--reel-run', `${duration}px`);
      setMetric('--reel-inset-end', `${Math.max(0, endInset)}px`);
      setMetric('--reel-travel', `${travel}px`);
      active = true;
      seek.current = (index) => {
        if (!active) return;
        moveTo(index / steps, 'smooth');
      };
      if (!native) {
        cancelAnimationFrame(frame);
        paint();
      }
    };

    function moveTo(progress: number, behavior: ScrollBehavior) {
      const next = clamp(progress, 0, 1);
      const top = window.scrollY + scene!.getBoundingClientRect().top - stickyTop + duration * next;
      window.scrollTo({ top, behavior });
      if (!native && behavior === 'instant') render(next);
    }

    const followFocus = (event: FocusEvent) => {
      if (!active || !(event.target instanceof HTMLElement)) return;
      const link = event.target.closest<HTMLElement>('.work-index__link');
      const card = link?.parentElement;
      if (!link || !card || !link.matches(':focus-visible')) return;
      const bounds = viewport.getBoundingClientRect();
      const position = card.getBoundingClientRect();
      if (position.left >= bounds.left - 1 && position.right <= bounds.right + 1) return;

      // Put the focused card in the viewport before continuing the Tab order.
      // Moving the vertical position preserves the same scroll-to-track mapping.
      const offset = clamp(card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2, 0, travel);
      moveTo(offset / travel, 'instant');
    };

    measure();
    media.addEventListener('change', measure);
    const visibility = !native && 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
          nearby = entry.isIntersecting;
          if (nearby) onScroll();
        }, { rootMargin: '360px 0px' })
      : null;
    visibility?.observe(scene);
    if (!native) window.addEventListener('scroll', onScroll, { passive: true });
    list.addEventListener('focusin', followFocus);
    // Reflow after the current resize delivery, including font swaps in Safari.
    let resizeFrame = 0;
    const scheduleMeasure = () => {
      if (resizeFrame || !media.matches) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        measure();
      });
    };
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    const resize = new ResizeObserver(scheduleMeasure);
    resize.observe(panel);
    resize.observe(list);
    resize.observe(viewport);
    captions.forEach(item => resize.observe(item, { box: 'border-box' }));
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(resizeFrame);
      media.removeEventListener('change', measure);
      window.removeEventListener('resize', scheduleMeasure);
      if (!native) window.removeEventListener('scroll', onScroll);
      list.removeEventListener('focusin', followFocus);
      visibility?.disconnect();
      resize.disconnect();
      clear();
    };
  }, [reduced]);

  return { stage, pin, clip, track, select: (index: number) => seek.current?.(index) };
}
