import { copy } from '../src/domain/studio.ts';

type Pair = ReturnType<typeof copy>;
type Offer = { outcome:Pair; cost:Pair; question:Pair; answer:Pair; related:string; example?:string };

export const offers:Record<string,Offer> = {
  mobile:{
    outcome:copy('Тестовые сборки для целевых устройств, исходный код и инструкция по выпуску. До передачи проверяем обновление с предыдущей версии.','Test builds for target devices, source code and release instructions. We check upgrades from the previous version before handover.'),
    cost:copy('На оценку влияют число платформ, режим без сети, платежи и доступность серверных методов.','The estimate depends on platform coverage, offline requirements, payments and API readiness.'),
    question:copy('Обязательно выпускать обе версии сразу?','Do both platforms have to launch together?'),
    answer:copy('Можно проверить спрос на одной платформе. Чтобы оценить вторую, заранее отделим общие сценарии от функций конкретного устройства.','Start with one platform to test demand. We separate shared flows from device features to scope the second release.'),
    related:'design',example:'reserve-vpn',
  },
  ai:{
    outcome:copy('Пилот на согласованной выборке запросов, отчёт об ошибках и правила передачи сложных обращений специалисту.','A pilot on an agreed set of requests, an error report and rules for handing difficult cases to a person.'),
    cost:copy('Учитываем формат документов, количество запросов и проверку ответов. Расходы на модели считаем отдельно от разработки.','Document formats, request volume and answer review affect scope. We budget model usage separately from engineering.'),
    question:copy('С чего начать без готовой базы знаний?','Can we start without a knowledge base?'),
    answer:copy('Выберите один тип обращений. На обезличенных примерах проверим, хватает ли материалов для ответа и когда системе нужно запросить уточнение.','Choose one request type. Using anonymised examples, we check when the source material is sufficient and when clarification is needed.'),
    related:'data',
  },
  data:{
    outcome:copy('Согласованные определения показателей, схема источников и отчёт, который можно сверить с исходной системой.','Agreed metric definitions, a source map and a report that can be reconciled with the original system.'),
    cost:copy('Важны глубина истории, частота обновления и число источников с несовпадающими идентификаторами.','History depth, update frequency and inconsistent identifiers across sources drive the estimate.'),
    question:copy('Почему отчёты показывают разные цифры?','Why do reports disagree?'),
    answer:copy('Сверяем часовые пояса, исключённые статусы и повторные события на одном периоде. Затем фиксируем общую формулу расчёта.','We compare time zones, excluded statuses and duplicate events for one period, then document a shared formula.'),
    related:'api',
  },
  design:{
    outcome:copy('Кликабельный прототип, макеты основных состояний и библиотека компонентов с правилами поведения для разработчиков.','A clickable prototype, layouts for key states and a component library with implementation notes.'),
    cost:copy('Считаем уникальные сценарии, роли пользователей, размеры экранов и объём уже готовых компонентов.','We count distinct workflows, user roles and screen sizes, and review existing components.'),
    question:copy('Можно переработать только оформление заказа?','Can we redesign just checkout?'),
    answer:copy('Да. Разберём путь от корзины до подтверждения, включая ошибки оплаты и возврат к прерванному заказу.','Yes. We map the path from cart to confirmation, including payment errors and resuming an interrupted order.'),
    related:'web',
  },
  devops:{
    outcome:copy('Повторяемая сборка, журнал выпусков, мониторинг ключевых сигналов и инструкция по возврату к рабочей версии.','Reproducible builds, a release log, monitoring for key signals and rollback instructions.'),
    cost:copy('Учитываем число сервисов и окружений, допустимое окно остановки и объём переносимых данных.','Service count, environments, allowed downtime and data volume determine migration effort.'),
    question:copy('Нужен ли переезд в другое облако?','Do we need a new cloud provider?'),
    answer:copy('Сначала проверим ограничения текущей инфраструктуры. Часто для первого этапа достаточно автоматизировать выпуск на существующем сервере.','We assess the current infrastructure first. Automating deployments on the existing server can be enough for the first stage.'),
    related:'support',
  },
  mvp:{
    outcome:copy('Рабочая версия для пилотной группы, список проверяемых событий и план решений по итогам теста.','A working release for pilot users, events to measure and a decision plan for the end of the trial.'),
    cost:copy('Чем больше ролей, интеграций и платформ нужно для первой проверки, тем больше объём пилота.','Each additional role, integration and platform in the initial experiment adds to pilot scope.'),
    question:copy('Что можно оставить на второй этап?','What can wait until the second release?'),
    answer:copy('В пилоте магазина можно подтверждать заказ вручную, если цель теста — узнать, готовы ли пользователи оформить покупку.','A pilot store can confirm orders manually if the goal is to learn whether users will complete checkout.'),
    related:'design',
  },
  support:{
    outcome:copy('Реестр проблем с приоритетами, согласованный порядок реакции и отчёт о выпущенных исправлениях.','A prioritised issue list, agreed response procedures and a record of shipped fixes.'),
    cost:copy('Объём зависит от состояния тестов, документации и времени, в которое команде нужно быть на связи.','Test coverage, documentation and required support hours shape the estimate.'),
    question:copy('Возьмёте проект другой команды?','Can you take over an existing project?'),
    answer:copy('Начнём с воспроизведения сборки и проверки доступов. После этого определим, какие изменения можно выпускать в первую очередь.','We start by reproducing the build and checking access, then identify which changes can ship first.'),
    related:'devops',
  },
  telegram:{
    outcome:copy('Рабочий сценарий в Telegram, подключение к вашей системе и инструкция для сотрудников, которые принимают обращения.','A working Telegram flow, a connection to your system and instructions for staff who handle requests.'),
    cost:copy('Оцениваем ветвление диалогов, экраны Mini App, интеграции и обработку повторных обращений.','Conversation branches, Mini App screens, integrations and duplicate request handling affect cost.'),
    question:copy('Когда достаточно бота?','When is a bot enough?'),
    answer:copy('Для записи на услугу с выбором из нескольких вариантов удобны кнопки в чате. Для каталога с фильтрами и корзиной лучше подходит Mini App.','Chat buttons work well for booking a service from a short list. A catalogue with filters and a cart works better as a Mini App.'),
    related:'api',
  },
};

export const scenarios:Record<string,{flow:Pair; limit:Pair; example?:string}> = {
  fintech:{flow:copy('Бухгалтер видит расхождения и открывает исходную операцию из отчёта.','An accountant reviews discrepancies and opens the original transaction from a report.'),limit:copy('Сопоставляем идентификаторы операций, даты расчёта и возвраты в платёжной системе и учёте.','Reconcile transaction IDs, settlement dates and refunds across payments and accounting.'),example:'monetrix'},
  education:{flow:copy('Студент добавляет расписание в календарь и видит перенос занятия без ручной правки.','A student subscribes to a calendar and sees rescheduled classes automatically.'),limit:copy('Учитываем исключения по датам и частоту обновления календаря на устройстве.','Account for date exceptions and calendar refresh intervals on the device.'),example:'rsreu-schedule'},
  ecommerce:{flow:copy('Покупатель выбирает вариант товара и видит доступные пункты выдачи до оплаты.','A shopper selects a variant and sees available pickup points before payment.'),limit:copy('При изменении остатка повторно проверяем резерв и предлагаем доступную замену.','Recheck reservations as stock changes and offer an available substitute.')},
  logistics:{flow:copy('Диспетчер назначает рейс, водитель подтверждает доставку даже при временной потере сети.','A dispatcher assigns a route and a driver records delivery even when offline.'),limit:copy('При возвращении связи события передаются по порядку, без повторного закрытия заказа.','After reconnecting, sync events in sequence without completing an order twice.')},
  'real-estate':{flow:copy('Покупатель сравнивает квартиры и согласует время просмотра с менеджером.','A buyer compares apartments and schedules a viewing with an agent.'),limit:copy('Перед отправкой заявки сверяем доступность объекта и свободное время в CRM.','Check property availability and appointment slots in the CRM before submitting a request.')},
  entertainment:{flow:copy('Игрок открывает событие, смотрит прогресс и возвращается в игру с того же экрана.','A player opens an event, checks progress and resumes the game from the same screen.'),limit:copy('Проверяем обмен событиями с игровым движком и нагрузку интерфейса на слабых устройствах.','Check game engine events and interface performance on lower-end devices.'),example:'grand-mobile-game'},
  healthcare:{flow:copy('Посетитель выбирает специалиста и переносит запись без звонка в регистратуру.','A visitor chooses a specialist and reschedules an appointment without calling reception.'),limit:copy('Согласуем источник расписания, правила временного резерва и доступ сотрудников к данным.','Agree on the source of schedules, temporary holds and staff access to information.')},
  manufacturing:{flow:copy('Мастер смены замечает простой и передаёт инженеру заявку с номером оборудования.','A shift lead spots downtime and sends a maintenance request with the equipment ID.'),limit:copy('Различаем остановку оборудования и пропуск измерения при потере связи с датчиком.','Distinguish a stopped machine from missing readings after sensor disconnection.')},
  startups:{flow:copy('Команда проверяет, сможет ли первый клиент самостоятельно пройти путь от регистрации до заказа.','The team tests whether a first customer can complete signup and place an order independently.'),limit:copy('Заранее определяем событие успеха и отделяем тестовые учётные записи от пользователей пилота.','Define the success event and separate test accounts from pilot users.')},
};
