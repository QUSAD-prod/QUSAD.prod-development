import { reducedMotion, sleep, type } from '../shared/typewriter';

const MAIN_HOST = 'qusad-prod.com';

const strings = {
  ru: {
    title: 'Страница не найдена',
    text: 'Здесь ничего нет. Возможно, никогда и не было.',
    search: 'Поиск по сайту',
    home: 'На главную',
    doc: '404 — Страница не найдена | QUSAD.prod',
  },
  en: {
    title: 'Page not found',
    text: 'There is nothing here. Maybe there never was.',
    search: 'Site search',
    home: 'Back to home',
    doc: '404 — Not found | QUSAD.prod',
  },
};

// Язык уже выставлен inline-скриптом в <head>
const t = document.documentElement.lang === 'ru' ? strings.ru : strings.en;
document.title = t.doc;
document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
  el.textContent = t[el.dataset.i18n as keyof typeof t];
});

// На поддоменах (reg.…) корень — тоже 404, поэтому ведём на основной сайт
const { hostname, pathname } = window.location;
const origin = hostname.endsWith(`.${MAIN_HOST}`) ? `https://${MAIN_HOST}` : '';
document.querySelector<HTMLAnchorElement>('[data-home]')!.href = `${origin}/${document.documentElement.lang}/`;

document.querySelector<HTMLAnchorElement>('[data-search]')!.href = `${origin}/${document.documentElement.lang}/search/`;

const pathEl = document.querySelector<HTMLElement>('[data-path]')!;
const pathCaret = document.querySelector<HTMLElement>('.prompt .caret');
const codeEl = document.querySelector<HTMLElement>('.nf__code .typed__text')!;
const path = decodeURIComponentSafe(pathname);

function decodeURIComponentSafe(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function intro() {
  pathEl.textContent = '';
  codeEl.textContent = '';
  await sleep(300);
  const preview = path.length > 64 ? `${path.slice(0, 63)}…` : path;
  await type(pathEl, preview, pathCaret, 12, 24);
  pathEl.textContent = path;
  await sleep(350);
  await type(codeEl, '404', null, 110, 200);
}

if (reducedMotion) {
  pathEl.textContent = path;
} else {
  void intro();
}
