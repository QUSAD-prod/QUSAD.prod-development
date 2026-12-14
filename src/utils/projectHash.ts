import type { MouseEvent } from 'react';

// Хеш сохраняет прямые ссылки, а метка записи отличает внутренний переход от прямого входа.
const PREFIX = '#project/';

export function projectHref(id: string): string {
  return `${PREFIX}${encodeURIComponent(id)}`;
}

export function projectIdFromHash(hash: string = window.location.hash): string | null {
  if (!hash.startsWith(PREFIX)) return null;

  try {
    return decodeURIComponent(hash.slice(PREFIX.length)) || null;
  } catch {
    return null;
  }
}

export function openProjectLink(event: MouseEvent<HTMLAnchorElement>): void {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }

  event.preventDefault();
  const hash = event.currentTarget.hash;
  const oldURL = window.location.href;
  if (hash === window.location.hash) return;

  // showModal запоминает текущий фокус для возврата после закрытия, включая Safari.
  event.currentTarget.focus({ preventScroll: true });
  history.pushState({ openedProject: hash }, '', hash);
  window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: window.location.href }));
}

export function clearHash(): void {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}
