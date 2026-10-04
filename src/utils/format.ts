import type { Language, Localized, YearMonth } from '../types';

type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const pluralRules: Record<Language, Intl.PluralRules> = {
  ru: new Intl.PluralRules('ru'),
  en: new Intl.PluralRules('en'),
};

/** Подбирает форму слова под число: 1 год / 2 года / 5 лет. */
export function plural(count: number, language: Language, forms: Localized<PluralForms>): string {
  const set = forms[language];
  return set[pluralRules[language].select(count)] ?? set.other;
}

const MONTHS: Localized<string[]> = {
  ru: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

function parseYearMonth(value: YearMonth): { year: number; month: number } {
  const [year, month] = value.split('-').map(Number);
  return { year, month };
}

function currentYearMonth(now = new Date()): { year: number; month: number } {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function formatYearMonth(value: YearMonth, language: Language): string {
  const { year, month } = parseYearMonth(value);
  return `${MONTHS[language][month - 1]} ${year}`;
}

/** Длительность в месяцах включительно: апрель–март = 12 месяцев. */
export function monthsBetween(start: YearMonth, end?: YearMonth): number {
  const from = parseYearMonth(start);
  const to = end ? parseYearMonth(end) : currentYearMonth();
  return Math.max(1, (to.year - from.year) * 12 + (to.month - from.month) + 1);
}

export function formatDuration(totalMonths: number, language: Language): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts: string[] = [];

  if (years > 0) {
    parts.push(
      `${years} ${plural(years, language, {
        ru: { one: 'год', few: 'года', many: 'лет', other: 'лет' },
        en: { one: 'yr', other: 'yrs' },
      })}`,
    );
  }
  if (months > 0) {
    parts.push(`${months} ${language === 'ru' ? 'мес.' : months === 1 ? 'mo' : 'mos'}`);
  }

  return parts.join(' ');
}

/** Полных лет с даты `YYYY-MM-DD` до текущего дня. */
export function fullYearsSince(date: string, now = new Date()): number {
  const [year, month, day] = date.split('-').map(Number);
  let years = now.getFullYear() - year;
  const beforeAnniversary =
    now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day);
  if (beforeAnniversary) years -= 1;
  return years;
}

/** «Tiksi Avia - Табло аэропорта» → { name: 'Tiksi Avia', subtitle: 'Табло аэропорта' } */
export function splitTitle(title: string): { name: string; subtitle?: string } {
  const index = title.indexOf(' - ');
  if (index === -1) return { name: title };
  return { name: title.slice(0, index), subtitle: title.slice(index + 3) };
}

export function telegramUrl(handle: string): string {
  return `https://t.me/${handle.replace(/^@/, '')}`;
}
