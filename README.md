# QUSAD.prod Studio

Сайт студии на русском и английском языках. Основные маршруты начинаются с `/ru/` или `/en/`. Старые адреса сохраняют путь, параметры и якорь при выборе языка.

## Быстрый старт

После установки зависимостей запустите `npm run studio`. Откройте [главную](http://127.0.0.1:5180/ru/), [карту сайта](http://127.0.0.1:5180/ru/sitemap/) или [локальную редакцию](http://127.0.0.1:5180/admin/). В этом режиме редакция работает без авторизации на вашем компьютере. Оставляйте порт доступным только локально.

[Работа с контентом](PUBLISHING.md) · [Что проверять перед выпуском](docs/STUDIO-STATUS.md) · [Развёртывание](DEPLOY.md)

Прод: <https://qusad-prod.com>

## Стек

- React 19 + TypeScript, Vite 7
- Sass (SCSS), CSS-переменные для тем и миксины для адаптивной вёрстки
- Шрифты Geist и JetBrains Mono хранятся локально
- Деплой: Docker (nginx) + docker compose, HTTPS через Caddy

## Разработка

```bash
npm install
npm run dev       # dev-сервер на http://localhost:5173
npm run build     # проверка типов и сборка в dist/
npm run preview   # просмотр собранной версии
npm run lint
```

Для редакции и тестов используйте Node.js 24 или 26 с поддержкой прямого запуска TypeScript.

## Новогоднее оформление

Единственный переключатель в корневом `.env`: `VITE_NEW_YEAR=true` включает снег, гирлянду, шапку на логотипе и подвески на главной. `VITE_NEW_YEAR=false` или отсутствие переменной полностью убирает оформление. Флаг публичный, передавать секреты через него нельзя.

- Для локального просмотра перезапустите `npm run dev`. Разовый запуск на macOS без редактирования файла: `VITE_NEW_YEAR=true npm run dev -- --host 127.0.0.1`.
- Для готовой статики нужна повторная сборка `npm run build`. Vite применяет флаг во время сборки, не в браузере. В Docker Compose он передаётся только как аргумент сборки веб-образа. Перезапуска существующего nginx без пересборки недостаточно.
- Стиль подключается на все страницы через HTML-хук `vite.config.ts`; рисунки и стили лежат в `src/new-year/`. Движение отключается системным ограничением анимаций и переключателем «Без анимаций» внизу сайта.

## Языковые маршруты и публикации

Каждый публичный маршрут получает две HTML-страницы. Например, `/ru/projects/` и `/en/projects/`. Язык в URL имеет приоритет. На старых адресах небольшой скрипт выбирает сохранённый язык, затем основной язык браузера (русский или английский для остальных). Без JavaScript остаются обе ссылки.

Шаблоны в корне, `projects/`, `articles/` и `services/` содержат русскую версию. Статические переводы хранятся в `src/i18n/static.en.json`, тексты React — в `src/i18n/strings.ts` и данных компонентов. Добавляйте HTML-входы в `vite.config.ts`. При сборке плагин создаёт языковые страницы, старые точки входа и итоговый `dist/sitemap.xml` с учётом публикаций. В `public/sitemap.xml` хранится начальный список без статей.

Для редакции с базой `qusad-prod-web` запустите `npm run studio:firestore` и откройте <http://localhost:5190/admin/>. Автономный режим доступен через `npm run studio` по адресу <http://127.0.0.1:5180/admin/>. После сборки выполните `npm run test:publishing` на Node.js 22.18+ либо 24+. Для сборки из Firestore используйте `npm run build:firestore`. Подробности и план выкладки — в [PUBLISHING.md](PUBLISHING.md).

## Деплой через Docker

Образ собирается в два этапа: сначала Node собирает статику, затем `nginx-unprivileged` её раздаёт (порт 8080, без root). В nginx уже настроены gzip, вечный кэш для `/assets/*`, `no-cache` для `index.html`, заголовки безопасности и `/healthz` для healthcheck.

> **Сервер вместе с Remnawave** (панель только через Tailscale, общий Caddy на 80/443): пошаговая инструкция в [DEPLOY.md](DEPLOY.md).

### Только сайт (HTTP)

Этот вариант подходит, если перед сайтом уже стоит свой reverse proxy (nginx, Traefik и т. п.).

```bash
cp .env.example .env          # при необходимости поменяйте HTTP_PORT / HTTP_BIND
docker compose up -d --build
curl http://localhost:8080/healthz   # → ok
```

Без compose:

```bash
docker build -t qusad-portfolio .
docker run -d --name qusad-portfolio -p 8080:8080 --restart unless-stopped qusad-portfolio
```

### С HTTPS (Caddy + Let's Encrypt)

1. Направьте A/AAAA-запись домена на сервер и откройте порты 80 и 443.
2. В `.env` укажите `DOMAIN=ваш.домен` и `HTTP_BIND=127.0.0.1`, чтобы сайт не был доступен снаружи по голому HTTP.
3. Запустите:

```bash
docker compose --profile tls up -d --build
```

Caddy сам выпустит и будет продлевать сертификат. Сертификаты хранятся в volume `caddy_data`.

### Обновление

```bash
git pull
docker compose --profile tls up -d --build   # или без --profile tls
docker image prune -f
```

## Структура

```text
src/
├── components/       # секции страницы и UI-компоненты (у каждого свой .scss)
├── context/          # тема и язык: контекст + провайдер
├── data/
│   ├── data.ts       # данные сайта: о себе, опыт, проекты, образование
│   └── derived.ts    # вычисляемое: сортировки, стаж, возраст, частота технологий
├── hooks/            # scroll-spy и состояние прокрутки для шапки
├── i18n/strings.ts   # тексты интерфейса (ru/en)
├── styles/           # шрифты, токены темы, базовые стили
├── types/            # типы данных
└── utils/            # форматирование дат и склонений, localStorage, hash-ссылки на проекты
deploy/               # конфиги nginx и Caddy для Docker
```

## Как добавить секцию

Компонент `App` подключает общие стили, шапку, подвал, тему и язык. Для нового блока используйте `Section`. Он добавляет контейнер, отступы, заголовок и связь через `aria-labelledby`. Пункт меню добавляется один раз в `src/components/navigation.ts`.

```tsx
<Section id="articles" title={t('articles.title')}>
  <div className="articles" data-reveal="rise">{children}</div>
</Section>
```

Добавьте переводы ключа в `src/i18n/strings.ts`. Атрибут `data-reveal` принимает `rise` для подъёма, `fade` для появления на месте и `title` для заголовков. Хук `useReveals` подхватывает и динамически добавленные элементы внутри `main`.

### Стили

- `src/styles/index.scss` подключает глобальные правила один раз на страницу. Отдельные HTML-страницы без `App` импортируют этот файл в своей точке входа.
- В `_tokens.scss` собраны размеры, шрифты и отступы, в `_themes.scss` — значения для светлой и тёмной тем. Цвета компонентов задавайте через CSS-переменные.
- Каркас страницы и типографика секций находятся в `_layout.scss`. Кнопки и раскрывающиеся блоки описаны в `_controls.scss`, метки и чипы в `_primitives.scss`.
- Стили конкретного компонента лежат рядом с его TSX. Импортируйте в них `tools` через `@use`. Этот модуль экспортирует миксины и функции без повторного вывода глобального CSS.
- Все пороги ширины заданы в `tools/_breakpoints.scss`. Для JavaScript доступен экспорт из `breakpoints.module.scss`. Правило `down` включает указанную границу, `above` начинается сразу после неё.

```scss
@use '@/styles/tools' as ui;

.articles {
  @include ui.row(var(--gap), $wrap: wrap);
  color: var(--text);

  @include ui.down(phone) {
    flex-direction: column;
    align-items: stretch;
  }
}
```

Готовая карточка `ProjectCard` принимает `entry` из `src/data/derived.ts` и уровень заголовка `heading` (`h2` или `h3`). Для адаптации к ширине колонки у родителя карточки должен быть `container-type: inline-size`.

## Как редактировать данные

Проекты компаний и профиль лежат в `src/data/data.ts`. Собственные работы и открытые пакеты добавляйте в `src/data/independent.ts` с указанием `attribution`. Начальную подборку задаёт `featuredProjects` в `src/data/derived.ts`. После публикации настроек приоритет получает раздел «Страницы → Кейсы». Тексты задаются парами `{ ru, en }`.

**Опыт работы**: в периоде указываются только месяцы, отображение и длительность считаются автоматически:

```ts
{
  id: 'company',
  start: '2025-11',     // YYYY-MM
  end: '2026-03',       // не указывать, если работа продолжается
  ...
}
```

**Проект** добавляется в `projects` нужного места работы:

```ts
{
  id: 'project-id',                // уникальный slug для /ru/projects/project-id/ и /en/projects/project-id/
  icon: '/project-icons/name.webp', // файл из public/project-icons (280×280)
  title: { ru: 'Название - подзаголовок', en: 'Title - subtitle' },  // « - » делит на название и подзаголовок
  description: { ru: '...', en: '...' },
  detailedDescription: { ru: '...', en: '...' },
  technicalChallenges: { ru: '...', en: '...' },
  problemSolved: { ru: '...', en: '...' },
  technologies: ['Flutter', 'Dart', 'Bloc'],
  badges: ['favorite'],            // 'favorite' | 'first-flutter' | 'first-freelance' | 'most-complex'
  links: [{ label: 'App Store', url: 'https://...' }],
  year: 2025,
}
```

**Резюме PDF**: положите файл в `public/` и укажите `resumeUrl: '/имя-файла.pdf'` в `personalInfo`. Тогда на первом экране появится кнопка «Резюме (PDF)».

Возраст и стаж считаются от `birthDate` и `careerStart`. Блок «Flutter-экосистема» собирается из `technologies` всех проектов.

## Лицензия

MIT. Автор — QUSAD.prod (Дмитрий Островский).
