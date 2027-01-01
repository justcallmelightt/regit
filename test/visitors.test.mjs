import test from 'node:test';
import assert from 'node:assert/strict';
import {POST, GET} from '../app/api/visitors/route.ts';

const origin = 'https://regit0.vercel.app';
const endpoint = origin + '/api/visitors';
const id = '12345678-1234-4123-8123-123456789abc';
const visit = (body, source = origin) => new Request(endpoint, {
  method:'POST', headers:{origin:source, 'content-length':String(body.length)}, body,
});

test('rejects other origins, invalid identifiers and unauthenticated reports', async () => {
  assert.equal((await POST(visit(id, 'https://example.com'))).status, 403);
  assert.equal((await POST(visit('x'.repeat(36)))).status, 400);
  assert.equal((await GET(new Request(endpoint))).status, 401);
});

test('records only a daily identifier and reads private aggregate counts', async t => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-only';
  process.env.REGIT_VISITOR_REPORT_KEY = 'test-key';
  t.mock.timers.enable({apis:['Date'], now:Date.UTC(2027, 0, 1)});
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const command = JSON.parse(options.body);
    calls.push(command);
    return Response.json({result:command[2] === '2' ? 1 : [[1, '2', '3']]});
  });
  assert.equal((await POST(visit(id))).status, 204);
  assert.deepEqual(calls[0].slice(3), ['rl:regit:visitors:unique:2027-01-01', 'rl:regit:visitors:daily:2027-01-01', id]);
  assert.equal((await GET(new Request(endpoint, {headers:{authorization:'Bearer wrong'}}))).status, 401);
  const response = await GET(new Request(endpoint, {headers:{authorization:'Bearer test-key'}}));
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await response.json(), {timezone:'UTC', daily:[{date:'2027-01-01', visitors:2, pageViews:3}]});
});
