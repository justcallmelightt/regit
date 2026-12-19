export type Recap={projectStars?:{name:string;count:number};externalPRs?:{count:number;repositories:number};source:'sample'|'github';year:number;username:string;total:number;activeDays:number;bestDay:{date:string;count:number};streak:number;months:number[];weekdays:number[];languages:{name:string;share:number;color:string}[];repos:{name:string;owner?:string;description:string;count:number}[];daily:number[];dailyColors?:string[];comeback:{date:string;gapDays:number}|null;techStack:{name:string;repoCount:number}[];type:string;typeDescription:string};
export const demo:Recap={source:'sample',year:2025,username:'octocat',total:1284,activeDays:214,bestDay:{date:'2025-09-18',count:31},streak:19,months:[55,72,83,65,116,92,108,127,164,133,147,122],weekdays:[182,221,238,215,194,148,86],languages:[{name:'TypeScript',share:46,color:'#cccccc'},{name:'Python',share:28,color:'#a7a7a7'},{name:'CSS',share:16,color:'#878787'},{name:'Other',share:10,color:'#636363'}],repos:[{name:'atlas',owner:'octocat',description:'가장 자주 기여한 저장소',count:384},{name:'notes',owner:'octocat',description:'두 번째로 기여가 많았던 저장소',count:227},{name:'fragments',owner:'octocat',description:'세 번째로 기여가 많았던 저장소',count:186}],daily:Array.from({length:365},(_,i)=>{if(i>=190&&i<202)return 0;if(i===202)return 7;const wave=Math.sin(i*0.15)*2+Math.sin(i*0.037)*2;return Math.max(0,Math.round(wave+((i*17+11)%7)-2))}),comeback:{date:'2025-07-22',gapDays:12},techStack:[{name:'Next.js',repoCount:2},{name:'React',repoCount:2},{name:'Tailwind CSS',repoCount:1},{name:'Motion',repoCount:1}],type:'꾸준한 빌더',typeDescription:'활동이 한 시기에만 몰리지 않고 여러 달에 걸쳐 이어졌습니다. 바쁜 시기 사이에도 다시 돌아온 기록이 보입니다.'};
export const months=['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'];
export const days=['월','화','수','목','금','토','일'];

function previewWithDaily(counts: number[]): Recap {
  const monthCounts = Array<number>(12).fill(0);
  const weekCounts = Array<number>(7).fill(0);
  let streak = 0;
  let run = 0;
  counts.forEach((count,index)=>{
    const date = new Date(Date.UTC(demo.year,0,index+1));
    monthCounts[date.getUTCMonth()] += count;
    weekCounts[(date.getUTCDay()+6)%7] += count;
    run = count ? run+1 : 0;
    streak = Math.max(streak,run);
  });
  const max = Math.max(...counts);
  const date = max ? new Date(Date.UTC(demo.year,0,counts.indexOf(max)+1)).toISOString().slice(0,10) : '';
  return {...demo,daily:counts,total:counts.reduce((sum,count)=>sum+count,0),activeDays:counts.filter(Boolean).length,
    streak,months:monthCounts,weekdays:weekCounts,bestDay:{date,count:max},comeback:null};
}

const steadyPreview = previewWithDaily(Array.from({length:365},(_,index)=>index%5===0?3:0));
const focusPreview = previewWithDaily(Array.from({length:365},(_,index)=>index<21?4:index%37===0?1:0));
const burstPreview = previewWithDaily(Array.from({length:365},(_,index)=>index===260?80:index%6===0?3:0));
const notesPreview = previewWithDaily(Array.from({length:365},(_,index)=>index===20?2:0));

export const identityPreviews = {
  world: { ...demo, projectStars: { name: 'atlas', count: 1500 } },
  stars: { ...demo, projectStars: { name: 'atlas', count: 120 } },
  contributor: { ...demo, externalPRs: { count: 24, repositories: 6 } },
  burst: burstPreview,
  explore: {...steadyPreview,repos:steadyPreview.repos.map((repo,index)=>({...repo,count:60-index*5}))},
  focus: focusPreview,
  steady: steadyPreview,
  notes: {...notesPreview,repos:[],languages:[],techStack:[]},
} satisfies Record<string, Recap>;

export function isIdentityPreview(value: string | null): value is keyof typeof identityPreviews {
  return value !== null && Object.prototype.hasOwnProperty.call(identityPreviews,value);
}
