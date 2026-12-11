import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,GitHubDataError} from '../lib/recap-analysis.ts';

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
