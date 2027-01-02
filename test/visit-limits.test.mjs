import test from 'node:test';
import assert from 'node:assert/strict';
import {createRateLimiter} from '../lib/rate-limit.ts';
import {visitRules} from '../lib/visit-limits.ts';

// Applies the shared (Redis) limits in memory.
const visitLimiter = now => createRateLimiter({
  namespace:'demo', env:{RATE_LIMIT_SECRET:'test'}, now,
  rules:visitRules.map(rule => ({...rule, fallbackLimit:rule.limit})),
});
const day = 86_400_000;
const window = 5 * day;
const windowStart = Math.ceil(Date.UTC(2027, 0, 1) / window) * window;

test('visits in any 31 days stay within the monthly Blob allowance', async () => {
  let most = 0;
  for (let offset = 0; offset < window; offset += day / 2) {
    let now = windowStart + offset;
    const limiter = visitLimiter(() => now);
    let allowed = 0;
    for (const end = now + 31 * day; now < end; now += day / 2) {
      for (let i = 0; i < 40; i++) if ((await limiter.check(`visitor-${i}`)).allowed) allowed++;
    }
    most = Math.max(most, allowed);
  }
  assert.equal(most, 240);
  assert.ok(most * 8 <= 2_000);
});

test('one visitor cannot use up the shared visit budget', async () => {
  let now = windowStart;
  const limiter = visitLimiter(() => now);
  for (; now < windowStart + window; now += day) {
    for (let i = 0; i < 50; i++) await limiter.check('203.0.113.1');
  }
  now = windowStart + window - 1;
  assert.equal((await limiter.check('198.51.100.1')).allowed, true);
});
