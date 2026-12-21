# QUSAD.prod Studio

Двуязычный сайт студии разработки на русском и английском языках. Публичные маршруты используют префиксы `/ru/` и `/en/`. Репозиторий содержит сайт, каталог кейсов, страницы продуктов и локальную редакцию контента.

## Быстрый старт

Требования — Node.js 24 LTS или новее, npm и Git.

```bash
npm install
npm run studio
```

Откройте <http://127.0.0.1:5180/ru/>. Локальная редакция доступна на <http://127.0.0.1:5180/admin/>. Не открывайте порт редакции наружу.

## Команды

| Команда | Назначение |
| --- | --- |
| `npm run studio` | Vite и локальная редакция |
| `npm run dev` | Обычный Vite-сервер |
| `npm run build` | Проверка типов и production-сборка в `dist/` |
| `npm run preview` | Просмотр готовой сборки |
| `npm run lint` | ESLint |
| `npm run build:admin` | Сборка редакции |
| `npm run test:publishing` | Тесты редакции и публикации |
| `npm run test:firestore` | Тесты с Firestore emulator |
| `npm run studio:firestore` | Редакция с Firestore |

Перед изменениями запускайте `npm run build`, `npm run lint` и релевантные тесты.

## Публичные разделы

Главная — `/ru/`, услуги — `/ru/services/`, отрасли — `/ru/industries/`, кейсы — `/ru/projects/`, продукты — `/ru/products/`, студия — `/ru/studio/`, команда — `/ru/team/`, блог — `/ru/articles/`, бриф — `/ru/brief/`, контакты — `/ru/contact/`. Для английской версии замените `ru` на `en`. `/admin/` — закрытая редакция.

## Скриншоты

Рабочие снимки размещайте в `docs/screenshots/`. Для них зарезервированы `home-ru.webp`, `home-en.webp`, `projects.webp`, `project-detail.webp`, `product.webp`, `editor.webp`, `mobile-project.webp` и `tablet-project.webp`. Эти файлы не нужны для сборки.

## Настройки аналитики

Пока `analytics` в `src/domain/analytics.ts` равен `null`, счётчик и баннер согласия отключены. Страницы `/ru/cookies/` и `/ru/privacy/` и их английские версии доступны из футера.

При подключении сервиса укажите поставщика, цель и описание обработки на двух языках, включая данные, получателей, сроки и используемые cookie. Загружайте SDK только внутри `start()` после согласия. Функция очистки должна отменить отложенный запуск, остановить передачу и удалить необязательные cookie. При смене поставщика или условий меняйте `version`. Проверьте сетевые запросы до выбора, после отказа, разрешения и отзыва. Не передавайте содержимое форм, контакты и параметры URL.

## Новогодняя тема

`VITE_NEW_YEAR=true` включает снег, гирлянды, шапку логотипа и декор на всех HTML-входах, включая языковой редирект и 404.

```bash
VITE_NEW_YEAR=true npm run dev -- --host 127.0.0.1
VITE_NEW_YEAR=true npm run build
```

Флаг применяется во время сборки. Системное ограничение движения и переключатель «Без анимаций» отключают движение.

## Структура

```text
src/components/     React-компоненты и локальные SCSS-файлы
src/context/        язык, тема и состояние интерфейса
src/data/            проекты, услуги и профиль
src/i18n/            переводы RU/EN
src/styles/          токены, темы, сетка и анимации
src/new-year/        сезонное оформление
publishing/          редакция, публикации и тесты
public/              изображения и статические файлы
deploy/              Docker, nginx и Caddy
docs/                инструкции и handoff
```

## Инструкции

[Handoff](docs/HANDOFF.md) · [Разработка](docs/DEVELOPMENT.md) · [Архитектура](docs/ARCHITECTURE.md) · [Чеклист выпуска](docs/RELEASE-CHECKLIST.md) · [Редакция](PUBLISHING.md) · [Деплой](DEPLOY.md)

## Безопасность

Не коммитьте `.env`, ключи, OAuth-файлы, сервисные credentials, `.enc`, `.key` и `.editorial.local/`. Production-деплой выполняется только после проверки собранного `dist/`.

## Лицензия

MIT. Автор проекта — QUSAD.prod.
