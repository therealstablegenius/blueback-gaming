// Live multiplayer outside Cloudflare.
// The four hubs (Oracle world, chess, Truth Ave grid, Killa City Arena) are written for a
// Durable Object: WebSocketPair, a 101 Response, attachments and getWebSockets(tag). This
// file supplies those same pieces on Node so the hubs run UNCHANGED on both clouds.
import {WebSocketServer} from 'ws';
import {WorldHub} from '../src/world.ts';
import {ChessHall} from '../src/chess.ts';
import {TruthAveHub} from '../src/truth-ave-hub.ts';
import {ArenaHub} from '../src/arena-hub.ts';

export const SOCKET_PATHS = ['/world/ws', '/truth-ave/ws', '/arena/ws'];
const PING_MS = 30_000, MAX_FRAME = 16_384, MAX_BUFFER = 1_000_000;

/** The server end of a pair. Holds what the hub sends until the real socket is open. */
class ServerSocket {
 #real = null; #queue = []; #attachment = null; #closed = null;
 send(data) {
  if (this.#closed) throw Error('WebSocket is closed');
  if (!this.#real) { this.#queue.push(data); return; }
  // One stalled phone must not grow the server's memory: drop that connection.
  if (this.#real.bufferedAmount > MAX_BUFFER) { this.#real.terminate(); return; }
  this.#real.send(data);
 }
 close(code = 1000, reason = '') { if (this.#closed) return; this.#closed = {code, reason}; this.#real?.close(code, reason); }
 serializeAttachment(v) { this.#attachment = structuredClone(v); }
 deserializeAttachment() { return structuredClone(this.#attachment); }
 bind(real) {
  this.#real = real;
  for (const d of this.#queue) real.send(d);
  this.#queue = [];
  if (this.#closed) real.close(this.#closed.code, this.#closed.reason);
 }
 get ended() { return this.#closed !== null; }
 end() { this.#closed ??= {code: 1006, reason: ''}; }
}

// Installed once. Node's Response refuses status 101, which the hubs return on success.
if (!globalThis.WebSocketPair) {
 globalThis.WebSocketPair = class { constructor() { this[1] = new ServerSocket(); this[0] = this[1]; } };
 const Base = globalThis.Response;
 globalThis.Response = class Response extends Base {
  constructor(body, init) {
   if (init?.status !== 101) { super(body, init); return; }
   super(null, {status: 200});
   Object.defineProperties(this, {status: {value: 101}, webSocket: {value: init.webSocket}});
  }
 };
}

/** One tenant's hubs, sharing that tenant's SQLite store (never another tenant's). */
export function createHubs(store) {
 const tags = new Map(); // ServerSocket -> tag list
 const ctx = {
  acceptWebSocket: (ws, t = []) => { tags.set(ws, t); },
  getWebSockets: (t) => [...tags].filter(([, list]) => !t || list.includes(t)).map(([ws]) => ws),
 };
 const hubs = {
  '/world/ws': new WorldHub(ctx, new ChessHall(store)),
  '/truth-ave/ws': new TruthAveHub(ctx, store),
  '/arena/ws': new ArenaHub(ctx, store),
 };
 return {
  hubs, count: () => tags.size, drop: (ws) => tags.delete(ws),
  stop() { hubs['/arena/ws'].stop(); for (const ws of tags.keys()) ws.close(1001, 'Server restarting'); },
 };
}

function refuse(socket, status, text) {
 socket.end(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

/** resolve(host) -> {origin, live} | undefined, where live comes from createHubs. */
export function attachSockets(server, resolve) {
 const wss = new WebSocketServer({noServer: true, maxPayload: MAX_FRAME, perMessageDeflate: false});
 server.on('upgrade', (req, socket, head) => {
  socket.on('error', () => socket.destroy());
  const tenant = resolve(req.headers.host);
  if (!tenant) return refuse(socket, 421, 'Misdirected Request');
  let url; try { url = new URL(req.url, tenant.origin); } catch { return refuse(socket, 400, 'Bad Request'); }
  if (url.origin !== tenant.origin || !SOCKET_PATHS.includes(url.pathname)) return refuse(socket, 404, 'Not Found');
  // Check before the hub registers anyone, so a refused visitor never appears in the room.
  if (req.headers.origin !== tenant.origin) return refuse(socket, 403, 'Forbidden');
  wss.handleUpgrade(req, socket, head, (real) => {
   const hub = tenant.live.hubs[url.pathname];
   let seat;
   real.on('error', () => real.terminate());
   try {
    const r = hub.accept(new Request(url, {headers: {Upgrade: 'websocket', Origin: tenant.origin}}));
    if (r.status !== 101) { real.close(1008, 'Refused'); return; }
    seat = r.webSocket;
   } catch (e) { console.error('Socket accept failed', e); real.close(1011, 'Server error'); return; }
   seat.bind(real);
   real.alive = true;
   real.on('pong', () => { real.alive = true; });
   real.on('message', async (data, binary) => {
    if (seat.ended) return;
    try {
     if (hub instanceof ArenaHub) hub.start();
     await hub.message(seat, binary ? new Uint8Array(data).buffer : data.toString());
    } catch (e) { console.error('Socket message failed', e); }
   });
   real.on('close', () => { seat.end(); tenant.live.drop(seat); try { hub.close(seat); } catch (e) { console.error('Socket close failed', e); } });
  });
 });
 const ping = setInterval(() => {
  for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); }
 }, PING_MS);
 ping.unref();
 return {close() { clearInterval(ping); for (const c of wss.clients) c.terminate(); wss.close(); }};
}
