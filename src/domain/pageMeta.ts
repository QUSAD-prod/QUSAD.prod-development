import type { Locale } from '../../publishing/model.ts';
import type { Page } from '../../publishing/studioPages.ts';

export function pageMeta(page:Page,lang:Locale) {
  return {
    title:page.seo?.title[lang].trim() || page.title[lang]+' | QUSAD.prod Studio',
    description:page.seo?.description[lang].trim() || page.lead[lang],
  };
}
