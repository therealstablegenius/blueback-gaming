// Live drag racing: two people, one quarter mile. Same-origin WebSockets on the
// casino's Durable Object, their own tag, hibernation-safe (all state rides on
// the sockets). Only a display name, a car and the ticks of three buttons travel.
// The server replays those presses with the game's own rules (drag-core.mjs) and
// decides the race, so a client can't send a time. No chat. Nothing is stored.
import {cleanChat, cleanName} from './world.ts';
import {CARS, EARLIEST, HZ, KINDS, Run, verdict} from './drag-core.mjs';
export const MAX_RACERS = 200, NO_SHOW_MS = 10_000, GIVE_UP_MS = 32_000;
const EARLY_MS = 400, LATE_MS = 2500, CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
type Res = {left: number; time: number; trap: number};
type Peer = {hub: 'drag'; id: string; name: string; car: string; q: 'idle' | 'wait' | 'host' | 'found' | 'race' | 'over'; since: number; code: string; foe: string; ready: boolean; at: number; ev: [string, number][]; res: Res | null; wins: number; beat: number; n: number; w: number};
type Sock = WebSocket & {serializeAttachment(v: any): void; deserializeAttachment(): any};
type State = {acceptWebSocket(ws: WebSocket, tags?: string[]): void; getWebSockets(tag?: string): WebSocket[]};

export class DragHub {
 ctx: State; now: () => number; rnd: () => number;
 constructor(ctx: State, now = () => Date.now(), rnd = Math.random) { this.ctx = ctx; this.now = now; this.rnd = rnd; }
 all(not?: WebSocket) { return (this.ctx.getWebSockets('drag') as Sock[]).filter((s) => s !== not).map((s) => ({s, p: s.deserializeAttachment() as Peer})).filter((q) => q.p); }
 send(s: Sock, m: any) { try { s.send(JSON.stringify(m)); } catch { /* closing */ } }
 save(s: Sock, p: Peer) { s.serializeAttachment(p); }
 foe(p: Peer, not?: WebSocket) { return p.foe ? this.all(not).find((q) => q.p.id === p.foe && q.p.foe === p.id) : undefined; }
 accept(req: Request) {
  const url = new URL(req.url);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', {status: 426});
  if (req.headers.get('Origin') !== url.origin) return new Response('Same-origin only', {status: 403});
  const pair = new WebSocketPair(), client = pair[0], server = pair[1] as Sock;
  this.ctx.acceptWebSocket(server, ['drag']);
  if (this.ctx.getWebSockets('drag').length > MAX_RACERS) { this.send(server, {t: 'full'}); server.close(1013, 'Strip full'); return new Response(null, {status: 101, webSocket: client}); }
  const id = crypto.randomUUID().slice(0, 8), t = this.now();
  this.save(server, {hub: 'drag', id, name: 'Racer ' + id.slice(0, 4).toUpperCase(), car: CARS[0].id, q: 'idle', since: t, code: '', foe: '', ready: false, at: 0, ev: [], res: null, wins: 0, beat: 0, n: 0, w: 0});
  this.send(server, {t: 'welcome', id, now: t});
  return new Response(null, {status: 101, webSocket: client});
 }
 /** Leave whatever you were in. The other racer is told, and wins a race you walked out of. */
 part(s: Sock, p: Peer, not?: WebSocket) {
  const f = this.foe(p, not);
  if (f) {
   const won = f.p.q === 'race'; if (won) f.p.wins++;
   Object.assign(f.p, {q: 'idle', foe: '', ready: false}); this.save(f.s, f.p); this.send(f.s, {t: 'gone', won, name: p.name});
  }
  Object.assign(p, {q: 'idle', foe: '', code: '', ready: false, wins: 0}); if (!not) this.save(s, p);
 }
 pair(a: {s: Sock; p: Peer}, b: {s: Sock; p: Peer}) {
  for (const [me, you] of [[a, b], [b, a]]) { Object.assign(me.p, {q: 'found', foe: you.p.id, code: '', ready: false, wins: 0, res: null, ev: []}); this.save(me.s, me.p); }
  for (const [me, you] of [[a, b], [b, a]]) this.send(me.s, {t: 'found', foe: {name: you.p.name, car: you.p.car}});
 }
 go(a: {s: Sock; p: Peer}, b: {s: Sock; p: Peer}) {
  const now = this.now(), at = now + 5000 + Math.floor(this.rnd() * 1300); // nobody can count the wait
  for (const [me, you] of [[a, b], [b, a]]) { Object.assign(me.p, {q: 'race', at, ev: [], res: null, ready: false}); this.save(me.s, me.p); this.send(me.s, {t: 'race', at, now, foe: {name: you.p.name, car: you.p.car}, wins: [me.p.wins, you.p.wins]}); }
 }
 /** Both runs in, or the other racer never left or never finished. */
 settle(a: {s: Sock; p: Peer}, b: {s: Sock; p: Peer}) {
  const late = this.now() - a.p.at, out = (p: Peer) => !p.res && ((!p.ev.length && late > NO_SHOW_MS) || late > GIVE_UP_MS);
  if (!((a.p.res || out(a.p)) && (b.p.res || out(b.p)))) return;
  for (const [me, you] of [[a, b], [b, a]]) me.p.beat = verdict(me.p.res, you.p.res) === 'win' ? 1 : 0;
  for (const me of [a, b]) { me.p.wins += me.p.beat; me.p.q = 'over'; this.save(me.s, me.p); }
  for (const [me, you] of [[a, b], [b, a]]) this.send(me.s, {t: 'result', how: verdict(me.p.res, you.p.res), me: me.p.res, foe: you.p.res, wins: [me.p.wins, you.p.wins]});
 }
 message(ws: WebSocket, raw: string | ArrayBuffer) {
  const s = ws as Sock, p = s.deserializeAttachment() as Peer; if (!p || typeof raw !== 'string' || raw.length > 300) return;
  let m: any; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
  const now = this.now(); if (now - p.w > 10_000) { p.w = now; p.n = 0; } if (++p.n > 60) { if (p.n === 61) this.save(s, p); return; } this.save(s, p);
  if (m.t === 'ping') return this.send(s, {t: 'pong', c: typeof m.c === 'number' ? m.c : 0, now});
  if (m.t === 'find' || m.t === 'host' || m.t === 'join' || m.t === 'again') {
   const name = cleanName(m.name); if (name) p.name = cleanChat(name) || p.name; if ((m.t !== 'again' || p.q === 'over') && CARS.some((c: any) => c.id === m.car)) p.car = m.car; // never mid-race
  }
  if (m.t === 'find' || m.t === 'host' || m.t === 'join') {
   const f = this.foe(p); // the other tab never answered: it goes to sleep, not back in line
   if (f && p.q === 'found' && !f.p.ready) { Object.assign(f.p, {q: 'idle', foe: ''}); this.save(f.s, f.p); this.send(f.s, {t: 'dropped'}); p.foe = ''; }
   this.part(s, p); const rest = this.all(s);
   if (m.t === 'find') {
    const other = rest.filter((q) => q.p.q === 'wait').sort((a, b) => a.p.since - b.p.since)[0]; if (other) return this.pair({s, p}, other);
    Object.assign(p, {q: 'wait', since: now}); this.save(s, p); return this.send(s, {t: 'waiting', online: rest.length});
   }
   if (m.t === 'host') { do p.code = Array.from({length: 5}, () => CODE[Math.floor(this.rnd() * CODE.length)]).join(''); while (rest.some((q) => q.p.code === p.code)); p.q = 'host'; p.since = now; this.save(s, p); return this.send(s, {t: 'hosting', code: p.code}); }
   const code = typeof m.code === 'string' ? m.code.toUpperCase() : '', host = code && rest.find((q) => q.p.q === 'host' && q.p.code === code); return host ? this.pair({s, p}, host) : this.send(s, {t: 'nocode'});
  }
  if (m.t === 'cancel') return this.part(s, p);
  const f = this.foe(p); if (!f) return; const me = {s, p};
  if (m.t === 'ready' && p.q === 'found') { p.ready = true; this.save(s, p); if (f.p.ready) this.go(me, f); return; }
  if (m.t === 'again' && p.q === 'over') { p.ready = true; this.save(s, p); this.send(f.s, {t: 'rematch', car: p.car}); if (f.p.ready) this.go(me, f); return; }
  if (p.q !== 'race') return;
  if (m.t === 'e') {
   const k = KINDS.includes(m.k) ? m.k : null, n = m.n, last = p.ev.at(-1); if (!k || !Number.isInteger(n) || n < EARLIEST || n > 60 * HZ || p.res || p.ev.length >= 12) return;
   if ((k === 'go') !== !last || (last && n < last[1])) return; // go comes first and only once; nothing goes back in time
   const when = p.at + n * 1000 / HZ; if (when > now + EARLY_MS || when < now - LATE_MS) return this.send(s, {t: 'late', k, n}); // presses are played now, not worked out afterwards
   p.ev.push([k, n]); this.save(s, p); return this.send(f.s, {t: 'e', k, n});
  }
  if (m.t === 'done') {
   if (!p.res && p.ev.length) { const r = new Run(p.car, p.ev as any).advance(Math.floor((now + EARLY_MS - p.at) / 1000 * HZ)); if (r.time !== null) { p.res = {left: r.left!, time: r.time, trap: Math.round(r.trap)}; this.save(s, p); this.send(f.s, {t: 'in'}); } }
   this.settle(me, f);
  }
 }
 close(ws: WebSocket) { const s = ws as Sock, p = s.deserializeAttachment() as Peer; if (p) this.part(s, p, ws); }
}
