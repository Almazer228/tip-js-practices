export function createShutdown({ server, pool, logger, timeoutMs = 10000 } = {}) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError('timeoutMs должен быть положительным числом.');
  }
  let shutdownPromise;
  return function shutdown(signal = 'SIGTERM') {
    if (shutdownPromise) {
      return shutdownPromise;
    }
    const work = async () => {
      logger?.info('shutdown_started', { signal });
      let failure;
      if (server?.listening) {
        try {
          await new Promise((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
          });
        } catch (error) {
          failure = error;
        }
      }
      if (pool) {
        try {
          await pool.end();
        } catch (error) {
          failure ??= error;
        }
      }
      if (failure) {
        throw failure;
      }
      logger?.info('shutdown_complete', { signal });
    };
    let timeout;
    const timeoutPromise = new Promise((_resolve, reject) => {
      timeout = setTimeout(() => {
        server?.closeAllConnections?.();
        reject(new Error(`Shutdown timed out after ${timeoutMs} ms.`));
      }, timeoutMs);
    });
    shutdownPromise = Promise.race([work(), timeoutPromise]).finally(() => clearTimeout(timeout));
    return shutdownPromise;
  };
}
