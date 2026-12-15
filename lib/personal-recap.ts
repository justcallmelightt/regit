import type { Recap } from './demo';

export function peakMoment(recap: Recap) {
  if (recap.activeDays < 5 || !recap.bestDay.date || recap.total <= 0) return null;
  const average = recap.total / recap.activeDays;
  const ratio = recap.bestDay.count / average;
  return ratio >= 1.5 ? { ...recap.bestDay, average, ratio } : null;
}

export type Identity = {
  id: 'world' | 'contributor' | 'stars' | 'burst' | 'explore' | 'focus' | 'steady' | 'notes';
  ko: string;
  en: string;
  evidence: [string, string];
};

const popularStars = 50;
const worldStars = 1000;
const explorationShare = .5;
const steadyMonths = 7;

export function recapIdentities(recap: Recap): Identity[] {
  const matches: Identity[] = [];
  const activeMonths = recap.months.filter(Boolean).length;
  const peak = peakMoment(recap);
  const busiestMonth = Math.max(0, ...recap.months);
  const external = recap.externalPRs;
  const stars = recap.projectStars;
  if (external && external.count >= 20 && external.repositories >= 5) matches.push({
    id: 'contributor' as const, ko: '프로젝트를 잇는 기여자', en: 'The bridge builder',
    evidence: [`다른 소유자의 공개 저장소 ${external.repositories}곳에 PR을 ${external.count}개 열었어요.`, `You opened ${external.count} PRs across ${external.repositories} public repositories owned by others.`],
  });
  if (stars && stars.count >= popularStars) {
    const reachedWorldTier = stars.count >= worldStars;
    matches.push({
      id: reachedWorldTier ? 'world' : 'stars',
      ko: reachedWorldTier ? '세상의 기여자' : '사람들이 찾는 프로젝트',
      en: reachedWorldTier ? 'The global contributor' : 'The crowd favorite',
      evidence: [`${stars.name}의 현재 GitHub 스타는 ${stars.count.toLocaleString('ko-KR')}개예요.`, `${stars.name} currently has ${stars.count.toLocaleString('en-US')} GitHub stars.`],
    });
  }
  if (recap.activeDays < 5) return matches.length ? matches : [{ id: 'notes' as const, ko: '올해의 기록', en: 'Your field notes', evidence: [`활동한 날 ${recap.activeDays}일`, `${recap.activeDays} active days`] }];
  if (peak && recap.activeDays >= 30 && peak.count >= 40 && peak.ratio >= 8) matches.push({ id: 'burst' as const, ko: '폭발적인 창작자', en: 'The spark maker', evidence: [`가장 활발했던 날은 활동일 평균의 ${peak.ratio.toFixed(1)}배였어요.`, `Your busiest day was ${peak.ratio.toFixed(1)}× your active-day average.`] });
  if (recap.repos.length >= 3 && recap.repos[2].count >= Math.max(10, recap.repos[0].count * explorationShare)) matches.push({ id: 'explore' as const, ko: '끝없는 탐험가', en: 'The project explorer', evidence: ['상위 세 공개 저장소에 커밋 기여가 고르게 분포했어요.', 'Commit activity was spread across your three leading public repositories.'] });
  if (recap.activeDays >= 15 && busiestMonth >= Math.max(40, recap.total * .55)) matches.push({ id: 'focus' as const, ko: '집중하는 설계자', en: 'The focused architect', evidence: [`한 달에 전체 기여의 ${Math.round(busiestMonth / recap.total * 100)}%를 남겼어요.`, `One month held ${Math.round(busiestMonth / recap.total * 100)}% of your contributions.`] });
  const activeDaysByMonth = Array<number>(12).fill(0);
  recap.daily.forEach((count, index) => {
    if (count > 0) activeDaysByMonth[new Date(Date.UTC(recap.year, 0, index + 1)).getUTCMonth()]++;
  });
  const sustainedMonths = activeDaysByMonth.filter(days => days >= 4).length;
  if (sustainedMonths >= steadyMonths) matches.push({
    id: 'steady' as const, ko: '꾸준한 기록자', en: 'The steady recorder',
    evidence: [`${sustainedMonths}개월에 걸쳐 매달 4일 이상 기여했어요.`, `You contributed on at least four days in ${sustainedMonths} months.`],
  });
  return matches.length ? matches.slice(0, 3) : [{ id: 'notes' as const, ko: '올해의 기록', en: 'Your field notes', evidence: [`${activeMonths}개월 동안 ${recap.activeDays}일에 기록을 남겼어요.`, `You contributed on ${recap.activeDays} days across ${activeMonths} months.`] }];
}

export function recapIdentity(recap: Recap): Identity {
  return recapIdentities(recap)[0];
}

export function identityRarityLabel(id: Identity['id'], en = false): string | undefined {
  if (id === 'world') return en ? 'Extremely rare' : '극히 희귀';
  if (id === 'stars') return en ? 'Quite rare' : '꽤 희귀';
  if (id === 'contributor') return en ? 'Rare' : '희귀';
  if (id === 'burst' || id === 'explore') return en ? 'Somewhat rare' : '다소 희귀';
  return undefined;
}

export function identityCriteriaLabel(id: Identity['id'], en = false): string {
  const criteria: Record<Identity['id'], [string, string]> = {
    contributor: ['선택한 해에 다른 소유자의 공개 저장소 5곳 이상에서 PR을 총 20개 이상 열었을 때', 'Opened at least 20 PRs across at least 5 public repositories owned by others in the selected year.'],
    world: [`본인 소유의 포크가 아닌 공개 저장소 중 현재 스타가 ${worldStars.toLocaleString('ko-KR')}개 이상인 곳이 있을 때`, `Owns a non-fork public repository with at least ${worldStars.toLocaleString('en-US')} stars.`],
    stars: [`본인 소유의 포크가 아닌 공개 저장소에 현재 스타가 ${popularStars}개 이상일 때. ${worldStars.toLocaleString('ko-KR')}개 이상이면 세상의 기여자로 판정`, `Owns a non-fork public repository with at least ${popularStars} stars. At ${worldStars.toLocaleString('en-US')} stars, the Global Contributor identity applies.`],
    burst: ['활동일 30일 이상, 최다 기여일 40회 이상이며 그날 기여 수가 활동일 평균의 8배 이상일 때', 'At least 30 active days, with at least 40 contributions on the busiest day and at least 8 times the active-day average.'],
    explore: [`활동일 5일 이상이며 3위 공개 저장소의 커밋 기여가 10회 이상이고 1위의 ${explorationShare * 100}% 이상일 때`, `At least 5 active days, and the third-ranked public repository has at least 10 commit contributions and ${explorationShare * 100}% of the top repository’s count.`],
    focus: ['활동일 15일 이상이며 가장 활발한 달의 기여가 40회 이상이고 전체의 55% 이상일 때', 'At least 15 active days, and the busiest month accounts for at least 40 contributions and 55% of the year’s total.'],
    steady: [`4일 이상 기여한 달이 ${steadyMonths}개월 이상일 때`, `Contributed on at least 4 days in each of at least ${steadyMonths} months.`],
    notes: ['다른 유형의 조건을 충족하지 않았을 때', 'No other identity criteria were met.'],
  };
  return criteria[id][en ? 1 : 0];
}
