// POST /api/track: one page view, sent by the site (src/state/analytics.ts).
// Each view is its own blob, so views arriving together never overwrite
// each other. No IP address or cookie is stored.
import { getStore } from '@netlify/blobs';
import { isBot, sourceFrom, visitorFrom } from '../lib/visitor';

type Geo = { city?: string; subdivision?: { code?: string }; country?: { code?: string } };

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');

export default async (req: Request, context: { geo?: Geo }) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const ua = req.headers.get('user-agent') ?? '';
  if (isBot(ua)) return new Response(null, { status: 204 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const page = clip(body.page, 40);
  if (!/^\/[a-z-]*$/.test(page)) return new Response(null, { status: 400 });

  const time = new Date().toISOString();
  const geo = context.geo ?? {};
  const visitor = visitorFrom(ua, Number(body.touch) || 0);
  // only a visit's first page says where it came from (the page sends nothing after)
  const first = body.first === true;
  const view = {
    time,
    page,
    visit: clip(body.visit, 12),
    source: first ? sourceFrom(clip(body.ref, 40), clip(body.referrer, 80), visitor.browser) || 'Direct' : '',
    ...visitor,
    city: geo.city ?? '',
    region: geo.subdivision?.code ?? '',
    country: geo.country?.code ?? ''
  };
  await getStore('analytics').setJSON(`views/${time}-${Math.random().toString(36).slice(2, 8)}`, view);
  return new Response(null, { status: 204 });
};

export const config = { path: '/api/track' };
