export type Recap={source:'sample'|'github';year:number;username:string;total:number;activeDays:number;bestDay:{date:string;count:number};streak:number;months:number[];weekdays:number[];languages:{name:string;share:number;color:string}[];repos:{name:string;description:string;count:number}[];daily:number[];dailyColors?:string[];comeback:{date:string;gapDays:number}|null;techStack:{name:string;repoCount:number}[];type:string;typeDescription:string};
const daily = Array.from({length:365},(_,i)=>{if(i===260)return 31;if(i>=190&&i<202)return 0;if(i===202)return 7;const wave=Math.sin(i*0.15)*2+Math.sin(i*0.037)*2;return Math.max(0,Math.round(wave+((i*17+11)%7)-2))});
const monthTotals = Array<number>(12).fill(0);
const weekdayTotals = Array<number>(7).fill(0);
let currentStreak = 0;
let longestStreak = 0;
daily.forEach((count, index) => {
  const date = new Date(Date.UTC(2025, 0, index + 1));
  monthTotals[date.getUTCMonth()] += count;
  weekdayTotals[(date.getUTCDay() + 6) % 7] += count;
  currentStreak = count > 0 ? currentStreak + 1 : 0;
  longestStreak = Math.max(longestStreak, currentStreak);
});
export const demo:Recap={source:'sample',year:2025,username:'octocat',total:daily.reduce((sum,count)=>sum+count,0),activeDays:daily.filter(Boolean).length,bestDay:{date:'2025-09-18',count:31},streak:longestStreak,months:monthTotals,weekdays:weekdayTotals,languages:[{name:'TypeScript',share:46,color:'#cccccc'},{name:'Python',share:28,color:'#a7a7a7'},{name:'CSS',share:16,color:'#878787'},{name:'Other',share:10,color:'#636363'}],repos:[{name:'atlas',description:'가장 자주 기여한 저장소',count:384},{name:'notes',description:'두 번째로 기여가 많았던 저장소',count:227},{name:'fragments',description:'세 번째로 기여가 많았던 저장소',count:186}],daily,comeback:{date:'2025-07-22',gapDays:12},techStack:[{name:'Next.js',repoCount:2},{name:'React',repoCount:2},{name:'Tailwind CSS',repoCount:1},{name:'Motion',repoCount:1}],type:'꾸준한 빌더',typeDescription:'활동이 한 시기에만 몰리지 않고 여러 달에 걸쳐 이어졌습니다. 바쁜 시기 사이에도 다시 돌아온 기록이 보입니다.'};
export const months=['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'];
export const days=['월','화','수','목','금','토','일'];
