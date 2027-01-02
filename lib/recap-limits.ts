import type {RateLimitRule} from './rate-limit';

// Per visitor and service-wide budgets shared across serverless instances (Upstash Redis).
// The hourly visitor cap keeps one caller from using up the service-wide budget.
// The service-wide hourly cap keeps the GitHub token well under its 5,000 points/hour.
export const recapRules:RateLimitRule[]=[
  {id:'recap-ip-minute',scope:'client',limit:20,windowSeconds:60},
  {id:'recap-ip-hour',scope:'client',limit:100,windowSeconds:3600,fallbackLimit:30},
  {id:'recap-hour',scope:'global',limit:600,windowSeconds:3600,fallbackLimit:150},
];
