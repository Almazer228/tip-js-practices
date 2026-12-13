import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion = '0.0.0-local' } = {}) {
  if (!store || typeof store.ping !== 'function') {
    throw new TypeError('Для health endpoints требуется хранилище с методом ping.');
  }
  const router = Router();
  router.get('/live', (_req, res) => res.status(200).json({ status: 'ok' }));
  router.get('/ready', async (_req, res) => {
    try {
      if (await store.ping()) {
        return res.status(200).json({ status: 'ready', version: releaseVersion });
      }
    } catch (_error) {
      // Не раскрываем детали драйвера или подключения.
    }
    return res.status(503).json({ status: 'not_ready', version: releaseVersion });
  });
  return router;
}
