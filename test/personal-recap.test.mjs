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

test('burst identity requires enough active days and a genuinely large peak', () => {
  const recap = { ...demo, total: 300, activeDays: 30, bestDay: { ...demo.bestDay, count: 80 } };
  assert.equal(recapIdentity(recap).id, 'burst');
  assert.notEqual(recapIdentity({ ...recap, activeDays: 29 }).id, 'burst');
  assert.notEqual(recapIdentity({ ...recap, bestDay: { ...recap.bestDay, count: 79 } }).id, 'burst');
  assert.notEqual(recapIdentity({ ...recap, total: 120, bestDay: { ...recap.bestDay, count: 39 } }).id, 'burst');
});

test('social identities only apply when the observed counts meet their thresholds', () => {
  const stars = { name: 'atlas', count: 1000 };
  assert.equal(recapIdentity({ ...demo, projectStars: stars }).id, 'stars');
  assert.notEqual(recapIdentity({ ...demo, projectStars: { ...stars, count: 999 } }).id, 'stars');
  assert.equal(recapIdentity({ ...demo, externalPRs: { count: 20, repositories: 5 } }).id, 'contributor');
  assert.notEqual(recapIdentity({ ...demo, externalPRs: { count: 20, repositories: 4 } }).id, 'contributor');
});

test('each review link lands on its named identity', async () => {
  const { identityPreviews } = await import('../lib/demo.ts');
  for (const [key, recap] of Object.entries(identityPreviews)) {
    assert.equal(recapIdentity(recap).id, key);
  }
});

test('additional identities follow the existing priority and stop after three matches', async () => {
  const { recapIdentities } = await import('../lib/personal-recap.ts');
  const { identityPreviews } = await import('../lib/demo.ts');
  const recap = { ...identityPreviews.burst, ...{
    projectStars: { name: 'atlas', count: 1000 },
    externalPRs: { count: 20, repositories: 5 },
    repos: identityPreviews.explore.repos,
  } };
  assert.deepEqual(recapIdentities(recap).map(({id})=>id), ['contributor', 'stars', 'burst']);
  assert.deepEqual(recapIdentities(identityPreviews.notes).map(({id})=>id), ['notes']);
});
