// Посимвольная печать для отдельных страниц (fuck-you, 404)

import { reducedMotion as getReducedMotion } from '../../utils/motion';

export const reducedMotion = getReducedMotion();

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// «Человеческий» разброс между нажатиями
const typeDelay = (min: number, max: number) => min + Math.random() * (max - min);

// Пока символы набираются или стираются, курсор горит ровно (см. .caret.is-busy)
function busy(caret: HTMLElement | null, value: boolean) {
  caret?.classList.toggle('is-busy', value);
}

export async function type(el: HTMLElement, text: string, caret: HTMLElement | null, min = 70, max = 170) {
  busy(caret, true);
  for (let i = 1; i <= text.length; i++) {
    el.textContent = text.slice(0, i);
    await sleep(typeDelay(min, max));
  }
  busy(caret, false);
}

export async function erase(el: HTMLElement, caret: HTMLElement | null, delay = 45) {
  busy(caret, true);
  const text = el.textContent ?? '';
  for (let i = text.length - 1; i >= 0; i--) {
    el.textContent = text.slice(0, i);
    await sleep(delay);
  }
  busy(caret, false);
}
