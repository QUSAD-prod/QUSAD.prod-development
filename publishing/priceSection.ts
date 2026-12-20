import { currencies } from '../src/domain/inquiries.ts';
import { priceText, type PriceBook } from '../src/domain/pricing.ts';
import type { Locale } from './model.ts';

export function priceSection(lang:Locale,escape:(text:string)=>string,prices?:PriceBook) {
  const ru=lang==='ru';
  return `<section class="offer-price" id="pricing">
    <div><h2>${ru?'Стоимость':'Pricing'}</h2><label>${ru?'Валюта':'Currency'}
      <select data-currency>${currencies.map(code=>`<option${code===(ru?'RUB':'USD')?' selected':''}>${code}</option>`).join('')}</select>
    </label></div>
    <div aria-live="polite">${currencies.map(code=>{
      const option=prices?.[code];
      return `<div data-amount="${code}"${code===(ru?'RUB':'USD')?'':' hidden'}><strong>${escape(priceText(code,lang,prices))}</strong>
        <p>${option?.approved?escape(option.scope[lang]):ru?'Уточним объём работ, сроки и интеграции перед расчётом.':'We review scope, deadlines and integrations before quoting.'}</p>
        ${option?.approved && option.unit==='project' ? `<small>${ru?'Включён один круг правок. Хостинг, лицензии, платные API и публикация в магазинах оплачиваются отдельно.':'Includes one revision round. Hosting, licences, paid APIs and app store submissions cost extra.'}</small>` : ''}</div>`;
    }).join('')}</div>
  </section>`;
}
