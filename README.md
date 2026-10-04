# QUSAD.prod — портфолио Flutter-разработчика

Одностраничный сайт-визитка с проектами, опытом работы и контактами. Поддерживает русский и английский языки, а также светлую и тёмную тему.

Прод: <https://qusad-prod.tech>

## Стек

- React 19 + TypeScript, Vite 7
- Чистый CSS: дизайн-токены в `src/styles/theme.css`, без UI-библиотек
- Шрифты Inter, Manrope и JetBrains Mono хранятся локально
- Деплой: Docker (nginx) + docker compose, HTTPS через Caddy

## Разработка

```bash
npm install
npm run dev       # dev-сервер на http://localhost:5173
npm run build     # проверка типов и сборка в dist/
npm run preview   # просмотр собранной версии
npm run lint
```

Нужен Node.js 20.19+ или 22.12+.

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
├── components/       # секции страницы и UI-компоненты (у каждого свой .css)
├── context/          # тема и язык: контекст + провайдер
├── data/
│   ├── data.ts       # ВСЕ данные сайта: о себе, опыт, проекты, образование
│   └── derived.ts    # вычисляемое: сортировки, стаж, возраст, частота технологий
├── hooks/            # scroll-spy и состояние прокрутки для шапки
├── i18n/strings.ts   # тексты интерфейса (ru/en)
├── styles/           # шрифты, токены темы, базовые стили
├── types/            # типы данных
└── utils/            # форматирование дат и склонений, localStorage, hash-ссылки на проекты
deploy/               # конфиги nginx и Caddy для Docker
```

## Как редактировать данные

Всё содержимое лежит в `src/data/data.ts`. Тексты задаются парами `{ ru, en }`.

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
  id: 'project-id',                // уникальный, используется в ссылке #project/project-id
  icon: projectIcon,               // import из src/assets/images/projects (280×280)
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
