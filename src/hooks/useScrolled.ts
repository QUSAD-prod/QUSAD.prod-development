import { useSyncExternalStore } from 'react';

function subscribe(onScroll: () => void) {
  if (document.documentElement.dataset.page) return () => {};
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => window.removeEventListener('scroll', onScroll);
}

/** Учитываем и прокрутку к якорю, которая может произойти до подписки. */
export function useScrolled(offset = 8): boolean {
  return useSyncExternalStore(subscribe, () => Boolean(document.documentElement.dataset.page) || window.scrollY > offset);
}
