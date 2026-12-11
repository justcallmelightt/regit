import {NextRequest,NextResponse} from 'next/server';
import {getRecap,GitHubDataError} from '@/lib/github';

export const runtime='nodejs';
const windowMs=60_000;
const maxRequests=20;
const visitors=new Map<string,{count:number;until:number}>();

export async function GET(request:NextRequest){
  const username=(request.nextUrl.searchParams.get('user')?.trim()||'').toLowerCase();
  const year=Number(request.nextUrl.searchParams.get('year'));
  if(!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)||!Number.isInteger(year)||year<2008||year>new Date().getUTCFullYear()){
    return NextResponse.json({error:'GitHub 사용자명과 연도를 확인해 주세요.',code:'INVALID_INPUT'},{status:400});
  }
  const now=Date.now();
  if(visitors.size>5000)for(const [key,bucket] of visitors)if(bucket.until<=now)visitors.delete(key);
  const ip=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'local';
  const bucket=visitors.get(ip);
  const next=bucket&&bucket.until>now?{count:bucket.count+1,until:bucket.until}:{count:1,until:now+windowMs};
  visitors.set(ip,next);
  if(next.count>maxRequests)return NextResponse.json({error:'잠시 뒤 다시 시도해 주세요.',code:'TOO_MANY_REQUESTS'},{status:429,headers:{'Retry-After':String(Math.ceil((next.until-now)/1000))}});
  try{
    const recap=await getRecap(username,year);
    return NextResponse.json(recap,{headers:{'Cache-Control':'private, max-age=0'}});
  }catch(error){
    if(error instanceof GitHubDataError){
      const status={CONFIG:503,NOT_FOUND:404,RATE_LIMIT:429,UPSTREAM:502}[error.code];
      const message=error.code==='CONFIG'?'현재 GitHub 데이터를 불러올 수 없습니다. 잠시 뒤 다시 시도해 주세요.':error.message;
      return NextResponse.json({error:message,code:error.code},{status});
    }
    return NextResponse.json({error:'GitHub 데이터를 가져오지 못했습니다.',code:'UPSTREAM'},{status:502});
  }
}
