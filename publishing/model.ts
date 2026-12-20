export const locales = ['ru', 'en'] as const;
export type Locale = typeof locales[number];
export const categories = {
  article:{ru:'Статья',en:'Article'}, news:{ru:'Новости студии',en:'Studio news'},
  release:{ru:'Обновление продукта',en:'Product update'}, guide:{ru:'Руководство',en:'Guide'},
  research:{ru:'Исследование',en:'Research'}, team:{ru:'Команда',en:'Team'},
};
export type Copy = { category?:keyof typeof categories; author?:'studio'|'founder'; topic?:string; title: string; summary: string; markdown: string; ready: boolean };
export type Draft = { slug: string; ru: Copy; en: Copy };
export type Publication = Draft & { published: string };
export type Entry = { draft: Draft; live: Publication | null; version: number; scheduled?: string };
export type ArticleAction = 'save' | 'publish' | 'withdraw' | 'schedule';
export type ScheduledArticle = { slug: string; version: number; scheduled: string };
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function sameContent(a: Draft, b: Draft) {
  return a.slug === b.slug && locales.every(lang => {
    const left = a[lang], right = b[lang];
    return (left.category ?? 'article') === (right.category ?? 'article') &&
      (left.author ?? 'studio') === (right.author ?? 'studio') && (left.topic ?? '') === (right.topic ?? '') &&
      left.markdown === right.markdown && left.title === right.title && left.summary === right.summary;
  });
}

export function hasDraft({ draft, live, scheduled }: Entry) {
  return !scheduled && (!live || locales.some(lang => !draft[lang].ready) || !sameContent(draft, live));
}

export function emptyDraft(): Draft {
  const copy = { title: '', summary: '', markdown: '', ready: false };
  return { slug: '', ru: { ...copy }, en: { ...copy } };
}

export function validate(draft: Draft, publish: boolean) {
  if (typeof draft?.slug !== 'string' || draft.slug.length > 100 || !slugPattern.test(draft.slug)) {
    throw new Error('В адресе допустимы строчные латинские буквы, цифры и дефисы между словами.');
  }
  for (const lang of locales) {
    const copy = draft[lang];
    if (typeof copy?.ready !== 'boolean') throw new Error('Отсутствует языковая версия.');
    if ((copy.author!==undefined && !['studio','founder'].includes(copy.author)) ||
        (copy.category!==undefined && (typeof copy.category!=='string' || !Object.hasOwn(categories,copy.category))) ||
        (copy.topic!==undefined && (typeof copy.topic!=='string'||copy.topic.length>80))) throw Error('Проверьте автора, рубрику и тему.');
    if ((copy.author??'studio')!==(draft.ru.author??'studio') || (copy.category??'article')!==(draft.ru.category??'article'))
      throw Error('Автор и рубрика должны совпадать в обеих версиях.');
    for (const field of ['title', 'summary', 'markdown'] as const) {
      const limit = { title: 160, summary: 400, markdown: 160000 }[field];
      if (typeof copy[field] !== 'string' || copy[field].length > limit) throw new Error('Проверьте размер полей.');
      if ((publish || copy.ready) && !copy[field].trim()) throw new Error('Заполните заголовок, описание и текст.');
    }
    if (publish && !copy.ready) throw new Error('Подтвердите готовность обеих версий.');
  }
}

// An existing schedule can be overdue when the editor restarts or a backup is restored.
export function validateSchedule(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value) {
    throw Error('Проверьте дату публикации.');
  }
}

export function validateArticle(draft: Draft, action: ArticleAction, scheduled?: string) {
  validate(draft, action === 'publish' || action === 'schedule');
  if (action === 'schedule') {
    validateSchedule(scheduled);
    if (Date.parse(scheduled) <= Date.now()) throw Error('Выберите дату публикации в будущем.');
  } else if (scheduled !== undefined) {
    throw Error('Укажите дату только для отложенной публикации.');
  }
}

export function checkDraftAccess(action: ArticleAction, currentSchedule?: string) {
  if (action !== 'save' || currentSchedule) throw Error('Изменить выпуск может только владелец.');
}
