// Kansas City: Truth Ave Relay — the live runner grid.
// WebSockets on the casino's Durable Object (hibernation API), same origin only,
// on their own tag so the Oracle world's presence is untouched.
// Shared: a callsign, the runner you picked, where you stand on the KC grid,
// your task count, whether your soul is bound, and short world events.
// Co-op soul rescue: a free runner within 6 m of a Bound Sentinel can break
// that runner's hash-chain; the server checks both last-known positions.
// Nothing is stored and no AfroKoin moves through the server: AFK are
// Blueback demo credits that stay on each player's device.
import {cleanChat, cleanName} from './world.ts';
export const MAX_RUNNERS = 40;
export const RESCUE_RANGE_M = 6;
const CHARACTERS = ['marcus', 'elena', 'devon', 'tasha'];
const EVENTS = ['task', 'awake', 'claimed', 'escaped', 'free', 'sentinel', 'jammed'];
const GRID_M = 3000; // the playable KC grid lies well inside ±3 km of Independence & The Paseo

type Runner = {hub: 'truth'; id: string; name: string; char: string; x: number; y: number; z: number; yaw: number; s: number; k: number; b: boolean; lastPos: number; lastEv: number; lastRescue: number};
type Sock = WebSocket & {serializeAttachment(v: any): void; deserializeAttachment(): any};
type State = {acceptWebSocket(ws: WebSocket, tags?: string[]): void; getWebSockets(tag?: string): WebSocket[]};

const num = (v: any, lim: number) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim ? Math.round(v * 100) / 100 : null);
const publicRunner = (r: Runner) => ({id: r.id, name: r.name, char: r.char, x: r.x, y: r.y, z: r.z, yaw: r.yaw, s: r.s, k: r.k, b: r.b});

export class TruthAveHub {
 ctx: State;
 constructor(ctx: State) { this.ctx = ctx; }
 sockets() { return this.ctx.getWebSockets('truth') as Sock[]; }
 runners() { return this.sockets().map((s) => s.deserializeAttachment() as Runner).filter((r) => r && r.hub === 'truth'); }
 broadcast(from: Sock | null, msg: any) {
  const data = JSON.stringify(msg);
  for (const s of this.sockets()) if (s !== from) { try { s.send(data); } catch { /* closing */ } }
 }
 accept(req: Request) {
  const url = new URL(req.url);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', {status: 426});
  if (req.headers.get('Origin') !== url.origin) return new Response('Same-origin only', {status: 403});
  const pair = new WebSocketPair(), client = pair[0], server = pair[1] as Sock;
  this.ctx.acceptWebSocket(server, ['truth']);
  if (this.sockets().length > MAX_RUNNERS) { server.send(JSON.stringify({t: 'full'})); server.close(1013, 'Grid full'); return new Response(null, {status: 101, webSocket: client}); }
  const id = crypto.randomUUID().slice(0, 8);
  const r: Runner = {hub: 'truth', id, name: 'Runner ' + id.slice(0, 4).toUpperCase(), char: 'marcus', x: 285, y: 1.75, z: -150, yaw: 0, s: 0, k: 0, b: false, lastPos: 0, lastEv: 0, lastRescue: 0};
  server.serializeAttachment(r);
  server.send(JSON.stringify({t: 'welcome', id, runners: this.runners().filter((p) => p.id !== id).map(publicRunner)}));
  this.broadcast(server, {t: 'join', r: publicRunner(r)});
  return new Response(null, {status: 101, webSocket: client});
 }
 message(ws: WebSocket, raw: string | ArrayBuffer) {
  const s = ws as Sock; const r = s.deserializeAttachment() as Runner; if (!r || r.hub !== 'truth') return;
  if (typeof raw !== 'string' || raw.length > 400) return;
  let m: any; try { m = JSON.parse(raw); } catch { return; }
  const now = Date.now();
  if (m.t === 'pos') {
   if (now - r.lastPos < 90) return;
   const x = num(m.x, GRID_M), y = num(m.y, 200), z = num(m.z, GRID_M), yaw = num(m.yaw, 50), sp = num(m.s, 60), k = typeof m.k === 'number' && Number.isInteger(m.k) && m.k >= 0 && m.k <= 9 ? m.k : null;
   if (x === null || y === null || z === null || yaw === null || sp === null || k === null) return;
   Object.assign(r, {x, y, z, yaw, s: sp, k, b: m.b === true, lastPos: now}); s.serializeAttachment(r);
   this.broadcast(s, {t: 'pos', id: r.id, x, y, z, yaw, s: sp, k, b: r.b});
  } else if (m.t === 'hello') {
   const name = cleanName(m.name);
   if (name) r.name = cleanChat(name) || r.name;
   if (CHARACTERS.includes(m.char)) r.char = m.char;
   r.b = m.b === true; s.serializeAttachment(r);
   this.broadcast(s, {t: 'name', id: r.id, name: r.name, char: r.char, b: r.b});
  } else if (m.t === 'ev') {
   if (!EVENTS.includes(m.e) || now - r.lastEv < 1500) return;
   const n = typeof m.n === 'number' && Number.isInteger(m.n) && m.n >= 0 && m.n <= 9 ? m.n : 0;
   r.lastEv = now; if (m.e === 'claimed' || m.e === 'sentinel') r.b = true; if (m.e === 'free') r.b = false; s.serializeAttachment(r);
   this.broadcast(s, {t: 'ev', id: r.id, name: r.name, e: m.e, n});
  } else if (m.t === 'rescue') {
   if (r.b || now - r.lastRescue < 3000 || typeof m.id !== 'string') return;
   r.lastRescue = now; s.serializeAttachment(r);
   const target = this.sockets().find((t) => (t.deserializeAttachment() as Runner)?.id === m.id);
   const cap = target?.deserializeAttachment() as Runner | undefined;
   const reply = (msg: any) => { try { s.send(JSON.stringify(msg)); } catch { /* closing */ } };
   if (!target || !cap || !cap.b) return reply({t: 'rescue-denied', reason: 'not-bound'});
   if (Math.hypot(cap.x - r.x, cap.z - r.z) > RESCUE_RANGE_M) return reply({t: 'rescue-denied', reason: 'out-of-range'});
   cap.b = false; target.serializeAttachment(cap);
   this.broadcast(null, {t: 'rescued', id: cap.id, name: cap.name, by: r.id, byName: r.name});
  }
 }
 close(ws: WebSocket) {
  const r = (ws as Sock).deserializeAttachment() as Runner;
  if (r && r.hub === 'truth') this.broadcast(ws as Sock, {t: 'leave', id: r.id});
 }
}
