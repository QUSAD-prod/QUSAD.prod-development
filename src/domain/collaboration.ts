import { copy, studio } from './studio.ts';

export const founderFocus = [
  {
    title: copy('Первая версия продукта', 'Launching a product'),
    text: copy('Если у вас пока только идея, начнём с одного действия, ради которого человек откроет приложение. Нарисую путь пользователя, выделю зависимости от внешних сервисов и предложу, что проверить прототипом до разработки.',
      'If you’re starting with an idea, we’ll pick the one thing a user opens the app to do. I’ll map that journey, identify external dependencies and suggest what to test with a prototype before we build.'),
  },
  {
    title: copy('Работа в вашей команде', 'Joining your team'),
    text: copy('Могу взять отдельную функцию целиком, от контракта API до выпуска на iOS и Android. На старте разберу архитектуру с вашим техлидом, согласую границы изменений и разделю работу на небольшие запросы на ревью.',
      'I can own a feature from the API contract through release on iOS and Android. I’ll review the architecture with your tech lead, agree on the scope and split the work into small pull requests.'),
  },
  {
    title: copy('Инженерные интересы', 'Engineering interests'),
    text: copy('Особенно интересны задачи на границе Flutter и нативного кода. Когда приложению нужна системная функция iOS или Android, разбираюсь, какую часть логики оставить общей, а какую вынести в плагин. Один из моих открытых проектов в этой области — sing_box.',
      'I’m especially interested in the boundary between Flutter and native code. When an app needs an iOS or Android system feature, I look at which parts can stay shared and which belong in a plugin. My open-source sing_box package is one example.'),
  },
  {
    title: copy('Пример из практики · Tiksi Avia', 'Project example · Tiksi Avia'),
    text: copy('У табло аэропорта две аудитории. Сотрудник меняет статус рейса в панели управления, а пассажир получает уведомление и видит обновлённое время в приложении. Для синхронизации расписания я связал Flutter с Firebase.',
      'An airport board serves two audiences. Staff update a flight in the admin panel, while passengers get a notification and see the new time in the app. I connected Flutter to Firebase to keep the schedule in sync.'),
  },
];

export const discuss = copy('Обсудить проект','Discuss a project');
export const offerRole = copy('Предложить роль','Discuss a role');
export function roleEmail(name: string, lang: 'ru'|'en') {
  const subject = lang==='ru' ? 'Предложение о сотрудничестве' : 'Role enquiry';
  const body = lang==='ru' ? 'Компания и продукт — \nЗадачи и зона ответственности — \nФормат работы и часовой пояс — \nБюджет или вилка — ' :
    'Company and product — \nResponsibilities — \nWorking arrangement and time zone — \nBudget or salary range — ';
  return 'mailto:'+studio.email+'?subject='+encodeURIComponent(subject+' · '+name)+'&body='+encodeURIComponent(body);
}
