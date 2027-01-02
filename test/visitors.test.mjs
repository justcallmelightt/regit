import test from 'node:test';
import assert from 'node:assert/strict';
import {POST, GET} from '../app/api/visitors/route.ts';
import {visitorStorage} from '../lib/visitor-storage.ts';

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
  process.env.REGIT_VISITOR_REPORT_KEY = 'test-key';
  t.mock.timers.enable({apis:['Date'], now:Date.UTC(2027, 0, 1)});
  const calls = [];
  t.mock.method(visitorStorage, 'put', async (pathname, _, options) => {
    assert.equal(options.access, 'private');
    assert.equal(options.ttlDays, 365);
    calls.push({pathname});
  });
  t.mock.method(visitorStorage, 'list', async ({cursor}) => cursor
    ? {blobs:calls.slice(1), hasMore:false}
    : {blobs:calls.slice(0, 1), hasMore:true, cursor:'next'});
  assert.equal((await POST(visit(id))).status, 204);
  assert.equal((await POST(visit(id))).status, 204);
  assert.equal((await POST(visit('12345678-1234-4123-8123-123456789abd'))).status, 204);
  assert.match(calls[0].pathname, /^visits\/2027-01-01\/[a-f0-9]{64}\//);
  assert.ok(!calls[0].pathname.includes(id));
  assert.equal((await GET(new Request(endpoint, {headers:{authorization:'Bearer wrong'}}))).status, 401);
  const response = await GET(new Request(endpoint, {headers:{authorization:'Bearer test-key'}}));
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await response.json(), {timezone:'UTC', daily:[{date:'2027-01-01', visitors:2, pageViews:3}]});
});

test('stops writing visits once a visitor is over the daily limit', async t => {
  process.env.REGIT_VISITOR_REPORT_KEY = 'test-key';
  t.mock.timers.enable({apis:['Date'], now:Date.UTC(2027, 5, 1)});
  const put = t.mock.method(visitorStorage, 'put', async () => {});
  const statuses = [];
  for (let i = 0; i < 7; i++) statuses.push((await POST(visit(id))).status);
  assert.deepEqual(statuses, [204, 204, 204, 204, 204, 429, 429]);
  assert.equal(put.mock.callCount(), 5);
  const blocked = await POST(visit(id));
  assert.equal(blocked.headers.get('retry-after'), '86400');
});
