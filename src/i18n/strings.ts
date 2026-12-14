import type { Localized } from '../types';

export const strings = {
  'meta.title': {
    ru: 'Дмитрий Островский — фулстек-разработчик | QUSAD.prod',
    en: 'Dmitry Ostrovsky — Full-Stack Developer | QUSAD.prod',
  },
  'meta.description': {
    ru: 'Разработка сайтов, мобильных приложений и API. Проекты Дмитрия Островского, опыт работы и контакты.',
    en: 'Websites, mobile apps and APIs by Dmitry Ostrovsky. Selected projects, work experience and contact details.',
  },

  'nav.label': { ru: 'Основная навигация', en: 'Main navigation' },
  'nav.skip': { ru: 'Перейти к содержанию', en: 'Skip to content' },
  'nav.about': { ru: 'Обо мне', en: 'About' },
  'nav.skills': { ru: 'Стек', en: 'Stack' },
  'nav.projects': { ru: 'Проекты', en: 'Projects' },
  'nav.articles': { ru: 'Статьи', en: 'Articles' },
  'nav.experience': { ru: 'Опыт', en: 'Experience' },
  'nav.education': { ru: 'Образование', en: 'Education' },
  'nav.contact': { ru: 'Контакты', en: 'Contact' },
  'nav.openMenu': { ru: 'Открыть меню', en: 'Open menu' },
  'nav.closeMenu': { ru: 'Закрыть меню', en: 'Close menu' },
  'nav.home': { ru: 'На главную', en: 'Home' },

  'settings.language': { ru: 'Язык', en: 'Language' },
  'settings.theme': { ru: 'Тема', en: 'Theme' },
  'theme.toLight': { ru: 'Включить светлую тему', en: 'Switch to light theme' },
  'theme.toDark': { ru: 'Включить тёмную тему', en: 'Switch to dark theme' },
  'theme.light': { ru: 'Светлая', en: 'Light' },
  'theme.dark': { ru: 'Тёмная', en: 'Dark' },

  'hero.line1': { ru: 'Сайты,', en: 'Websites,' },
  'hero.line2': { ru: 'приложения', en: 'mobile apps' },
  'hero.line3': { ru: 'и API.', en: 'and APIs.' },
  'hero.jumpSkip': { ru: 'Пропустить полёт', en: 'Skip flight' },
  'hero.work': { ru: 'Смотреть работы', en: 'Explore projects' },
  'hero.telegram': { ru: 'Написать в Telegram', en: 'Message on Telegram' },
  'hero.resume': { ru: 'Резюме (PDF)', en: 'Resume (PDF)' },

  'about.title': { ru: 'Обо мне', en: 'About me' },
  'about.age': { ru: 'Возраст', en: 'Age' },
  'about.location': { ru: 'Город', en: 'Location' },
  'about.experience': { ru: 'Опыт', en: 'Experience' },
  'about.email': { ru: 'Почта', en: 'Email' },

  'skills.title': { ru: 'Технологии', en: 'Tech stack' },
  'skills.lead': {
    ru: 'Языки, платформы и библиотеки, которые я использую в проектах.',
    en: 'Languages, platforms and libraries I use in my projects.',
  },
  'skills.languages': { ru: 'Языки и платформы', en: 'Languages & platforms' },
  'skills.ecosystem': { ru: 'Технологии в проектах', en: 'Project technologies' },
  'skills.ecosystemHint': {
    ru: 'В скольких проектах я использовал каждую технологию',
    en: 'How many projects used each technology',
  },

  'articles.metaTitle': { ru: 'Статьи о разработке | QUSAD.prod', en: 'Development articles | QUSAD.prod' },
  'articles.lead': {
    ru: 'Статьи о веб-разработке, мобильных приложениях и API. Примеры из проектов Дмитрия Островского и ссылки на первоисточники.',
    en: 'Web, mobile and API engineering articles with examples from Dmitry Ostrovsky’s projects and links to the originals.',
  },
  'race.metaTitle': {
    ru: 'Гонка запросов в расписании: интерактивный разбор | QUSAD.prod',
    en: 'A request race in a timetable: interactive case study | QUSAD.prod',
  },
  'race.lead': {
    ru: 'Переключите месяц и сравните две версии календаря. Разбор ошибки в «Расписании радика»: почему запоздавший ответ подменял данные и как отсеивать устаревшие ответы.',
    en: 'Switch months and compare two calendar versions. See how a late response replaced the selected timetable and how to discard stale results.',
  },
  'race.teaser': { ru: 'Интерактивный кейс / 01', en: 'Interactive case / 01' },
  'race.title': { ru: 'Сломай мой проект', en: 'Break my project' },
  'race.challenge': {
    ru: 'Смени месяц быстрее, чем ответит сервер. Сравни календарь до и после исправления.',
    en: 'Switch months faster than the server replies. Compare the calendar before and after the fix.',
  },

  'articles.featured': { ru: 'На практике', en: 'In practice' },
  'articles.related': { ru: 'Открыть проект', en: 'View project' },
  'articles.original': { ru: 'Читать в', en: 'Read on' },
  'articles.feed': { ru: 'Из других источников', en: 'From the web' },
  'articles.demo': { ru: 'Пример подборки', en: 'Sample selection' },
  'articles.snapshot': { ru: 'Снимок лент от', en: 'Feed snapshot from' },
  'articles.filter': { ru: 'Фильтр по источнику', en: 'Filter by source' },
  'articles.all': { ru: 'Все', en: 'All' },
  'articles.search': { ru: 'Поиск по статьям', en: 'Search articles' },
  'articles.count': { ru: 'Найдено:', en: 'Results:' },
  'articles.empty': { ru: 'Совпадений нет', en: 'No matches' },
  'articles.reset': { ru: 'Сбросить фильтры', en: 'Clear filters' },

  'projects.scale': { ru: 'Масштаб проектов', en: 'Projects in numbers' },
  'projects.exampleScreens': { ru: 'Экраны приложения-примера', en: 'Example app screens' },
  'projects.select': { ru: 'Перейти к избранному проекту', en: 'Jump to a selected project' },
  'projects.show': { ru: 'Показать', en: 'Show' },
  'projects.scroll': { ru: 'Прокручивай страницу', en: 'Scroll to browse' },
  'projects.featured': { ru: 'Избранные проекты', en: 'Selected projects' },
  'projects.viewAll': { ru: 'Все проекты', en: 'All projects' },
  'projects.metaTitle': {
    ru: 'Проекты Дмитрия Островского | QUSAD.prod',
    en: 'Projects by Dmitry Ostrovsky | QUSAD.prod',
  },
  'projects.title': { ru: 'Проекты', en: 'Projects' },
  'projects.lead': {
    ru: 'Корпоративные сайты, приложения для Android и iOS и открытые библиотеки. Задачи, технические решения и ссылки на проекты.',
    en: 'Corporate websites, mobile apps and open-source packages. Explore technical decisions, project details and links.',
  },
  'projects.filter': { ru: 'Фильтр по году', en: 'Filter by year' },
  'projects.all': { ru: 'Все', en: 'All' },
  'projects.technical': { ru: 'Технические решения', en: 'Technical solutions' },
  'projects.impact': { ru: 'Результат', en: 'Project impact' },
  'projects.technologies': { ru: 'Технологии', en: 'Technologies' },
  'projects.links': { ru: 'Ссылки', en: 'Links' },
  'projects.close': { ru: 'Закрыть', en: 'Close' },

  'badge.favorite': { ru: 'Любимый проект', en: 'Favorite project' },
  'badge.first-flutter': { ru: 'Первый Flutter-проект', en: 'First Flutter project' },
  'badge.first-freelance': { ru: 'Первый фриланс-проект', en: 'First freelance project' },
  'badge.most-complex': { ru: 'Самый сложный проект', en: 'Most complex project' },

  'experience.title': { ru: 'Опыт работы', en: 'Work experience' },
  'experience.present': { ru: 'сейчас', en: 'Present' },
  'experience.current': { ru: 'Текущее место', en: 'Current role' },
  'experience.responsibilities': { ru: 'Обязанности', en: 'Responsibilities' },
  'experience.projects': { ru: 'Проекты', en: 'Projects' },

  'education.title': { ru: 'Образование и достижения', en: 'Education & achievements' },
  'education.certificate': { ru: 'Сертификат №', en: 'Certificate No.' },

  'contact.title': { ru: 'Есть проект?', en: 'Have a project in mind?' },
  'contact.invite': { ru: 'Давайте обсудим', en: "Let's talk" },
  'contact.text': {
    ru: 'Опишите задачу, сроки и то, что уже готово. Напишите в Telegram или пришлите бриф на почту.',
    en: 'Tell me what you need, your timeline and what’s already in place. Message me on Telegram or email a brief.',
  },
  'contact.copy': { ru: 'Скопировать email', en: 'Copy email' },
  'contact.copied': { ru: 'Email скопирован', en: 'Email copied' },

  'footer.built': { ru: 'Сделано на React + TypeScript', en: 'Built with React + TypeScript' },
  'footer.noMotion': { ru: 'Без анимаций', en: 'Disable animations' },
  'footer.replayJump': { ru: 'Повторить гиперпрыжок', en: 'Replay the hyperspace jump' },
  'footer.top': { ru: 'Наверх', en: 'Back to top' },
} satisfies Record<string, Localized>;

export type StringKey = keyof typeof strings;
