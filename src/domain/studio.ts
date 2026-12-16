export const studio = {
  name: 'QUSAD.prod Studio', founded: 2026,
  email: 'qusad.prod@gmail.com', telegram: '@prodbyqusad',
  founder: 'team/dmitry-ostrovsky/',
  tagline: {
    ru: 'Создаём сайты, мобильные приложения и бизнес-системы. Подключаем ИИ, настраиваем инфраструктуру и поддерживаем продукты после запуска.',
    en: 'We build websites, mobile apps and business systems. We integrate AI, manage infrastructure and support products after launch.',
  },
};

export const copy = (ru: string, en: string) => ({ ru, en });
export const roles = [
  { title: copy('Основатель', 'Founder'), detail: copy('Дмитрий Островский', 'Dmitry Ostrovsky'), href: studio.founder },
  { title: copy('Данные и алгоритмы', 'Data & algorithms'), detail: copy('ML, Data Science, Big Data и базы данных', 'ML, data science, big data and databases') },
  { title: copy('Инфраструктура', 'Infrastructure'), detail: copy('DevOps и разработка с ИИ', 'DevOps and AI-assisted development') },
];

export const processSteps = [
  [copy('Задача', 'Discovery'), copy('Разбираем сценарии пользователей, ограничения и критерии успеха.', 'We identify user needs, constraints and success criteria.')],
  [copy('План', 'Planning'), copy('Согласуем объём первой версии, бюджет, этапы и ответственных.', 'We agree on scope, milestones, budget and responsibilities.')],
  [copy('Прототип', 'Prototype'), copy('Проверяем основной сценарий на интерактивном макете.', 'We test the core flow with an interactive prototype.')],
  [copy('Разработка', 'Engineering'), copy('Показываем рабочие версии и проверяем их по согласованным критериям.', 'We demo working releases and check them against the acceptance criteria.')],
  [copy('Запуск', 'Launch'), copy('Настраиваем окружение, публикуем продукт и передаём документацию.', 'We configure the environment, ship the product and hand over documentation.')],
  [copy('Поддержка', 'Support'), copy('Следим за ошибками и планируем следующие изменения на основе обратной связи.', 'We monitor errors and plan improvements based on feedback.')],
];

function service(id: string, ru: string, en: string, summary: string, english: string, tasks: string, tasksEn: string) {
  return { id, title: copy(ru, en), lead: copy(summary, english), tasks: copy(tasks, tasksEn), path: 'services/' + id + '/' };
}
export const directions = [
  service('web','Веб-разработка','Web development','Сайты, магазины и личные кабинеты','Websites, stores and customer portals','Продумываем путь от поиска до заявки. Проектируем структуру страниц, подключаем редактор и проверяем формы на телефоне.','We map the journey from search to enquiry, plan page structure, connect a CMS and test forms on mobile.'),
  service('mobile','Мобильная разработка','Mobile development','Приложения для iOS и Android','Apps for iOS and Android','Выбираем между общей кодовой базой Flutter и нативными клиентами. Проверяем вход, офлайн-сценарии, уведомления и обновление приложения, готовим сборки для магазинов.','We compare a shared Flutter codebase with native clients. We test sign-in, offline use, notifications and upgrades, then prepare store builds.'),
  service('api','Backend и API','Backend & APIs','Серверная логика и интеграции','Server logic and integrations','Согласуем обмен данными между приложением, платёжной системой и CRM. Передаём документацию и примеры запросов.','We define how your app, payment system and CRM exchange data, then deliver API documentation and sample requests.'),
  service('ai','Искусственный интеллект','AI engineering','ИИ-агенты и машинное обучение','AI agents and machine learning','Для поиска по документам или разбора обращений собираем контрольные примеры. Сравниваем качество с текущим процессом, измеряем задержку и стоимость запроса, задаём правила передачи человеку.','For document search or ticket triage, we build a representative evaluation set. We compare quality with the current process, measure latency and cost per request, and define when to escalate to a person.'),
  service('data','Данные и аналитика','Data & analytics','Хранилища и отчётность','Data platforms and reporting','Сверяем источники и определения метрик. Проектируем модель хранения и загрузку данных, добавляем проверки дубликатов, пропусков и своевременности обновлений. Передаём схему и описание показателей.','We reconcile data sources and metric definitions, design storage and ingestion, and add checks for duplicates, missing records and freshness. Deliverables include a schema and metric definitions.'),
  service('design','Дизайн интерфейсов','Product design','Исследования, прототипы и дизайн-системы','Research, prototypes and design systems','Разбираем путь пользователя до целевого действия. Собираем прототип и проверяем его на сценариях, включая ошибки и пустые состояния. Подготавливаем адаптивные макеты и библиотеку компонентов.','We map the journey to a key action, test a prototype including error and empty states, and hand over responsive screens and a component library.'),
  service('devops','Инфраструктура и DevOps','Infrastructure & DevOps','Автоматизация релизов и мониторинг','Delivery pipelines and monitoring','Проверяем путь от изменения кода до запуска. Разделяем тестовое и рабочее окружения, настраиваем сборку, метрики и оповещения. Репетируем откат и передаём инструкцию дежурной команде.','We review the release path from a code change to production. We separate staging and production, set up builds, metrics and alerts, rehearse rollback and hand over an operations guide.'),
  service('systems','Автоматизация бизнеса','Business automation','CRM, ERP и внутренние системы','CRM, ERP and internal tools','Разбираем процесс на примере одной заявки. Настраиваем роли сотрудников и переносим записи из таблиц в общую систему.','We trace a request from start to finish, define staff roles and migrate spreadsheet records to a shared system.'),
  service('mvp','Запуск MVP','MVP development','Проверка идеи и первая версия','Validate an idea and ship a first release','Определяем гипотезу и событие, по которому можно судить о спросе. Сокращаем первую версию до одного законченного сценария. После пилота разбираем обратную связь и выбираем, что развивать дальше.','We define the hypothesis and a signal of demand, reduce the first release to one complete workflow, and use feedback from a pilot to decide what to build next.'),
  service('support','Поддержка и развитие','Maintenance & support','Аудит, модернизация и сопровождение','Audits, upgrades and ongoing support','Начинаем с воспроизводимых ошибок и карты зависимостей. Согласуем приоритеты, регламент реакции и план обновлений. Для каждого изменения фиксируем проверку и путь возврата к рабочей версии.','We start with reproducible issues and a dependency map. We agree on priorities, response procedures and an upgrade plan. Each change includes verification and a rollback path.'),
];
export const telegramService = service('telegram','Telegram-боты и Mini Apps','Telegram bots and Mini Apps','Сервисы внутри мессенджера','Services inside Telegram','Выбираем диалог с ботом для простых обращений или Mini App для каталогов и форм. Согласуем роли, интеграцию с CRM, повторные запросы и передачу оператору.','We choose a bot for simple conversations or a Mini App for catalogues and forms. We specify roles, CRM integration, retries and handover to an operator.');
export const studioLinks = [
  ['studio/',copy('О студии','About us')],
  ['team/',copy('Команда','Team')],
  ['studio/process/',copy('Как работаем','Our process')],
  ['studio/technologies/',copy('Технологии','Technologies')],
] as const;

export const technologies = [
  ['Web','React, Vue и TypeScript для сайтов и интерфейсов с большим количеством данных.','React, Vue and TypeScript for websites and data-rich applications.','web'],
  ['Mobile','Flutter для общей кодовой базы, Swift и Kotlin для платформенных функций.','Flutter for shared code, Swift and Kotlin for platform features.','mobile'],
  ['Backend','Go, Python и PostgreSQL для API, фоновых задач и хранения данных.','Go, Python and PostgreSQL for APIs, background jobs and storage.','api'],
  ['DevOps','Docker и CI/CD для повторяемых сборок, проверок и выпуска обновлений.','Docker and CI/CD for reproducible builds, tests and releases.','devops'],
].map(([name,ru,en,id])=>({title:copy(name,name),lead:copy(ru,en),path:'services/'+id+'/'}));
