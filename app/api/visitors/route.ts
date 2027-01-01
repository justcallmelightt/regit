import {timingSafeEqual} from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const record = `
  redis.call('PFADD', KEYS[1], ARGV[1])
  redis.call('EXPIRE', KEYS[1], 172800)
  local views = redis.call('HINCRBY', KEYS[2], 'views', 1)
  local visitors = redis.call('PFCOUNT', KEYS[1])
  redis.call('HSET', KEYS[2], 'visitors', visitors)
  if views == 1 then redis.call('EXPIRE', KEYS[2], 31536000) end
  return 1
`;

const dateKey = (time: number) => new Date(time).toISOString().slice(0, 10);
const dailyKey = (day: string) => `rl:regit:visitors:daily:${day}`;
const headers = {'Cache-Control':'private, no-store'};

async function redis(command: string[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Missing Redis configuration');
  const res = await fetch(url, {
    method:'POST', cache:'no-store', signal:AbortSignal.timeout(1500),
    headers:{Authorization:`Bearer ${token}`, 'Content-Type':'application/json'},
    body:JSON.stringify(command),
  });
  const data = await res.json();
  if (!res.ok || data.error || data.result == null) {
    const reason = /NOPERM|permission|ACL/i.test(data.error) ? 'permission' :
      /quota|limit|exceeded/i.test(data.error) ? 'quota' :
      /unknown command|unsupported/i.test(data.error) ? 'unsupported' : 'request';
    console.warn('Visitor analytics Redis error', res.status, reason);
    throw new Error('Redis unavailable');
  }
  return data.result;
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return new Response(null, {status:403});
  }
  if (request.headers.get('content-length') !== '36') return new Response(null, {status:400});
  const id = await request.text();
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) {
    return new Response(null, {status:400});
  }
  const day = dateKey(Date.now());
  try {
    await redis(['EVAL', record, '2', `rl:regit:visitors:unique:${day}`, dailyKey(day), id]);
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
  const now = Date.now();
  const days = Array.from({length:365}, (_, i) => dateKey(now - i * 86400000));
  try {
    const counts = await redis(['EVAL', `
      local rows = {}
      for i, key in ipairs(KEYS) do
        local values = redis.call('HMGET', key, 'visitors', 'views')
        if values[1] then table.insert(rows, {i, values[1], values[2]}) end
      end
      return rows
    `, String(days.length), ...days.map(dailyKey)]);
    const daily = counts.map(([index, visitors, views]: number[]) => ({
      date:days[index - 1], visitors:Number(visitors), pageViews:Number(views),
    }));
    return Response.json({timezone:'UTC', daily}, {headers});
  } catch {
    return new Response(null, {status:503, headers});
  }
}
