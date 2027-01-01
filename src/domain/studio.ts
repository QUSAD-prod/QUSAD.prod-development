export const studio = {
  name: 'QUSAD.prod Studio', founded: 2026,
  email: 'qusad.prod@gmail.com', telegram: '@QUSADprod',
  founder: 'team/dmitry-ostrovsky/',
  tagline: {
    ru: 'Создаём сайты, мобильные приложения и бизнес-системы. Подключаем ИИ, настраиваем инфраструктуру и поддерживаем продукты после запуска.',
    en: 'We build websites, mobile apps and business systems. We integrate AI, manage infrastructure and support products after launch.',
  },
};

export const copy = (ru: string, en: string) => ({ ru, en });
export const roles = [
  { title: copy('Основатель · Full-stack разработчик','Founder · Full-stack developer'), detail: copy('Дмитрий Островский','Dmitry Ostrovsky'), href: studio.founder, avatar:'/avatar.webp',
    expertise: copy('Запуск MVP, веб-сервисы, приложения на Flutter, игровые проекты и интеграции с API.','MVP launches, web services, Flutter apps, games and API integrations.') },
  { title: copy('Инженер по ML и бэкенду','ML & backend engineer'), detail: copy('Андрей Перепёлкин','Andrey Perepyolkin'), href:'team/andrey-perepyolkin/',
    expertise: copy('Поиск по каталогам, классификация обращений, обработка данных и серверная разработка на Python и C++.','Catalog search, ticket classification, data processing and backend development in Python and C++.') },
  { title: copy('Инженер по QA и DevOps','QA & DevOps engineer'), detail: copy('Артём Прокопович','Artyom Prokopovich'), href:'team/artyom-prokopovich/',
    expertise: copy('Тестирование веб-сервисов и API, проверка данных, подготовка релизов и игровые прототипы.','Web and API testing, data integrity checks, release preparation and game prototyping.') },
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
// Keep existing published menu labels when a destination changes.
export const studioMenuKey = (path:string) => 'menu.'+(path==='studio/#team'?'team/':path);
export const studioLinks = [
  ['studio/',copy('О студии','About us')],
  ['studio/#team',copy('Команда','Team')],
  ['studio/process/',copy('Как работаем','Our process')],
  ['studio/technologies/',copy('Технологии','Technologies')],
] as const;

export const technologies = [
  ['Веб и интерфейсы','React, Vue.js, TypeScript, JavaScript, Vite, Sass, WebGL, GLSL и GSAP. Подключаем API, делаем адаптивные интерфейсы, статические страницы и нативный HTML/CSS/JS там, где он уместнее фреймворка.','React, Vue.js, TypeScript, JavaScript, Vite, Sass, WebGL, GLSL and GSAP. We connect APIs, build responsive interfaces, static pages and native HTML/CSS/JS when a framework is not the right fit.','web', 'Web & interfaces'],
  ['Мобильная разработка','Flutter и Dart, React Native, Swift и Objective-C для iOS, Kotlin и Java для Android. Используем platform channels, нативные SDK, WebView, push-уведомления, подписки, авторизацию, VPN API и интеграции с камерой и оборудованием.','Flutter and Dart, React Native, Swift and Objective-C for iOS, and Kotlin and Java for Android. We use platform channels, native SDKs, WebView, push notifications, subscriptions, authentication, VPN APIs and camera or hardware integrations.','mobile', 'Mobile development'],
  ['Backend и API','Go, Python, C++ и Node.js для сервисов, API и фоновых задач. REST, GraphQL, WebSocket, OAuth, платёжные интеграции, очереди, webhooks и документация API. PostgreSQL, SQLite, Firebase и Redis для хранения и синхронизации.','Go, Python, C++ and Node.js for services, APIs and background jobs. REST, GraphQL, WebSocket, OAuth, payment integrations, queues, webhooks and API documentation. PostgreSQL, SQLite, Firebase and Redis for storage and synchronization.','api', 'Backend & APIs'],
  ['Данные и ML','Python, SQL, pandas, NumPy, scikit-learn и PyTorch для анализа данных, машинного обучения и прогнозирования. Проектируем схемы, ETL-процессы, валидацию, дедупликацию, метрики и отчётность.','Python, SQL, pandas, NumPy, scikit-learn and PyTorch for data analysis, machine learning and forecasting. We design schemas, ETL pipelines, validation, deduplication, metrics and reporting.','data', 'Data & ML'],
  ['AI-продукты','Интеграции с LLM и OpenAI API, embeddings, RAG по документам, tool calling, OCR, чат-интерфейсы и AI-агенты. Проверяем качество на контрольных примерах, задержку, стоимость и передачу сложных случаев человеку.','LLM and OpenAI API integrations, embeddings, document RAG, tool calling, OCR, chat interfaces and AI agents. We evaluate quality on representative examples, latency, cost and escalation to a human.','ai', 'AI products'],
  ['QA и тестирование','Функциональное, интеграционное, регрессионное и исследовательское тестирование. Тестируем API, формы, авторизацию, платежи, offline-сценарии, разные устройства и релизные сборки. Автоматизируем проверки через Playwright, Jest/Vitest и CI.','Functional, integration, regression and exploratory testing. We test APIs, forms, authentication, payments, offline flows, devices and release builds. We automate checks with Playwright, Jest/Vitest and CI.','support', 'QA & testing'],
  ['DevOps и эксплуатация','Docker и Docker Compose, Linux, Nginx, Caddy, reverse proxy, TLS, CI/CD, staging и production. Настраиваем health checks, логи, мониторинг, резервное копирование, откаты и безопасную публикацию в VPS, GCP или Firebase.','Docker and Docker Compose, Linux, Nginx, Caddy, reverse proxies, TLS, CI/CD, staging and production. We set up health checks, logs, monitoring, backups, rollbacks and safe delivery to VPS, GCP or Firebase.','devops', 'DevOps & operations'],
  ['Игровая разработка','Flutter-оболочки для игровых продуктов, C#/Unity по задаче, перенос нативного кода Swift и Kotlin, platform channels, multiplayer-синхронизация, игровые состояния, экономика и загрузка контента.','Flutter shells for game products, C#/Unity when appropriate, migration from Swift and Kotlin, platform channels, multiplayer synchronization, game state, economy and content delivery.','mobile', 'Game development'],
  ['Продуктовый дизайн и системы','Figma, UX-сценарии, прототипирование, дизайн-системы, компонентные библиотеки, дизайн-токены, accessibility и адаптивные состояния. Связываем макеты с реальными ограничениями API и платформ.','Figma, UX flows, prototyping, design systems, component libraries, design tokens, accessibility and responsive states. We connect design work to real API and platform constraints.','design', 'Product design'],
].map(([name,ru,en,id,english])=>({title:copy(name,english),lead:copy(ru,en),path:'services/'+id+'/',linkLabel:copy(name,english)}));
