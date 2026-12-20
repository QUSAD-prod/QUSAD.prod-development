import type { PriceBook, Minimum } from '../src/domain/pricing.ts';

function rate(rub:number, usd:number, eur:number, ru:string, en:string, unit:Minimum['unit']='project'):PriceBook {
  const scope={ru,en};
  const entry=(amount:number)=>({amount,scope,unit,approved:true});
  return {RUB:entry(rub),USD:entry(usd),EUR:entry(eur)};
}

function telegramRates() {
  const prices=rate(4900,59,55,'','');
  for(const [code,amount] of [['RUB',14900],['USD',179],['EUR',159]] as const) {
    const format=(lang:string)=>new Intl.NumberFormat(lang,{style:'currency',currency:code,maximumFractionDigits:0}).format(amount);
    prices[code]!.scope={
      ru:`Бот с меню и пересылкой заявок в один чат, без платежей и CRM. Mini App от ${format('ru')} — два экрана, форма и передача заявки через бота, без корзины и платежей.`,
      en:`A bot with one menu that forwards enquiries to one chat, excluding payments and CRM. Mini App from ${format('en')} includes two screens and a form that forwards enquiries via the bot. No cart or payments.`,
    };
  }
  return prices;
}

export const startingPrices:Partial<Record<string,PriceBook>> = {
  web: rate(7900, 99, 89,
    "Адаптивный лендинг до 5 блоков с формой заявки. Тексты, изображения и фирменный стиль предоставляет клиент.",
    "A responsive landing page with up to five sections and an enquiry form. You provide the copy, images and brand guidelines."),
  react: rate(12900, 159, 139,
    "Два экрана по готовому макету, подключение к одному готовому API.",
    "Two React screens based on your designs, connected to one existing API."),
  vue: rate(12900, 159, 139,
    "Два экрана по готовому макету, подключение к одному готовому API.",
    "Two Vue.js screens based on your designs, connected to one existing API."),
  api: rate(8900, 109, 99,
    "Два метода для одной сущности в существующем бэкенде, проверка полей и примеры запросов.",
    "Two endpoints for one resource in your existing backend, with input validation and sample requests."),
  systems: rate(17900, 219, 199,
    "Кабинет для одной роли с готовой авторизацией. Реестр заявок, карточка и смена статуса.",
    "A single-role portal using your existing sign-in system. View enquiries, open a record and change its status."),
  mobile: rate(29900, 369, 329,
    "Приложение для одной платформы. До трёх экранов по готовым макетам, готовый API и тестовая сборка.",
    "A test build for one platform with up to three screens, using your designs and existing API."),
  android: rate(29900, 369, 329,
    "До трёх экранов по готовым макетам, подключение к готовому API и тестовая сборка Android.",
    "An Android test build with up to three screens, using your designs and existing API."),
  ios: rate(29900, 369, 329,
    "До трёх экранов по готовым макетам, подключение к готовому API и тестовая сборка iOS.",
    "An iOS test build with up to three screens, using your designs and existing API."),
  flutter: rate(44900, 549, 489,
    "До трёх общих экранов по готовым макетам, готовый API и тестовые сборки для iOS и Android.",
    "iOS and Android test builds sharing up to three Flutter screens, using your designs and existing API."),
  design: rate(5900, 75, 65,
    "Два экрана в Figma и кликабельный переход между ними. Один размер экрана, готовый стиль.",
    "Two linked Figma screens in one viewport size, using your existing visual style."),
  mvp: rate(39900, 489, 439,
    "Веб-версия одного сценария для пилотной группы. До четырёх экранов, простая база и запуск на сервере клиента.",
    "One complete web workflow for a pilot group. Up to four screens, a basic database and deployment to your server."),
  ai: rate(12900, 159, 139,
    "Разбор одного типа обращений через готовую модель. Проверка на 20 обезличенных примерах клиента и разбор ошибок.",
    "Classify one type of enquiry using an existing model. Includes a review of errors across 20 anonymised samples you provide."),
  data: rate(7900, 99, 89,
    "Отчёт по одной подготовленной таблице. До пяти показателей, три графика и сверка цифр с источником.",
    "A report from one prepared spreadsheet, with up to five metrics, three charts and a check against the source."),
  telegram: telegramRates(),
  devops: rate(6900, 85, 75,
    "Развёртывание одного готового сервиса на одном VPS, HTTPS и инструкция по перезапуску.",
    "Deploy one ready-to-run service on one VPS, set up HTTPS and provide restart instructions."),
  support: rate(4900, 59, 55,
    "До четырёх часов на небольшие исправления и обновления в рабочее время. Краткий отчёт за месяц.",
    "Up to four hours of minor fixes and updates during business hours, with a short monthly report.", 'month'),
};
