import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Слой работает на всех входных HTML, включая 404 и служебную страницу.
// При выключенном флаге не попадает в сборку вообще: ни разметка, ни CSS, ни SVG.
function newYear(): Plugin {
  let enabled = false;
  return {
    name: 'qusad:new-year',
    configResolved(config) {
      enabled = config.env.VITE_NEW_YEAR === 'true';
    },
    transformIndexHtml: {
      order: 'pre',
      handler() {
        if (!enabled) return;
        return [
          { tag: 'link', attrs: { rel: 'stylesheet', href: '/src/new-year/new-year.scss' }, injectTo: 'head' },
          { tag: 'div', attrs: { class: 'winter-sky', 'aria-hidden': 'true', inert: true }, injectTo: 'body' },
          { tag: 'div', attrs: { class: 'winter-lights', 'aria-hidden': 'true', inert: true }, injectTo: 'body' },
        ];
      },
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), newYear()],
  base: '/',
  build: {
    // Иконки загружаются лениво вместе с карточками, даже если весят меньше 4 КБ.
    assetsInlineLimit: (filePath) => filePath.endsWith('.webp') ? false : undefined,
    rollupOptions: {
      input: {
        requestRace: fileURLToPath(new URL('./articles/request-race/index.html', import.meta.url)),
        articles: fileURLToPath(new URL('./articles/index.html', import.meta.url)),
        projects: fileURLToPath(new URL('./projects/index.html', import.meta.url)),
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        // Отдельная страница, отдаётся на reg.qusad-prod.com/fuck-you/hihih (см. deploy/edge/Caddyfile)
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
