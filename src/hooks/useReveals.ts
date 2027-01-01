import { useLayoutEffect } from 'react';
import { useReducedMotion } from './useReducedMotion';
import '../styles/reveals.scss';

export function useReveals() {
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    if (reduced || !('IntersectionObserver' in window)) return;
    const main = document.querySelector('main');
    if (!main) return;
    const elements = new Set<Element>();
    // Warm up only approaching text. The transition takes over compositing
    // on entry, so completed sections do not retain their own layers.
    const prepare = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (elements.has(target) && !target.classList.contains('in-view')) {
          target.classList.toggle('reveal-near', isIntersecting);
        }
      }
    }, { rootMargin: '280px 0px' });
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !elements.has(target)) continue;
        prepare.unobserve(target);
        target.classList.remove('reveal-near');
        target.classList.add('in-view');
        observer.unobserve(target);
      }
    }, { rootMargin: '64px 0px' });

    const watch = (element: Element) => {
      if (elements.has(element)) return;
      elements.add(element);
      element.classList.add('reveal');
      if (element.matches('[data-reveal="lines"], p, summary, [data-reveal="rise"], [data-reveal="from-right"], [data-reveal="from-left"]')) {
        prepare.observe(element);
      }
      observer.observe(element);
    };
    const unwatch = (element: Element) => {
      if (!elements.delete(element)) return;
      prepare.unobserve(element);
      observer.unobserve(element);
      element.classList.remove('reveal', 'reveal-near', 'in-view');
    };

    function visit(node: Node, action: (element: Element) => void) {
      if (!(node instanceof Element)) return;
      if (node.matches('[data-reveal]')) action(node);
      node.querySelectorAll('[data-reveal]').forEach(action);
    }

    const initial = [...main.querySelectorAll('[data-reveal]')];
    // Leave anything already on screen at load or at a direct anchor fully
    // laid out. Batch reads before applying any motion classes.
    const upcoming = initial.filter((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return top >= window.innerHeight || bottom <= 0;
    });
    upcoming.forEach(watch);

    const changes = new MutationObserver((records) => {
      for (const { addedNodes, removedNodes } of records) {
        removedNodes.forEach((node) => visit(node, unwatch));
        addedNodes.forEach((node) => visit(node, watch));
      }
    });
    changes.observe(main, { childList: true, subtree: true });
    return () => {
      prepare.disconnect();
      observer.disconnect();
      changes.disconnect();
      elements.forEach((element) => element.classList.remove('reveal', 'reveal-near', 'in-view'));
    };
  }, [reduced]);
}
