# Перенос редакции на ВМ

Комплект запускает один сервер Node 24 в отдельном проекте Docker Compose. Действующий контейнер portfolio продолжает обслуживать сайт до переключения Caddy. Порты контейнера не публикуются на хосте. Нужна существующая сеть edge.

## До запуска

1. Распакуйте архив в отдельный каталог. Не переносите с Mac личные учётные данные Google, .env.local или node_modules. Проверьте контрольную сумму архива.
2. Создайте на сервере /etc/qusad-editor. Процесс в контейнере работает с UID 1000. Предоставьте ему чтение только необходимых файлов секретов. Убедитесь, что этот UID на ВМ не принадлежит постороннему пользователю.
3. Подготовьте /etc/qusad-editor/google.json с серверными Application Default Credentials для qusad-prod-web. Используйте отдельную идентичность с доступом к данным Firestore, например roles/datastore.user. При федерации отдельно смонтируйте источник учётных данных. Проверьте, что сервер читает базу (default). Клиентские правила оставьте закрытыми.
4. Скопируйте deploy/editor/editor.env.example в /etc/qusad-editor/editor.env. В Google Cloud настройте OAuth Web client с JavaScript origin https://qusad-prod.com и впишите публичный GOOGLE_CLIENT_ID. Секрет OAuth не требуется. ENABLE_DISTRIBUTION оставьте false. Не добавляйте серверные секреты в репозиторий.
5. Проверьте размер свободной памяти и диска. При запуске сервер строит сайт из Firestore. Одновременно запускайте только один экземпляр редакции.

## Проверка до переключения

Из корня распакованного комплекта выполните

```sh
docker compose -f compose.editor.yaml config --quiet
docker compose -f compose.editor.yaml up -d --build --wait --wait-timeout 240
docker compose -f compose.editor.yaml exec editor node -e "Promise.all(['/healthz','/ru/','/en/','/ru/articles/','/en/articles/'].map(async path=>{const r=await fetch('http://127.0.0.1:8080'+path); console.log(path,r.status); if(!r.ok)process.exitCode=1}))"
```

Не переключайте домен при ошибках.

## Переключение и откат

Сохраните копию активного Caddyfile. Только в блоке qusad-prod.com замените reverse_proxy portfolio:8080 на reverse_proxy qusad-editor:8080. Оставьте заголовок Host и HTTPS. Не меняйте остальные домены, включая reg.qusad-prod.com. Проверьте конфигурацию через caddy validate, затем примените caddy reload в действующем стеке edge. Проверьте /admin/, /ru/, /en/, /sitemap.xml и закрытый доступ к /admin/api. Остановите редактирование через локальную копию на Mac, пока работает основная редакция.

Для отката верните прежний upstream и перезагрузите Caddy. После проверки старого сайта остановите новый сервис командой docker compose -f compose.editor.yaml stop. Откат трафика не отменяет правки в Firestore или отправленные сообщения. Не удаляйте том с выпусками.

## Каналы

Параметры описаны в PUBLISHING.md. Проверяйте права каждого аккаунта отдельно. До согласования реальных публикаций оставьте отправку отключённой. После смены настроек пересоздайте контейнер. Истёкшие токены необходимо обновлять вручную.
