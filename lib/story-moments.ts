export function findComeback(daily:number[],year:number):{date:string;gapDays:number}|null{
  let seenActivity=false;
  let gap=0;
  let longest=0;
  let comebackIndex=-1;
  for(let i=0;i<daily.length;i++){
    if(daily[i]===0){if(seenActivity)gap++;continue}
    if(seenActivity&&gap>longest){longest=gap;comebackIndex=i}
    seenActivity=true;
    gap=0;
  }
  if(comebackIndex<0||longest===0)return null;
  return {date:new Date(Date.UTC(year,0,comebackIndex+1)).toISOString().slice(0,10),gapDays:longest};
}

export function activityComparison(daily: number[], year: number) {
  let offset = 0;
  const months = Array.from({length: 12}, (_, month) => {
    const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const days = daily.slice(offset, offset + length);
    offset += length;
    const activeDays = days.filter(count => count > 0).length;
    if (!activeDays) return null;
    return {
      date: Date.UTC(year, month, 1),
      activeDays,
      average: days.reduce((sum, count) => sum + count, 0) / days.length,
      throughDay: days.length < length ? days.length : null,
    };
  }).filter(month => month !== null);
  return months.length > 1 ? [months[0], months[months.length - 1]] : null;
}

export function nextYearForecast(daily: number[], year: number) {
  const days = (Date.UTC(year + 2, 0, 1) - Date.UTC(year + 1, 0, 1)) / 86400000;
  const recent = daily.slice(-90);
  const lastMonth = recent.slice(-30);
  const sum = (values: number[]) => values.reduce((total, count) => total + count, 0);
  const pace = recent.length ? .6 * sum(lastMonth) / lastMonth.length + .4 * sum(recent) / recent.length : 0;
  const activeDays = recent.filter(count => count > 0).length;
  const expectedActiveDays = activeDays ? Math.max(1, Math.round(days * activeDays / recent.length)) : 0;

  // Compare non-overlapping quarters and cap the effect of a single burst.
  const early = daily.length >= 180 ? sum(daily.slice(0, 90)) : 0;
  const trend = early ? sum(recent) / early - 1 : null;
  const adjustment = Math.max(-.2, Math.min(.2, (trend ?? 0) * .2));
  return {
    days, pace, trend, expectedActiveDays,
    projected: Math.round(days * pace * (1 + adjustment)),
  };
}

export function goalRates(goal: number, forecast: ReturnType<typeof nextYearForecast>) {
  const daily = goal / forecast.days;
  return {
    daily,
    weekly: daily * 7,
    perActiveDay: forecast.expectedActiveDays ? goal / forecast.expectedActiveDays : null,
    change: forecast.pace ? daily / forecast.pace - 1 : null,
  };
}
