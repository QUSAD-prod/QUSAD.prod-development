import { useLayoutEffect } from 'react';
import { useReducedMotion } from './useReducedMotion';
import '../styles/reveals.scss';

export function useReveals(once: boolean) {
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    if (reduced || !('IntersectionObserver' in window)) return;
    const main = document.querySelector('main');
    if (!main) return;
    const elements = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (!elements.has(target)) continue;
        if (once) {
          if (isIntersecting) {
            target.classList.add('in-view');
            observer.unobserve(target);
          }
        } else if (!isIntersecting) {
          target.classList.remove('in-view');
        } else if (intersectionRatio >= 0.24) {
          target.classList.add('in-view');
        }
      }
    }, once ? { rootMargin: '0px 0px -24px 0px' } : { threshold: [0, 0.24] });

    const watch = (element: Element) => {
      if (elements.has(element)) return;
      elements.add(element);
      element.classList.add('reveal');
      observer.observe(element);
    };
    const unwatch = (element: Element) => {
      if (!elements.delete(element)) return;
      observer.unobserve(element);
      element.classList.remove('reveal', 'in-view');
    };

    function visit(node: Node, action: (element: Element) => void) {
      if (!(node instanceof Element)) return;
      if (node.matches('[data-reveal]')) action(node);
      node.querySelectorAll('[data-reveal]').forEach(action);
    }

    const initial = [...main.querySelectorAll('[data-reveal]')];
    // Leave anything already on screen at load or at a direct anchor fully
    // laid out. Batch reads before applying any motion classes.
    const upcoming = once ? initial.filter((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return top >= window.innerHeight || bottom <= 0;
    }) : initial;
    upcoming.forEach(watch);

    const changes = new MutationObserver((records) => {
      for (const { addedNodes, removedNodes } of records) {
        removedNodes.forEach((node) => visit(node, unwatch));
        addedNodes.forEach((node) => visit(node, watch));
      }
    });
    changes.observe(main, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      changes.disconnect();
      elements.forEach((element) => element.classList.remove('reveal', 'in-view'));
    };
  }, [once, reduced]);
}
