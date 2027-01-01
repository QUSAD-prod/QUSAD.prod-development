import { breadcrumbs, structuredData, studioSchema } from './seo.ts';
import { projectPeriod } from '../src/utils/projectYears.ts';
import { teamListing, teamTemplate, type TeamProfile } from './team.ts';
import type { CaseDetails } from './caseSettings.ts';
import { productPages } from './productPages.ts';
import { productListingPath, productNavigation } from './productNavigation.ts';
import { pageMeta } from '../src/domain/pageMeta.ts';
import { priceSection } from './priceSection.ts';
import { startingPrices } from './startingPrices.ts';
import { type PriceBook } from '../src/domain/pricing.ts';
import { offers, scenarios } from './offers.ts';
import { studioCases } from '../src/data/derived.ts';
import { splitTitle } from '../src/utils/format.ts';
import { copy, directions, processSteps, roles, studio, studioLinks, telegramService, technologies } from '../src/domain/studio.ts';
import { caseShots, productEntries, visibleCases } from './caseSettings.ts';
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
export type Row = { work?: CaseDetails; profile?: TeamProfile; person?: string; description?: Text; layout?: 'row'|'highlight'|'faq'; hidden?: boolean; title: Text; lead?: Text; path?: string };
export type Page = { seo?:{title:Text;description:Text}; prices?: PriceBook; title: Text; lead: Text; rows: Row[]; group: Text };
const related = (ids: string[]) => ids.map(id => directions.find(d=>d.id===id)!);
export const catalog: Record<string, Page> = {};
const solutions = copy('Отрасли и задачи','Industries and challenges');
const capabilities = copy('Услуги','Services');
const about = copy('О студии','About the studio');
catalog['studio/'] = { title:about,lead:studio.tagline,
  seo: {
    title:copy('QUSAD.prod — студия разработки Дмитрия Островского','About QUSAD.prod Studio and founder Dmitry Ostrovsky'),
    description:copy('Команда QUSAD.prod Studio, опыт основателя Дмитрия Островского и этапы разработки. Проекты основателя — Grand Mobile, Monetrix и Reserve VPN.',
      'Meet the QUSAD.prod Studio team and founder Dmitry Ostrovsky. Explore our process and his work on Grand Mobile, Monetrix and Reserve VPN.'),
  },
  group:copy('QUSAD.prod Studio · 2026','QUSAD.prod Studio · 2026'),rows:[
  {title:copy('Форматы работы','Engagement models'),lead:copy('Под ключ, по фиксированной смете, с почасовой оплатой или ежемесячным сопровождением.','End-to-end delivery, fixed price, hourly billing or monthly support.'),path:'studio/process/'},
  {title:studioLinks[2][1],lead:copy(processSteps.map(s=>s[0].ru).join(' → '),processSteps.map(s=>s[0].en).join(' → ')),path:'studio/process/'},
  {title:studioLinks[3][1],lead:copy('Полный стек студии: веб, мобильная и игровая разработка, backend, данные, AI, QA, DevOps и продуктовый дизайн.','The studio stack covers web, mobile and game development, backend, data, AI, QA, DevOps and product design.'),path:'studio/technologies/'},
  ...teamTemplate.rows,
  {title:copy('Кейсы','Case studies'),lead:copy('Задачи клиентов и решения команды.','Client challenges and our solutions.'),path:'projects/'},
  {title:copy('Продукты студии','Our products'),lead:copy('Инструменты, которые мы выпускаем и поддерживаем для разработчиков и пользователей macOS.','Tools we release and maintain for developers and macOS users.'),path:'products/'},
]};
catalog['team/'] = teamTemplate;
catalog['studio/process/'] = {title:studioLinks[2][1],group:about,lead:copy('На каждом этапе согласуем результат и следующий шаг.','At every stage we review the outcome and agree on what comes next.'),rows:processSteps.map(([title,lead])=>({title,lead}))};
catalog['studio/technologies/'] = {title:studioLinks[3][1],group:about,lead:copy('Учитываем устройства пользователей, требования к данным и возможности вашей команды поддерживать код.','We factor in user devices, data requirements and the skills of the team maintaining the code.'),rows:technologies};
catalog['products/'] = {title:copy('Продукты','Products'),group:copy('Продукты студии','Studio products'),lead:copy('Приложения и инструменты, которые мы создаём и поддерживаем.','Apps and tools we build and maintain.'),rows:publicProducts.map(p=>({title:p.title,lead:p.description,path:productPath(p.id)}))};
Object.assign(catalog, productPages);
catalog['industries/'] = {title:solutions,group:capabilities,lead:copy('Выберите контекст проекта, чтобы увидеть примеры задач и подходящие услуги.','Choose your context to explore example workflows and relevant services.'),rows:industries};
catalog['studio/process/'].seo = searchMeta(
  copy('Этапы разработки сайта и приложения от идеи до запуска', 'How we plan, build and launch websites and apps'),
  copy('Как QUSAD.prod согласует объём работ и бюджет, проверяет прототип, показывает промежуточные версии и поддерживает продукт после запуска.',
    'See how QUSAD.prod scopes a project, agrees on a budget, tests a prototype, demos releases and supports your product after launch.'));
catalog['studio/technologies/'].seo = searchMeta(
  copy('Технологии веб- и мобильной разработки', 'Our web and mobile development stack'),
  copy('Какие технологии мы используем для сайтов, мобильных приложений, API и работы с данными. Как выбираем стек под задачи проекта и команды.',
    'Explore the tools we use for websites, mobile apps, APIs and data systems, and how we choose a stack your team can maintain.'));
catalog['products/'].seo = searchMeta(
  copy('Приложения и инструменты для разработчиков', 'Apps and developer tools'),
  copy('Собственные продукты QUSAD.prod для пользователей и разработчиков. Что умеет каждый инструмент, как он устроен и с чего начать.',
    'Explore apps and developer tools from QUSAD.prod. Learn what each product does, how it works and how to get started.'));
catalog['industries/'].seo = searchMeta(
  copy('Разработка ПО для бизнеса по отраслям', 'Software development by industry'),
  copy('Примеры задач для интернет-магазинов, финтеха, логистики, медицины и других отраслей. Выберите отрасль и посмотрите подходящие услуги разработки.',
    'Explore software projects in e-commerce, fintech, logistics, healthcare and other industries. Find example workflows and relevant development services.'));

function example(id?:string):Row[] {
  const match=studioCases.find(({project})=>project.id===id);
  if (!match) return [];
  const {project}=match;
  return [{ title:copy('Кейс · '+splitTitle(project.title.ru).name,'Case study · '+splitTitle(project.title.en).name),
    lead:project.description,path:'projects/'+id+'/' }];
}
const industryTitles: Record<string, Text> = {
  fintech: copy('Разработка финтех-приложений и платёжных сервисов','Fintech app and payment software development'),
  education: copy('Разработка приложений для образования','Education app development'),
  ecommerce: copy('Разработка интернет-магазинов и интеграций','E-commerce development and integrations'),
  logistics: copy('Разработка ПО для логистики и доставки','Logistics and delivery software development'),
  'real-estate': copy('Разработка сайтов и приложений для недвижимости','Real estate web and app development'),
  entertainment: copy('Разработка игровых интерфейсов и сервисов','Game UI and gaming services development'),
  healthcare: copy('Разработка приложений и систем записи для клиник','Clinic apps and appointment scheduling software'),
  manufacturing: copy('Разработка ПО для контроля производства','Production monitoring software development'),
  startups: copy('Прототипирование и разработка MVP для стартапов','Prototyping and MVP development for startups'),
};
const serviceTitles: Record<string, Text> = {
  mobile: copy('Разработка приложений для iOS и Android на заказ','Custom iOS and Android app development'),
  ai: copy('Разработка ИИ-агентов и внедрение ИИ в бизнес','AI agent development and business integration'),
  data: copy('Разработка хранилищ данных и систем аналитики','Data warehouse development and analytics'),
  design: copy('UX/UI-дизайн сайтов и мобильных приложений','Web and mobile app UX/UI design'),
  devops: copy('Услуги DevOps, настройка CI/CD и мониторинга','DevOps services, CI/CD and monitoring'),
  mvp: copy('Разработка MVP для проверки спроса','MVP development and product validation'),
  support: copy('Техническая поддержка и доработка приложений','Application maintenance and support'),
  telegram: copy('Разработка Telegram-ботов и Mini Apps','Telegram bot and Mini App development'),
};
function searchMeta(title:Text, description:Text) {
  return {title:copy(title.ru+' | QUSAD.prod',title.en+' | QUSAD.prod'),description};
}
for(const item of industries) {
  const scenario=scenarios[item.id];
  catalog[item.path]={title:item.title,lead:item.lead,group:solutions,
    seo:searchMeta(industryTitles[item.id] ?? item.title,item.lead),rows:[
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
  catalog[item.path]={prices:startingPrices[item.id],title:item.title,lead:item.lead,group:capabilities,
    seo:searchMeta(serviceTitles[item.id] ?? item.title,item.tasks),rows};
}
export const studioPaths = Object.keys(catalog).map(key=>'/'+key);
function productDetail(entry: ReturnType<typeof productEntries>[number], placement?:Page):Page {
  const {project} = entry;
  const work = placement?.rows.find(row=>row.path==='projects/'+project.id+'/')?.work;
  const rows:Row[]=[];
  if(project.detailedDescription) rows.push({title:copy('О продукте','Overview'),lead:project.detailedDescription});
  if(project.problemSolved) rows.push({title:copy('Какую задачу решает','What it solves'),lead:project.problemSolved});
  if(project.technicalChallenges) rows.push({title:copy('Как устроен','How it works'),lead:project.technicalChallenges});
  if(project.technologies?.length) {
    const text=project.technologies.join(' · ');
    rows.push({title:copy('Технологии','Technologies'),lead:copy(text,text)});
  }
  return {group:catalog['products/'].title,title:work?.productTitle??project.title,lead:work?.productLead??project.description,rows};
}

function productListing(current:Page, placement?:Page):Page {
  if(!placement)return current;
  const rows=[...current.rows];
  for(const {project} of productEntries(placement)) {
    const path = productPath(project.id);
    const index = rows.findIndex(row=>row.path && productListingPath(row.path)===path);
    const original = catalog['products/'].rows.find(row=>row.path===path);
    if (index<0) {
      if (!original) rows.push({path,title:project.title,lead:project.description});
      continue;
    }
    const row=rows[index];
    // Keep deliberate overrides in earlier, separately edited product lists.
    rows[index]={...row,
      title:original && row.title.ru===original.title.ru && row.title.en===original.title.en ? project.title : row.title,
      lead:original && row.lead?.ru===original.lead?.ru && row.lead?.en===original.lead?.en ? project.description : row.lead};
  }
  return {...current,rows};
}

export function studioPage(html:string, path:string, lang:Locale, escape:(v:string)=>string, override?: Page, excluded = new Set<string|undefined>(), placement?:Page, members?:Page) {
  const product=path.startsWith('/products/') ? productEntries(placement).find(({project})=>path==='/'+productPath(project.id)) : undefined;
  const landing=product?.project;
  let current=override ?? catalog[path.slice(1)];
  if (!current && product) current=productDetail(product,placement);
  if (!current) throw Error('Unknown page');
  if (path==='/products/') current=productListing(current,placement);
  if (path==='/team/' || path==='/studio/') current=teamListing(path,current,members);
  const {title, lead, rows, group,prices}=current;
  const seo=pageMeta(current,lang);
  const label=escape(title[lang]), description=escape(lead[lang]);
  const parent=landing?'products/':group.ru===solutions.ru?'industries/':group.ru===capabilities.ru?'services/':group.ru===about.ru?'studio/':'';
  const base='/'+lang+'/';
  const commercial=path.startsWith('/services/') || path.startsWith('/industries/') && path!=='/industries/';
  const ru=lang==='ru';
  const discuss=ru?'Обсудить проект':'Start a project';
  const query=commercial?'?'+(path.startsWith('/industries/')?'industry':'service')+'='+path.split('/')[2]:'';
  const forms=`<a class="btn btn--primary" href="${base}brief/${query}">${ru?'Составить бриф':'Prepare a brief'} →</a> <a class="btn btn--secondary" href="${base}contact/${query}">${ru?'Короткая форма':'Short form'}</a>`;
  const price=path.startsWith('/services/') ? priceSection(lang,escape,prices) : '';
  const cta=commercial ? `<section class="offer-brief" id="brief">
    <h2>${discuss}</h2><div>
      <div class="studio-links">${forms}
        <a href="mailto:${studio.email}?subject=${encodeURIComponent(title[lang]+' — '+studio.name)}">${studio.email}</a>
        <a href="https://t.me/${studio.telegram.slice(1)}">Telegram ↗</a>
      </div>
    </div>
  </section>` : '';
  const shots=landing ? caseShots(landing.id,placement) : [];
  const crumb=path==='/studio/' ? `<span aria-current="page">${label}</span>` : `<a href="${base+parent}">${escape(group[lang])}</a>`;
  const breadcrumb=`<nav class="services-breadcrumb"><a href="${base}">${ru?'Главная':'Home'}</a> / ${crumb}</nav>`;
  const showcase=path==='/studio/' ? founderShowcase(lang,escape,excluded,placement) : undefined;
  const intro=path==='/studio/' ? `<div class="about-studio">
    <div><h1>${label}</h1><p>${description}</p>
      <div class="studio-links">
        <a class="btn btn--primary" href="${base}contact/">${discuss} ↗</a>
        <a href="#team">${ru?'Наша команда':'Meet the team'} ↓</a>
      </div>
    </div>
    <div class="about-studio__art" aria-hidden="true">
      ${showcase?.art}
    </div>
  </div>
  ${showcase?.experience}` : landing ? `<div class="package-hero">
    <div><h1>${label}</h1><p>${description}</p>
      <div class="studio-links">${(landing.links??[]).map((link,i)=>`<a class="btn btn--${i?'secondary':'primary'}" href="${escape(link.url)}" rel="noreferrer" target="_blank">${escape(typeof link.label==='string'?link.label:link.label[lang])} ↗</a>`).join('')}</div>
    </div>
    ${shots.length ? `<div class="package-shots">${shots.slice(0,2).map(shot=>`<img width="${shot.width}" height="${shot.height}" alt="${escape(shot.alt[lang])}" src="${escape(shot.src)}">`).join('')}</div>`
      : `<div class="package-icon"><img width="220" height="220" alt="" src="${escape(landing.icon??'/project-icons/default.webp')}"></div>`}
  </div>` : `<div class="services-intro"><h1>${label}</h1><p>${description}</p>
      ${commercial?`<div class="services-actions"><a class="btn btn--primary" href="#brief">${discuss} ↓</a>${price?`<a class="btn btn--secondary" href="#pricing">${ru?'Стоимость':'Pricing'}</a>`:''}</div>`:''}</div>`;
  const visible = rows.filter(row=>!row.hidden && !excluded.has(row.path));
  let ordinal=0;
  const directory = path === '/studio/' ? studioDirectory(visible, lang, escape) :
    `<div class="studio-directions">${visible.map(row=>{
      if(row.layout==='faq' && !row.path) return `<details class="offer-faq"><summary>${escape(row.title[lang])}</summary><p>${escape(row.lead?.[lang]??'')}</p></details>`;
      const href=path==='/products/' && row.path ? productListingPath(row.path) : row.path;
      const tag=row.path?'a':'div';
      return `<${tag} class="studio-row${row.layout==='highlight'?' studio-row--highlight':''}"${row.path?' href="'+base+href+'"':''}><small>${String(++ordinal).padStart(2,'0')}</small><span>${escape(row.title[lang])}</span><p>${escape(row.lead?.[lang]??'')}</p>${row.path?'<span aria-hidden="true">↗</span>':''}</${tag}>`;
    }).join('')}</div>`;
  const content=`<main id="main" class="container services-main" tabindex="-1">
    ${landing ? `<div class="product-navigation">${breadcrumb}${productNavigation(landing.id,lang,'product')}</div>` : breadcrumb}
    ${intro}
    ${directory}
    ${price}
    ${path==='/studio/' ? `<section class="offer-brief">
      <h2>${ru?'С чего начнём?':'Where do we start?'}</h2>
      <div><p>${ru?'Расскажите, кто будет пользоваться продуктом и какую задачу он должен решить. Если уже есть макеты или рабочая версия, пришлите ссылку.':'Tell us who will use your product and what they need to do. If you have designs or a working version, send us a link.'}</p>
      <div class="studio-links">${forms}</div></div></section>` : cta || `<div class="studio-links">${forms}<a href="${base}#contact">${discuss}</a></div>`}
  </main>`;
  const url='https://qusad-prod.com/'+lang+path;
  const data = path.startsWith('/services/') ? {
    '@context':'https://schema.org','@type':'Service',name:title[lang],description:lead[lang],url,
    provider:{'@type':'Organization','@id':'https://qusad-prod.com/#studio',name:studio.name,url:'https://qusad-prod.com/'+lang+'/'},
  } : null;
  const trail: [string,string][] = parent && '/'+parent!==path ? [[group[lang],parent]] : [];
  const organization = path==='/studio/' ? studioSchema(lang,members?.rows.find(row=>row.person==='founder')?.title) : '';
  const meta = organization + (data ? structuredData(data) : '') + breadcrumbs(lang,[...trail,[title[lang],path.slice(1)]]);
  const cover = shots[0]?.src ?? product?.project.icon;
  return html.replace(/STUDIO_TITLE|STUDIO_LEAD/g,key=>escape(key==='STUDIO_TITLE'?seo.title:seo.description))
    .replace(/<meta property="og:image"[^>]*>/, original => cover
      ? '<meta property="og:image" content="https://qusad-prod.com'+escape(cover)+'">' : original)
    .replace('</head>',()=>meta+'</head>')
    .replace('<main></main>',()=>content);
}


function founderShowcase(lang:Locale, escape:(v:string)=>string, excluded:Set<string|undefined>, placement?:Page) {
  const cases=visibleCases(placement);
  const projects=[
    ['grand-mobile-game',copy('Работа в команде над переносом игрового движка на Flutter и интеграцией с нативным кодом.','Worked on a team porting the game engine to Flutter and integrating it with native code.')],
    ['monetrix',copy('Архитектура финансового приложения и сводный экран с автоматическим обновлением данных банков и брокеров.','Designed the app architecture and a dashboard that refreshes data from banks and brokers.')],
    ['reserve-vpn',copy('Интеграция сетевого ядра Xray, авторизация и подписки в кроссплатформенном VPN-клиенте.','Integrated the Xray networking core, authentication and subscriptions in a cross-platform VPN client.')],
  ] as const;
  const images:string[]=[];
  const links:string[]=[];
  for(const [id,summary] of projects) {
    const path='projects/'+id+'/';
    const entry=cases.find(item=>item.project.id===id);
    if(!entry || excluded.has(path)) continue;
    const {project,role}=entry;
    const shot=caseShots(id,placement)[0];
    if(shot) images.push(`<img ${shot.width>shot.height?'data-wide ':''}src="${escape(shot.src)}" width="${shot.width}" height="${shot.height}" alt="">`);
    const title=splitTitle(project.title[lang]).name;
    links.push(`<li><a href="/${lang}/${path}">
      <img src="${escape(project.icon || '/project-icons/default.webp')}" width="54" height="54" alt="" loading="lazy">
      <h3>${escape(title)} <span aria-hidden="true">↗</span></h3>
      <small>${escape([role?.[lang],projectPeriod(project)].filter(Boolean).join(' · '))}</small>
      <p>${escape(summary[lang])}</p>
    </a></li>`);
  }
  const founderLink = `<a href="/${lang}/${studio.founder}">${escape(roles[0].detail[lang])}</a>`;
  const story=copy('разрабатывает сайты и приложения с 2021 года. В 2026 году он основал QUSAD.prod Studio. Сегодня мы работаем удалённо с заказчиками из разных стран.',
    'has built websites and apps since 2021. He founded QUSAD.prod Studio in 2026. Today we work remotely with clients around the world.');
  return {art:images.join(''),experience:`<section class="studio-experience">
    <h2>${lang==='ru'?'Опыт основателя':'Founder’s experience'}</h2>
    <p>${founderLink} ${story[lang]}</p>${links.length?`<ul>${links.join('')}</ul>`:''}
  </section>`};
}

function studioDirectory(rows: Row[], lang: Locale, escape: (value: string) => string) {
  const groups = [
    { title: copy('Наш подход', 'Our approach'), items: [] as string[] },
    { title: copy('Наша команда', 'Our team'), items: [] as string[] },
    { title: copy('Наши работы', 'Our work'), items: [] as string[] },
  ];
  for (const row of rows) {
    const person = row.person || row.path?.startsWith('team/') ||
      roles.find(role => role.detail.ru === row.title.ru || role.detail.en === row.title.en);
    const work = row.path === 'projects/' || row.path === 'products/';
    const group = groups[person ? 1 : work ? 2 : 0];
    if (row.layout==='faq' && !row.path && !person) {
      group.items.push(`<details class="offer-faq"><summary>${escape(row.title[lang])}</summary><p>${escape(row.lead?.[lang]??'')}</p></details>`);
      continue;
    }
    const tag = row.path ? 'a' : 'article';
    const avatar=row.profile?.avatar ?? (row.path===studio.founder?'/avatar.webp':undefined);
    const portrait = avatar ? '<img src="'+escape(avatar)+'" width="72" height="72" alt="">' :
      person ? `<span aria-hidden="true">${escape(row.title[lang].split(' ').map(word=>word[0]).join(''))}</span>` : '';
    group.items.push(`<${tag}${row.layout==='highlight'?' class="studio-row--highlight"':''}${row.path ? ' href="/'+lang+'/'+escape(row.path)+'"' : ''}>
      ${portrait}<h3>${escape(row.title[lang])}${row.path ? ' <i aria-hidden="true">↗</i>' : ''}</h3>
      <p>${escape(row.lead?.[lang] ?? '')}</p></${tag}>`);
  }
  const handover=[
    [copy('Как проверить нас до большого контракта?', 'How can we evaluate the team first?'),
      copy('Предложите одну задачу из вашего продукта. Например, восстановление доступа к аккаунту. Согласуем небольшой оплачиваемый этап, критерии приёмки и срок. На демонстрации вы сможете пройти сценарий сами, а ваш техлид — посмотреть изменения в коде.',
        'Pick one task from your product, such as account recovery. We’ll agree on a small paid engagement, acceptance criteria and a deadline. At the demo you can try the flow yourself and your tech lead can review the code changes.')],
    [copy('Можно подключить одного специалиста?', 'Can one engineer join our team?'),
      copy('Да. Пришлите стек, ближайшую задачу и часы, когда важно быть на связи. Согласуем загрузку и ответственного за ревью. Можем работать в вашем репозитории и трекере, чтобы история решений оставалась у вас.',
        'Yes. Send us your stack, the first task and the hours you need us online. We’ll agree on availability and who reviews the work. We can use your repository and issue tracker so you retain the decision history.')],
    [copy('Что может сорвать сроки?', 'What could delay delivery?'),
      copy('До оценки проверяем самые рискованные зависимости. Если релиз зависит от платёжного провайдера, сначала выясняем, есть ли тестовый доступ и кто согласует подключение. Если условия меняются, показываем, как это повлияет на сроки и бюджет, и вместе решаем, что оставить в релизе.',
        'We check risky dependencies before estimating. If launch depends on a payment provider, we first check sandbox access and who approves activation. If conditions change, we explain the schedule and budget impact so you can decide what stays in scope.')],
    [copy('Сможет ли наша команда продолжить разработку?', 'Can our developers take over?'),
      copy('При передаче проекта отдаём исходный код, инструкции по сборке и развёртыванию, перечень интеграций и список известных ограничений. Предлагаем провести контрольный запуск вместе с вашим инженером, пока мы рядом и можем ответить на вопросы.',
        'At handover you receive the source code, build and deployment instructions, an integration inventory and known limitations. We suggest a joint test deployment led by your engineer while we’re on hand to answer questions.')],
    [copy('Как устроена поддержка после запуска?', 'What happens after launch?'),
      copy('Отдельно согласуем, кто следит за ошибками, куда сообщать о сбоях и в какие часы нужна реакция. Для критичных сценариев заранее определим, когда откатываем выпуск, а когда достаточно исправления.',
        'We agree on who monitors errors, where to report incidents and when coverage is needed. For critical flows we define when to roll back a release and when a patch is enough.')],
  ];
  const chapter=(index:number,id:string)=>{
    const group=groups[index];
    if(!group.items.length && id!=='team') return '';
    return `<section id="${id}" class="studio-chapter"><h2>${group.title[lang]}</h2><div>${group.items.join('')}</div></section>`;
  };
  return chapter(1,'team')+chapter(0,'approach')+
    `<section class="studio-origin"><h2>${lang==='ru'?'Как начать работу':'Working together'}</h2>
      <div>${handover.map(([title,text],i)=>`<details class="offer-faq"${i===0?' open':''}><summary>${title[lang]}</summary><p>${text[lang]}</p></details>`).join('')}</div>
    </section>`+chapter(2,'work');
}
