// Открытый проект хранится в hash (`#project/<id>`): ссылку можно скопировать и отправить,
// а кнопка «Назад» в браузере закрывает модальное окно.
const PREFIX = '#project/';

export function projectHref(id: string): string {
  return `${PREFIX}${encodeURIComponent(id)}`;
}

export function projectIdFromHash(hash: string = window.location.hash): string | null {
  return hash.startsWith(PREFIX) ? decodeURIComponent(hash.slice(PREFIX.length)) : null;
}

export function clearHash(): void {
  history.replaceState(history.state, '', window.location.pathname + window.location.search);
}
