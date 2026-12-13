import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const events = [];
  const server = {
    listening: true,
    close(callback) {
      events.push('server.close');
      callback();
    },
  };
  const pool = {
    async end() {
      events.push('pool.end');
    },
  };
  const logger = {
    info(event) {
      events.push(event);
    },
  };
  const shutdown = createShutdown({ server, pool, logger });
  await shutdown('SIGTERM');
  assert.deepEqual(events, ['shutdown_started', 'server.close', 'pool.end', 'shutdown_complete']);
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let closeCount = 0;
  let endCount = 0;
  let finishClose;
  const server = {
    listening: true,
    close(callback) {
      closeCount += 1;
      finishClose = callback;
    },
  };
  const pool = {
    async end() {
      endCount += 1;
    },
  };
  const shutdown = createShutdown({ server, pool, timeoutMs: 1000 });
  const first = shutdown('SIGTERM');
  const second = shutdown('SIGINT');
  assert.strictEqual(first, second);
  finishClose();
  await first;
  assert.equal(closeCount, 1);
  assert.equal(endCount, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const server = { listening: true, close() {} };
  const shutdown = createShutdown({ server, pool: { async end() {} }, timeoutMs: 15 });
  await assert.rejects(shutdown('SIGTERM'), /timed out/i);
});
