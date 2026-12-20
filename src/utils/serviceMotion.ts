import { gsap } from 'gsap';
import { reducedMotion, subscribeMotion } from './motion';

export function revealCases(section: Element) {
  if (reducedMotion() || section.getBoundingClientRect().top < window.innerHeight * .65) return;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (reducedMotion()) return;
    const targets = section.querySelectorAll('.service-shot, #team h3, #team img, #team span[aria-hidden]');
    if (!targets.length || section.contains(document.activeElement)) return;
    const cleanup = subscribeMotion(() => {
      if (reducedMotion()) motion.progress(1);
    });
    const motion = gsap.from(targets, {
      y: 16, scale: .96, opacity: .7, duration: .6, stagger: .08, ease: 'power3.out',
      clearProps: 'transform,opacity', onComplete: cleanup, onInterrupt: cleanup,
    });
  });
  observer.observe(section);
}
