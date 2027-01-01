import { copy } from '../src/domain/studio.ts';
import type { TeamProfile } from './team.ts';

export const teamProfiles: Record<string, TeamProfile> = {
  ml: {
    collaboration: copy(
      'Могу взять на себя путь от выгрузки данных до API для вашего приложения. С аналитиком сверю, как считаются показатели, с бэкенд-разработчиком согласую формат ответа, а для тестировщика подготовлю примеры неоднозначных запросов.',
      'I can take a data export through to an API your app can use. I’ll check metric definitions with your analyst, agree on the response format with your backend engineer and prepare ambiguous queries for QA.'),
    approach: copy(
      'Как отличить опечатку от другой модели товара? В запросе «фильтр АВ-120» буквы могут быть набраны кириллицей или латиницей. Сначала проверю варианты написания и разделители. Номер модели сохраню целиком, чтобы поиск не подменил 120 на 1200. Точные совпадения и возможные аналоги покажу отдельно.',
      'Is it a typo or a different product? In a search for “AB-120 filter”, the letters might be Latin or Cyrillic lookalikes. I’d check spelling variants and separators while keeping the model number intact so 120 doesn’t silently become 1200. I’d separate exact matches from possible alternatives.'),
    interests: copy('Поиск по технической документации, сопоставление записей из разных источников и оценка моделей на редких запросах.',
      'Technical document search, matching records across sources and evaluating models on uncommon queries.'),
    about: copy(
      'Если менеджер ищет товар по неполному названию, а каталог понимает только точный артикул, я начинаю с запросов, на которых поиск подвёл. Вместе выбираем правильные ответы и проверяем, где хватит словаря синонимов, а где стоит подключить машинное обучение.',
      'When a sales rep searches by a partial product name but the catalog only accepts exact part numbers, I start with the searches that failed. We agree on the right results and test where a synonym list is enough and where a machine learning model could help.'),
    tasks: copy(
      'Каталог. Свести прайсы поставщиков к общему формату, найти возможные дубли и подобрать похожие позиции по характеристикам.\n\nПоддержка. Разобрать поток обращений по темам и направить спорные случаи сотруднику.\n\nОтчётность. Выяснить, почему расходятся цифры в двух системах, и настроить повторяемую проверку данных перед выгрузкой.',
      'Product catalogs. Standardize supplier price lists, flag likely duplicates and find similar items by specification.\n\nCustomer support. Sort incoming requests by topic and route ambiguous cases to a person.\n\nReporting. Trace discrepancies between two systems and set up repeatable checks before each export.'),
    deliverables: copy(
      'Для пилота поиска подготовлю набор контрольных запросов и сравню выдачу до и после изменений. Покажу, как часто нужный товар попадает в первые пять результатов, сколько времени занимает ответ и на каких запросах поиск ещё ошибается. По этим данным можно решить, стоит ли внедрять решение во весь каталог.',
      'For a search pilot, I’ll put together a test set and compare results before and after the changes. You’ll see how often the right item appears in the top five, how long each search takes and which queries still fail. That gives you a basis for deciding whether to roll it out across the catalog.'),
    skills: copy('Python и C++ · базы данных · анализ и очистка данных · машинное обучение · оценка качества поиска · интеграция моделей через API',
      'Python and C++ · databases · data analysis and cleaning · machine learning · search evaluation · model integration via APIs'),
  },
  qa: {
    collaboration: copy(
      'Могу подключиться к действующему продукту перед крупным обновлением. Вместе с разработчиками выделю критичные сценарии, соберу короткий набор проверок для каждой сборки и предложу, какие из них автоматизировать в CI/CD.',
      'I can join an existing product team ahead of a major update. I’ll work with developers to identify critical paths, put together a short test suite for each build and recommend which checks to automate in CI/CD.'),
    approach: copy(
      'Как проверить повторную оплату? В тестовой среде прерву соединение после подтверждения платежа и повторю запрос с тем же идентификатором. Сверю операции у платёжного провайдера, записи в базе и экран заказа. Успешный результат — одно списание, один заказ и доступ к покупке после повторного входа.',
      'How would I test a payment retry? In a sandbox, I’d interrupt the connection after payment confirmation and retry with the same request ID. I’d compare provider transactions, database records and the order screen. The pass criteria are one charge, one order and access to the purchase after signing back in.'),
    interests: copy('Автоматизация регрессионных проверок, воспроизводимые тестовые среды и диагностика сбоев на стыке клиента и сервера.',
      'Regression test automation, reproducible test environments and diagnosing failures between clients and servers.'),
    about: copy(
      'Перед выпуском я разбираю путь пользователя вместе с командой. Для интернет-магазина важен и такой сценарий — покупатель оплатил заказ, связь пропала, а после перезагрузки корзина снова предлагает заплатить. Проверяю, что видит покупатель, какой ответ вернул сервер и что сохранилось в базе.',
      'Before a release, I walk through the customer journey with the team. Take a shopper who pays, loses their connection and sees another payment prompt after refreshing. I check what the shopper sees, how the server responded and what the database recorded.'),
    tasks: copy(
      'Веб-сервисы и API. Проверить вход, права пользователей, формы и повторную отправку запросов при обрыве связи.\n\nРелизы. Сравнить настройки тестовой и рабочей среды, проверить запуск новой версии и подготовить порядок отката.\n\nИгровые прототипы. Проверить управление, сохранение прогресса и поведение игры после паузы или перезапуска.',
      'Web services and APIs. Check sign-in, permissions, forms and retries after a connection drops.\n\nReleases. Compare staging and production settings, verify startup and prepare rollback steps.\n\nGame prototypes. Test controls, saved progress and what happens when players pause or restart a game.'),
    deliverables: copy(
      'К релизу подготовлю список проверенных сценариев и отчёт об ошибках. Для каждой проблемы укажу шаги воспроизведения, ожидаемое поведение и влияние на пользователя. Отдельно отмечу, что мешает запуску, а после исправлений повторно проверю затронутые сценарии.',
      'For launch, I’ll deliver a checklist of tested scenarios and a bug report. Each issue includes steps to reproduce it, the expected behavior and the impact on users. I’ll flag release blockers and retest the affected flows after fixes.'),
    skills: copy('Функциональное и регрессионное тестирование · API · базы данных · анализ логов · окружения и развёртывание · веб-разработка с ИИ',
      'Functional and regression testing · APIs · databases · log analysis · deployment environments · AI-assisted web development'),
  },
};
