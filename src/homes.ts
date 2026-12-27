// Homes for sale: GET /api/homes, the feed for the live Kansas City map. tools/homes/ingest_bundle.py writes it, and
// `wrangler kv key put feed --path homes.json` publishes it to the HOMES store, so listings never live in this public repository
// and a home that sells is gone from the map at the next drop. With no store or no feed it answers with an empty list.
const STL_EMPTY = JSON.stringify({v:1,market:'stl',status:'not_configured',updated:null,broker:'',credit:'',c:[],homes:[]});
const EMPTY = JSON.stringify({v: 1, updated: null, broker: '', credit: '', c: [], homes: []});
const json = (body: string, status = 200, cache = 'public, max-age=300') => new Response(body, {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex'}});

export type HomeStore = {get: (key: string, type?: any) => Promise<any>};
/** One read of the store feeds every visitor near that data center for five minutes. The feed was checked when it was written, so it isn't parsed here. */
export async function homesFeed(request: Request, store?: HomeStore, opt: {cache?: any, waitUntil?: (p: Promise<any>) => void} = {}): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json('{"error":"method"}', 405, 'no-store');
  const url = new URL(request.url), path=url.pathname;
  if (path !== '/api/homes') return photo(path, store);
  const market=url.searchParams.get('market') || 'kc';
  if (!['kc','stl'].includes(market)) return json('{"error":"unknown market"}',400,'no-store');
  const east=market==='stl', empty=east?STL_EMPTY:EMPTY;
  if (!store) return json(empty);
  const key = new URL(east?'/api/homes?market=stl&v=1':'/api/homes?v=1', request.url).href;
  try {
    const saved = await opt.cache?.match(key); if (saved) return saved;
    const raw=await store.get(east?'feed:stl':'feed');
    const res=json(east?(raw&&validSTL(raw)?raw:empty):(raw||empty));
    if (opt.cache) { const put = opt.cache.put(key, res.clone()).catch(() => {}); opt.waitUntil ? opt.waitUntil(put) : await put; }
    return res;
  } catch { return json('{"error":"homes unavailable"}', 503, 'no-store'); }
}

// Only the explicitly permitted current east-side snapshot may expose its images.
// A stale listing cannot be reopened using an old photo URL.
function validSTL(raw: string) {
  try {
    const d=JSON.parse(raw);
    if(d?.v!==1 || d.market!=='stl' || d.game_map_permitted!==true || d.sample===true || typeof d.broker!=='string' || !d.broker.trim() || typeof d.credit!=='string' || !d.credit.trim() || !Array.isArray(d.c) || !Array.isArray(d.homes)) return null;
    const lat=d.c.indexOf('lat'),lon=d.c.indexOf('lon'),ph=d.c.indexOf('ph'),id=d.c.indexOf('id');
    if(lat<0||lon<0||ph<0||id<0) return null;
    if(!d.homes.every((r:any)=>Array.isArray(r)&&typeof r[id]==='string'&&r[id]&&typeof r[lat]==='number'&&typeof r[lon]==='number'&&r[lat]>=38.40&&r[lat]<39&&r[lon]>=-90.75&&r[lon]<-90.10&&(!r[ph]||(Array.isArray(r[ph])&&r[ph].length===0)||(d.photos_permitted===true&&Array.isArray(r[ph])&&r[ph].every((p:any)=>Array.isArray(p)&&/^[a-f0-9]{24}$/.test(p[0])))))) return null;
    return d;
  } catch {return null;}
}
/** GET /api/homes/photo/<id>.webp: a listing photo, from this site only. The id is a fingerprint of the picture. The store drops photos 30 days after the last market drop that had them. */
async function photo(path: string, store?: HomeStore): Promise<Response> {
  const match=/^\/api\/homes\/photo\/(stl\/)?([a-f0-9]{24})\.webp$/.exec(path), east=!!match?.[1], id=match?.[2];
  if (!id || !store) return json('{"error":"no such photo"}',404,'no-store');
  try {
    if(east) {
      const d=validSTL(await store.get('feed:stl') || '');
      if(!d || d.photos_permitted!==true || !d.homes.some((r:any)=>Array.isArray(r[d.c.indexOf('ph')])&&r[d.c.indexOf('ph')].some((p:any)=>p[0]===id))) return json('{"error":"no such photo"}',404,'no-store');
    }
    const bytes = await store.get((east?'photo:stl:':'photo:') + id, 'arrayBuffer'); if (!bytes) return json('{"error":"no such photo"}', 404, 'no-store');
    return new Response(bytes, {headers: {'Content-Type': 'image/webp', 'Cache-Control': east?'private, max-age=60':'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Cross-Origin-Resource-Policy': 'same-origin'}});
  } catch { return json('{"error":"photo unavailable"}', 503, 'no-store'); }
}
