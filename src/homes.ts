// Homes for sale: GET /api/homes, the feed for the live Kansas City map. tools/homes/ingest_bundle.py writes it, and
// `wrangler kv key put feed --path homes.json` publishes it to the HOMES store, so listings never live in this public repository
// and a home that sells is gone from the map at the next drop. With no store or no feed it answers with an empty list.
const EMPTY = JSON.stringify({v: 1, updated: null, broker: '', credit: '', c: [], homes: []});
const json = (body: string, status = 200, cache = 'public, max-age=300') => new Response(body, {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex'}});

export type HomeStore = {get: (key: string, type?: any) => Promise<any>};
/** One read of the store feeds every visitor near that data center for five minutes. The feed was checked when it was written, so it isn't parsed here. */
export async function homesFeed(request: Request, store?: HomeStore, opt: {cache?: any, waitUntil?: (p: Promise<any>) => void} = {}): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json('{"error":"method"}', 405, 'no-store');
  const path = new URL(request.url).pathname; if (path !== '/api/homes') return photo(path, store);
  if (!store) return json(EMPTY);
  const key = new URL('/api/homes?v=1', request.url).href;
  try {
    const saved = await opt.cache?.match(key); if (saved) return saved;
    const res = json(await store.get('feed') || EMPTY);
    if (opt.cache) { const put = opt.cache.put(key, res.clone()).catch(() => {}); opt.waitUntil ? opt.waitUntil(put) : await put; }
    return res;
  } catch { return json('{"error":"homes unavailable"}', 503, 'no-store'); }
}

/** GET /api/homes/photo/<id>.webp: a listing photo, from this site only. The id is a fingerprint of the picture. The store drops photos 30 days after the last market drop that had them. */
async function photo(path: string, store?: HomeStore): Promise<Response> {
  const id = /^\/api\/homes\/photo\/([a-f0-9]{24})\.webp$/.exec(path)?.[1]; if (!id || !store) return json('{"error":"no such photo"}', 404, 'no-store');
  try {
    const bytes = await store.get('photo:' + id, 'arrayBuffer'); if (!bytes) return json('{"error":"no such photo"}', 404, 'no-store');
    return new Response(bytes, {headers: {'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Cross-Origin-Resource-Policy': 'same-origin'}});
  } catch { return json('{"error":"photo unavailable"}', 503, 'no-store'); }
}
