import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const base = { DATABASE_URL: 'postgresql://tip_app:test@127.0.0.1:5432/tip_tasks_pr14' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig({ ...base, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  assert.equal(readConfig(base).host, '127.0.0.1');
  for (const API_HOST of ['', '   ', 'api host', 'a'.repeat(256)]) {
    assert.throws(() => readConfig({ ...base, API_HOST }), /API_HOST/);
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const config = readConfig(base);
  assert.equal(config.environment, 'development');
  assert.equal(config.logLevel, 'info');
  assert.equal(config.releaseVersion, '0.0.0-local');
  const custom = readConfig({
    ...base,
    NODE_ENV: 'test',
    LOG_LEVEL: 'debug',
    RELEASE_VERSION: '1.2.3-rc_1',
  });
  assert.equal(custom.environment, 'test');
  assert.equal(custom.logLevel, 'debug');
  assert.equal(custom.releaseVersion, '1.2.3-rc_1');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(() => readConfig({ ...base, NODE_ENV: 'staging' }), /NODE_ENV/);
  assert.throws(() => readConfig({ ...base, LOG_LEVEL: 'trace' }), /LOG_LEVEL/);
  assert.throws(() => readConfig({ ...base, RELEASE_VERSION: '1.0.0/secret' }), /RELEASE_VERSION/);
  assert.throws(() => readConfig({ ...base, RELEASE_VERSION: 'v'.repeat(65) }), /RELEASE_VERSION/);
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () => readConfig({ ...base, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /production/,
  );
  assert.equal(
    readConfig({ ...base, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'false' }).enableDebugReset,
    false,
  );
});
