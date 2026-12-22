// GET /api/stats: every stored page view, for the /analyze page. Needs the
// ANALYZE_KEY environment variable (set in Netlify) as a bearer token.
import { createHash, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const digest = (text: string) => createHash('sha256').update(text).digest();

export default async (req: Request) => {
  const key = process.env.ANALYZE_KEY;
  if (!key) return Response.json({ error: 'ANALYZE_KEY is not set in Netlify' }, { status: 503 });
  const sent = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  if (!timingSafeEqual(digest(sent), digest(key))) return Response.json({ error: 'Wrong key' }, { status: 401 });

  const store = getStore('analytics');
  const { blobs } = await store.list({ prefix: 'views/' });
  // ponytail: one read per view; fine for thousands, roll old days into one blob if it gets slow
  const views = [];
  for (let i = 0; i < blobs.length; i += 50) {
    const batch = blobs.slice(i, i + 50).map((blob) => store.get(blob.key, { type: 'json' }));
    views.push(...(await Promise.all(batch)).filter(Boolean));
  }
  return Response.json(views, { headers: { 'cache-control': 'no-store' } });
};

export const config = { path: '/api/stats' };
