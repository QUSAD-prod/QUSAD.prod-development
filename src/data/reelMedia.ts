import type { Localized } from '../types';

interface ReelScreen {
  src: string;
  width: number;
  height: number;
  caption: Localized;
  alt: Localized;
}

// Screens of the reference app in sing_box/example/screenshots. These are
// implementation examples, not screenshots of a commercial client.
export const reelMedia: Partial<Record<string, ReelScreen[]>> = {
  'intellera-online': [
    {
      src: '/reel-media/intellera-home.webp',
      width: 1400,
      height: 806,
      caption: { ru: 'Главная Intellera', en: 'Intellera homepage' },
      alt: { ru: 'Главная страница Intellera с навигацией, заголовком и кнопкой каталога', en: 'Intellera homepage with navigation, headline, and catalogue button' },
    },
  ],
  // Publisher screenshots from the official Google Play listing by Dynamic Technologies TOO:
  // https://play.google.com/store/apps/details?id=com.grand.launcher
  'grand-mobile-game': [
    {
      src: '/reel-media/grand-mobile-city.webp',
      width: 1600,
      height: 900,
      caption: { ru: 'Городская поездка · Google Play', en: 'City driving · Google Play' },
      alt: { ru: 'Официальный скриншот Grand Mobile: красная машина в городском трафике, мини-карта и управление', en: 'Official Grand Mobile screenshot: red car in city traffic with the minimap and driving controls' },
    },
    {
      src: '/reel-media/grand-mobile-snow.webp',
      width: 1600,
      height: 900,
      caption: { ru: 'Зимняя дорога · Google Play', en: 'Winter road · Google Play' },
      alt: { ru: 'Официальный скриншот Grand Mobile: автомобиль на заснеженной дороге с игровым интерфейсом', en: 'Official Grand Mobile screenshot: a car on a snowy road with its in-game interface' },
    },
  ],
  'reserve-vpn': [
    {
      src: "/reel-media/reserve-vpn-status.webp",
      width: 600,
      height: 1298,
      caption: { ru: "Экран подключения", en: "Connection screen" },
      alt: { ru: "Экран статуса подключения Reserve VPN с переключателем и таймером", en: "Reserve VPN connection status screen with a toggle and timer" },
    },
  ],
  'monetrix': [
    {
      src: "/reel-media/monetrix-dashboard.webp",
      width: 600,
      height: 1299,
      caption: { ru: "Сводка по счетам", en: "Account dashboard" },
      alt: { ru: "Интерфейс Monetrix с карточками банков и тестовыми данными", en: "Monetrix banking dashboard with bank cards and sample data" },
    },
  ],
  'chatgpt-client': [
    {
      src: "/reel-media/photo-ai-camera.webp",
      width: 598,
      height: 1300,
      caption: { ru: "Режим фотосканирования", en: "Photo scanning" },
      alt: { ru: "Интерфейс Photo AI Mentor с рамкой сканирования задачи", en: "Photo AI Mentor interface with a viewfinder for scanning a problem" },
    },
  ],
  'nft-game': [
    {
      src: "/reel-media/samurai-countdown.webp",
      width: 598,
      height: 1300,
      caption: { ru: "Экран ожидания", en: "Countdown screen" },
      alt: { ru: "Интерфейс Samurai Versus с обратным отсчётом до боёв", en: "Samurai Versus interface with a countdown to battles" },
    },
  ],
  'crypto-terminal': [
    {
      src: "/reel-media/web3pay-terminal.webp",
      width: 600,
      height: 1200,
      caption: { ru: "Экран терминала", en: "Payment terminal" },
      alt: { ru: "Интерфейс Web 3 Pay; платёжный QR-код и реквизиты скрыты", en: "Web 3 Pay interface with the payment QR code and destination hidden" },
    },
  ],
  'vpn-app': [
    {
      src: "/reel-media/cool-vpn-status.webp",
      width: 600,
      height: 1299,
      caption: { ru: "Экран подключения", en: "Connection screen" },
      alt: { ru: "Экран Cool VPN с таймером и статистикой подключения; IP скрыт", en: "Cool VPN connection timer and statistics with the IP address hidden" },
    },
  ],
  'blablacar-like': [
    {
      src: "/reel-media/poezdki-promo.webp",
      width: 600,
      height: 1067,
      caption: { ru: "Промоматериал «Поездки РФ»", en: "Poezdki RF promotional image" },
      alt: { ru: "Промокомпозиция «Поездки РФ» с фирменным экраном телефона и картой", en: "Poezdki RF promotional composition with a branded phone screen and map" },
    },
  ],
  'airport-board': [
    {
      src: "/reel-media/tiksi-avia-board.webp",
      width: 598,
      height: 1300,
      caption: { ru: "Табло рейсов", en: "Flight board" },
      alt: { ru: "Мобильное табло рейсов Tiksi Avia со временем и статусами", en: "Tiksi Avia mobile flight board with times and statuses" },
    },
  ],
  'reference-books': [
    {
      src: "/reel-media/yana-guide-categories.webp",
      width: 598,
      height: 1280,
      caption: { ru: "Категории справочника", en: "Directory categories" },
      alt: { ru: "Главный экран Yana Guide с поиском и категориями районного справочника", en: "Yana Guide home screen with search and district directory categories" },
    },
  ],
  'quiz-games': [
    {
      src: "/reel-media/yakutia-quiz-home.webp",
      width: 600,
      height: 1267,
      caption: { ru: "Старт викторины", en: "Quiz start screen" },
      alt: { ru: "Стартовый экран викторины к 100-летию Якутской АССР", en: "Start screen of the Yakut ASSR centenary quiz" },
    },
  ],
  'weather-app': [
    {
      src: "/reel-media/tiksi-weather-splash.webp",
      width: 600,
      height: 1299,
      caption: { ru: "Стартовый экран", en: "Splash screen" },
      alt: { ru: "Фирменный экран загрузки TiksiWeather с облаками и иллюстрацией", en: "TiksiWeather splash screen with clouds and an illustration" },
    },
  ],
  'sleepy-alarm': [
    {
      src: "/reel-media/sleepy-bedtime.webp",
      width: 600,
      height: 1299,
      caption: { ru: "Настройка времени сна", en: "Bedtime settings" },
      alt: { ru: "Экран Sleepy с круговым выбором времени сна", en: "Sleepy screen with a circular bedtime selector" },
    },
  ],
  'diary-school': [
    {
      src: "/reel-media/school-diary-calendar.webp",
      width: 598,
      height: 1300,
      caption: { ru: "Школьное расписание", en: "School timetable" },
      alt: { ru: "Экран дневника со списком уроков на день", en: "School diary screen showing the daily lesson list" },
    },
  ],
  'qusad-prod': [
    {
      src: '/reel-media/qusad-current-home.webp',
      width: 1600,
      height: 900,
      caption: { ru: 'Главная, текущая версия', en: 'Homepage, current version' },
      alt: { ru: 'Главная QUSAD.prod с заголовком «Сайты, приложения и API» и объёмной металлической петлёй', en: 'QUSAD.prod homepage with the websites, apps and APIs headline and a metallic 3D loop' },
    },
    {
      src: "/reel-media/qusad-archive-home.webp",
      width: 1440,
      height: 777,
      caption: { ru: "Главная, архивная версия", en: "Homepage, archived version" },
      alt: { ru: "Архивная версия главной QUSAD.prod с портретом и показателями проектов", en: "Archived QUSAD.prod homepage with a portrait and project metrics" },
    },
  ],
  'sing-box': [
    {
      src: '/reel-media/sing-box-home.webp',
      width: 550,
      height: 1223,
      caption: { ru: 'Главный экран', en: 'Home' },
      alt: { ru: 'Главный экран примера sing_box', en: 'sing_box example app home screen' },
    },
    {
      src: '/reel-media/sing-box-servers.webp',
      width: 550,
      height: 1223,
      caption: { ru: 'Серверы', en: 'Servers' },
      alt: { ru: 'Список серверов в примере sing_box', en: 'Server list in the sing_box example app' },
    },
    {
      src: '/reel-media/sing-box-routing.webp',
      width: 550,
      height: 1223,
      caption: { ru: 'Маршрутизация', en: 'Routing' },
      alt: { ru: 'Правила маршрутизации в примере sing_box', en: 'Routing rules in the sing_box example app' },
    },
  ],
};
