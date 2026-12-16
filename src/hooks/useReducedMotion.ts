import { useSyncExternalStore } from 'react';
import { reducedMotion, subscribeMotion } from '../utils/motion';

export function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, reducedMotion);
}
