# Архитектура

    HTML entry -> Vite -> React -> components + data + context -> Sass
                          -> publishing -> ru/en HTML -> dist/

- src/components — интерфейс и локальные стили.
- src/data — проекты, продукты, профиль и медиа.
- src/context — язык и тема.
- src/hooks — движение и состояние.
- src/styles — токены, темы и адаптивность.
- src/new-year — сезонные ассеты.
- publishing — шаблоны, редакция, публикации и тесты.

Публичные маршруты выпускаются для RU и EN. Корень выбирает локаль. VITE_NEW_YEAR=true добавляет сезонные слои при сборке. Reduced motion отключает необязательные эффекты.
