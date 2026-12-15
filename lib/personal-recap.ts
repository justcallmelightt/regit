import type { Recap } from './demo';

export function peakMoment(recap: Recap) {
  if (recap.activeDays < 5 || !recap.bestDay.date || recap.total <= 0) return null;
  const average = recap.total / recap.activeDays;
  const ratio = recap.bestDay.count / average;
  return ratio >= 1.5 ? { ...recap.bestDay, average, ratio } : null;
}

export function recapIdentity(recap: Recap) {
  const activeMonths = recap.months.filter(Boolean).length;
  const gap = recap.comeback?.gapDays ?? 0;
  const peak = peakMoment(recap);
  const busiestMonth = Math.max(0, ...recap.months);
  const weekdayCounts = Array.from({ length: 7 }, () => 0);
  recap.daily.forEach((count, index) => {
    if (count > 0) weekdayCounts[new Date(Date.UTC(recap.year, 0, index + 1)).getUTCDay()]++;
  });
  const weekday = weekdayCounts.indexOf(Math.max(...weekdayCounts));
  const returnShare = weekdayCounts[weekday] / Math.max(1, recap.activeDays);
  if (recap.activeDays < 5) return { id: 'notes' as const, ko: '올해의 기록', en: 'Your field notes', evidence: [`활동한 날 ${recap.activeDays}일`, `${recap.activeDays} active days`] };
  if (gap >= 30) return { id: 'return' as const, ko: '돌아온 빌더', en: 'The returning builder', evidence: [`${gap}일 만에 다시 기록을 남겼어요.`, `You returned after ${gap} days without a contribution.`] };
  if (peak && peak.ratio >= 4) return { id: 'burst' as const, ko: '폭발적인 창작자', en: 'The spark maker', evidence: [`가장 활발했던 날은 활동일 평균의 ${peak.ratio.toFixed(1)}배였어요.`, `Your busiest day was ${peak.ratio.toFixed(1)}× your active-day average.`] };
  if (recap.repos.length >= 3 && recap.repos[2].count >= recap.repos[0].count * .5) return { id: 'explore' as const, ko: '끝없는 탐험가', en: 'The project explorer', evidence: ['상위 세 공개 저장소에 커밋 기여가 고르게 분포했어요.', 'Commit activity was spread across your three leading public repositories.'] };
  if (busiestMonth >= recap.total * .45) return { id: 'focus' as const, ko: '집중하는 설계자', en: 'The focused architect', evidence: [`한 달에 전체 기여의 ${Math.round(busiestMonth / recap.total * 100)}%를 남겼어요.`, `One month held ${Math.round(busiestMonth / recap.total * 100)}% of your contributions.`] };
  if (recap.activeDays >= 12 && returnShare >= .33) {
    const name = new Date(Date.UTC(2024, 0, 7 + weekday));
    return { id: 'rhythm' as const, ko: '리듬을 타는 개발자', en: 'The rhythm keeper', evidence: [`활동일의 ${Math.round(returnShare * 100)}%가 ${name.toLocaleDateString('ko-KR', {weekday:'long',timeZone:'UTC'})}였어요.`, `${Math.round(returnShare * 100)}% of your active days fell on ${name.toLocaleDateString('en-US', {weekday:'long',timeZone:'UTC'})}.`] };
  }
  if (activeMonths >= 6) return { id: 'steady' as const, ko: '꾸준한 기록자', en: 'The steady recorder', evidence: [`${activeMonths}개월에 걸쳐 기록을 남겼어요.`, `You made contributions across ${activeMonths} months.`] };
  return { id: 'notes' as const, ko: '올해의 기록', en: 'Your field notes', evidence: [`${activeMonths}개월 동안 ${recap.activeDays}일에 기록을 남겼어요.`, `You contributed on ${recap.activeDays} days across ${activeMonths} months.`] };
}

export type Identity = ReturnType<typeof recapIdentity>;
