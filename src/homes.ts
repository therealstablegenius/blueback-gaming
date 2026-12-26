// Homes for sale: GET /api/homes, the feed for the live Kansas City map. tools/homes/ingest_bundle.py writes it, and
// `wrangler kv key put feed --path homes.json` publishes it to the HOMES store, so listings never live in this public repository
// and a home that sells is gone from the map at the next drop. With no store or no feed it answers with an empty list.
const EMPTY = JSON.stringify({v: 1, updated: null, broker: '', credit: '', c: [], homes: []});
const json = (body: string, status = 200, cache = 'public, max-age=300') => new Response(body, {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex'}});

/** One read of the store feeds every visitor near that data center for five minutes. The feed was checked when it was written, so it isn't parsed here. */
export async function homesFeed(request: Request, store?: {get: (key: string) => Promise<string | null>}, opt: {cache?: any, waitUntil?: (p: Promise<any>) => void} = {}): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json('{"error":"method"}', 405, 'no-store');
  if (!store) return json(EMPTY);
  const key = new URL('/api/homes?v=1', request.url).href;
  try {
    const saved = await opt.cache?.match(key); if (saved) return saved;
    const res = json(await store.get('feed') || EMPTY);
    if (opt.cache) { const put = opt.cache.put(key, res.clone()).catch(() => {}); opt.waitUntil ? opt.waitUntil(put) : await put; }
    return res;
  } catch { return json('{"error":"homes unavailable"}', 503, 'no-store'); }
}
