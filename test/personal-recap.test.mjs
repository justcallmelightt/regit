import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo } from '../lib/demo.ts';
import { identityCriteriaLabel, identityRarityLabel, peakMoment, recapIdentities, recapIdentity } from '../lib/personal-recap.ts';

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
  const stars = { name: 'atlas', count: 50 };
  assert.equal(recapIdentity({ ...demo, projectStars: stars }).id, 'stars');
  assert.notEqual(recapIdentity({ ...demo, projectStars: { ...stars, count: 49 } }).id, 'stars');
  assert.equal(recapIdentity({ ...demo, externalPRs: { count: 20, repositories: 5 } }).id, 'contributor');
  assert.notEqual(recapIdentity({ ...demo, externalPRs: { count: 20, repositories: 4 } }).id, 'contributor');
});

test('each review link lands on its named identity', async () => {
  const { identityPreviews } = await import('../lib/demo.ts');
  for (const [key, recap] of Object.entries(identityPreviews)) {
    assert.equal(recapIdentity(recap).id, key);
  }
});

test('additional identities include every match in the existing priority order', async () => {
  const { recapIdentities } = await import('../lib/personal-recap.ts');
  const { identityPreviews } = await import('../lib/demo.ts');
  const recap = { ...identityPreviews.burst, ...{
    projectStars: { name: 'atlas', count: 1000 },
    externalPRs: { count: 20, repositories: 5 },
    repos: identityPreviews.explore.repos,
  } };
  assert.deepEqual(recapIdentities(recap).map(({id})=>id), ['contributor', 'world', 'stars', 'burst', 'explore', 'focus', 'steady']);
  assert.deepEqual(recapIdentities(identityPreviews.notes).map(({id})=>id), ['notes']);
});


test('star tiers both apply at 1000 and meet boundaries at 49, 50, 999 and 1000 stars', async () => {
  const { recapIdentities, identityRarityLabel } = await import('../lib/personal-recap.ts');
  for (const [count, expected] of [[49, []], [50, ['stars']], [999, ['stars']], [1000, ['world', 'stars']]]) {
    const ids = recapIdentities({ ...demo, projectStars: { name: 'atlas', count } })
      .map(({ id }) => id).filter(id => id === 'stars' || id === 'world');
    assert.deepEqual(ids, expected);
  }
  assert.deepEqual(['world', 'stars', 'contributor', 'explore', 'steady'].map(id => identityRarityLabel(id)),
    ['기적', '꽤 희귀', '희귀', '다소 희귀', undefined]);
});

test('exploration requires 50 percent and retains the ten-commit minimum', () => {
  const withCounts = (top, third) => ({ ...demo, repos: demo.repos.map((repo, index) =>
    ({ ...repo, count: [top, top, third][index] })) });
  assert.equal(recapIdentity(withCounts(100, 50)).id, 'explore');
  assert.notEqual(recapIdentity(withCounts(100, 49)).id, 'explore');
  assert.notEqual(recapIdentity(withCounts(18, 9)).id, 'explore');
});

test('focus requires 30 percent, at least 40 monthly contributions and 15 active days', () => {
  const hasFocus = (total, months, activeDays = 15) => recapIdentities({
    ...demo, total, months, activeDays, repos: [],
  }).some(({ id }) => id === 'focus');

  assert.equal(hasFocus(200, [60, 50, 50, 40]), true);
  assert.equal(hasFocus(200, [59, 51, 50, 40]), false);
  assert.equal(hasFocus(100, [40, 30, 30]), true);
  assert.equal(hasFocus(100, [39, 31, 30]), false);
  assert.equal(hasFocus(200, [60, 50, 50, 40], 14), false);
  assert.match(identityCriteriaLabel('focus'), /전체의 30% 이상/);
  assert.match(identityCriteriaLabel('focus', true), /30% of the year’s total/);
  assert.equal(identityRarityLabel('focus'), undefined);
});

test('steady requires seven months with at least four active days each', () => {
  const withMonths = seventhDays => {
    const daily = Array.from({ length: 365 }, (_, index) => {
      const date = new Date(Date.UTC(2025, 0, index + 1));
      const month = date.getUTCMonth();
      return Number(date.getUTCDate() <= (month < 6 ? 4 : month === 6 ? seventhDays : 0));
    });
    const total = daily.reduce((sum, count) => sum + count, 0);
    return { ...demo, daily, total, activeDays: total, months: [4,4,4,4,4,4,seventhDays,0,0,0,0,0], repos: [], bestDay: {date:'2025-01-01',count:1} };
  };
  assert.equal(recapIdentity(withMonths(4)).id, 'steady');
  assert.notEqual(recapIdentity(withMonths(3)).id, 'steady');
});
