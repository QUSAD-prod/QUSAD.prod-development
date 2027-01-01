FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --include=optional --no-audit --no-fund
COPY . .
RUN npm run build:admin && mv .editorial.local/ui /app/admin-ui && mkdir -p .editorial.local/site node_modules/.vite-temp /backups && \
    chown node:node .editorial.local .editorial.local/site node_modules/.vite-temp /backups
USER node
ENV NODE_ENV=production EDITOR_UI=/app/admin-ui
EXPOSE 8080
CMD ["node", "publishing/server.mjs"]
