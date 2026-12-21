import type { Localized } from '../types';

export interface Analytics {
  // Change version when the provider, purpose or data handling changes.
  version: string;
  provider: string;
  purpose: Localized;
  disclosure: Localized;
  // Load the SDK only here. Cleanup must stop tracking and remove optional cookies.
  start: () => () => void;
}

export const analytics: Analytics | null = null;
export const consentKey = 'analytics-consent';
export const consentLifetime = 180 * 86400000;

export function readChoice(value: string | null, version: string, now = Date.now()) {
  if (!value) return null;
  try {
    const saved = JSON.parse(value);
    if (saved?.version !== version || typeof saved.allowed !== 'boolean' ||
        !Number.isSafeInteger(saved.time) || saved.time > now || now - saved.time >= consentLifetime) return null;
    return {allowed: saved.allowed as boolean, time: saved.time as number};
  } catch {
    return null;
  }
}
