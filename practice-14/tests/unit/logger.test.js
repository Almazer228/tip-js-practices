import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const lines = [];
  const logger = createLogger({
    level: 'debug',
    output: (line) => lines.push(line),
    clock: () => new Date('2026-01-02T03:04:05.000Z'),
  });
  logger.info('service_started', { port: 5505 });
  assert.equal(lines.length, 1);
  assert.deepEqual(JSON.parse(lines[0]), {
    port: 5505,
    timestamp: '2026-01-02T03:04:05.000Z',
    level: 'info',
    event: 'service_started',
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const lines = [];
  const logger = createLogger({ level: 'warn', output: (line) => lines.push(line) });
  logger.debug('debug_event');
  logger.info('info_event');
  logger.warn('warning_event');
  assert.equal(lines.length, 1);
  assert.equal(JSON.parse(lines[0]).event, 'warning_event');
});

test('logger скрывает password, authorization, cookie и connectionString во вложенных объектах', () => {
  const lines = [];
  const logger = createLogger({ level: 'info', output: (line) => lines.push(line) });
  logger.info('credentials_checked', {
    password: 'secret-1',
    Authorization: 'Bearer secret-2',
    nested: { cookie: 'secret-3', connectionString: 'postgres://secret-4' },
  });
  const record = JSON.parse(lines[0]);
  assert.equal(record.password, '[REDACTED]');
  assert.equal(record.Authorization, '[REDACTED]');
  assert.equal(record.nested.cookie, '[REDACTED]');
  assert.equal(record.nested.connectionString, '[REDACTED]');
  assert.doesNotMatch(lines[0], /secret-[1-4]/);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const lines = [];
  const ticks = [10, 14.26];
  const logger = createLogger({ level: 'info', output: (line) => lines.push(line) });
  const req = { method: 'GET', originalUrl: '/api/tasks?q=private', headers: {} };
  const res = new EventEmitter();
  const headers = {};
  res.statusCode = 200;
  res.setHeader = (name, value) => {
    headers[name.toLowerCase()] = value;
  };
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'generated-123',
    clock: () => ticks.shift(),
  });
  middleware(req, res, () => {});
  res.emit('finish');
  assert.equal(headers['x-request-id'], 'generated-123');
  const record = JSON.parse(lines[0]);
  assert.equal(record.method, 'GET');
  assert.equal(record.path, '/api/tasks');
  assert.equal(record.status, 200);
  assert.equal(record.requestId, 'generated-123');
  assert.equal(record.durationMs, 4.3);
  assert.doesNotMatch(lines[0], /private/);
});
