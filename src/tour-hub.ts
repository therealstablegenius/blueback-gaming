// The Kansas City history tour, live: people see each other on the map, share a car (two to a car), and ride the same bus.
// Same-origin WebSockets on the casino's Durable Object, their own tag, hibernation-safe (all state rides on the sockets).
// What travels: a display name, how you're getting around, where you are in the GAME (never your real location), waves and
// short chat lines, which go through the same filter as the Oracle world. Nothing is stored. The bus's place comes from the
// clock (tour-core.mjs), so nobody can move it. Tickets are play credits kept in the rider's own browser.
import {cleanChat, cleanName} from './world.ts';
import {RIDES, SEATS, busAt} from './tour-core.mjs';
export const MAX_GUESTS = 240, HEAR = 1500, FAR = 40_000;
const KINDS = new Set([...RIDES.map((r) => r.id), 'interceptor', 'car', 'bus', 'pass']), CARS = new Set([...RIDES.filter((r: any) => r.car).map((r) => r.id), 'car']);
type Peer = {hub: 'tour'; id: string; name: string; m: string; x: number; y: number; z: number; r: number; dep: number; seat: number; of: string; open: boolean; w: number; n: number; said: number};
type Sock = WebSocket & {serializeAttachment(v: any): void; deserializeAttachment(): any};
type State = {acceptWebSocket(ws: WebSocket, tags?: string[]): void; getWebSockets(tag?: string): WebSocket[]};
type Guest = {s: Sock; p: Peer};
/** Strangers of any age ride together, so web links, email addresses and phone numbers don't go through. */
const PRIVATE = /https?:\/\/\S+|\bwww\.\S+|\S+@\S+\.\S+|\b[\w-]+\.(?:com|net|org|io|gg|me|co|ly|tv|xyz|app|link|info|biz|ru)\b\S*|\+?\d[\d\s().-]{7,}\d/gi;
const num = (v: any, lim: number) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim ? Math.round(v * 100) / 100 : null);

export class TourHub {
 ctx: State; now: () => number;
 constructor(ctx: State, now = () => Date.now()) { this.ctx = ctx; this.now = now; }
 all(not?: WebSocket): Guest[] { return (this.ctx.getWebSockets('tour') as Sock[]).filter((s) => s !== not).map((s) => ({s, p: s.deserializeAttachment() as Peer})).filter((q) => q.p); }
 send(s: Sock, m: any) { try { s.send(JSON.stringify(m)); } catch { /* closing */ } }
 save(q: Guest) { q.s.serializeAttachment(q.p); }
 /** Who is on bus dep: { id, name, seat }. */
 riders(dep: number, all: Guest[]) { return all.filter((q) => q.p.m === 'bus' && q.p.dep === dep).map((q) => ({id: q.p.id, name: q.p.name, seat: q.p.seat})); }
 roster(dep: number, all: Guest[]) { if (dep < 0) return; const list = this.riders(dep, all); for (const q of all) if (q.p.m === 'bus' && q.p.dep === dep) this.send(q.s, {t: 'riders', dep, list}); }
 tally(all: Guest[]) { const buses: Record<string, number> = {}; for (const q of all) if (q.p.m === 'bus') buses[q.p.dep] = (buses[q.p.dep] || 0) + 1; for (const q of all) this.send(q.s, {t: 'tally', online: all.length, buses}); }
 accept(req: Request) {
  const url = new URL(req.url);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', {status: 426});
  if (req.headers.get('Origin') !== url.origin) return new Response('Same-origin only', {status: 403});
  const pair = new WebSocketPair(), client = pair[0], server = pair[1] as Sock; this.ctx.acceptWebSocket(server, ['tour']);
  if (this.ctx.getWebSockets('tour').length > MAX_GUESTS) { this.send(server, {t: 'full'}); server.close(1013, 'Tour full'); return new Response(null, {status: 101, webSocket: client}); }
  const id = crypto.randomUUID().slice(0, 8);
  server.serializeAttachment({hub: 'tour', id, name: 'Guest ' + id.slice(0, 4).toUpperCase(), m: 'walk', x: 0, y: 0, z: 0, r: 0, dep: -1, seat: -1, of: '', open: false, w: 0, n: 0, said: 0} satisfies Peer);
  this.send(server, {t: 'welcome', id, now: this.now()}); this.tally(this.all());
  return new Response(null, {status: 101, webSocket: client});
 }
 /** Let q's passenger out, and tell q the seat is empty. */
 empty(q: Guest, all: Guest[], tell = true) { for (const o of all) if (o.p.of === q.p.id) { Object.assign(o.p, {of: '', m: 'walk'}); this.save(o); this.send(o.s, {t: 'out'}); if (tell) this.send(q.s, {t: 'passenger', id: null}); } }
 /** Off the bus, out of the passenger seat, and anyone in your own passenger seat is let out. */
 part(q: Guest, all: Guest[], left = false) {
  const dep = q.p.m === 'bus' ? q.p.dep : -1;
  if (q.p.of) { const d = all.find((o) => o.p.id === q.p.of); if (d) this.send(d.s, {t: 'passenger', id: null}); }
  this.empty(q, all, !left);
  Object.assign(q.p, {dep: -1, seat: -1, of: '', open: false, m: 'walk'}); if (!left) this.save(q); if (dep >= 0) { this.roster(dep, all.filter((o) => o !== q)); this.tally(left ? all.filter((o) => o !== q) : all); }
 }
 message(ws: WebSocket, raw: string | ArrayBuffer) {
  if (typeof raw !== 'string' || raw.length > 400) return; const s = ws as Sock, p = s.deserializeAttachment() as Peer; if (!p) return; let m: any; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
  const now = this.now(); if (now - p.w > 10_000) { p.w = now; p.n = 0; } if (++p.n > 80) { if (p.n === 81) s.serializeAttachment(p); return; } s.serializeAttachment(p);
  if (m.t === 'ping') return this.send(s, {t: 'pong', c: typeof m.c === 'number' ? m.c : 0, now});
  const all = this.all(), q = all.find((o) => o.s === s) || {s, p};
  if (m.t === 'hello') { const name = cleanName(m.name); if (name) q.p.name = cleanChat(name) || q.p.name; this.save(q); return this.send(s, {t: 'you', name: q.p.name}); }
  if (m.t === 'pos') {
   if (q.p.m === 'bus' || q.p.m === 'pass') return; const x = num(m.x, FAR), y = num(m.y, 4000), z = num(m.z, FAR), r = num(m.r, 100); if (x === null || y === null || z === null || r === null || !KINDS.has(m.m) || m.m === 'bus' || m.m === 'pass') return;
   if (m.m !== q.p.m && !CARS.has(m.m)) { this.empty(q, all); q.p.open = false; }
   if (typeof m.o === 'boolean') q.p.open = m.o && CARS.has(m.m); Object.assign(q.p, {x, y, z, r, m: m.m}); this.save(q); const mate = all.find((o) => o.p.of === q.p.id), line = {t: 'pos', id: q.p.id, name: q.p.name, m: m.m, x, y, z, r, open: q.p.open && !mate, with: mate?.p.name || ''};
   for (const o of all) { if (o.s === s) continue; if (o.p.of === q.p.id) this.send(o.s, line); else { const at = this.place(o.p, all); if (at && Math.hypot(at.x - x, at.z - z) < HEAR) this.send(o.s, line); } } return;
  }
  if (m.t === 'at' && q.p.m === 'bus') { const x = num(m.x, FAR), z = num(m.z, FAR); if (x !== null && z !== null) { q.p.x = x; q.p.z = z; this.save(q); } return; } // so people near your bus reach you
  if (m.t === 'board') {
   if (!Number.isInteger(m.dep) || Math.abs(m.dep) > 1e10 || busAt(m.dep, now).state === 'done' || busAt(m.dep, now + 330_000).state === 'boarding') return this.send(s, {t: 'nobus', why: 'gone'});
   const taken = new Set(all.filter((o) => o !== q && o.p.m === 'bus' && o.p.dep === m.dep).map((o) => o.p.seat)); let seat = Number.isInteger(m.seat) && m.seat >= 0 && m.seat < SEATS && !taken.has(m.seat) ? m.seat : 0; while (taken.has(seat)) seat++;
   if (seat >= SEATS) return this.send(s, {t: 'nobus', why: 'full'}); if (q.p.m === 'bus' || q.p.of || all.some((o) => o.p.of === q.p.id)) this.part(q, all);
   Object.assign(q.p, {m: 'bus', dep: m.dep, seat, open: false}); this.save(q); this.send(s, {t: 'boarded', dep: m.dep, seat}); this.roster(m.dep, all); return this.tally(all);
  }
  if (m.t === 'off') return this.part(q, all);
  if (m.t === 'open') { if (CARS.has(q.p.m)) { q.p.open = !!m.on; this.save(q); if (!q.p.open) this.empty(q, all); } return; }
  if (m.t === 'seat') {
   const d = typeof m.of === 'string' ? all.find((o) => o.p.id === m.of && o !== q) : undefined; if (!d || !CARS.has(d.p.m) || !d.p.open || all.some((o) => o.p.of === d.p.id)) return this.send(s, {t: 'noseat'});
   this.part(q, all); Object.assign(q.p, {m: 'pass', of: d.p.id, x: d.p.x, y: d.p.y, z: d.p.z}); this.save(q); this.send(s, {t: 'riding', id: d.p.id, name: d.p.name, m: d.p.m, x: d.p.x, y: d.p.y, z: d.p.z, r: d.p.r}); return this.send(d.s, {t: 'passenger', id: q.p.id, name: q.p.name});
  }
  if (m.t === 'wave' || m.t === 'say') {
   if (now - q.p.said < 1500) return; const text = m.t === 'say' ? cleanChat(typeof m.text === 'string' ? m.text.slice(0, 300).replace(PRIVATE, '[hidden]') : null) : ''; if (text === null) return; q.p.said = now; this.save(q); const me = this.place(q.p, all), line = {t: m.t, id: q.p.id, name: q.p.name, text};
   for (const o of all) { const same = (q.p.m === 'bus' && o.p.m === 'bus' && q.p.dep === o.p.dep) || o.p.of === q.p.id || q.p.of === o.p.id || o === q, at = this.place(o.p, all); if (same || (me && at && Math.hypot(me.x - at.x, me.z - at.z) < 250)) this.send(o.s, line); }
  }
 }
 /** Where somebody is, for who can hear or see them: a passenger is where their driver is. */
 place(p: Peer, all: Guest[]) { const o = p.of ? all.find((q) => q.p.id === p.of)?.p : p; return o && (o.x || o.z) ? o : null; }
 close(ws: WebSocket) { const s = ws as Sock, p = s.deserializeAttachment() as Peer; if (!p) return; const rest = this.all(ws), q = {s, p}; this.part(q, [...rest, q], true); s.serializeAttachment(null); for (const o of rest) this.send(o.s, {t: 'gone', id: p.id}); this.tally(rest); try { ws.close(); } catch { /* gone */ } }
}
