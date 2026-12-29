import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,GitHubDataError} from '../lib/recap-analysis.ts';
import {activityComparison, nextYearForecast, goalRates} from '../lib/story-moments.ts';

test('blends the two recent windows and adjusts the forecast for the longer trend',()=>{
  const daily = [...Array(90).fill(2), ...Array(60).fill(2), ...Array(30).fill(5)];
  const forecast = nextYearForecast(daily, 2026);
  assert.equal(forecast.pace, 4.2);
  assert.equal(forecast.trend, .5);
  assert.equal(forecast.projected, 1686);
  assert.equal(nextYearForecast(Array(365).fill(1), 2027).projected, 366);
});

test('uses actual observed days and estimates the workload on active days',()=>{
  const forecast = nextYearForecast([0, 4, 0, 4], 2026);
  assert.equal(forecast.projected, 730);
  assert.equal(forecast.trend, null);
  assert.equal(forecast.expectedActiveDays, 183);
  assert.deepEqual(goalRates(1095, forecast), {
    daily: 3, weekly: 21, perActiveDay: 1095 / 183, change: .5,
  });
  assert.equal(goalRates(0, forecast).change, -1);
});

test('avoids dividing by zero for missing data or a recent pause',()=>{
  for (const daily of [[], Array(365).fill(0), [10, ...Array(90).fill(0)]]) {
    const forecast = nextYearForecast(daily, 2026);
    assert.equal(forecast.projected, 0);
    assert.deepEqual(goalRates(365, forecast), {
      daily: 1, weekly: 7, perActiveDay: null, change: null,
    });
  }
});

test('compares active months across leap day and a partial month, including idle days',()=>{
  const daily=Array(65).fill(0);
  daily[31]=2;
  daily[59]=27;
  daily[64]=10;
  assert.deepEqual(activityComparison(daily,2024),[
    {date:Date.UTC(2024,1,1),activeDays:2,average:1,throughDay:null},
    {date:Date.UTC(2024,2,1),activeDays:1,average:2,throughDay:5},
  ]);
});

test('does not compare a month with itself or an empty year',()=>{
  assert.equal(activityComparison([0,0],2025),null);
  assert.equal(activityComparison([2,0,1],2025),null);
});

const dates=Array.from({length:365},(_,i)=>{
  const date=new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10);
  return {date,contributionCount:{'2025-01-01':2,'2025-01-02':3,'2025-12-31':4}[date]??0};
});

const user={login:'octocat',contributionsCollection:{
  contributionCalendar:{totalContributions:9,weeks:[{contributionDays:dates}]},
  commitContributionsByRepository:[
    {contributions:{totalCount:5},repository:{name:'alpha',description:null,primaryLanguage:{name:'TypeScript'}}},
    {contributions:{totalCount:3},repository:{name:'beta',description:'Second project',primaryLanguage:{name:'Python'}}},
  ],
}};

test('derives calendar metrics from dated contribution counts',()=>{
  const recap=normalize('octocat',2025,user);
  assert.equal(recap.source,'github');
  assert.equal(recap.total,9);
  assert.equal(recap.activeDays,3);
  assert.equal(recap.streak,2);
  assert.deepEqual(recap.bestDay,{date:'2025-12-31',count:4});
  assert.equal(recap.months[0],5);
  assert.equal(recap.months[11],4);
  assert.equal(recap.weekdays[2],6);
  assert.deepEqual(recap.repos.map(repo=>repo.count),[5,3]);
  assert.deepEqual(recap.languages.map(language=>language.name),['TypeScript','Python']);
});

test('rejects an incomplete calendar instead of inventing zero days',()=>{
  const missing={...user,contributionsCollection:{...user.contributionsCollection,contributionCalendar:{totalContributions:9,weeks:[{contributionDays:dates.slice(1)}]}}};
  assert.throws(()=>normalize('octocat',2025,missing),error=>error instanceof GitHubDataError&&error.code==='UPSTREAM');
});

test('finds a return after a recorded gap and reads exact manifest dependencies',()=>{
  const withManifests={...user,contributionsCollection:{...user.contributionsCollection,
    commitContributionsByRepository:[
      {contributions:{totalCount:5},repository:{name:'alpha',isPrivate:false,description:null,primaryLanguage:{name:'TypeScript'},packageJson:{text:JSON.stringify({dependencies:{next:'15',react:'19',tailwindcss:'4',nextish:'1'}})}}},
      {contributions:{totalCount:3},repository:{name:'beta',isPrivate:false,description:null,primaryLanguage:{name:'Python'},requirements:{text:'fastapi>=0.100\npandas==2.0\n# django is only a comment'}}},
      {contributions:{totalCount:1},repository:{name:'private',isPrivate:true,description:null,primaryLanguage:{name:'Go'},packageJson:{text:JSON.stringify({dependencies:{gsap:'3'}})}}},
    ],
  }};
  const recap=normalize('octocat',2025,withManifests);
  assert.deepEqual(recap.comeback,{date:'2025-12-31',gapDays:362});
  assert.deepEqual(recap.techStack.map(item=>item.name),['FastAPI','Next.js','Pandas','React','Tailwind CSS']);
  assert.ok(!recap.repos.some(repo=>repo.name==='private'));
});

test('keeps GitHub day colors instead of guessing a palette from counts',()=>{
  const colored=dates.map(day=>({...day,color:day.date==='2025-01-01'?'#216e39':'#ebedf0'}));
  const result=normalize('octocat',2025,{...user,contributionsCollection:{...user.contributionsCollection,contributionCalendar:{totalContributions:9,weeks:[{contributionDays:colored}]}}});
  assert.equal(result.dailyColors[0],'#216e39');
  assert.equal(result.dailyColors[1],'#ebedf0');
});
