import { reducedMotion, subscribeMotion } from './motion';

export function revealCases(section: Element) {
  if (reducedMotion() || !('animate' in Element.prototype)) return;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (reducedMotion() || section.contains(document.activeElement) ||
        entry.boundingClientRect.top < window.innerHeight * .65) return;
    const targets = section.querySelectorAll('.service-shot, #team h3, #team img, #team span[aria-hidden]');
    if (!targets.length) return;
    // Sample the original quartic ease-out once. No per-frame JS or inline
    // transform cleanup, including when motion is disabled mid-transition.
    const frames = Array.from({ length: 41 }, (_, i) => {
      const remaining = (1 - i / 40) ** 4;
      return {
        transform: `translateY(${16 * remaining}px) scale(${1 - .04 * remaining})`,
        opacity: 1 - .3 * remaining,
      };
    });
    const animations = Array.from(targets, (target, index) => target.animate(frames, {
      duration: 600, delay: index * 80, fill: 'backwards',
    }));
    const cleanup = subscribeMotion(() => {
      if (reducedMotion()) animations.forEach(animation => animation.cancel());
    });
    void Promise.allSettled(animations.map(animation => animation.finished)).then(cleanup);
  });
  observer.observe(section);
}
