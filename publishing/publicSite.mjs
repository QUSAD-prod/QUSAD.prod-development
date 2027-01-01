import express from 'express';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';

export function serveSite(app, root) {
  const current = join(root, 'current');
  app.use((_, res, next) => {
    res.set({
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    next();
  });
  // Release status belongs to the editor. A failed rebuild can still serve the last good site.
  app.get('/healthz', async (_, res) => {
    const ready = await stat(join(current, 'index.html')).then(file => file.isFile(), () => false);
    res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).send(ready ? 'ok' : 'not ready');
  });

  // An open tab may request a lazy Vite chunk just after the release switch.
  const immutable = { maxAge: '1y', immutable: true, index: false, redirect: false };
  const lastAssets = express.static(join(root, 'previous', 'assets'), immutable);
  app.use('/assets', express.static(join(current, 'assets'), immutable), (req, res, next) => {
    if (!/^\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2?|webp|png|svg)$/.test(req.path)) return next();
    lastAssets(req, res, next);
  });
  app.use(express.static(current, { maxAge: 0 }));
  app.use((_, res) => res.set('Cache-Control', 'no-store').status(404).sendFile('404.html', { root: current }, error => {
    if (error && !res.headersSent) res.status(503).send('Сайт готовится к запуску.');
  }));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    res.sendStatus([400, 403, 404, 416].includes(error.status) ? error.status : 500);
  });
}
