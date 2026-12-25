import {unstable_cache} from 'next/cache';
import type {Recap} from './demo';
import {normalize,GitHubDataError,type GraphQLResult} from './recap-analysis';
export {GitHubDataError} from './recap-analysis';

const query = `query YearRecap($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    repositories(first: 1, ownerAffiliations: [OWNER], privacy: PUBLIC, isFork: false, orderBy: {field: STARGAZERS, direction: DESC}) {
      nodes { name stargazerCount }
    }
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount color } }
      }
      pullRequestContributionsByRepository(maxRepositories: 25) {
        contributions { totalCount }
        repository { isPrivate owner { login } }
      }
      commitContributionsByRepository(maxRepositories: 20) {
        contributions { totalCount }
        repository {
          name description isPrivate owner { login } primaryLanguage { name }
          packageJson: object(expression: "HEAD:package.json") { ... on Blob { text } }
          requirements: object(expression: "HEAD:requirements.txt") { ... on Blob { text } }
        }
      }
    }
  }
}`;

async function fetchRecap(login:string,year:number):Promise<Recap>{
  const token=process.env.GITHUB_TOKEN;
  if(!token)throw new GitHubDataError('CONFIG','GitHub API 토큰이 설정되지 않았습니다.');
  const response=await fetch('https://api.github.com/graphql',{
    method:'POST',
    headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/vnd.github+json','User-Agent':'regit-lightframe'},
    body:JSON.stringify({query,variables:{login,from:`${year}-01-01T00:00:00Z`,to:`${year}-12-31T23:59:59Z`}}),
    signal:AbortSignal.timeout(12000),
    cache:'no-store',
  });
  if(response.status===429||response.status===403&&response.headers.get('x-ratelimit-remaining')==='0')throw new GitHubDataError('RATE_LIMIT','GitHub API 호출 한도에 도달했습니다. 잠시 뒤 다시 시도해 주세요.');
  if(!response.ok)throw new GitHubDataError('UPSTREAM',`GitHub API가 ${response.status} 오류를 반환했습니다.`);
  const result=await response.json() as GraphQLResult;
  if(result.errors?.length){
    const message=result.errors.map(error=>error.message).join(' ');
    if(/rate limit/i.test(message))throw new GitHubDataError('RATE_LIMIT','GitHub API 호출 한도에 도달했습니다. 잠시 뒤 다시 시도해 주세요.');
    if(/could not resolve to a user|not found/i.test(message))throw new GitHubDataError('NOT_FOUND','GitHub 사용자를 찾지 못했습니다.');
    throw new GitHubDataError('UPSTREAM','GitHub 데이터를 읽지 못했습니다.');
  }
  return normalize(login,year,result.data?.user??null);
}

const recapLifetime=3600;
// An expired entry is still served once while it refreshes. Keying by the hour keeps old recaps from being returned.
const cachedRecap=unstable_cache((login:string,year:number,_hour:number)=>fetchRecap(login,year),['github-recap-v6'],{revalidate:recapLifetime});
export const getRecap=(login:string,year:number)=>cachedRecap(login,year,Math.floor(Date.now()/(recapLifetime*1000)));
