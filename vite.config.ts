import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        // Отдельная страница, отдаётся на reg.qusad-prod.tech/fuck-you/hihih (см. deploy/edge/Caddyfile)
        fuckYou: fileURLToPath(new URL('./fuck-you.html', import.meta.url)),
        // Универсальная 404: nginx отдаёт её на любой несуществующий путь (deploy/nginx/default.conf)
        notFound: fileURLToPath(new URL('./404.html', import.meta.url)),
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
