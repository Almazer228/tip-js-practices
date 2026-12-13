import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { createPostgresStore } from './store.js';

let pool;
let server;
let logger;

try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  if (!(await store.ping())) {
    throw new Error('PostgreSQL не подтвердила доступность.');
  }

  server = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
    logger,
  }).listen(config.port, config.host);

  await new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
  });

  logger.info('server_started', {
    host: config.host,
    port: config.port,
    releaseVersion: config.releaseVersion,
  });

  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal).catch((error) => {
        logger.error('shutdown_failed', { signal, message: error.message });
        process.exitCode = 1;
      });
    });
  }
} catch (error) {
  if (logger) {
    logger.error('startup_failed', { message: error.message });
  } else {
    console.error(`API не запущен: ${error.message}`);
  }
  if (server?.listening) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
