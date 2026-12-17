import { productPages } from './productPages.ts';
import { productListingPath, productNavigation } from './productNavigation.ts';
import { pageMeta } from '../src/domain/pageMeta.ts';
import { currencies } from '../src/domain/inquiries.ts';
import { priceText, type PriceBook } from '../src/domain/pricing.ts';
import { offers, scenarios } from './offers.ts';
import { studioCases } from '../src/data/derived.ts';
import { splitTitle } from '../src/utils/format.ts';
import { copy, directions, processSteps, roles, studio, studioLinks, telegramService, technologies } from '../src/domain/studio.ts';
import { reelMedia } from '../src/data/reelMedia.ts';
import { publicProducts, productPath } from '../src/data/independent.ts';
import type { Locale } from './model.ts';

const industries = [
  ['fintech','Финтех','Fintech','Сверка транзакций, статусы платежей и выписки в личном кабинете.','Transaction matching, payment status and account statements.','api','data'],
  ['education','Образование','Education','Расписание, напоминания, управление занятиями и доступ к материалам с телефона.','Timetables, reminders, class management and mobile learning materials.','mobile','systems'],
  ['ecommerce','Электронная коммерция','E-commerce','Синхронизация остатков, оформление заказа и повторные покупки.','Inventory sync, checkout and repeat purchases.','web','api'],
  ['logistics','Логистика','Logistics','Назначение рейсов, маршруты водителей и обновление статуса доставки.','Trip assignment, driver routes and delivery tracking.','systems','mobile'],
  ['real-estate','Недвижимость','Real estate','Поиск объектов на карте, сравнение планировок и запись на просмотр.','Map search, floor plan comparison and viewing appointments.','web','design'],
  ['entertainment','Игры и развлечения','Games & entertainment','Игровые интерфейсы, события, профили игроков и уведомления.','Game interfaces, events, player profiles and notifications.','mobile','api'],
  ['healthcare','Медицина','Healthcare','Расписание клиники, подбор специалиста и управление записью на приём.','Clinic schedules, specialist search and appointment management.','systems','web'],
  ['manufacturing','Производство','Manufacturing','Мониторинг оборудования, заявки на обслуживание и отчёты по сменам.','Equipment monitoring, service requests and shift reporting.','data','devops'],
  ['startups','Стартапы','Startups','Проверка спроса на прототипе и запуск пилота для первой группы пользователей.','Test demand with a prototype and launch a pilot for early adopters.','mvp','design'],
].map(([id,ru,en,a,b,...ids])=>({id,path:'industries/'+id+'/',title:copy(ru,en),lead:copy(a,b),ids}));

type Text = ReturnType<typeof copy>;
type Row = { layout?: 'row'|'highlight'|'faq'; hidden?: boolean; title: Text; lead?: Text; path?: string };
export type Page = { seo?:{title:Text;description:Text}; prices?: PriceBook; title: Text; lead: Text; rows: Row[]; group: Text };
const related = (ids: string[]) => ids.map(id => directions.find(d=>d.id===id)!);
export const catalog: Record<string, Page> = {};
const solutions = copy('Отрасли и задачи','Industries and challenges');
const capabilities = copy('Услуги','Services');
const about = copy('О студии','About the studio');
const team = roles.map(r=>({title:r.detail,lead:copy(r.title.ru+' · '+r.expertise.ru,r.title.en+' · '+r.expertise.en),path:r.href}));
catalog['studio/'] = { title:about,lead:studio.tagline,group:copy('QUSAD.prod Studio · 2026','QUSAD.prod Studio · 2026'),rows:[
  {title:copy('Форматы работы','Engagement models'),lead:copy('Под ключ, по фиксированной смете, с почасовой оплатой или ежемесячным сопровождением.','End-to-end delivery, fixed price, hourly billing or monthly support.'),path:'studio/process/'},
  {title:studioLinks[2][1],lead:copy(processSteps.map(s=>s[0].ru).join(' → '),processSteps.map(s=>s[0].en).join(' → ')),path:'studio/process/'},
  {title:studioLinks[3][1],lead:copy('Полный стек студии: веб, мобильная и игровая разработка, backend, данные, AI, QA, DevOps и продуктовый дизайн.','The studio stack covers web, mobile and game development, backend, data, AI, QA, DevOps and product design.'),path:'studio/technologies/'},
  ...team,
  {title:copy('Кейсы','Case studies'),lead:copy('Задачи клиентов и решения команды.','Client challenges and our solutions.'),path:'projects/'},
  {title:copy('Открытые продукты','Open source products'),lead:copy('Наши инструменты для разработчиков и пользователей macOS.','Our tools for developers and macOS users.'),path:'products/'},
]};
catalog['team/'] = {title:copy('Команда','Team'),group:about,lead:copy('Работаем удалённо с заказчиками по всему миру. Состав команды согласуем до старта проекта.','We work remotely with clients worldwide and agree on the team before kickoff.'),rows:team};
catalog['studio/process/'] = {title:studioLinks[2][1],group:about,lead:copy('На каждом этапе согласуем результат и следующий шаг.','At every stage we review the outcome and agree on what comes next.'),rows:processSteps.map(([title,lead])=>({title,lead}))};
catalog['studio/technologies/'] = {title:studioLinks[3][1],group:about,lead:copy('Учитываем устройства пользователей, требования к данным и возможности вашей команды поддерживать код.','We factor in user devices, data requirements and the skills of the team maintaining the code.'),rows:technologies};
catalog['products/'] = {title:copy('Продукты','Products'),group:copy('Open Source','Open Source'),lead:copy('Инструменты с открытым кодом для разработчиков и пользователей macOS.','Open source tools for developers and macOS users.'),rows:publicProducts.map(p=>({title:p.title,lead:p.description,path:productPath(p.id)}))};
Object.assign(catalog, productPages);
catalog['industries/'] = {title:solutions,group:capabilities,lead:copy('Выберите контекст проекта, чтобы увидеть примеры задач и подходящие услуги.','Choose your context to explore example workflows and relevant services.'),rows:industries};
function example(id?:string):Row[] {
  const match=studioCases.find(({project})=>project.id===id);
  if (!match) return [];
  const {project}=match;
  return [{ title:copy('Кейс · '+splitTitle(project.title.ru).name,'Case study · '+splitTitle(project.title.en).name),
    lead:project.description,path:'projects/'+id+'/' }];
}
for(const item of industries) {
  const scenario=scenarios[item.id];
  catalog[item.path]={title:item.title,lead:item.lead,group:solutions,rows:[
    {title:copy('Пример сценария','Example workflow'),lead:scenario.flow},
    {title:copy('Что важно учесть','Key considerations'),lead:scenario.limit},
    ...example(scenario.example),
    ...related(item.ids),
  ]};
}
const services = [...directions,telegramService];
for (const item of services) {
  if (['web','systems','api'].includes(item.id)) continue;
  const offer=offers[item.id];
  const rows: Row[] = [
    {title:copy('Как решаем задачу','Our approach'),lead:item.tasks},
    {title:copy('Что вы получите','What you get'),lead:offer.outcome},
    ...example(offer.example),
  ];
  if(item.id==='mobile') for(const [id,title] of [['flutter','Flutter'],['ios','iOS · Swift'],['android','Android · Kotlin']]) rows.push({title:copy(title,title),path:'services/'+id+'/'});
  rows.push({title:copy('Этапы работы','Delivery process'),lead:copy('От постановки задачи до сопровождения','From discovery through support'),path:'studio/process/'});
  rows.push({title:copy('От чего зависит стоимость','What affects the price'),lead:offer.cost},
    {title:offer.question,lead:offer.answer,layout:'faq'}, ...related([offer.related]));
  catalog[item.path]={title:item.title,lead:item.lead,group:capabilities,rows};
}
export const studioPaths = Object.keys(catalog).map(key=>'/'+key);
export function studioPage(html:string, path:string, lang:Locale, escape:(v:string)=>string, override?: Page, excluded = new Set<string|undefined>()) {
  const current=override ?? catalog[path.slice(1)];
  const {title, lead, rows, group,prices}=current;
  const seo=pageMeta(current,lang);
  const label=escape(title[lang]), description=escape(lead[lang]);
  const landing=publicProducts.find(item=>path==='/'+productPath(item.id));
  const parent=landing?'products/':group.ru===solutions.ru?'industries/':group.ru===capabilities.ru?'services/':group.ru===about.ru?'studio/':'';
  const base='/'+lang+'/';
  const commercial=path.startsWith('/services/') || path.startsWith('/industries/') && path!=='/industries/';
  const ru=lang==='ru';
  const discuss=ru?'Обсудить проект':'Start a project';
  const query=commercial?'?'+(path.startsWith('/industries/')?'industry':'service')+'='+path.split('/')[2]:'';
  const forms=`<a class="btn btn--primary" href="${base}brief/${query}">${ru?'Составить бриф':'Prepare a brief'} →</a> <a class="btn btn--secondary" href="${base}contact/${query}">${ru?'Короткая форма':'Short form'}</a>`;
  const price=path.startsWith('/services/') ? `<section class="offer-price">
    <div><h2>${ru?'Стоимость':'Pricing'}</h2><label>${ru?'Валюта':'Currency'}
      <select data-currency>${currencies.map(code=>`<option${code===(ru?'RUB':'USD')?' selected':''}>${code}</option>`).join('')}</select>
    </label></div>
    <div aria-live="polite">${currencies.map(code=>{
      const option=prices?.[code];
      return `<div data-amount="${code}"${code===(ru?'RUB':'USD')?'':' hidden'}><strong>${escape(priceText(code,lang,prices))}</strong>
        <p>${option?.approved?escape(option.scope[lang]):ru?'Уточним объём работ, сроки и интеграции перед расчётом.':'We review scope, deadlines and integrations before quoting.'}</p></div>`;
    }).join('')}</div>
  </section>` : '';
  const cta=commercial ? `<section class="offer-brief" id="brief">
    <h2>${discuss}</h2><div>
      <div class="studio-links">${forms}
        <a href="mailto:${studio.email}?subject=${encodeURIComponent(title[lang]+' — '+studio.name)}">${studio.email}</a>
        <a href="https://t.me/${studio.telegram.slice(1)}">Telegram ↗</a>
      </div>
    </div>
  </section>` : '';
  const shots=landing ? reelMedia[landing.id] ?? [] : [];
  const breadcrumb=`<nav class="services-breadcrumb"><a href="${base}">${ru?'Главная':'Home'}</a> / <a href="${base+parent}">${escape(group[lang])}</a></nav>`;
  const intro=landing ? `<div class="package-hero">
    <div><h1>${label}</h1><p>${description}</p>
      <div class="studio-links">${landing.links?.map((link,i)=>`<a class="btn btn--${i?'secondary':'primary'}" href="${escape(link.url)}" rel="noreferrer" target="_blank">${escape(typeof link.label==='string'?link.label:link.label[lang])} ↗</a>`).join('')}</div>
    </div>
    ${shots.length ? `<div class="package-shots">${shots.slice(0,2).map(shot=>`<img width="${shot.width}" height="${shot.height}" alt="${escape(shot.alt[lang])}" src="${escape(shot.src)}">`).join('')}</div>`
      : `<div class="package-icon"><img width="220" height="220" alt="" src="${escape(landing.icon!)}"></div>`}
  </div>` : `<div class="services-intro"><h1>${label}</h1><p>${description}</p>
      ${commercial?`<div class="services-actions"><a class="btn btn--primary" href="#brief">${discuss} ↓</a></div>`:''}</div>`;
  const content=`<main id="main" class="container services-main" tabindex="-1">
    ${landing ? `<div class="product-navigation">${breadcrumb}${productNavigation(landing.id,lang,'product')}</div>` : breadcrumb}
    ${intro}
    <div class="studio-directions">${rows.filter(row=>!row.hidden && !excluded.has(row.path)).map((row,i)=>{
      if(row.layout==='faq' && !row.path) return `<details class="offer-faq"><summary>${escape(row.title[lang])}</summary><p>${escape(row.lead?.[lang]??'')}</p></details>`;
      const href=path==='/products/' && row.path ? productListingPath(row.path) : row.path;
      const tag=row.path?'a':'div';
      return `<${tag} class="studio-row${row.layout==='highlight'?' studio-row--highlight':''}"${row.path?' href="'+base+href+'"':''}><small>${String(i+1).padStart(2,'0')}</small><span>${escape(row.title[lang])}</span><p>${escape(row.lead?.[lang]??'')}</p>${row.path?'<span aria-hidden="true">↗</span>':''}</${tag}>`;
    }).join('')}</div>
    ${price}
    ${cta || `<div class="studio-links">${forms}<a href="${base}#contact">${discuss}</a></div>`}
  </main>`;
  const url='https://qusad-prod.com/'+lang+path;
  const data = path.startsWith('/services/') ? {
    '@context':'https://schema.org','@type':'Service',name:title[lang],description:lead[lang],url,
    provider:{'@type':'Organization',name:studio.name,url:'https://qusad-prod.com/'+lang+'/'},
  } : null;
  const meta=data ? '<script type="application/ld+json">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>' : '';
  return html.replace(/STUDIO_TITLE|STUDIO_LEAD/g,key=>escape(key==='STUDIO_TITLE'?seo.title:seo.description))
    .replace('</head>',()=>meta+'</head>')
    .replace('<main></main>',()=>content);
}
