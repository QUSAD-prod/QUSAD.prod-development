import type { Localized, Project } from '../types';

export const independentProjects: (Project & { attribution: Localized })[] = [
  {
    id: 'rsreu-schedule',
    attribution: { ru: 'Календарный сервис', en: 'Calendar service' },
    icon: '/project-icons/rsreu-schedule.svg',
    year: 2026,
    title: { ru: 'Расписание радика - Пары РГРТУ в Apple Calendar', en: 'Radik timetable - RSREU classes in Apple Calendar' },
    description: {
      ru: 'Сделал для себя подписку на расписание РГРТУ. Пары и изменения в них попадают прямо в Apple Calendar.',
      en: 'I built a calendar subscription for my university timetable. Classes and schedule changes show up in Apple Calendar.',
    },
    detailedDescription: {
      ru: 'Хотел видеть пары рядом с личными планами. Теперь достаточно выбрать факультет и группу, а потом один раз добавить подписку в Apple Calendar. Если у пары сменится аудитория, календарь обновит её сам.',
      en: 'I wanted to see classes alongside my own plans. Pick a department and group, then subscribe once in Apple Calendar. If a class changes rooms, the calendar updates the event automatically.',
    },
    technicalChallenges: {
      ru: 'Сервис на Go собирает расписание с сайта РГРТУ и хранит историю в SQLite. У каждой пары в календаре есть постоянный идентификатор и номер версии. При смене аудитории меняется версия, поэтому в календаре не возникает второй пары.',
      en: 'A Go service reads the university timetable and stores its history in SQLite. Each calendar event has a stable ID and a revision number. A room change increments the revision, so the calendar updates the original event instead of adding a duplicate.',
    },
    problemSolved: {
      ru: 'Перед началом недели я вижу окна между парами прямо в календаре и могу планировать встречи. Если кафедра переносит занятие, при следующем обновлении подписки меняется существующее событие. Заново импортировать расписание группы не нужно.',
      en: 'I can plan meetings around gaps between classes in my calendar. When the department reschedules a class, the next subscription refresh updates the existing event. I never have to import the group timetable again.',
    },
    technologies: ['Go', 'React', 'SQLite', 'iCalendar', 'Tailwind CSS', 'Docker'],
  },
  {
    id: 'magic-flipper',
    attribution: { ru: 'Open source', en: 'Open source' },
    icon: '/project-icons/magic-flipper.png',
    year: 2026,
    title: { ru: 'MagicFlipper - Переключатель раскладки для macOS', en: 'MagicFlipper - Keyboard layout switcher for macOS' },
    description: {
      ru: 'Набрали «ghbdtn» вместо «привет»? MagicFlipper исправляет раскладку по пробелу или двойному нажатию левого Shift.',
      en: 'Typed “руддщ” instead of “hello”? MagicFlipper fixes the keyboard layout when you press Space or tap left Shift twice.',
    },
    detailedDescription: {
      ru: 'Разрабатываю утилиту для macOS, чтобы не приходилось перепечатывать слова из-за неверной раскладки. Исправление можно отменить, а для отдельных приложений, например терминала, отключить автоматику.',
      en: 'I’m building a macOS utility so you don’t have to retype a word after using the wrong keyboard layout. You can undo a correction or disable automatic changes in individual apps, such as Terminal.',
    },
    technicalChallenges: {
      ru: 'Главная задача — не испортить правильно набранное слово. Движок на Rust сравнивает два варианта по словарям и частоте сочетаний из трёх букв. Если разница мала или текст похож на код, он оставляет ввод как есть. Например, комбинация ghbdtn даёт знакомое русское слово «привет», а короткое имя переменной может быть осмысленным в обеих раскладках. Для таких случаев я оставил ручное переключение.',
      en: 'The tricky part is knowing when to leave a word alone. The Rust engine compares both layouts using dictionaries and the frequency of three-letter sequences. If the scores are close or the input looks like code, it keeps the original. For example, ghbdtn maps to a common Russian greeting, while a short variable name may be plausible in either layout. I kept manual conversion available for those ambiguous cases.',
    },
    problemSolved: {
      ru: 'В версии для macOS можно выбрать, когда вмешивается программа. В переписке слово исправляется по пробелу. В редакторе кода автоматику можно отключить и менять только нужные слова двойным нажатием левого Shift. Повторное нажатие той же комбинации возвращает исходный текст.',
      en: 'The macOS version gives the writer control over when corrections happen. In chat, pressing Space corrects the last word. In a code editor, you can turn automatic corrections off and convert individual words by tapping left Shift twice. Repeat the gesture to undo the change.',
    },
    technologies: ['Rust', 'Tauri 2', 'Svelte 5', 'macOS'],
    links: [{ label: 'GitHub', url: 'https://github.com/QUSAD-prod/MagicFlipper' }],
  },
  {
    id: 'sing-box',
    attribution: { ru: 'Open source', en: 'Open source' },
    icon: '/project-icons/sing-box.svg',
    year: 2025,
    endYear: 2026,
    title: { ru: 'sing_box - Плагин для Flutter', en: 'sing_box - Flutter plugin' },
    description: {
      ru: 'Открытый плагин для интеграции VPN в приложения на Flutter. Единый Dart API для Android и iOS.',
      en: 'An open-source Flutter plugin that brings VPN functionality to Android and iOS through one Dart API.',
    },
    detailedDescription: {
      ru: 'Разработал и опубликовал на pub.dev независимый плагин на базе sing-box. Через него Flutter-приложение может управлять подключением, обновлять профили серверов и показывать статистику трафика.',
      en: 'I built and published an independent Flutter plugin based on sing-box. Apps can manage connections, refresh server profiles and display live traffic statistics.',
    },
    technicalChallenges: {
      ru: 'На Android подключением управляет VpnService, на iOS — расширение Packet Tunnel. Объединил их в типизированном интерфейсе Dart. Состояние подключения и статистика поступают в приложение через потоки данных. Экран подключения подписывается на изменения состояния, а счётчики трафика обновляются отдельно. Поэтому при отрисовке экрана не приходится каждый раз запрашивать данные у системной службы.',
      en: 'Android uses VpnService, while iOS runs a Packet Tunnel extension. I wrapped both in a typed Dart interface that streams connection status and traffic statistics to the app. The connection screen listens for state changes while traffic counters update separately. The UI can redraw without querying the system service on every frame.',
    },
    problemSolved: {
      ru: 'Вместе с пакетом я опубликовал пример клиента. В нём можно пройти весь путь от импорта профиля до отключения и посмотреть, как интерфейс реагирует на ошибку соединения. Команда, которая встраивает плагин, может сравнить поведение своего приложения с примером на обеих платформах.',
      en: 'I published a sample client alongside the package. It covers the flow from importing a profile to disconnecting and shows how the interface responds to a failed connection. Teams integrating the plugin can compare their implementation with the example on both platforms.',
    },
    technologies: ['Flutter', 'Dart', 'sing-box', 'Android', 'iOS', 'Network Extension'],
    links: [
      { label: 'pub.dev', url: 'https://pub.dev/packages/sing_box' },
      { label: 'GitHub', url: 'https://github.com/QUSAD-prod/sing_box' },
    ],
  },
  {
    id: 'qusad-prod',
    attribution: { ru: 'Сайт студии', en: 'Studio website' },
    icon: '/favicon.svg',
    year: 2025,
    endYear: 2026,
    title: { ru: 'qusad-prod.com - Сайт студии', en: 'qusad-prod.com - Studio website' },
    description: {
      ru: 'Двуязычный сайт студии с интерактивной 3D-сценой, каталогом работ и прямыми ссылками на проекты.',
      en: 'A bilingual studio website with an interactive 3D scene, a project catalogue and shareable project links.',
    },
    detailedDescription: {
      ru: 'Спроектировал и разработал этот сайт на React и TypeScript. Главная показывает избранные работы, а каталог позволяет отфильтровать проекты по году и открыть подробное описание каждой задачи.',
      en: 'I designed and built this site with React and TypeScript. The homepage highlights selected work. The catalogue lets visitors filter projects by year and open a detailed case study.',
    },
    technicalChallenges: {
      ru: 'Форму и отражения ленты рассчитывают шейдеры WebGL 2. Сцена реагирует на курсор и прокрутку. За пределами экрана рендеринг останавливается, а в режиме без анимаций сайт показывает статичную иллюстрацию.',
      en: 'WebGL 2 shaders calculate the shape and reflections of the ribbon as it responds to the pointer and scrolling. Rendering stops offscreen, and reduced motion mode uses a still image.',
    },
    problemSolved: {
      ru: 'Теперь ссылку на конкретный кейс можно отправить вместе с предложением. Заказчик открывает нужную работу на русском или английском, смотрит скриншоты и переходит к брифу. Ссылка на кейс уже добавлена в обращение.',
      en: 'I can now include a direct case study link in a proposal. The client can read it in Russian or English, browse screenshots and open a brief with the case study link already included.',
    },
    technologies: ['React', 'TypeScript', 'WebGL 2', 'GLSL', 'GSAP', 'Sass', 'Vite', 'Docker', 'Nginx'],
    links: [{ label: 'qusad-prod.com', url: 'https://qusad-prod.com/' }],
  },
];

export const publicProducts = independentProjects.filter(({ id }) =>
  id === 'magic-flipper' || id === 'sing-box');

export function productPath(id: string) {
  return 'products/' + id + '/';
}
