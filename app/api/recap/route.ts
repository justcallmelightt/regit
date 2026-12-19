import {NextRequest,NextResponse} from 'next/server';
import {getRecap,GitHubDataError} from '@/lib/github';
import {clientAddress,createRateLimiter} from '@/lib/rate-limit';

export const runtime='nodejs';
// Per visitor and service-wide budgets shared across serverless instances (Upstash Redis).
// The service-wide hourly cap keeps the GitHub token well under its 5,000 points/hour.
let limiter:ReturnType<typeof createRateLimiter>|undefined;
const recapLimiter=()=>limiter??=createRateLimiter({namespace:'regit',env:process.env,rules:[
  {id:'recap-ip-minute',scope:'client',limit:20,windowSeconds:60},
  {id:'recap-hour',scope:'global',limit:600,windowSeconds:3600,fallbackLimit:150}
]});

export async function GET(request:NextRequest){
  const username=(request.nextUrl.searchParams.get('user')?.trim()||'').toLowerCase();
  const year=Number(request.nextUrl.searchParams.get('year'));
  if(!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)||!Number.isInteger(year)||year<2008||year>new Date().getUTCFullYear()){
    return NextResponse.json({error:'GitHub 사용자명과 연도를 확인해 주세요.',code:'INVALID_INPUT'},{status:400});
  }
  const limit=await recapLimiter().check(clientAddress(name=>request.headers.get(name)));
  if(!limit.allowed)return NextResponse.json({error:'잠시 뒤 다시 시도해 주세요.',code:'TOO_MANY_REQUESTS'},{status:429,headers:{'Retry-After':String(limit.retryAfter)}});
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
