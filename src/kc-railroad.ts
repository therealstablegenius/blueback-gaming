// The railroad under the living map: real track, real junctions, real grade crossings, one cell (10 x 10 map tiles, about 4.4 km) at a time.
//   track      U.S. DOT / Federal Railroad Administration, North American Rail Network Lines (NTAD; U.S. government work, unrestricted public use)
//   crossings  FRA Railroad Grade Crossings inventory (NTAD): position, street, warning device, maximum timetable speed
// Left out on purpose: the defense-network (STRACNET) and emergency-contact fields. Nothing here is live train position or traffic control.
import {features, onGrid, tileBox} from './kc-tiles.ts';
const NTAD = 'https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/';
const LINES = NTAD + 'NTAD_North_American_Rail_Network_Lines/FeatureServer/0/query', CROSSINGS = NTAD + 'NTAD_Railroad_Grade_Crossings/FeatureServer/0/query';
export const CELL = 10; // tiles on a side; same number as floor/kc-rail-core.js (tested)
const WEEK = 604800;
type Fetch = (url: string, init?: any) => Promise<Response>;
export const cellBox = (x: number, y: number): [number, number, number, number] => { const a = tileBox(x * CELL, y * CELL), b = tileBox(x * CELL + CELL - 1, y * CELL + CELL - 1); return [a[0], a[1], b[2], b[3]]; };
/** A cell is served when any of its squares is on the map. */
export const cellOnGrid = (x: number, y: number) => { for (let c = 0; c < CELL; c++) for (let r = 0; r < CELL; r++) if (onGrid(x * CELL + c, y * CELL + r)) return true; return false; };
const text = (v: any, n = 40) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

export async function buildCell(x: number, y: number, f: Fetch) {
  const box = cellBox(x, y);
  const [lines, points] = await Promise.allSettled([
    features(f, LINES, box, 'FRAARCID,FRFRANODE,TOFRANODE,RROWNER1,SUBDIV,TRACKS,NET,PASSNGR,YARDNAME'),
    features(f, CROSSINGS, box, 'CrossingID,STREET,CrossingPosition,MaximumTimetableSpeed,WDCODE,WhistleBan,ReasonCode,RRCoEndDate,CrossingType'),
  ]);
  if (lines.status !== 'fulfilled') throw Error('track source');
  const out: any = {v: 1, x, y, t: [], g: [], missing: points.status === 'fulfilled' ? [] : ['crossings']}, seen = new Set();
  // [id, from node, to node, owner, subdivision, tracks, network class, passenger, yard, [lon, lat, step, step ...] in 1e-5 degrees]. Whole arcs, never clipped, so junctions always meet.
  for (const {attributes: a, geometry: g} of lines.value) {
    const path = g?.paths?.length === 1 ? g.paths[0] : null; // the source keeps one path to an arc; anything else has no from/to order to trust
    if (!path || path.length < 2 || !Number.isInteger(a.FRAARCID) || !Number.isInteger(a.FRFRANODE) || !Number.isInteger(a.TOFRANODE) || seen.has(a.FRAARCID) || a.NET === 'X' || a.NET === 'A') continue; // X: out of service, A: abandoned
    seen.add(a.FRAARCID); const d: number[] = []; let px = 0, py = 0;
    for (const [lon, lat] of path) { const X = Math.round(lon * 1e5), Y = Math.round(lat * 1e5); if (d.length && X === px && Y === py) continue; d.push(X - px, Y - py); px = X; py = Y; }
    if (d.length < 4) continue;
    out.t.push([a.FRAARCID, a.FRFRANODE, a.TOFRANODE, text(a.RROWNER1, 4), text(a.SUBDIV), Math.max(0, Math.min(6, a.TRACKS | 0)), text(a.NET, 1) || 'O', a.PASSNGR ? 1 : 0, text(a.YARDNAME, 30), d]);
  }
  // [id, lon, lat, street, timetable mph or 0, warning device 0 signs / 1 flashing lights / 2 gates, quiet zone, private]
  if (points.status === 'fulfilled') for (const {attributes: a, geometry: g} of points.value) {
    if (!g || a.CrossingPosition !== 'At Grade' || a.ReasonCode === '16' || text(a.RRCoEndDate)) continue; // 16: closed
    const mph = parseInt(a.MaximumTimetableSpeed) || 0, w = text(a.WDCODE);
    out.g.push([text(a.CrossingID, 7), Math.round(g.x * 1e5), Math.round(g.y * 1e5), text(a.STREET, 48), mph > 0 && mph <= 125 ? mph : 0, /gate/i.test(w) ? 2 : /flash|signal|wig/i.test(w) && !/^no /i.test(w) ? 1 : 0, /^(24|yes|partial)/i.test(text(a.WhistleBan)) ? 1 : 0, /private/i.test(text(a.CrossingType)) ? 1 : 0]);
  }
  return out;
}
const pending = new Map<string, Promise<any>>();
const json = (body: any, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff'}});
/** GET /api/kc-railroad/:x/:y */
export async function kcRailroad(request: Request, opt: {fetch?: Fetch, cache?: any, waitUntil?: (p: Promise<any>) => void} = {}): Promise<Response> {
  const url = new URL(request.url), f: Fetch = opt.fetch || ((u, i) => fetch(u, i)), m = /^\/api\/kc-railroad\/(-?\d{1,3})\/(-?\d{1,3})$/.exec(url.pathname);
  if (!m || !cellOnGrid(+m[1], +m[2])) return json({error: 'outside the map'}, 404);
  if (request.method !== 'GET') return json({error: 'method'}, 405);
  const key = `${url.origin}/api/kc-railroad/${+m[1]}/${+m[2]}?v=1`, saved = await opt.cache?.match(key); if (saved) return saved;
  let job = pending.get(key); if (!job) { job = buildCell(+m[1], +m[2], f).finally(() => pending.delete(key)); pending.set(key, job); }
  let cell; try { cell = await job; } catch { return json({error: 'track source unavailable'}, 502); }
  if (cell.missing.length) return json(cell, 200, 'public, max-age=60');
  const res = json(cell, 200, 'public, max-age=' + WEEK);
  if (opt.cache) { const put = opt.cache.put(key, res.clone()).catch(() => {}); opt.waitUntil ? opt.waitUntil(put) : await put; }
  return res;
}
