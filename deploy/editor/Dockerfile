FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --include=optional --no-audit --no-fund
COPY . .
RUN npm run build:admin && mkdir -p .editorial.local/site node_modules/.vite-temp /backups && \
    chown node:node .editorial.local/site node_modules/.vite-temp /backups
USER node
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "publishing/server.mjs"]
