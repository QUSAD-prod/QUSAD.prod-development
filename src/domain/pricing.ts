import type { Currency } from './inquiries.ts';

export type Minimum = {
  amount:number;
  scope:{ru:string;en:string};
  unit:'project'|'month'|'hour';
  approved:boolean;
};
export type PriceBook = Partial<Record<Currency,Minimum>>;
export const units = {
  project:{ru:'за проект',en:'per project'},
  month:{ru:'в месяц',en:'per month'},
  hour:{ru:'в час',en:'per hour'},
};

export function priceText(currency:Currency,lang:'ru'|'en',book?:PriceBook) {
  const minimum=book?.[currency];
  if (!minimum?.approved) return lang==='ru'?'Индивидуальная оценка':'Custom estimate';
  const amount=new Intl.NumberFormat(lang,{style:'currency',currency,maximumFractionDigits:0}).format(minimum.amount);
  return (lang==='ru'?'От ':'From ')+amount+' '+units[minimum.unit][lang];
}
