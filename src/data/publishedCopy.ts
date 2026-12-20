import type { Localized } from '../types';

const encoded = document.documentElement.dataset.copy;
const values: Record<string, Localized> = encoded ? JSON.parse(encoded) : {};
export function publishedCopy(key: string, fallback: Localized): Localized {
  return values[key] ?? fallback;
}
