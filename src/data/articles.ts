import type { Localized } from '../types';
import snapshot from './articles-feed.json';

export interface Article {
  title: string;
  source: string;
  url: string;
  published: string | null;
}

// Материал редактора хранится отдельно: обновление RSS не подменит текст и проект.
export const feature = {
  source: 'MDN',
  url: 'https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API',
  projectId: 'qusad-prod',
  title: {
    ru: 'Зачем рисовать то, чего не видно?',
    en: 'Why render what no one sees?',
  },
  note: {
    ru: 'На главной странице крутится лента WebGL. Прокрути ниже, и отрисовка остановится. За видимостью холста следит Intersection Observer.',
    en: 'The WebGL ribbon on the homepage stops rendering as soon as it leaves the screen. Intersection Observer keeps track of the canvas.',
  },
} satisfies { source: string; url: string; projectId: string; title: Localized; note: Localized };

const examples: Article[] = [
  { title: 'Using streams', source: 'Dart', url: 'https://dart.dev/libraries/async/using-streams', published: null },
  { title: 'lazy', source: 'React', url: 'https://react.dev/reference/react/lazy', published: null },
  { title: 'WebGL best practices', source: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices', published: null },
];

function safeLink(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export const snapshotDate: string | null = snapshot.updatedAt;
export const articles: Article[] = (snapshotDate ? (snapshot.items as Article[]) : examples)
  .filter((item) => safeLink(item.url) && item.title && item.source);
export const sources = [...new Set(articles.map((item) => item.source))].sort();
