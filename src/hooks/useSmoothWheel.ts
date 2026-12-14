import { useEffect } from 'react';
import { useReducedMotion } from './useReducedMotion';

// Only smooth vertical wheel input. Touch, zoom, keyboard and dialogs stay native.
export function useSmoothWheel(enabled: boolean) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!enabled || reduced) return;
    let frame = 0;
    let previous = 0;
    let position = 0;
    let target = 0;
    let lastY = 0;

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function tick(now: number) {
      frame = 0;
      // Yield to scroll restoration, anchor navigation or layout shifts.
      if (window.scrollY !== lastY || document.querySelector('dialog[open]')) return;
      const dt = Math.max(0, now - previous);
      previous = now;
      position += (target - position) * (1 - Math.exp(-dt / 85));
      if (Math.abs(target - position) < 0.6) position = target;
      window.scrollTo({ top: position, behavior: 'instant' });
      lastY = window.scrollY;
      if (position !== target) frame = requestAnimationFrame(tick);
    }

    function wheel(event: WheelEvent) {
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey ||
          event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
          document.querySelector('dialog[open]')) {
        stop();
        return;
      }
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1;
      const delta = event.deltaY * unit;
      if (!frame || lastY !== window.scrollY || (target - position) * delta < 0) {
        position = target = lastY = window.scrollY;
      }
      const max = document.documentElement.scrollHeight - window.innerHeight;
      target = Math.max(0, Math.min(max, target + delta));
      if (target === position) return;
      event.preventDefault();
      if (!frame) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    window.addEventListener('wheel', wheel, { passive: false });
    const interrupts = ['pointerdown', 'keydown', 'touchstart', 'hashchange', 'popstate', 'resize'];
    interrupts.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    return () => {
      stop();
      window.removeEventListener('wheel', wheel);
      interrupts.forEach((name) => window.removeEventListener(name, stop));
    };
  }, [enabled, reduced]);
}
