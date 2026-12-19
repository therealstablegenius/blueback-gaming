// The Oracle world's live presence: visitors see each other, emote and chat.
// WebSockets on the casino's Durable Object (hibernation API), same origin only.
// Only what a visitor chooses to show travels: a display name, a colour, where
// they stand in the 3D world, emotes and short chat lines. Nothing is stored.
import type {ChessHall} from './chess.ts';
export const MAX_VISITORS = 60;
const EMOTES = ['wave', 'dance', 'cheer', 'clap', 'bow'];
const NAME = /^[\p{L}\p{N} ._'-]{2,20}$/u;
const COLOR = /^#[0-9a-f]{6}$/;
// A short list; visitors can also mute anyone on their own screen.
const BLOCKED = /\b(n[i1]gg|f[a@]gg|k[i1]ke|sp[i1]c|ch[i1]nk|r[e3]tard|tr[a@]nny)\w*/gi;

type Peer = {id: string; name: string; color: string; x: number; y: number; z: number; yaw: number; m: string; lastPos: number; lastChat: number; lastEmote: number; lastChess?: number};
type Sock = WebSocket & {serializeAttachment(v: any): void; deserializeAttachment(): any};
type State = {acceptWebSocket(ws: WebSocket, tags?: string[]): void; getWebSockets(tag?: string): WebSocket[]};

const num = (v: any, lim: number) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim ? Math.round(v * 100) / 100 : null);
export function cleanChat(text: any) {
 if (typeof text !== 'string') return null;
 const t = text.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
 return t ? t.replace(BLOCKED, (w) => '★'.repeat(w.length)) : null;
}
export function cleanName(name: any) { return typeof name === 'string' && NAME.test(name.trim()) ? name.trim() : null; }
const publicPeer = (p: Peer) => ({id: p.id, name: p.name, color: p.color, x: p.x, y: p.y, z: p.z, yaw: p.yaw, m: p.m});

export class WorldHub {
 ctx: State; chess: ChessHall | null;
 constructor(ctx: State, chess: ChessHall | null = null) { this.ctx = ctx; this.chess = chess; }
 sockets() { return this.ctx.getWebSockets('world') as Sock[]; }
 peers() { return this.sockets().map((s) => s.deserializeAttachment() as Peer).filter(Boolean); }
 broadcast(from: Sock | null, msg: any) {
  const data = JSON.stringify(msg);
  for (const s of this.sockets()) if (s !== from) { try { s.send(data); } catch { /* closing */ } }
 }
 accept(req: Request) {
  const url = new URL(req.url);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', {status: 426});
  if (req.headers.get('Origin') !== url.origin) return new Response('Same-origin only', {status: 403});
  const pair = new WebSocketPair(), client = pair[0], server = pair[1] as Sock;
  this.ctx.acceptWebSocket(server, ['world']);
  if (this.sockets().length > MAX_VISITORS) { server.send(JSON.stringify({t: 'full'})); server.close(1013, 'World full'); return new Response(null, {status: 101, webSocket: client}); }
  const id = crypto.randomUUID().slice(0, 8);
  const peer: Peer = {id, name: 'Guest ' + id.slice(0, 4).toUpperCase(), color: '#ffcf6e', x: 0, y: 1.7, z: 30, yaw: 0, m: 'walk', lastPos: 0, lastChat: 0, lastEmote: 0};
  server.serializeAttachment(peer);
  server.send(JSON.stringify({t: 'welcome', id, peers: this.peers().filter((p) => p.id !== id).map(publicPeer)}));
  this.broadcast(server, {t: 'join', p: publicPeer(peer)});
  return new Response(null, {status: 101, webSocket: client});
 }
 message(ws: WebSocket, raw: string | ArrayBuffer) {
  const s = ws as Sock; const p = s.deserializeAttachment() as Peer; if (!p) return;
  if (typeof raw !== 'string' || raw.length > 600) return;
  let m: any; try { m = JSON.parse(raw); } catch { return; }
  const now = Date.now();
  if (typeof m.t === 'string' && m.t.startsWith('chess-')) {
   if (!this.chess || now - (p.lastChess || 0) < 120) return;
   p.lastChess = now; s.serializeAttachment(p);
   const reply = (msg: any) => { try { s.send(JSON.stringify(msg)); } catch { /* closing */ } };
   for (const msg of this.chess.handle({id: p.id, name: p.name}, m, reply)) this.broadcast(null, msg);
  } else if (m.t === 'pos') {
   if (now - p.lastPos < 90) return;
   const x = num(m.x, 200), y = num(m.y, 300), z = num(m.z, 200), yaw = num(m.yaw, 50);
   if (x === null || y === null || z === null || yaw === null) return;
   Object.assign(p, {x, y, z, yaw, m: m.m === 'orbit' ? 'orbit' : 'walk', lastPos: now}); s.serializeAttachment(p);
   this.broadcast(s, {t: 'pos', id: p.id, x, y, z, yaw, m: p.m});
  } else if (m.t === 'hello') {
   const name = cleanName(m.name), color = typeof m.color === 'string' && COLOR.test(m.color) ? m.color : null;
   if (name) p.name = cleanChat(name) || p.name; if (color) p.color = color; s.serializeAttachment(p);
   this.broadcast(s, {t: 'name', id: p.id, name: p.name, color: p.color});
  } else if (m.t === 'emote') {
   if (!EMOTES.includes(m.e) || now - p.lastEmote < 1200) return;
   p.lastEmote = now; s.serializeAttachment(p); this.broadcast(s, {t: 'emote', id: p.id, e: m.e});
  } else if (m.t === 'chat') {
   if (now - p.lastChat < 2000) return;
   const text = cleanChat(m.text); if (!text) return;
   p.lastChat = now; s.serializeAttachment(p); this.broadcast(s, {t: 'chat', id: p.id, text});
  }
 }
 close(ws: WebSocket) {
  const p = (ws as Sock).deserializeAttachment() as Peer;
  if (p) this.broadcast(ws as Sock, {t: 'leave', id: p.id});
 }
}
