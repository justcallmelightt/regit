import type {Recap} from './demo';
import {findComeback} from './story-moments.ts';

type CalendarDay = {date:string;contributionCount:number;color?:string};
type RepositoryContribution = {
  contributions:{totalCount:number};
  repository:{name:string;description:string|null;isPrivate?:boolean;owner?:{login:string};primaryLanguage:{name:string}|null;packageJson?:{text:string}|null;requirements?:{text:string}|null};
};

const packages:Record<string,string>={
  next:'Next.js',react:'React',vue:'Vue',svelte:'Svelte',astro:'Astro',
  'tailwindcss':'Tailwind CSS','motion':'Motion','framer-motion':'Motion',gsap:'GSAP',
  express:'Express',fastify:'Fastify','@prisma/client':'Prisma',
  '@supabase/supabase-js':'Supabase','firebase':'Firebase',vite:'Vite',
  three:'Three.js','@react-three/fiber':'React Three Fiber',zustand:'Zustand',
  '@tanstack/react-query':'TanStack Query',
};
const pythonPackages:Record<string,string>={fastapi:'FastAPI',django:'Django',flask:'Flask',torch:'PyTorch',pandas:'Pandas',numpy:'NumPy'};

function techNames(repository:RepositoryContribution['repository']):string[]{
  const found=new Set<string>();
  try{
    const manifest=JSON.parse(repository.packageJson?.text||'{}') as {dependencies?:Record<string,string>;devDependencies?:Record<string,string>};
    for(const name of Object.keys({...manifest.dependencies,...manifest.devDependencies}))if(packages[name])found.add(packages[name]);
  }catch{/* A malformed or missing manifest is not evidence of a package. */}
  for(const line of (repository.requirements?.text||'').split(/\r?\n/)){
    const name=line.trim().match(/^([a-z][a-z\d_-]*)\s*(?:[<=>~!;\[]|$)/i)?.[1]?.toLowerCase().replace(/_/g,'-');
    if(name&&pythonPackages[name])found.add(pythonPackages[name]);
  }
  return [...found];
}
export type GraphQLResult = {
  data?:{user:{login:string;repositories?:{nodes:({name:string;stargazerCount:number}|null)[]};contributionsCollection:{contributionCalendar:{totalContributions:number;weeks:{contributionDays:CalendarDay[]}[]};pullRequestContributionsByRepository?:{contributions:{totalCount:number};repository:{isPrivate:boolean;owner:{login:string}}}[];commitContributionsByRepository:RepositoryContribution[]}}|null};
  errors?:{message:string}[];
};

export class GitHubDataError extends Error {
  code:'CONFIG'|'NOT_FOUND'|'RATE_LIMIT'|'UPSTREAM';
  constructor(code:'CONFIG'|'NOT_FOUND'|'RATE_LIMIT'|'UPSTREAM',message:string){super(message);this.code=code}
}

export function normalize(login:string,year:number,user:NonNullable<GraphQLResult['data']>['user']):Recap {
  if(!user)throw new GitHubDataError('NOT_FOUND','GitHub 사용자를 찾지 못했습니다.');
  const collection=user.contributionsCollection;
  const days=collection.contributionCalendar.weeks.flatMap(week=>week.contributionDays)
    .filter(day=>day.date.startsWith(`${year}-`));
  const dates=new Map(days.map(day=>[day.date,day]));
  const end=year===new Date().getUTCFullYear()?new Date().toISOString().slice(0,10):`${year}-12-31`;
  const daily:number[]=[];
  const dailyColors:string[]=[];
  const months=Array(12).fill(0) as number[];
  const weekdays=Array(7).fill(0) as number[];
  let activeDays=0,streak=0,currentStreak=0,bestCount=-1,bestDate='';
  for(let time=Date.UTC(year,0,1);time<=Date.parse(`${end}T00:00:00Z`);time+=86400000){
    const date=new Date(time).toISOString().slice(0,10);
    const day=dates.get(date);
    const count=day?.contributionCount;
    if(count===undefined)throw new GitHubDataError('UPSTREAM','GitHub 기여 달력이 일부 날짜를 반환하지 않았습니다.');
    daily.push(count);
    dailyColors.push(day?.color&&/^#[0-9a-f]{6}$/i.test(day.color)?day.color:count===0?"#ebedf0":"#40c463");
    months[new Date(time).getUTCMonth()]+=count;
    weekdays[(new Date(time).getUTCDay()+6)%7]+=count;
    if(count>0){activeDays++;currentStreak++;streak=Math.max(streak,currentStreak)}else currentStreak=0;
    if(count>bestCount){bestCount=count;bestDate=date}
  }
  const repoContributions=collection.commitContributionsByRepository
    .filter(item=>item.contributions.totalCount>0&&!item.repository.isPrivate)
    .sort((a,b)=>b.contributions.totalCount-a.contributions.totalCount);
  const repos=repoContributions.slice(0,3).map(item=>({
    name:item.repository.name,
    owner:item.repository.owner?.login,
    description:item.repository.description||'커밋 기여가 기록된 저장소',
    count:item.contributions.totalCount,
  }));
  const languageTotals=new Map<string,number>();
  for(const item of repoContributions){
    const language=item.repository.primaryLanguage?.name;
    if(language)languageTotals.set(language,(languageTotals.get(language)||0)+item.contributions.totalCount);
  }
  const ranked=[...languageTotals].sort((a,b)=>b[1]-a[1]).slice(0,4);
  const languageDenominator=[...languageTotals.values()].reduce((a,b)=>a+b,0);
  const languages=ranked.map(([name,count],i)=>({name,share:Math.round(count/languageDenominator*100),color:['#d2d2d2','#aaa','#777','#555'][i]}));
  const techCounts=new Map<string,number>();
  for(const item of repoContributions)for(const name of techNames(item.repository))techCounts.set(name,(techCounts.get(name)||0)+1);
  const techStack=[...techCounts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,8).map(([name,repoCount])=>({name,repoCount}));
  const comeback=findComeback(daily,year);
  const activeMonths=months.filter(count=>count>0).length;
  const type=activeDays===0?'아직 빈 페이지':activeMonths>=9?'꾸준한 기록자':'집중의 계절';
  const typeDescription=activeDays===0?'선택한 기간에 공개 기여 기록이 없습니다.':activeMonths>=9?`${activeMonths}개월에 걸쳐 기여가 기록되었습니다. 활동 시기를 바탕으로 붙인 이름입니다.`:`${activeMonths}개월에 기여가 기록되었습니다. 활동이 모인 시기를 바탕으로 붙인 이름입니다.`;
  const topProject = user.repositories?.nodes[0];
  const projectStars = topProject ? { name: topProject.name, count: topProject.stargazerCount } : undefined;
  const externalRepos = collection.pullRequestContributionsByRepository?.filter(({repository, contributions}) =>
    !repository.isPrivate && repository.owner.login.toLowerCase() !== (user.login || login).toLowerCase() && contributions.totalCount > 0,
  );
  const externalPRs = externalRepos ? {
    count: externalRepos.reduce((sum, item) => sum + item.contributions.totalCount, 0),
    repositories: externalRepos.length,
  } : undefined;
  return {source:'github',projectStars,externalPRs,year,username:user.login||login,total:collection.contributionCalendar.totalContributions,activeDays,bestDay:{date:bestDate,count:Math.max(0,bestCount)},streak,months,weekdays,languages,repos,daily,dailyColors,comeback,techStack,type,typeDescription};
}

