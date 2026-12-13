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
