import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../src/worker.mjs';

const origin = 'https://chefyang.fun';
const endpoint = origin + '/api/smartdock/feedback';
const schema = readFileSync(new URL('../migrations/0001_smartdock_feedback.sql', import.meta.url), 'utf8');

function setup(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  const env = {
    DB: { prepare: sql => ({ bind: (...args) => ({ run: () => db.prepare(sql).run(...args) }) }) },
    FEEDBACK_LIMIT: { limit: () => ({ success: true }) },
    ASSETS: { fetch: request => new Response(new URL(request.url).pathname) },
  };
  async function post(data, from = origin) {
    const body = JSON.stringify(data);
    const headers = { Origin: from, 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(body)) };
    const response = await worker.fetch(new Request(endpoint, { method: 'POST', headers, body }), env);
    return response.status;
  }
  const rows = () => db.prepare('SELECT message, reply_email FROM feedback ORDER BY id').all().map(Object.values);
  return { env, post, rows };
}

test('saves feedback with or without a reply address and sends no notifications', async t => {
  const { post, rows } = setup(t);
  const outbound = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected network request'));
  assert.equal(await post({ message: "  It's useful!  " }), 201);
  assert.equal(await post({ message: '谢谢', email: '  ' }), 201);
  assert.equal(await post({ message: 'Question', email: ' me+reply@example.com ' }), 201);
  assert.deepEqual(rows(), [["It's useful!", null], ['谢谢', null], ['Question', 'me+reply@example.com']]);
  assert.equal(outbound.mock.callCount(), 0);
});

test('rejects blank or invalid messages and invalid reply addresses', async t => {
  const { post, rows } = setup(t);
  for (const message of [null, '  \n ', 'bad\0text', 'a'.repeat(2001)]) {
    assert.equal(await post({ message }), 400);
  }
  for (const email of [42, 'invalid', 'a@b.co\nother@example.org', 'a'.repeat(250) + '@b.com']) {
    assert.equal(await post({ message: 'Hello', email }), 400);
  }
  assert.deepEqual(rows(), []);
});

test('blocks cross-origin and throttled submissions, and has no public read endpoint', async t => {
  const { env, post, rows } = setup(t);
  assert.equal((await worker.fetch(new Request(endpoint), env)).status, 405);
  assert.equal(await post({ message: 'Hello' }, 'https://example.org'), 403);
  env.FEEDBACK_LIMIT.limit = () => ({ success: false });
  assert.equal(await post({ message: 'Hello' }), 429);
  assert.deepEqual(rows(), []);
});

test('passes other paths through to static assets', async t => {
  const { env } = setup(t);
  const response = await worker.fetch(new Request(origin + '/smartdock/'), env);
  assert.equal(await response.text(), '/smartdock/');
});
