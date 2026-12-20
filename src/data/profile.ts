import type { PersonalInfo } from '../types';
import { studio } from '../domain/studio.ts';

export const personalInfo: PersonalInfo = {
  nickname: 'QUSAD.prod',
  fullName: {
    ru: 'Дмитрий Островский',
    en: 'Dmitry Ostrovsky',
  },
  position: {
    ru: 'Фулстек-разработчик',
    en: 'Full-stack developer',
  },
  tagline: {
    ru: 'Проектирую архитектуру, пишу серверную часть и интерфейсы. Довожу продукты до запуска в вебе, App Store и Google Play.',
    en: 'I design the architecture, build the backend and interfaces, and ship products to the web, App Store and Google Play.',
  },
  email: studio.email,
  telegram: studio.telegram,
  github: 'https://github.com/QUSAD-prod',
  linkedin: 'https://www.linkedin.com/in/dmitriy-ostrovskiy-ab6615355/',
  avatar: '/avatar.jpg',
  birthDate: '2006-02-06',
  careerStart: '2021-06-01',
  country: {
    ru: 'Россия',
    en: 'Russia',
  },
  city: {
    ru: 'Рязань',
    en: 'Ryazan',
  },
  summary: {
    ru: 'С 2021 года разрабатываю мобильные приложения и веб-сервисы. Для Intellera создал корпоративный сайт и запустил Reserve VPN. В Grand Mobile работал над переносом игрового движка на Flutter. Для других разработчиков выпустил открытый пакет sing_box.',
    en: 'I’ve built mobile apps and web services since 2021. I created Intellera’s website and launched Reserve VPN. At Grand Mobile, I helped port the game engine to Flutter. I also published sing_box, an open-source plugin for Flutter developers.',
  },
};
