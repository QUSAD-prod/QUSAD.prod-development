import type { Localized } from '../types';

export const strings = {
  'meta.title': {
    ru: 'Дмитрий Островский — Flutter-разработчик | QUSAD.prod',
    en: 'Dmitry Ostrovsky — Flutter Developer | QUSAD.prod',
  },
  'meta.description': {
    ru: 'Портфолио Flutter-разработчика: кроссплатформенные приложения для Android и iOS — fintech, VPN, игры. Проекты, опыт работы и контакты.',
    en: 'Flutter developer portfolio: cross-platform Android & iOS apps — fintech, VPN, games. Projects, work experience and contacts.',
  },

  'nav.label': { ru: 'Основная навигация', en: 'Main navigation' },
  'nav.skip': { ru: 'Перейти к содержанию', en: 'Skip to content' },
  'nav.about': { ru: 'Обо мне', en: 'About' },
  'nav.skills': { ru: 'Стек', en: 'Stack' },
  'nav.projects': { ru: 'Проекты', en: 'Projects' },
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

  'hero.telegram': { ru: 'Написать в Telegram', en: 'Message on Telegram' },
  'hero.resume': { ru: 'Резюме (PDF)', en: 'Resume (PDF)' },
  'hero.platforms': { ru: 'Android · iOS', en: 'Android · iOS' },

  'about.title': { ru: 'Обо мне', en: 'About me' },
  'about.age': { ru: 'Возраст', en: 'Age' },
  'about.location': { ru: 'Город', en: 'Location' },
  'about.experience': { ru: 'Опыт', en: 'Experience' },
  'about.email': { ru: 'Почта', en: 'Email' },

  'skills.title': { ru: 'Технологии', en: 'Tech stack' },
  'skills.lead': {
    ru: 'Языки и платформы, с которыми работаю, и библиотеки Flutter-экосистемы из реальных проектов.',
    en: 'Languages and platforms I work with, plus Flutter ecosystem libraries from real projects.',
  },
  'skills.languages': { ru: 'Языки и платформы', en: 'Languages & platforms' },
  'skills.ecosystem': { ru: 'Flutter-экосистема', en: 'Flutter ecosystem' },
  'skills.ecosystemHint': {
    ru: 'Число — в скольких проектах из портфолио использовалось',
    en: 'Number — how many portfolio projects used it',
  },

  'projects.title': { ru: 'Проекты', en: 'Projects' },
  'projects.lead': {
    ru: 'От первых фриланс-приложений до MMORPG и fintech. Откройте карточку — внутри задачи, решения и ссылки.',
    en: 'From first freelance apps to an MMORPG and fintech. Open a card to see challenges, solutions and links.',
  },
  'projects.filter': { ru: 'Фильтр по году', en: 'Filter by year' },
  'projects.all': { ru: 'Все', en: 'All' },
  'projects.technical': { ru: 'Технические решения', en: 'Technical solutions' },
  'projects.impact': { ru: 'Влияние проекта', en: 'Project impact' },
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

  'contact.title': { ru: 'Есть проект? Давайте обсудим', en: "Have a project in mind? Let's talk" },
  'contact.text': {
    ru: 'Быстрее всего отвечаю в Telegram. Для подробного брифа подойдёт почта.',
    en: 'Telegram is the fastest way to reach me. Email works great for detailed briefs.',
  },
  'contact.copy': { ru: 'Скопировать email', en: 'Copy email' },
  'contact.copied': { ru: 'Email скопирован', en: 'Email copied' },

  'footer.built': { ru: 'Сделано на React + TypeScript', en: 'Built with React + TypeScript' },
  'footer.top': { ru: 'Наверх', en: 'Back to top' },
} satisfies Record<string, Localized>;

export type StringKey = keyof typeof strings;
