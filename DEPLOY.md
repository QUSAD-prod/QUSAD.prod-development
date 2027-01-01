# Деплой на VPS рядом с Remnawave

Пошаговая инструкция: портфолио открыто всем на `qusad-prod.com`, а панель Remnawave доступна только из вашей сети Tailscale.

## Как это устроено

```text
Интернет ──► :80 / :443  Caddy (стек /opt/edge)
               ├─ qusad-prod.com          → контейнер портфолио   (сеть edge)
               ├─ schedule.qusad-prod.com → расписание РГРТУ      (сеть edge)
               └─ sub.example.com          → страница подписок     (сеть remnawave-network)

Tailnet  ──► https://vps.tailXXXX.ts.net  →  tailscale serve  →  127.0.0.1:3000  →  панель Remnawave
```

| Что | Где доступно | Как |
| --- | --- | --- |
| Портфолио | интернет | Caddy, сертификат Let's Encrypt |
| Страница подписок (необязательно) | интернет | Caddy, свой поддомен |
| Панель Remnawave | только tailnet | `tailscale serve`, сертификат `*.ts.net` от Tailscale |
| SSH | только tailnet | Tailscale SSH |
| Postgres, Valkey, метрики | только сам сервер | `127.0.0.1` или вообще без портов |

Три правила, на которых держится схема:

1. **Наружу открыты только 80 и 443.** Остальные порты публикуются на `127.0.0.1` или не публикуются вовсе.
2. **UFW не защищает порты Docker.** Docker пишет свои правила iptables в обход UFW, поэтому `ports: "3000:3000"` откроет порт в интернет, даже если UFW его «закрыл». Защищает только привязка к `127.0.0.1`.
3. **У панели нет публичного DNS.** Её адрес `*.ts.net` разрешается только внутри tailnet, поэтому сканеры и логи Certificate Transparency её не находят.

> Если панель доступна только в tailnet, ссылки на подписки вида `панель/api/sub/...` у клиентов VPN работать не будут. Если подписки нужны снаружи, публикуется только страница подписок на отдельном поддомене. Она ходит в панель по внутренней docker-сети. Remnawave не работает на подпути (`/sub`), поэтому нужен именно отдельный поддомен.

---

## 0. Что понадобится

- VPS на Ubuntu 22.04/24.04 или Debian 12 с root или sudo.
- DNS-записи, указывающие на публичный IP сервера:
  - `A` для `qusad-prod.com`, а также `AAAA`, если у сервера есть IPv6;
  - `A` для `schedule.qusad-prod.com` (расписание РГРТУ, шаг 7);
  - `A` для поддомена подписок, если он нужен. Это может быть любой ваш домен, не обязательно `qusad-prod.com`.
- Аккаунт Tailscale. В [админке](https://login.tailscale.com/admin/dns) на вкладке **DNS** включите **MagicDNS** и **HTTPS Certificates**.
- Входящие 80/tcp, 443/tcp и 443/udp, открытые у хостинг-провайдера (security group или firewall в панели хостера), если он у вас есть.

Ниже `vps.tailXXXX.ts.net` — полное имя сервера в tailnet, а `sub.example.com` — домен подписок. Подставьте свои значения.

## 1. Docker

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sudo sh
docker compose version   # нужна 2.24.4 или новее
```

## 2. Tailscale

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up --ssh
```

Узнайте полное имя сервера в tailnet:

```bash
sudo apt install -y jq
tailscale status --json | jq -r .Self.DNSName   # → vps.tailXXXX.ts.net.  (точку в конце не пишите)
```

Проверьте с ноутбука, подключённого к Tailscale: `ssh root@vps`. Подключение должно пройти через Tailscale SSH. **Пока этот вход не работает, SSH на публичном IP не закрывайте.**

## 3. Панель Remnawave

Установка по [официальной инструкции](https://docs.rw/install/remnawave-panel):

```bash
mkdir -p /opt/remnawave && cd /opt/remnawave
curl -o docker-compose.yml https://raw.githubusercontent.com/remnawave/backend/refs/heads/main/docker-compose-prod.yml
curl -o .env https://raw.githubusercontent.com/remnawave/backend/refs/heads/main/.env.sample

# секреты
sed -i "s/^APP_SECRET=.*/APP_SECRET=$(openssl rand -hex 64)/" .env
sed -i "s/^METRICS_PASS=.*/METRICS_PASS=$(openssl rand -hex 64)/" .env
sed -i "s/^WEBHOOK_SECRET_HEADER=.*/WEBHOOK_SECRET_HEADER=$(openssl rand -hex 32)/" .env

# пароль Postgres
pw=$(openssl rand -hex 24) && sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$pw/" .env \
  && sed -i "s|^\(DATABASE_URL=\"postgresql://postgres:\)[^\@]*\(@.*\)|\1$pw\2|" .env
```

> `WEBHOOK_SECRET_HEADER` должен быть ровно 64 символа (`a-z`, `A-Z`, `0-9`). `openssl rand -hex 32` даёт как раз 64.

Откройте `.env` и укажите домены:

```bash
nano .env
```

```env
PANEL_DOMAIN=vps.tailXXXX.ts.net
FRONT_END_DOMAIN=vps.tailXXXX.ts.net

# Если будет публичная страница подписок (шаг 5):
SUB_PUBLIC_DOMAIN=sub.example.com
# Если подписки снаружи не нужны:
# SUB_PUBLIC_DOMAIN=vps.tailXXXX.ts.net/api/sub
```

Порты в `docker-compose.yml` **не меняйте**: там уже `127.0.0.1:3000`, `127.0.0.1:3001` и `127.0.0.1:6767`.

```bash
docker compose up -d
docker compose ps          # remnawave, remnawave-db, remnawave-redis — healthy
```

Compose создаст docker-сеть `remnawave-network`. Она понадобится Caddy.

## 4. Открыть панель в tailnet

```bash
sudo tailscale serve --bg http://127.0.0.1:3000
tailscale serve status
```

Теперь панель открывается по адресу `https://vps.tailXXXX.ts.net` с любого устройства в вашем tailnet. Первое открытие может занять несколько секунд, пока выпускается сертификат. Настройка переживает перезагрузку.

Remnawave требует работать за reverse proxy с HTTPS. `tailscale serve` это требование закрывает: он завершает TLS и передаёт заголовки `X-Forwarded-For`, `X-Forwarded-Proto` и `X-Forwarded-Host`.

Зарегистрируйте администратора сразу после запуска: первый, кто откроет панель, становится админом.

## 5. Страница подписок (необязательно)

Этот шаг нужен, только если клиенты VPN получают подписки по ссылке. Подробности в [документации](https://docs.rw/install/subscription-page/bundled).

**Шаг 1.** В панели: **Settings → API Tokens** → создайте токен.

**Шаг 2.** Создайте стек:

```bash
mkdir -p /opt/remnawave/subscription && cd /opt/remnawave/subscription

cat > docker-compose.yml <<'EOF'
services:
  remnawave-subscription-page:
    image: remnawave/subscription-page:latest
    container_name: remnawave-subscription-page
    hostname: remnawave-subscription-page
    restart: always
    env_file:
      - .env
    # Портов на хосте нет: Caddy ходит в контейнер по сети remnawave-network
    networks:
      - remnawave-network

networks:
  remnawave-network:
    external: true
EOF

cat > .env <<'EOF'
APP_PORT=3010
REMNAWAVE_PANEL_URL=http://remnawave:3000
REMNAWAVE_API_TOKEN=ВСТАВЬТЕ_ТОКЕН
TRUST_PROXY=1
EOF

nano .env    # вставьте токен
docker compose up -d
```

**Шаг 3.** Если `SUB_PUBLIC_DOMAIN` в `/opt/remnawave/.env` меняли после запуска, перезапустите панель:

```bash
cd /opt/remnawave && docker compose up -d --force-recreate remnawave
```

## 6. Общий Caddy (стек edge)

Конфиги лежат в репозитории портфолио, поэтому сначала клонируем его:

```bash
git clone https://github.com/QUSAD-prod/QUSAD.prod-development.git /opt/portfolio
cp -r /opt/portfolio/deploy/edge /opt/edge
cd /opt/edge
nano Caddyfile
```

В `Caddyfile`:

- блок `qusad-prod.com` оставьте как есть;
- в блоке `sub.example.com` замените домен на свой. Если шаг 5 пропустили, удалите блок целиком: иначе Caddy будет безуспешно пытаться выпустить для него сертификат.

```bash
docker compose up -d
docker compose logs -f caddy     # дождитесь "certificate obtained successfully", выход — Ctrl+C
```

Пока портфолио не запущено, `qusad-prod.com` будет отдавать 502. Это нормально.

## 7. Портфолио

```bash
cd /opt/portfolio
cp .env.example .env
echo 'COMPOSE_FILE=compose.yaml:compose.server.yaml' >> .env
docker compose up -d --build
docker compose ps                # web — healthy
```

Файл `compose.server.yaml` отключает встроенный Caddy (профиль `standalone-tls`), убирает публикацию портов и подключает контейнер к сети `edge` под именем `portfolio`. TLS обслуживает общий Caddy. Переменная `DOMAIN` задаёт домен входа в редакцию и должна совпадать с доменом в Caddy. Оставьте `qusad-prod.com` для основного сайта.

### Сайт и админка одним запуском

На уже настроенном сервере сохраните существующий `.env` и выполните из каталога проекта

```bash
docker compose up -d --build --wait --wait-timeout 240
docker compose exec web cat .editorial.local/admin-password
```

Первая команда поднимает сайт и редакцию в сервисе `web`. Вторая показывает сгенерированный пароль для [входа в редакцию](https://qusad-prod.com/admin/). Сохраните его в менеджере паролей. Если в окружении Compose задан `GOOGLE_CLIENT_ID`, вход доступен только через Google и пароль не создаётся. Файл Vite `.env.local` Compose сам не читает.

Публикация страниц и статей запускает сборку автоматически. При ошибке смотрите `docker compose logs --tail=80 web`. Черновики, медиа, пароль и выпуски сохраняются в томе `editorial`. Делайте резервные копии тома, храните их закрыто. Не используйте `docker compose down -v`. Для смены пароля при файловом входе выполните `docker compose exec web rm .editorial.local/admin-password`, затем выполните `docker compose restart web` и заново получите пароль.

Первый запуск создаёт независимое файловое хранилище. Данные с Mac и из Firestore туда автоматически не переносятся. Для облачной редакции с журналом, заявками и интеграциями подготовьте ключ и настройки по разделу «До запуска» в [инструкции редакции](deploy/editor/README.md). Добавьте `:compose.firestore.yaml` в конец `COMPOSE_FILE` в `.env` (за общим Caddy получится `COMPOSE_FILE=compose.yaml:compose.server.yaml:compose.firestore.yaml`). Выполните ту же команду запуска и войдите через Google. Облачный режим использует отдельный том выпусков. Не запускайте параллельно старый проект `compose.editor.yaml` с той же базой.

### Прямой деплой без сторонних контейнеров

Базовый `compose.yaml` самодостаточен: `web` + собственный Caddy с сертификатами Let's Encrypt. Внешних сетей и сторонних контейнеров (Remnawave, общий edge и т.п.) не требует — шаги 3–6 пропускаются, `COMPOSE_FILE` в `.env` не добавляется:

```bash
cd /opt/portfolio
cp .env.example .env    # DOMAIN=qusad-prod.com; A-запись домена должна указывать на этот сервер
docker compose up -d --build
docker compose logs -f caddy    # дождитесь "certificate obtained successfully", выход — Ctrl+C
curl -sI https://qusad-prod.com | head -1   # HTTP/2 200
```

Caddy публикует 80/443 (адрес привязки — `HTTP_BIND`), `web` наружу портов не имеет и доступен только внутри стека. HTTP автоматически редиректится на HTTPS.

Проверка:

```bash
curl -sI https://qusad-prod.com | head -1    # HTTP/2 200
```

В этом режиме сеть стека называется `qusad-portfolio_default`. К ней подключается
расписание РГРТУ (репозиторий `rsreu-rasp-icloud`, `PROXY_NETWORK=qusad-portfolio_default`):
блок `schedule.qusad-prod.com → rsreu-schedule:8080` уже есть в `deploy/caddy/Caddyfile`.
Деплой расписания — в его README; после правок Caddyfile:

```bash
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

### Расписание РГРТУ (rsreu-rasp-icloud)

Отдельный репозиторий, тот же Caddy: контейнер `rsreu-schedule` подключается
к сети прокси, Caddy проксирует `schedule.qusad-prod.com → rsreu-schedule:8080`
(блок уже есть и в `deploy/caddy/Caddyfile`, и в `deploy/edge/Caddyfile`).
Нужна A-запись `schedule` на IP сервера. Ничего дополнительно устанавливать не надо.

```bash
git clone <репозиторий rsreu-rasp-icloud> /opt/rsreu-rasp-icloud
cd /opt/rsreu-rasp-icloud
cp .env.example .env
nano .env    # ADMIN_PASSWORD обязательно; PUBLIC_BASE_URL=https://schedule.qusad-prod.com
mkdir -p data && chown 1000:1000 data   # контейнер работает под 1000:1000
docker compose up -d --build
docker compose ps               # schedule — healthy
```

В `.env` уже выставлено `APP_BASE_PATH=/`, `TRAEFIK_ENABLE=false` и сеть прокси:
`PROXY_NETWORK=qusad-portfolio_default` для standalone-режима (шаг 7) или
`PROXY_NETWORK=edge`, если поднят общий стек edge (шаг 6).
Если блок `schedule.qusad-prod.com` в Caddyfile добавляли после запуска Caddy — перечитайте конфиг без простоя:

```bash
# standalone:
cd /opt/QUSAD.prod-development && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
# общий edge:
cd /opt/edge && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

Студенты получают календарь на `https://schedule.qusad-prod.com/join` (без пароля),
админ-панель — `/login` под `ADMIN_PASSWORD`. Данные и ежедневные бэкапы лежат
в `/opt/rsreu-rasp-icloud/data/`. Если расписание не нужно — удалите блок
`schedule.qusad-prod.com` из Caddyfile, иначе Caddy будет пытаться выпустить
для него сертификат.

## 8. Firewall

Делайте это **только после того, как проверили вход через Tailscale SSH (шаг 2)**.

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH              # временно, страховка
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp              # HTTP/3
sudo ufw allow 41641/udp            # прямые соединения Tailscale (без него трафик пойдёт через релеи)
sudo ufw allow in on tailscale0     # всё внутри tailnet
sudo ufw enable
```

Ещё раз зайдите на сервер через Tailscale (`ssh root@vps`) и после этого закройте публичный SSH:

```bash
sudo ufw delete allow OpenSSH
```

Проверьте порты, которые публикует Docker (UFW их не защищает):

```bash
docker ps --format 'table {{.Names}}\t{{.Ports}}'
sudo ufw status verbose
```

Должно получиться так:

- `0.0.0.0` и `[::]` есть только у `edge-caddy`, и только на портах 80 и 443;
- у `remnawave` и `remnawave-db` порты привязаны к `127.0.0.1`;
- у портфолио, `remnawave-redis` и страницы подписок портов нет.

## 9. Финальная проверка

С телефона **без** Tailscale, через мобильный интернет:

- [ ] `https://qusad-prod.com` открывается, замок в адресной строке есть.
- [ ] `https://vps.tailXXXX.ts.net` не открывается (имя не разрешается).
- [ ] `http://<IP сервера>:3000` не открывается.
- [ ] Ссылка на подписку `https://sub.example.com/<shortUuid>` открывается (если делали шаг 5).

С устройства **в** tailnet:

- [ ] `https://vps.tailXXXX.ts.net` открывает панель.
- [ ] `ssh root@vps` пускает.

## Обновления

```bash
# портфолио
cd /opt/portfolio && git pull && docker compose up -d --build && docker image prune -f

# расписание РГРТУ
cd /opt/rsreu-rasp-icloud && git pull && docker compose up -d --build && docker image prune -f

# Remnawave (+ страница подписок)
cd /opt/remnawave && docker compose pull && docker compose up -d
cd /opt/remnawave/subscription && docker compose pull && docker compose up -d

# Caddy
cd /opt/edge && docker compose pull && docker compose up -d
# после правок Caddyfile — без простоя:
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

## Бэкап базы Remnawave

```bash
docker exec remnawave-db pg_dump -U postgres postgres | gzip > /root/remnawave-$(date +%F).sql.gz
```

Храните копии вне сервера. Вместе с базой сохраните `/opt/remnawave/.env`: без `APP_SECRET` восстановленная база бесполезна.

## Если что-то не работает

| Симптом | Куда смотреть |
| --- | --- |
| Caddy не получает сертификат | `docker logs edge-caddy`. Проверьте A-запись домена (`dig +short qusad-prod.com`) и что 80/443 открыты у хостера. |
| `qusad-prod.com` отдаёт 502 | Портфолио не запущено или не в сети `edge`: `cd /opt/portfolio && docker compose ps`, `docker network inspect edge`. |
| `schedule.qusad-prod.com` отдаёт 502 | Расписание не запущено или не в сети прокси: `cd /opt/rsreu-rasp-icloud && docker compose ps`, `docker network inspect qusad-portfolio_default` (или `edge`). |
| `rsreu-schedule` в Restarting (1) | `docker compose logs --tail=20 schedule`. Частое: `data/` принадлежит root — `chown -R 1000:1000 data`; или пустой `ADMIN_PASSWORD` в `.env`. |
| Caddy не получает сертификат для `schedule` | Нет A-записи `schedule.qusad-prod.com` или расписание не деплоилось — удалите блок из Caddyfile и сделайте `caddy reload`. |
| Caddy не стартует: `network remnawave-network not found` | Сначала запустите Remnawave (шаг 3), потом edge. |
| `compose.server.yaml`: ошибка про `!reset` | Обновите Docker Compose до 2.24.4+ (`curl -fsSL https://get.docker.com \| sudo sh`). |
| Браузер: «не удаётся найти сервер» для `*.ts.net` | Адрес должен быть ровно `<машина>.<tailnet>.ts.net`: поддомены вида `panel.<машина>…` MagicDNS не поддерживает. Устройство должно быть подключено к Tailscale. Чтобы получить адрес `panel.<tailnet>.ts.net`, переименуйте машину в `panel` в админке, затем выполните `sudo tailscale serve reset` и снова шаг 4. |
| Имя разрешается, но «не удаётся подключиться» | `tailscale serve` не запущен: `tailscale serve status`, повторите шаг 4. |
| Панель по `*.ts.net` не открывается | `tailscale serve status`. Включены ли MagicDNS и HTTPS Certificates в админке? Подключено ли устройство к tailnet? |
| По `*.ts.net` открывается сайт вместо панели или ошибка сертификата | Вынесите панель на другой порт: `sudo tailscale serve --bg --https=8443 http://127.0.0.1:3000` и откройте `https://vps.tailXXXX.ts.net:8443`. |
| Подписки отдают 502 | Страница подписок не в `remnawave-network` или неверный токен: `cd /opt/remnawave/subscription && docker compose logs`. |

## Ноды и другие сервисы

- **Ноды на других серверах.** Добавьте их в tailnet и укажите в панели их адрес `100.x.y.z`. Тогда порт ноды (`NODE_PORT`) можно закрыть от интернета и оставить открытым только на `tailscale0`.
- **Бот или бэкенд, который ходит в API панели.** Подключите его сервер в tailnet и обращайтесь к `https://vps.tailXXXX.ts.net`.
- **Нода с Xray на 443 на этом же VPS.** Порт 443 занят Caddy, поэтому схема нужна другая: Xray на 443 и Reality с `target` на Caddy (self-steal) или SNI-роутинг. Эта инструкция такой вариант не покрывает.

## Проверка выпуска сайта студии

Основной Compose запускает сервер редакции. Отдельная сборка корневого Dockerfile по-прежнему даёт статический nginx. В режиме серверной редакции адрес активной сборки задаёт ссылка `.editorial.local/site/current`. Сервер собирает обе локали в отдельном каталоге и проверяет страницы из XML-карты, поиск, H1, canonical, hreflang, внутренние файлы и ссылки. При ошибке текущая версия остаётся на месте. Проверка готовности сервера доступна на `/healthz`.

Для проверки готовой локальной статики из корня проекта выполните

```bash
node --input-type=module -e "import { verifyRelease } from './publishing/jobs.mjs'; await verifyRelease('dist')"
```

Если нужно временно вернуть предыдущий выпуск серверной редакции, приостановите автоматические сборки и публикации, проверьте наличие ссылок `current` и `previous` в каталоге выпусков. В том же окружении с доступом к тому же каталогу выполните

```bash
node --input-type=module -e "import { rollback } from './publishing/jobs.mjs'; await rollback('.editorial.local/site')"
```

Команда проверит предыдущий выпуск и переключит ссылки. Содержимое Firestore она не изменит. Следующая сборка, в том числе при перезапуске процесса, заново возьмёт опубликованные данные из базы. Для устойчивого возврата страницы восстановите нужную версию в истории редакции и опубликуйте её. Переключение сборки не отменяет внешние публикации. Этот механизм относится только к серверной редакции.

### Проверка robots.txt

В режиме edge перенесите HTTP-блок из `deploy/edge/Caddyfile` в действующий `/opt/edge/Caddyfile`, сохранив настройки остальных доменов. Укажите для `/robots.txt` тот же upstream, который обслуживает HTTPS основного сайта. Если HTTP-блок уже есть, объедините правила в нём. Пересборка контейнера сайта сама по себе не обновляет общий Caddy.

В каталоге активного стека Caddy выполните

```sh
docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile &&
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

Из корня репозитория запустите `node deploy/check-robots.mjs` с внешней машины. Проверка не следует редиректам. Оба запроса должны вернуть 200, text/plain и содержимое public/robots.txt. Затем в Яндекс Вебмастере проверьте ответ сервера для того же адреса и протокола, которые указаны в предупреждении.
