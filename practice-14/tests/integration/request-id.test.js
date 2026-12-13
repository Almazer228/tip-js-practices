import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

test('вариант 1: входной X-Request-Id принимается только по безопасному шаблону и длине', async () => {
  const running = await startServer(createApp({ store: createFakeStore() }));
  try {
    const validId = 'student-15-25:request_1.2';
    const valid = await request(running.origin, '/health/live', {
      headers: { 'X-Request-Id': validId },
    });
    assert.equal(valid.response.headers.get('x-request-id'), validId);

    for (const invalidId of ['x'.repeat(65), 'request/id', 'bad id']) {
      const invalid = await request(running.origin, '/health/live', {
        headers: { 'X-Request-Id': invalidId },
      });
      const generatedId = invalid.response.headers.get('x-request-id');
      assert.notEqual(generatedId, invalidId);
      assert.match(generatedId, /^[A-Za-z0-9._:-]{1,64}$/);
    }
  } finally {
    await running.close();
  }
});
