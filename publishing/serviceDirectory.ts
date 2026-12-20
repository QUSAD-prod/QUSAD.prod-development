import { currencies } from '../src/domain/inquiries.ts';
import { priceText } from '../src/domain/pricing.ts';
import { copy } from '../src/domain/studio.ts';
import type { Locale } from './model.ts';
import { startingPrices } from './startingPrices.ts';
import type { Page } from './studioPages.ts';

export type ServiceOverride = (slug:string)=>Page | undefined;

const groups = [
  [copy('Веб-разработка','Web development'), [
    ['web',copy('Лендинг для бизнеса','Business landing page')],
    ['react',copy('Разработка на React','React development')],
    ['vue',copy('Разработка на Vue.js','Vue.js development')],
  ]],
  [copy('Мобильные приложения','Mobile apps'), [
    ['mobile',copy('Приложение для одной платформы','Single-platform app')],
    ['flutter',copy('Flutter для iOS и Android','Flutter for iOS and Android')],
    ['ios',copy('iOS на Swift','iOS with Swift')],
    ['android',copy('Android на Kotlin или Java','Android with Kotlin or Java')],
  ]],
  [copy('Дизайн и запуск продукта','Design and launch'), [
    ['design',copy('Дизайн интерфейса','Interface design')],
    ['mvp',copy('Первая версия продукта (MVP)','Minimum viable product')],
  ]],
  [copy('Системы и автоматизация','Systems and automation'), [
    ['systems',copy('Личные кабинеты','Customer portals')],
    ['api',copy('REST API и интеграции','REST APIs and integrations')],
    ['telegram',copy('Telegram-боты и Mini Apps','Telegram bots and Mini Apps')],
    ['ai',copy('Обработка обращений с ИИ','AI enquiry processing')],
    ['data',copy('Аналитика и отчёты','Analytics and reports')],
  ]],
  [copy('Инфраструктура и поддержка','Infrastructure and support'), [
    ['devops',copy('Развёртывание сервиса','Service deployment')],
    ['support',copy('Поддержка и обновления','Maintenance and updates')],
  ]],
] as const;

export function serviceDirectory(lang:Locale, escape:(text:string)=>string, override?:ServiceOverride) {
  const ru=lang==='ru';
  const initial=ru?'RUB':'USD';
  const items:{path:string;label:string}[]=[];
  const sections=groups.map(([heading,services])=>{
    const rows=services.map(([slug,title])=>{
      const live=override?.(slug);
      const book=live ? live.prices : startingPrices[slug];
      const label=(live?.title ?? title)[lang];
      const path='/'+lang+'/services/'+slug+'/';
      items.push({path,label});
      const variants=currencies.map(code=>{
        const rate=book?.[code];
        const description=rate?.approved ? rate.scope[lang] : live?.lead[lang];
        return `<span class="service-rate" data-amount="${code}"${code===initial?'':' hidden'}>
          <span>${escape(description || (ru?'Объём работ согласуем перед оценкой.':'We agree on the scope before quoting.'))}</span>
          <strong>${escape(priceText(code,lang,book))}</strong>
        </span>`;
      }).join('');
      return `<li><a href="${path}"><h3>${escape(label)}</h3>${variants}<span aria-hidden="true">↗</span></a></li>`;
    }).join('');
    return `<section><h2>${heading[lang]}</h2><ul>${rows}</ul></section>`;
  }).join('');
  const options=currencies.map(code=>`<option${code===initial?' selected':''}>${code}</option>`).join('');
  const html=`<label>${ru?'Валюта':'Currency'} <select data-currency>${options}</select></label>${sections}`;
  return {html,items};
}
