import type { Recap } from './demo';

export function peakMoment(recap: Recap) {
  if (recap.activeDays < 5 || !recap.bestDay.date || recap.total <= 0) return null;
  const average = recap.total / recap.activeDays;
  const ratio = recap.bestDay.count / average;
  return ratio >= 1.5 ? { ...recap.bestDay, average, ratio } : null;
}

export type Identity = {
  id: 'contributor' | 'stars' | 'burst' | 'explore' | 'focus' | 'steady' | 'notes';
  ko: string;
  en: string;
  evidence: [string, string];
};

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
  if (stars && stars.count >= 1000) matches.push({
    id: 'stars' as const, ko: '사람들이 찾는 프로젝트', en: 'The crowd favorite',
    evidence: [`${stars.name}의 현재 GitHub 스타는 ${stars.count.toLocaleString('ko-KR')}개예요.`, `${stars.name} currently has ${stars.count.toLocaleString('en-US')} GitHub stars.`],
  });
  if (recap.activeDays < 5) return matches.length ? matches : [{ id: 'notes' as const, ko: '올해의 기록', en: 'Your field notes', evidence: [`활동한 날 ${recap.activeDays}일`, `${recap.activeDays} active days`] }];
  if (peak && recap.activeDays >= 30 && peak.count >= 40 && peak.ratio >= 8) matches.push({ id: 'burst' as const, ko: '폭발적인 창작자', en: 'The spark maker', evidence: [`가장 활발했던 날은 활동일 평균의 ${peak.ratio.toFixed(1)}배였어요.`, `Your busiest day was ${peak.ratio.toFixed(1)}× your active-day average.`] });
  if (recap.repos.length >= 3 && recap.repos[2].count >= Math.max(10, recap.repos[0].count * .65)) matches.push({ id: 'explore' as const, ko: '끝없는 탐험가', en: 'The project explorer', evidence: ['상위 세 공개 저장소에 커밋 기여가 고르게 분포했어요.', 'Commit activity was spread across your three leading public repositories.'] });
  if (recap.activeDays >= 15 && busiestMonth >= Math.max(40, recap.total * .55)) matches.push({ id: 'focus' as const, ko: '집중하는 설계자', en: 'The focused architect', evidence: [`한 달에 전체 기여의 ${Math.round(busiestMonth / recap.total * 100)}%를 남겼어요.`, `One month held ${Math.round(busiestMonth / recap.total * 100)}% of your contributions.`] });
  const activeDaysByMonth = Array<number>(12).fill(0);
  recap.daily.forEach((count, index) => {
    if (count > 0) activeDaysByMonth[new Date(Date.UTC(recap.year, 0, index + 1)).getUTCMonth()]++;
  });
  const sustainedMonths = activeDaysByMonth.filter(days => days >= 4).length;
  if (sustainedMonths >= 8) matches.push({
    id: 'steady' as const, ko: '꾸준한 기록자', en: 'The steady recorder',
    evidence: [`${sustainedMonths}개월에 걸쳐 매달 4일 이상 기여했어요.`, `You contributed on at least four days in ${sustainedMonths} months.`],
  });
  return matches.length ? matches.slice(0, 3) : [{ id: 'notes' as const, ko: '올해의 기록', en: 'Your field notes', evidence: [`${activeMonths}개월 동안 ${recap.activeDays}일에 기록을 남겼어요.`, `You contributed on ${recap.activeDays} days across ${activeMonths} months.`] }];
}

export function recapIdentity(recap: Recap): Identity {
  return recapIdentities(recap)[0];
}

export function isRareIdentity(id: Identity['id']): boolean {
  return id === 'burst' || id === 'stars' || id === 'contributor';
}
