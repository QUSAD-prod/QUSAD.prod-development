# syntax=docker/dockerfile:1

# ---------- Сборка ----------
FROM node:24-alpine AS build
WORKDIR /app

# Сначала только манифесты — слой с зависимостями кэшируется, пока они не меняются
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY . .
ARG VITE_NEW_YEAR=false
RUN npm run build

# ---------- Раздача статики ----------
# nginx от непривилегированного пользователя, слушает 8080
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
