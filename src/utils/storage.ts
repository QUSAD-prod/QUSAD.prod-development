// localStorage может бросать исключения (приватный режим, заблокированные cookies),
// поэтому все обращения обёрнуты.

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // настройка просто не сохранится между визитами
  }
}
