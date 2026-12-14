import { readStorage, writeStorage } from './storage';

const key = 'motion';
const system = window.matchMedia('(prefers-reduced-motion: reduce)');
let preference = readStorage(key);
const listeners = new Set<() => void>();

export function reducedMotion() {
  return preference === 'reduce' || (preference !== 'full' && system.matches);
}

function sync() {
  document.documentElement.dataset.motion = reducedMotion() ? 'reduce' : 'full';
  listeners.forEach((notify) => notify());
}

export function toggleMotion() {
  preference = reducedMotion() ? 'full' : 'reduce';
  writeStorage(key, preference);
  sync();
}

export function subscribeMotion(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

sync();
system.addEventListener('change', sync);
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) {
    preference = readStorage(key);
    sync();
  }
});
