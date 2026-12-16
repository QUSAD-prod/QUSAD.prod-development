import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/admin/',
  resolve: { alias: { '@': process.cwd() + '/src' } },
  publicDir: false,
  build: {
    outDir: '.editorial.local/ui',
    rollupOptions: { input: ['publishing/studio.html', 'publishing/login.html'] },
  },
});
