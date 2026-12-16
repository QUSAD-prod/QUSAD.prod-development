import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import type { Ribbon } from './ribbon';
import { canAutoJump, playJump, type JumpPhase } from './lightJump';

const system = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribeSystem = (notify: () => void) => {
  system.addEventListener('change', notify);
  return () => system.removeEventListener('change', notify);
};

export function useSystemReducedMotion() {
  return useSyncExternalStore(subscribeSystem, () => system.matches, () => true);
}

function navigationType() {
  return (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
}

function topVisit(started = false) {
  return canAutoJump({
    started: started || document.documentElement.hasAttribute('data-checked-home-flight'),
    scroll: Number(document.documentElement.dataset.restoreHome) || window.scrollY,
    hash: window.location.hash,
    hidden: document.hidden,
    navigation: navigationType(),
  });
}

export function useHeroJump(
  enabled: boolean,
  home: RefObject<HTMLElement | null>,
  mountRibbon: () => Ribbon | undefined,
  onFinish: () => void,
) {
  const running = useRef<ReturnType<typeof playJump>>(null);
  const started = useRef(false);
  const attempted = useRef(false);
  const [unavailable, setUnavailable] = useState(false);
  // The very first hero render already has the starfield and ship, not the
  // destination. There is nothing to fade out while the browser starts rAF.
  const [phase, setPhase] = useState<JumpPhase | 'idle'>(() => enabled && topVisit() ? 'boarding' : 'idle');

  const play = () => {
    const scene = home.current;
    if (!enabled || unavailable || running.current || !scene || document.hidden
        || document.querySelector('dialog[open]')) return false;
    const rect = scene.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) return false;

    const renderer = mountRibbon();
    const animation = renderer && playJump(renderer, scene, {
      phase: setPhase,
      finish: () => {
        running.current = null;
        onFinish();
        setPhase('idle');
      },
    });
    if (!animation) {
      setUnavailable(true);
      return false;
    }
    running.current = animation;
    started.current = true;
    setPhase('boarding');
    return true;
  };

  const autoPlay = useEffectEvent(() => {
    const first = enabled && topVisit(started.current);
    // A real navigation gets a new document. HMR and remounts do not.
    document.documentElement.setAttribute('data-checked-home-flight', '');
    if (!first || !play()) setPhase('idle');
  });

  const stop = useCallback(() => {
    attempted.current = true;
    document.documentElement.setAttribute('data-checked-home-flight', '');
    if (running.current) running.current.stop();
    else setPhase('idle');
  }, []);

  useEffect(() => {
    const scene = home.current;
    if (!scene) return;
    let boot = 0;
    const queueBoot = () => {
      if (attempted.current || boot || document.hidden) return;
      // A fresh visit need not wait for below-the-fold images. During reload
      // let the browser finish restoring scroll before deciding to fly.
      if (navigationType() === 'reload' && document.readyState !== 'complete') return;
      boot = requestAnimationFrame(() => {
        boot = requestAnimationFrame(() => {
          boot = 0;
          if (attempted.current || document.hidden) return;
          attempted.current = true;
          const root = document.documentElement;
          const y = Number(root.dataset.restoreHome);
          // A short pre-React document may have clamped native restoration.
          if (y > 2 && Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
          autoPlay();
          delete root.dataset.restoreHome;
        });
      });
    };
    const scrolled = () => {
      if (window.scrollY > 4 && running.current) stop();
    };
    const checkVisibility = () => {
      if (document.hidden) {
        if (running.current) stop();
      } else queueBoot();
    };
    const leave = () => {
      try {
        sessionStorage.setItem('home-scroll', JSON.stringify({ path: location.pathname, y: window.scrollY }));
      } catch { /* Native restoration remains available if storage is blocked. */ }
      stop();
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    window.addEventListener('load', queueBoot);
    window.addEventListener('pageshow', queueBoot);
    window.addEventListener('pagehide', leave);
    window.addEventListener('hashchange', stop);
    document.addEventListener('visibilitychange', checkVisibility);
    queueBoot();
    return () => {
      cancelAnimationFrame(boot);
      window.removeEventListener('scroll', scrolled);
      window.removeEventListener('load', queueBoot);
      window.removeEventListener('pageshow', queueBoot);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('hashchange', stop);
      document.removeEventListener('visibilitychange', checkVisibility);
      running.current?.stop();
    };
  }, [enabled, home, stop]);

  return { phase: enabled ? phase : 'idle', stop, play, available: enabled && !unavailable };
}
