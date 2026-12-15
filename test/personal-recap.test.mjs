import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo } from '../lib/demo.ts';
import { peakMoment, recapIdentity } from '../lib/personal-recap.ts';

test('peak comparison uses active-day average and suppresses thin or ordinary results', () => {
  const peak = peakMoment(demo);
  assert.equal(peak.average, demo.total / demo.activeDays);
  assert.equal(peak.ratio, demo.bestDay.count / peak.average);
  assert.equal(peakMoment({ ...demo, activeDays: 4 }), null);
  assert.equal(peakMoment({ ...demo, bestDay: { ...demo.bestDay, count: Math.ceil(peak.average) } }), null);
});

test('a sparse calendar yields an observation rather than an assigned identity', () => {
  assert.equal(recapIdentity({ ...demo, activeDays: 1 }).id, 'notes');
});

test('an activity gap does not change the assigned identity', () => {
  const withoutGap = { ...demo, comeback: null };
  const withGap = { ...demo, comeback: { date: '2025-09-18', gapDays: 30 } };
  assert.deepEqual(recapIdentity(withGap), recapIdentity(withoutGap));
});
