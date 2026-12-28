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
