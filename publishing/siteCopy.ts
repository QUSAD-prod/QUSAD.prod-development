import { personalInfo } from '../src/data/profile.ts';
import { studio, studioLinks, studioMenuKey, copy } from '../src/domain/studio.ts';
import { strings, type StringKey } from '../src/i18n/strings.ts';
import type { Page } from './studioPages.ts';
import type { PageRecord } from './pageContent.ts';

const group = copy('Тексты сайта', 'Site copy');
const text = (path: string, title: Page['title'], label: string) => ({ path, title, lead: copy(label, label) });
const field = (key: StringKey, label: string) => text(key, strings[key], label);
function section(title: Page['title'], rows: Page['rows']): Page {
  return { title, group, lead: group, rows };
}
export const copyTemplates: Record<string, Page> = {
  '@home': section(copy('Главная','Home'), [
    field('hero.line1','Заголовок · первая строка'), field('hero.line2','Вторая строка'), field('hero.line3','Третья строка'),
    text('tagline',studio.tagline,'Описание студии'), field('hero.work','Ссылка на работы'),
    field('home.services','Услуги · заголовок'), field('home.serviceMore','Ссылка на услугу'),
    field('home.allServices','Все услуги'), field('home.industries','Отрасли'),
    field('projects.featured','Избранные кейсы'), field('projects.viewAll','Каталог'), field('projects.scroll','Подсказка прокрутки'),
    field('home.studio','О студии · заголовок'), field('home.story','Рассказ о студии'), field('home.studioMore','Ссылка на студию'),
    field('home.products','Продукты · заголовок'),
    field('home.technologies','Технологии · заголовок'), field('home.allTechnologies','Ссылка на технологии'),
    field('home.process','Процесс · заголовок'), field('home.processMore','Ссылка на этапы работы'),
    field('home.team','Команда · заголовок'), field('home.teamMore','Ссылка на команду'),
    field('home.blog','Блог · заголовок'), field('home.allPosts','Ссылка на блог'),
    field('contact.title','Контакты · заголовок'), field('contact.invite','Призыв'), field('contact.text','Текст приглашения'),
  ]),
  '@menu': section(copy('Главное меню','Main menu'), [
    field('nav.products','Продукты'), field('nav.services','Услуги'), field('nav.projects','Кейсы'),
    field('nav.studio','Студия'), field('nav.discuss','Контакты'), field('nav.articles','Блог'),
    field('nav.search','Поиск'), field('nav.brief','Бриф'), field('nav.short','Короткая форма'),
    field('products.all','Все продукты'), field('about.services','Все услуги'),
    field('menu.industries','Отрасли'), field('menu.brief','Составить бриф'),
    ...studioLinks.map(([path, title])=>text(studioMenuKey(path),title,'Студия · '+title.ru)),
  ]),
  '@footer': section(copy('Футер','Footer'), [
    text('footer.resources',copy('Ресурсы','Explore'),'Раздел со ссылками'),
    text('footer.industries',copy('Отрасли','Industries'),'Отрасли'),
    text('footer.map',copy('Карта сайта','Site map'),'Карта сайта'),
    field('footer.privacy','Конфиденциальность'), field('footer.cookies','Файлы cookie'),
    field('footer.top','Наверх'), field('footer.noMotion','Анимации'), field('footer.replayJump','Повторить полёт'),
  ]),
  [studio.founder]: section(copy('Профиль основателя','Founder profile'), [
    text('profile.name', personalInfo.fullName,'Имя'),text('profile.position',personalInfo.position,'Специализация'),
    text('profile.summary',personalInfo.summary,'Биография'),text('profile.city',personalInfo.city,'Город'),
    text('profile.country',personalInfo.country,'Страна'),field('about.title','Заголовок'),
  ]),
};

// Restore any newly introduced fields on existing drafts and history entries
// without rewriting a previously approved snapshot or changing its version.
export function currentCopy(path: string, value: Page): Page {
  if (!Object.hasOwn(copyTemplates,path)) return value;
  const template = copyTemplates[path];
  const previous = new Map(value.rows.map(row => [row.path,row.title]));
  return { ...template, rows:template.rows.map(row => ({...row,title:previous.get(row.path) ?? row.title})) };
}

export function validateCopy(template: Page, input: Page, publish: boolean) {
  if (!Array.isArray(input?.rows) || input.rows.length !== template.rows.length) throw Error('Проверьте поля раздела.');
  const rows = template.rows.map((base, index) => {
    const row = input.rows[index];
    if (base.path !== row?.path) throw Error('Неизвестное поле.');
    const max = base.path?.startsWith('hero.line') ? 24 : base.path?.startsWith('nav.') ? 30 : 800;
    const read = (lang:'ru'|'en') => {
      const value = row.title?.[lang];
      if (typeof value !== 'string' || value.length > max || (publish && !value.trim())) throw Error('Проверьте длину текста и оба перевода.');
      return value.trim();
    };
    return { ...base, title:copy(read('ru'),read('en')) };
  });
  return { ...template, rows };
}

// Only published, allowlisted text is exposed to React. Keep URL and navigation
// targets in the templates so editing a label cannot redirect a link.
export function liveCopy(records: Record<string, PageRecord>, path:string) {
  const fields: Record<string, Page['title']> = {};
  for (const key of ['@menu','@footer', ...(path==='/'?['@home']:path==='/'+studio.founder?[studio.founder]:[])]) {
    const live = records[key]?.live;
    if (!live) continue;
    const allowed = new Set(copyTemplates[key].rows.map(row => row.path));
    for (const row of live.value.rows) {
      if (row.path && allowed.has(row.path)) fields[row.path] = row.title;
    }
  }
  return fields;
}
