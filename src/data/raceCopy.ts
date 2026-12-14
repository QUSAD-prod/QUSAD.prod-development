import type { Language } from '../types';
import type { Month } from '../utils/requestRace';

interface CaseText {
  months: Record<Month, string>;
  label: string;
  title: string;
  lead: string;
  run: string;
  replay: string;
  reset: string;
  choose: string;
  selected: string;
  pending: string;
  before: string;
  after: string;
  ready: string;
  stale: string;
  loading: string;
  start: string;
  waiting: string;
  late: string;
  received: string;
  equal: string;
  replyOrder: string;
  simulation: string;
  cause: string;
  explanation: string;
  solution: string;
  guard: string;
  check: string;
  followUp: string;
  back: string;
}

export const caseText: Record<Language, CaseText> = {
  ru: {
    months: { may: 'Май', june: 'Июнь', july: 'Июль' },
    label: 'Расписание радика / Гонка запросов',
    title: 'Сломай мой проект',
    lead: 'Сначала открой май, сразу после него июнь. Что покажет расписание, если май ответит последним?',
    run: 'Запустить гонку', replay: 'Повторить гонку', reset: 'Сбросить',
    choose: 'Выбрать месяц вручную', selected: 'Выбран месяц', pending: 'Ждём ответ',
    before: 'До исправления', after: 'После исправления',
    ready: 'Выбор совпадает', stale: 'Другой месяц', loading: 'Загрузка',
    start: 'Запусти гонку одной кнопкой или быстро нажми «Май» и «Июнь» вручную.',
    waiting: 'Запросы в пути. Следи за порядком ответов.',
    late: 'Нужный месяц уже на экране. Теперь дождись запоздавшего ответа.',
    received: 'Слева запоздавший ответ подменил расписание. Справа календарь сохранил твой выбор.',
    equal: 'Оба варианта показывают выбранный месяц. Попробуй нажать «Май» и сразу «Июнь».',
    replyOrder: 'Порядок ответов',
    simulation: 'Это локальная модель. Данные и задержки условные, запросы в университет не уходят.',
    cause: 'Откуда взялся чужой месяц',
    explanation: 'В «Расписании радика» быстрое переключение месяца или факультета могло подменить данные на экране. Сервер не обязан отвечать в том порядке, в котором получил запросы. Если каждый ответ обновляет календарь, побеждает самый медленный.',
    solution: 'Как оставить последний выбор',
    guard: 'В этой модели каждый запрос получает свой номер. Когда данные приходят, интерфейс сравнивает его с номером последнего запроса. Если номера не совпадают, ответ уже устарел. Вот весь принцип на JavaScript:',
    check: 'Как проверить исправление',
    followUp: 'Запусти гонку: сначала придёт июнь, за ним май. В исправленном варианте останется июнь. Затем переключись с мая на июль. Порядок кликов меняется, правило остаётся тем же: данные должны соответствовать последнему выбору.',
    back: 'Все статьи',
  },
  en: {
    months: { may: 'May', june: 'June', july: 'July' },
    label: 'Radik timetable / Request race',
    title: 'Break my project',
    lead: 'Open May, then immediately switch to June. Which timetable will you see if May arrives last?',
    run: 'Start the race', replay: 'Run it again', reset: 'Reset',
    choose: 'Choose a month manually', selected: 'Selected month', pending: 'Awaiting reply',
    before: 'Before the fix', after: 'After the fix',
    ready: 'Matches selection', stale: 'Wrong month', loading: 'Loading',
    start: 'Start the race in one click or quickly choose May and then June yourself.',
    waiting: 'Requests are in flight. Watch the order in which the replies arrive.',
    late: 'The selected month has loaded. Now wait for the late reply.',
    received: 'The late response replaced the timetable on the left. The fixed version on the right kept your selection.',
    equal: 'Both views match your selection. Try choosing May and then June in quick succession.',
    replyOrder: 'Arrival order',
    simulation: 'Local simulation with illustrative data and delays. No requests reach the university.',
    cause: 'Why the wrong month appeared',
    explanation: 'Switching months or departments quickly in the Radik timetable could put the wrong data on screen. The server may finish requests out of order. When every reply updates the calendar, the slowest request wins.',
    solution: 'How to keep the last selection',
    guard: 'This model numbers each request. When its data arrives, the interface compares that number with the most recent request. A mismatch means the reply is stale. Here is the idea in JavaScript:',
    check: 'How to verify the fix',
    followUp: 'Run the race. June arrives first and May follows. The fixed version keeps June. Now try switching from May to July. The clicks differ, but the rule stays the same: the calendar should show the last month selected.',
    back: 'All articles',
  },
};
