import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('вариант 1: API_PORT отклоняет ведущие нули и пробелы', () => {
  const base = { DATABASE_URL: 'postgresql://example' };
  assert.equal(readConfig({ ...base, API_PORT: '5505' }).port, 5505);
  for (const API_PORT of ['01', '05505', ' 5505', '5505 ']) {
    assert.throws(() => readConfig({ ...base, API_PORT }), /API_PORT/);
  }
});
