import type {RateLimitRule} from './rate-limit.ts';

// Each recorded visit costs 8 Blob advanced operations: 1 write + 1 per started 60 days of the 365-day TTL.
// Hobby includes 2,000 a month and blocks Blob for 30 days beyond that.
// A 31-day month touches at most 8 five-day windows, so it stays at 8 x 30 x 8 = 1,920.
// The daily visitor cap keeps one caller from using up a whole window.
export const visitRules:RateLimitRule[]=[
  {id:'visit-ip-day',scope:'client',limit:5,windowSeconds:86400},
  {id:'visit-5day',scope:'global',limit:30,windowSeconds:432000,fallbackLimit:10},
];
