# Разработка

Node.js 24 или 26, npm. Firebase CLI и Java нужны для Firestore-тестов.

| Команда | Назначение |
| --- | --- |
| npm ci | Установка зависимостей |
| npm run dev | Сайт Vite |
| npm run studio | Локальная редакция. Страницы сайта в этом режиме получают один предкомпилированный стилевой файл `/__qusad/studio.css` (кэшируется по mtime), чтобы при открытии не было вспышки без стилей |
| npm run build | Типы и production-сборка |
| npm run preview | Просмотр dist |
| npm run lint | ESLint |
| npm run build:admin | Сборка редакции |
| npm run test:publishing | Тесты публикации |
| npm run test:firestore | Сборка сайта и редакции, все тесты с эмулятором Firestore |
| npm run test:reel | Размеры обложек и индикатора в WebKit по собранной папке dist |
| npm run test:reel -- chrome | Та же проверка в установленном Google Chrome |

После изменений проверяйте /ru/, /en/, phone, tablet, desktop, тёмную и светлую темы. Переменные задаются в .env.local, секреты не коммитятся.
