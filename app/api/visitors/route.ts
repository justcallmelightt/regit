import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';

import {clientAddress, createRateLimiter} from '../../../lib/rate-limit.ts';
import {visitRules} from '../../../lib/visit-limits.ts';
import {visitorStorage} from '../../../lib/visitor-storage.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = {'Cache-Control':'private, no-store'};
const prefix = 'visits/';
let limiter: ReturnType<typeof createRateLimiter> | undefined;
const visitLimiter = () => limiter ??= createRateLimiter({namespace:'regit', env:process.env, rules:visitRules});

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return new Response(null, {status:403});
  }
  if (request.headers.get('content-length') !== '36') return new Response(null, {status:400});
  const id = await request.text();
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) {
    return new Response(null, {status:400});
  }
  const secret = process.env.REGIT_VISITOR_REPORT_KEY;
  if (!secret) return new Response(null, {status:503});
  const limit = await visitLimiter().check(clientAddress(name => request.headers.get(name)));
  if (!limit.allowed) {
    return new Response(null, {status:429, headers:{...headers, 'Retry-After':String(limit.retryAfter)}});
  }
  const day = new Date().toISOString().slice(0, 10);
  const browser = createHmac('sha256', secret).update(day + ':' + id).digest('hex');
  try {
    await visitorStorage.put(`${prefix}${day}/${browser}/${randomUUID()}`, '1', {
      access:'private', ttlDays:365, contentType:'text/plain',
    });
    return new Response(null, {status:204});
  } catch {
    return new Response(null, {status:503});
  }
}

export async function GET(request: Request) {
  const secret = process.env.REGIT_VISITOR_REPORT_KEY;
  const auth = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || expected.length !== auth.length || !timingSafeEqual(expected, auth)) {
    return new Response(null, {status:401, headers});
  }
  try {
    const totals = new Map<string, {browsers: Set<string>; pageViews: number}>();
    let cursor: string | undefined;
    do {
      const page = await visitorStorage.list({prefix, cursor, limit:1000});
      for (const {pathname} of page.blobs) {
        const [, date, browser] = pathname.split('/');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[a-f0-9]{64}$/.test(browser)) continue;
        const total = totals.get(date) ?? {browsers:new Set<string>(), pageViews:0};
        total.browsers.add(browser);
        total.pageViews++;
        totals.set(date, total);
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    const daily = [...totals].map(([date, total]) => ({
      date, visitors:total.browsers.size, pageViews:total.pageViews,
    })).sort((a,b) => b.date.localeCompare(a.date));
    return Response.json({timezone:'UTC', daily}, {headers});
  } catch {
    return new Response(null, {status:503, headers});
  }
}
