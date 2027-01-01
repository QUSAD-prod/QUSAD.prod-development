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
    ru: 'Помогаю запустить первую версию продукта и развивать её после релиза. Вместе с заказчиком выбираю главный сценарий, проектирую API и собираю интерфейс. Например, для сервиса по подписке это весь путь от регистрации и оплаты до активации доступа на телефоне. С 2021 года занимаюсь вебом и мобильной разработкой. Создал сайт Intellera, запустил Reserve VPN, участвовал в переносе игрового движка Grand Mobile на Flutter и выпустил открытый пакет sing_box.',
    en: 'I help founders ship a first release and improve it once people start using it. We pick the most important user journey together, then I design the API and build the interface. For a subscription app, that means taking a customer from sign-up through payment to access on their phone. I’ve worked on web and mobile products since 2021. I built Intellera’s website, launched Reserve VPN, helped port the Grand Mobile game engine to Flutter and released the open-source sing_box package.',
  },
};
