// Kansas City: Truth Ave Relay — the live runner grid, the persistent Soul-Ledger,
// the Soul-Auction board and the Play-as-Howard seat.
// WebSockets on the casino's Durable Object (hibernation API), same origin only,
// on their own tag so the Oracle world's presence is untouched.
//
// Shared on the wire: a callsign, the runner you picked, where you stand on the
// KC grid, your task count, whether your soul is bound, short world events.
// Persisted (Durable Object SQLite): per runner id — soul status, the SHA-256
// vault receipt, escape/rescue/hunt tallies — plus auctions and refund notes.
// The runner id is a random token kept on the player's device (no account).
// AfroKoin are Blueback demo credits held on each device: auction pledges are
// recorded here only so the losing side can be refunded; nothing is redeemable.
import {cleanChat, cleanName} from './world.ts';
export const MAX_RUNNERS = 40;
export const RESCUE_RANGE_M = 6;
export const AUCTION_MS = 10 * 60_000;
export const RANSOM_AFK = 500;
const CHARACTERS = ['marcus', 'elena', 'devon', 'tasha'];
const EVENTS = ['task', 'awake', 'claimed', 'escaped', 'free', 'sentinel', 'jammed'];
const GRID_M = 3000, KC_M = 36000; // Kansas City is the whole city map (kc-live.js); other cities are their mission corridor
// One live grid per city (same Soul-Ledger): runners only see, rescue and get hunted by runners in their own city.
export const TRUTH_CITIES = ['kc', 'stl', 'como', 'jc', 'sky', 'train', 'heist', 'prospect', 'ldn'];
// Worlds where players gather in crews under a four-letter code (positions and crew messages stay in the crew).
export const CREW_CITIES = ['heist', 'prospect'];
// 'sky' = Blueback Estates: the Missouri flight map and every estate, where players walk their land and fly jets.
const SKY_M = 450000, SKY_ALT = 6000;
export const CHAT_GAP_MS = 1200;
// Comms: proximity channel radius (m) per world, voice signalling budget.
export const NEAR_M = 80, SKY_NEAR_M = 15000, RTC_MAX = 6000, RTC_PER_SEC = 30;
const nearOf = (r: any) => (cityOf(r) === 'sky' ? SKY_NEAR_M : NEAR_M);
const cityOf = (r: any) => (r && TRUTH_CITIES.includes(r.city) ? r.city : 'kc');
const RID = /^[a-f0-9]{24}$/;
// Ranch raids: the estates, how long an online owner has to come defend, the longest a raid can run, the most one shot can do.
// Blueback Heist: crews of up to five under a four-letter code; Howard's ledger shield is shared by the crew.
export const CREW_RE = /^[A-HJ-NP-Z]{4}$/, CREW_MAX = 5, HEIST_JOBS = ['driver', 'pilot', 'captain', 'diver', 'courier'], BOSS_MAX = 20000;
export const ESTATE_IDS = ['kc', 'como', 'jc', 'stl'], RAID_DEFEND_MS = 60000, RAID_MIN_MS = 20000, RAID_MAX_MS = 6 * 60000, HIT_MAX = 200, HIT_RANGE_M = 300;
const cleanDeeds = (v: any) => (Array.isArray(v) ? [...new Set(v.filter((x: any) => ESTATE_IDS.includes(x)))] as string[] : []);
const SCHEMA = [
 'CREATE TABLE IF NOT EXISTS truth_ledger(rid TEXT PRIMARY KEY,name TEXT NOT NULL,char TEXT NOT NULL,bound INTEGER NOT NULL DEFAULT 0,receipt TEXT,escapes INTEGER NOT NULL DEFAULT 0,free_escapes INTEGER NOT NULL DEFAULT 0,captures INTEGER NOT NULL DEFAULT 0,rescues INTEGER NOT NULL DEFAULT 0,hunts INTEGER NOT NULL DEFAULT 0,souls_taken INTEGER NOT NULL DEFAULT 0,updated INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS truth_auction(id INTEGER PRIMARY KEY AUTOINCREMENT,rid TEXT NOT NULL,name TEXT NOT NULL,receipt TEXT,opened INTEGER NOT NULL,closes INTEGER NOT NULL,pledges TEXT NOT NULL,state TEXT NOT NULL,outcome TEXT)',
 // Ranch raids (Blueback Estates): who holds which estate deed, and losses waiting for an owner who was offline.
 'CREATE TABLE IF NOT EXISTS ranch_deed(rid TEXT NOT NULL,estate TEXT NOT NULL,name TEXT NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(rid,estate))',
 'CREATE TABLE IF NOT EXISTS ranch_loss(id INTEGER PRIMARY KEY AUTOINCREMENT,rid TEXT NOT NULL,estate TEXT NOT NULL,by TEXT NOT NULL,by_rid TEXT NOT NULL DEFAULT \'\',created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS truth_refund(id INTEGER PRIMARY KEY AUTOINCREMENT,rid TEXT NOT NULL,amount INTEGER NOT NULL,note TEXT NOT NULL,created INTEGER NOT NULL)',
];

type Raid = {estate: string; side: 'raider' | 'defender'; vs: string; vrid: string; vname: string; start: number; joined: boolean};
type Owes = {id: string; rid: string; name: string; estate: string};
type Runner = {crew?: string; lastLoot?: number; owes?: Owes | null; deeds?: string[]; raid?: Raid | null; lastHit?: number; lastQuiz?: number; qs?: number; lastChat?: number; voice?: boolean; rtcT?: number; rtcN?: number; lastPing?: number; lastPtt?: number; hub: 'truth'; city?: string; id: string; rid: string; name: string; char: string; role: 'runner' | 'howard'; x: number; y: number; z: number; yaw: number; s: number; k: number; b: boolean; lastPos: number; lastEv: number; lastRescue: number; lastBid: number};
type Sock = WebSocket & {serializeAttachment(v: any): void; deserializeAttachment(): any};
type State = {acceptWebSocket(ws: WebSocket, tags?: string[]): void; getWebSockets(tag?: string): WebSocket[]};
type Store = {exec: (sql: string, ...a: any[]) => any[]};
type Pledge = {rid: string; name: string; side: 'free' | 'claim'; amt: number};

const num = (v: any, lim: number) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim ? Math.round(v * 100) / 100 : null);
const publicRunner = (r: Runner) => ({id: r.id, name: r.name, char: r.char, role: r.role, x: r.x, y: r.y, z: r.z, yaw: r.yaw, s: r.s, k: r.k, b: r.b, voice: !!r.voice});
async function sha256(text: string) {
 const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
 return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export class TruthAveHub {
 ctx: State; db: Store | null; now: () => number;
 constructor(ctx: State, db: Store | null = null, now: () => number = Date.now) {
  this.ctx = ctx; this.db = db; this.now = now;
  if (db) for (const s of SCHEMA) db.exec(s);
 }
 sockets() { return this.ctx.getWebSockets('truth') as Sock[]; }
 runners() { return this.sockets().map((s) => s.deserializeAttachment() as Runner).filter((r) => r && r.hub === 'truth'); }
 sockFor(pred: (r: Runner) => boolean) { return this.sockets().find((s) => { const r = s.deserializeAttachment() as Runner; return r && pred(r); }); }
 send(s: Sock | undefined, msg: any) { if (s) try { s.send(JSON.stringify(msg)); } catch { /* closing */ } }
 broadcast(from: Sock | null, msg: any) {
  const data = JSON.stringify(msg), city = from ? cityOf(from.deserializeAttachment()) : null;
  for (const s of this.sockets()) if (s !== from && (city === null || cityOf(s.deserializeAttachment()) === city)) { try { s.send(data); } catch { /* closing */ } }
 }

 /* ---------- Soul-Ledger ---------- */
 row(rid: string) { return this.db ? (this.db.exec('SELECT * FROM truth_ledger WHERE rid=?', rid)[0] as any) : undefined; }
 upsert(rid: string, name: string, char: string) {
  if (!this.db || !RID.test(rid)) return;
  this.db.exec('INSERT INTO truth_ledger(rid,name,char,updated) VALUES(?,?,?,?) ON CONFLICT(rid) DO UPDATE SET name=excluded.name,char=excluded.char', rid, name, char, this.now());
 }
 bump(rid: string, col: 'escapes' | 'free_escapes' | 'captures' | 'rescues' | 'hunts' | 'souls_taken') {
  if (this.db && RID.test(rid)) this.db.exec(`UPDATE truth_ledger SET ${col}=${col}+1 WHERE rid=?`, rid);
 }
 async bind(r: Runner, reason: string) {
  if (!this.db || !RID.test(r.rid)) return;
  const receipt = await sha256(`${r.rid}:HOWARD_VAULT:${reason}:${this.now()}`);
  this.db.exec('UPDATE truth_ledger SET bound=1,receipt=?,updated=? WHERE rid=?', receipt, this.now(), r.rid);
  if (!this.db.exec("SELECT id FROM truth_auction WHERE rid=? AND state='open'", r.rid).length) {
   this.db.exec("INSERT INTO truth_auction(rid,name,receipt,opened,closes,pledges,state) VALUES(?,?,?,?,?,'[]','open')", r.rid, r.name, receipt, this.now(), this.now() + AUCTION_MS);
   this.broadcast(null, {t: 'auctions', list: this.auctions()});
  }
 }
 free(rid: string, why: string) {
  if (!this.db || !RID.test(rid)) return;
  this.db.exec('UPDATE truth_ledger SET bound=0,receipt=NULL,updated=? WHERE rid=?', this.now(), rid);
  for (const a of this.db.exec("SELECT * FROM truth_auction WHERE rid=? AND state='open'", rid) as any[]) this.settle(a, 'void', why);
 }

 /* ---------- Soul-Auction ---------- */
 auctions() {
  if (!this.db) return [];
  return (this.db.exec("SELECT * FROM truth_auction WHERE state='open' ORDER BY closes") as any[]).map((a) => {
   const p: Pledge[] = JSON.parse(a.pledges), sum = (side: string) => p.filter((x) => x.side === side).reduce((n, x) => n + x.amt, 0);
   return {id: a.id, name: a.name, receipt: String(a.receipt || '').slice(0, 16), closes: a.closes, free: sum('free'), claim: sum('claim'), bidders: p.length};
  });
 }
 refund(rid: string, amount: number, note: string) {
  if (!this.db || amount <= 0) return;
  const s = this.sockFor((r) => r.rid === rid);
  if (s) this.send(s, {t: 'refund', amount, note});
  else this.db.exec('INSERT INTO truth_refund(rid,amount,note,created) VALUES(?,?,?,?)', rid, amount, note, this.now());
 }
 settle(a: any, outcome: 'freed' | 'kept' | 'void', why = '') {
  if (!this.db) return;
  const p: Pledge[] = JSON.parse(a.pledges);
  const losers = outcome === 'freed' ? p.filter((x) => x.side === 'claim') : outcome === 'kept' ? p.filter((x) => x.side === 'free') : p;
  for (const l of losers) this.refund(l.rid, l.amt, `Soul-Auction for ${a.name} ${outcome === 'void' ? 'closed (' + why + ')' : outcome}: pledge returned`);
  this.db.exec("UPDATE truth_auction SET state='closed',outcome=? WHERE id=?", outcome, a.id);
  const topClaim = p.filter((x) => x.side === 'claim').sort((x, y) => y.amt - x.amt)[0];
  if (outcome === 'freed') {
   this.db.exec('UPDATE truth_ledger SET bound=0,receipt=NULL,updated=? WHERE rid=?', this.now(), a.rid);
   this.send(this.sockFor((r) => r.rid === a.rid), {t: 'freed', how: 'auction'});
  }
  this.broadcast(null, {t: 'auction-closed', id: a.id, name: a.name, outcome, crew: outcome === 'kept' && topClaim ? topClaim.name : null});
  this.broadcast(null, {t: 'auctions', list: this.auctions()});
 }
 sweep() {
  if (!this.db) return;
  for (const a of this.db.exec("SELECT * FROM truth_auction WHERE state='open' AND closes<=?", this.now()) as any[]) {
   const p: Pledge[] = JSON.parse(a.pledges), sum = (side: string) => p.filter((x) => x.side === side).reduce((n, x) => n + x.amt, 0);
   this.settle(a, sum('free') > sum('claim') ? 'freed' : 'kept');
  }
 }

 accept(req: Request) {
  const url = new URL(req.url);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', {status: 426});
  if (req.headers.get('Origin') !== url.origin) return new Response('Same-origin only', {status: 403});
  const pair = new WebSocketPair(), client = pair[0], server = pair[1] as Sock;
  this.ctx.acceptWebSocket(server, ['truth']);
  if (this.sockets().length > MAX_RUNNERS) { server.send(JSON.stringify({t: 'full'})); server.close(1013, 'Grid full'); return new Response(null, {status: 101, webSocket: client}); }
  const id = crypto.randomUUID().slice(0, 8), qc = url.searchParams.get('city') || 'kc', city = TRUTH_CITIES.includes(qc) ? qc : 'kc';
  const r: Runner = {hub: 'truth', city, id, rid: '', name: 'Runner ' + id.slice(0, 4).toUpperCase(), char: 'marcus', role: 'runner', x: 285, y: 1.75, z: -150, yaw: 0, s: 0, k: 0, b: false, lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0};
  server.serializeAttachment(r);
  this.sweep();
  server.send(JSON.stringify({t: 'welcome', id, runners: this.runners().filter((p) => p.id !== id && cityOf(p) === city).map(publicRunner), auctions: this.auctions()}));
  this.broadcast(server, {t: 'join', r: publicRunner(r)});
  return new Response(null, {status: 101, webSocket: client});
 }

 // ---- Blueback Heist: crew messages and Howard's shared shield ----
 bosses = new Map<string, {hp: number; max: number; t: number}>();
 crewSocks(crew: string, city = 'heist') { return this.sockets().filter((o) => { const x = o.deserializeAttachment() as Runner; return x && cityOf(x) === city && x.crew === crew; }); }
 crewSend(from: Sock | null, r: Runner, msg: any) { const data = JSON.stringify(msg); for (const o of this.crewSocks(r.crew || '', cityOf(r))) if (o !== from) { try { o.send(data); } catch { /* closing */ } } }
 heist(s: Sock, r: Runner, m: any, now: number) {
  const crew = r.crew as string;
  if (m.t === 'crew-job') { if (HEIST_JOBS.includes(m.job)) this.crewSend(s, r, {t: 'crew-job', id: r.id, name: r.name, job: m.job}); return; }
  if (m.t === 'heist-go') { this.crewSend(s, r, {t: 'heist-go', id: r.id, name: r.name}); return; }
  if (m.t === 'boss-start') {
   // the first one through the vault door sets Howard's shield for the crew (a fresh one after ten quiet minutes)
   const max = Number.isInteger(m.max) && m.max > 0 && m.max <= BOSS_MAX ? m.max : 0; if (!max) return;
   const b = this.bosses.get(crew); if (!b || now - b.t > 600000 || b.hp <= 0) this.bosses.set(crew, {hp: max, max, t: now});
   const cur = this.bosses.get(crew)!; const out = {t: 'boss', hp: cur.hp, max: cur.max}; this.send(s, out); this.crewSend(s, r, out); return;
  }
  if (m.t === 'boss-hit') {
   const b = this.bosses.get(crew), dmg = typeof m.dmg === 'number' && Number.isFinite(m.dmg) ? Math.round(m.dmg) : 0;
   if (!b || b.hp <= 0 || dmg < 1 || dmg > 400 || now - (r.lastHit || 0) < 50) return;
   r.lastHit = now; s.serializeAttachment(r); b.hp = Math.max(0, b.hp - dmg); b.t = now;
   const out = {t: 'boss', hp: b.hp, max: b.max, by: r.name}; this.send(s, out); this.crewSend(s, r, out); return;
  }
  if (m.t === 'heist-loot') { const amt = Number.isInteger(m.amt) && m.amt >= 0 && m.amt <= 100000 ? m.amt : -1; if (amt < 0 || now - (r.lastLoot || 0) < 200) return; r.lastLoot = now; s.serializeAttachment(r); this.crewSend(s, r, {t: 'heist-loot', id: r.id, name: r.name, amt}); return; }
  if (m.t === 'heist-out') this.crewSend(s, r, {t: 'heist-out', id: r.id, name: r.name, ok: m.ok === true});
 }
 // ---- Ranch raids (Blueback Estates) ----
 syncDeeds(r: Runner) {
  if (!this.db || !r.rid) return;
  this.db.exec('DELETE FROM ranch_deed WHERE rid=?', r.rid);
  for (const e of r.deeds || []) this.db.exec('INSERT INTO ranch_deed(rid,estate,name,updated) VALUES(?,?,?,?)', r.rid, e, r.name, this.now());
 }
 deliverLosses(s: Sock, r: Runner) {
  if (!this.db || !r.rid) return;
  for (const f of this.db.exec('SELECT * FROM ranch_loss WHERE rid=? ORDER BY id', r.rid) as any[]) { r.owes = {id: '', rid: f.by_rid || '', name: f.by, estate: f.estate}; s.serializeAttachment(r); this.send(s, {t: 'raid-over', estate: f.estate, result: 'lost', by: f.by, offline: true}); }
  this.db.exec('DELETE FROM ranch_loss WHERE rid=?', r.rid);
 }
 /** Who holds an estate for a raid: an owner online in the sky first, else the owner on record most recently. */
 ranchOwner(estate: string, not: Runner) {
  const live = this.sockFor((o) => cityOf(o) === 'sky' && o.id !== not.id && (!not.rid || o.rid !== not.rid) && (o.deeds || []).includes(estate));
  if (live) { const o = live.deserializeAttachment() as Runner; return {sock: live, id: o.id, rid: o.rid, name: o.name}; }
  if (!this.db) return null;
  const row = (this.db.exec('SELECT * FROM ranch_deed WHERE estate=? AND rid<>? ORDER BY updated DESC LIMIT 1', estate, not.rid || '-') as any[])[0];
  return row ? {sock: null as Sock | null, id: '', rid: row.rid as string, name: row.name as string} : null;
 }
 raidPeer(r: Runner) { const id = r.raid?.vs; return id ? this.sockFor((o) => o.id === id && cityOf(o) === 'sky' && !!o.raid) : undefined; }
 /** End a raid. winner: 'raider' | 'defender' | null (called off). */
 endRaid(raiderSock: Sock, raider: Runner, winner: 'raider' | 'defender' | null) {
  const R = raider.raid; if (!R || R.side !== 'raider') return;
  // the owner's socket: still in the fight, or online somewhere in the sky (they hear about it now, not at their next login)
  const ds = this.raidPeer(raider) || (R.vrid ? this.sockFor((o) => o.rid === R.vrid && cityOf(o) === 'sky' && o.id !== raider.id) : undefined), d = ds?.deserializeAttachment() as Runner | undefined;
  if (winner === 'raider') {
   if (this.db && R.vrid) {
    this.db.exec('DELETE FROM ranch_deed WHERE rid=? AND estate=?', R.vrid, R.estate);
    if (raider.rid) this.db.exec('INSERT OR REPLACE INTO ranch_deed(rid,estate,name,updated) VALUES(?,?,?,?)', raider.rid, R.estate, raider.name, this.now());
   }
   raider.deeds = [...new Set([...(raider.deeds || []), R.estate])];
   if (ds && d) { d.deeds = (d.deeds || []).filter((e) => e !== R.estate); d.raid = null; d.owes = {id: raider.id, rid: raider.rid, name: raider.name, estate: R.estate}; ds.serializeAttachment(d); this.send(ds, {t: 'raid-over', estate: R.estate, result: 'lost', by: raider.name}); }
   else if (this.db && R.vrid) this.db.exec('INSERT INTO ranch_loss(rid,estate,by,by_rid,created) VALUES(?,?,?,?,?)', R.vrid, R.estate, raider.name, raider.rid || '', this.now());
   this.send(raiderSock, {t: 'raid-over', estate: R.estate, result: 'won', vs: R.vname});
  } else {
   if (ds && d) { d.raid = null; ds.serializeAttachment(d); this.send(ds, {t: 'raid-over', estate: R.estate, result: winner === 'defender' ? 'held' : 'called-off', by: raider.name}); }
   if (winner === 'defender') raider.owes = {id: d ? d.id : '', rid: R.vrid, name: R.vname, estate: R.estate};
   this.send(raiderSock, {t: 'raid-over', estate: R.estate, result: winner === 'defender' ? 'lost' : 'called-off', vs: R.vname});
  }
  raider.raid = null; raiderSock.serializeAttachment(raider);
 }
 async ranch(s: Sock, r: Runner, m: any, now: number) {
  const save = () => s.serializeAttachment(r);
  // a raid that ran too long is called off
  if (r.raid && now - r.raid.start > RAID_MAX_MS) { if (r.raid.side === 'raider') this.endRaid(s, r, null); else { r.raid = null; save(); } }
  if (m.t === 'deeds') { r.deeds = cleanDeeds(m.list); save(); this.syncDeeds(r); return; }
  if (m.t === 'ranch-who') {
   if (!ESTATE_IDS.includes(m.estate)) return;
   const o = this.ranchOwner(m.estate, r); this.send(s, {t: 'ranch', estate: m.estate, owner: o ? o.name : null, online: !!o?.sock}); return;
  }
  if (m.t === 'raid') {
   if (!ESTATE_IDS.includes(m.estate) || r.raid) return this.send(s, {t: 'raid-denied', reason: 'busy'});
   if ((r.deeds || []).includes(m.estate)) return this.send(s, {t: 'raid-denied', reason: 'yours'});
   const o = this.ranchOwner(m.estate, r); if (!o) return this.send(s, {t: 'raid-denied', reason: 'unowned'});
   if (o.sock && (o.sock.deserializeAttachment() as Runner).raid) return this.send(s, {t: 'raid-denied', reason: 'owner-busy'});
   r.raid = {estate: m.estate, side: 'raider', vs: o.id, vrid: o.rid, vname: o.name, start: now, joined: false}; save();
   if (o.sock) { const d = o.sock.deserializeAttachment() as Runner; d.raid = {estate: m.estate, side: 'defender', vs: r.id, vrid: r.rid, vname: r.name, start: now, joined: false}; o.sock.serializeAttachment(d); this.send(o.sock, {t: 'raid-alert', estate: m.estate, by: r.name, id: r.id, ms: RAID_DEFEND_MS}); }
   this.send(s, {t: 'raid-start', estate: m.estate, owner: o.name, online: !!o.sock, ms: RAID_DEFEND_MS});
   return;
  }
  if (m.t === 'raid-join') {
   if (!r.raid || r.raid.side !== 'defender') return;
   const rs = this.raidPeer(r); if (!rs) { r.raid = null; save(); return; }
   r.raid.joined = true; save(); const rr = rs.deserializeAttachment() as Runner; if (rr.raid) { rr.raid.joined = true; rs.serializeAttachment(rr); }
   this.send(rs, {t: 'raid-defender', id: r.id, name: r.name}); return;
  }
  if (m.t === 'hit') {
   // shots between the two fighters of one raid, once the owner has come to defend, in range, rate-limited, capped
   const dmg = typeof m.dmg === 'number' && Number.isFinite(m.dmg) ? Math.round(m.dmg) : 0;
   if (!r.raid || !r.raid.joined || m.to !== r.raid.vs || dmg < 1 || dmg > HIT_MAX || now - (r.lastHit || 0) < 60) return;
   const ts = this.raidPeer(r), t = ts?.deserializeAttachment() as Runner | undefined; if (!ts || !t || t.raid?.vs !== r.id) return;
   if (Math.hypot(t.x - r.x, t.z - r.z) > HIT_RANGE_M) return;
   r.lastHit = now; save(); this.send(ts, {t: 'hit', from: r.id, dmg, head: m.head === true}); return;
  }
  if (m.t === 'down') {
   if (!r.raid) return;
   if (r.raid.side === 'raider') return this.endRaid(s, r, 'defender');
   const rs = this.raidPeer(r); if (!rs) { r.raid = null; save(); return; }
   if (!r.raid.joined) return; // an owner can only lose a fight they came to
   return this.endRaid(rs, rs.deserializeAttachment() as Runner, 'raider'); // endRaid clears both sides
  }
  if (m.t === 'raid-clear') {
   // the raider cleared the ranch hands: it's theirs if the owner is offline, or never came, and the fight ran long enough
   const R = r.raid; if (!R || R.side !== 'raider') return;
   const ds = this.raidPeer(r), el = now - R.start;
   if (el < RAID_MIN_MS || (ds && (R.joined || el < RAID_DEFEND_MS))) return this.send(s, {t: 'raid-wait', ms: ds && !R.joined ? Math.max(0, RAID_DEFEND_MS - el) : Math.max(0, RAID_MIN_MS - el), owner: ds && R.joined});
   return this.endRaid(s, r, 'raider');
  }
  if (m.t === 'raid-toll') {
   // the loser's AFK toll (Blueback test tokens) goes to whoever won: live if they're on, else waiting in their refunds
   const o = r.owes, amt = typeof m.amt === 'number' && Number.isInteger(m.amt) && m.amt >= 0 && m.amt <= 1e7 ? m.amt : -1;
   if (!o || amt < 0) return; r.owes = null; save(); if (!amt) return;
   const ws2 = this.sockFor((x) => (o.id && x.id === o.id) || (!!o.rid && x.rid === o.rid));
   if (ws2) this.send(ws2, {t: 'raid-toll', amt, from: r.name, estate: o.estate});
   else if (this.db && o.rid) this.db.exec('INSERT INTO truth_refund(rid,amount,note,created) VALUES(?,?,?,?)', o.rid, amt, `Ranch toll from ${r.name}`, this.now());
   return;
  }
  if (m.t === 'raid-quit') { if (r.raid?.side === 'raider') this.endRaid(s, r, null); else if (r.raid) { const rs = this.raidPeer(r); if (rs && r.raid.joined) this.endRaid(rs, rs.deserializeAttachment() as Runner, 'raider'); else { r.raid = null; save(); } } }
 }

 async message(ws: WebSocket, raw: string | ArrayBuffer) {
  const s = ws as Sock; const r = s.deserializeAttachment() as Runner; if (!r || r.hub !== 'truth') return;
  if (typeof raw !== 'string' || raw.length > RTC_MAX) return;
  let m: any; try { m = JSON.parse(raw); } catch { return; }
  if (raw.length > 400 && m?.t !== 'rtc') return; // only voice signalling (SDP) may be long
  const now = this.now();
  this.sweep();
  const save = () => s.serializeAttachment(r);
  if (m.t === 'pos') {
   if (now - r.lastPos < 90) return;
   const sky = cityOf(r) === 'sky', x = num(m.x, sky ? SKY_M : cityOf(r) === 'kc' ? KC_M : GRID_M), y = num(m.y, sky ? SKY_ALT : 200), z = num(m.z, sky ? SKY_M : cityOf(r) === 'kc' ? KC_M : GRID_M), yaw = num(m.yaw, 50), sp = num(m.s, sky ? 200 : 60), k = typeof m.k === 'number' && Number.isInteger(m.k) && m.k >= 0 && m.k <= 9 ? m.k : null;
   if (x === null || y === null || z === null || yaw === null || sp === null || k === null) return;
   Object.assign(r, {x, y, z, yaw, s: sp, k, b: r.role === 'howard' ? false : m.b === true, lastPos: now}); save();
   const posMsg = {t: 'pos', id: r.id, x, y, z, yaw, s: sp, k, b: r.b};
   if (CREW_CITIES.includes(cityOf(r))) { if (r.crew) this.crewSend(s, r, posMsg); } else this.broadcast(s, posMsg);
  } else if (m.t === 'hello') {
   const name = cleanName(m.name);
   if (name) r.name = cleanChat(name) || r.name;
   if (CHARACTERS.includes(m.char)) r.char = m.char;
   if (typeof m.rid === 'string' && RID.test(m.rid)) r.rid = m.rid;
   // The Howard seat: one live Howard at a time.
   if (m.role === 'howard') {
    const taken = this.runners().some((o) => o.role === 'howard' && o.id !== r.id && cityOf(o) === cityOf(r));
    if (taken) { r.role = 'runner'; this.send(s, {t: 'howard-denied'}); }
    else { if (r.role !== 'howard') this.bump(r.rid, 'hunts'); r.role = 'howard'; }
   } else r.role = 'runner';
   save();
   if (r.rid) {
    this.upsert(r.rid, r.name, r.char);
    // Reconcile the soul: the newer side wins (device runs can happen offline).
    const row = this.row(r.rid), bt = typeof m.bt === 'number' && Number.isFinite(m.bt) ? Math.min(m.bt, now) : 0;
    if (row && r.role === 'runner' && bt > row.updated) {
     if (m.b === true && !row.bound) await this.bind(r, 'offline');
     else if (m.b !== true && row.bound) this.free(r.rid, 'freed on device');
    }
    const fresh = this.row(r.rid);
    r.b = r.role === 'runner' && !!fresh?.bound; save();
    this.send(s, {t: 'ledger', bound: r.b, receipt: fresh?.receipt || null, stats: fresh ? {escapes: fresh.escapes, freeEscapes: fresh.free_escapes, captures: fresh.captures, rescues: fresh.rescues, hunts: fresh.hunts, soulsTaken: fresh.souls_taken} : null, updated: fresh?.updated || now});
    if (this.db) {
     for (const f of this.db.exec('SELECT * FROM truth_refund WHERE rid=?', r.rid) as any[]) this.send(s, {t: 'refund', amount: f.amount, note: f.note});
     this.db.exec('DELETE FROM truth_refund WHERE rid=?', r.rid);
    }
   }
   if (CREW_CITIES.includes(cityOf(r)) && typeof m.crew === 'string' && CREW_RE.test(m.crew)) {
    const mates = this.crewSocks(m.crew, cityOf(r)).filter((o) => o !== s);
    if (mates.length >= CREW_MAX) this.send(s, {t: 'crew-full'});
    else { r.crew = m.crew; save(); this.send(s, {t: 'crew-roster', crew: m.crew, members: mates.map((o) => { const x = o.deserializeAttachment() as Runner; return {id: x.id, name: x.name}; }), boss: this.bosses.get(m.crew) || null}); this.crewSend(s, r, {t: 'crew-hi', id: r.id, name: r.name}); }
   }
   if (cityOf(r) === 'sky') { r.deeds = cleanDeeds(m.deeds); save(); this.syncDeeds(r); this.deliverLosses(s, r); }
   this.send(s, {t: 'auctions', list: this.auctions()});
   this.broadcast(s, {t: 'name', id: r.id, name: r.name, char: r.char, role: r.role, b: r.b});
  } else if (m.t === 'chat') {
   // Player chat — channels: 'all' (this city / the sky), 'near' (players around you), 'w' (one player).
   // Filtered, rate-limited, nothing stored.
   const text = cleanChat(m.text);
   if (!text || now - (r.lastChat || 0) < CHAT_GAP_MS) return;
   r.lastChat = now; save();
   const ch = m.ch === 'near' || m.ch === 'w' ? m.ch : 'all', out = {t: 'chat', id: r.id, name: r.name, text, ch};
   if (ch === 'w') {
    const to = this.sockFor((o) => o.id === m.to && cityOf(o) === cityOf(r));
    if (!to) return this.send(s, {t: 'chat-denied', reason: 'gone'});
    this.send(to, out);
   } else if (ch === 'near') {
    const R = nearOf(r);
    for (const o of this.sockets()) { const p = o.deserializeAttachment() as Runner; if (o !== s && p && cityOf(p) === cityOf(r) && Math.hypot(p.x - r.x, p.z - r.z) <= R) this.send(o, out); }
   } else this.broadcast(s, out);
  } else if (m.t === 'ping') {
   // Map pin: "here" / "follow me" / "danger" at a spot.
   if (now - (r.lastPing || 0) < 2500) return;
   const sky = cityOf(r) === 'sky', x = num(m.x, sky ? SKY_M : cityOf(r) === 'kc' ? KC_M : GRID_M), z = num(m.z, sky ? SKY_M : cityOf(r) === 'kc' ? KC_M : GRID_M), kind = ['here', 'danger', 'meet', 'help'].includes(m.kind) ? m.kind : 'here';
   if (x === null || z === null) return;
   r.lastPing = now; save();
   this.broadcast(s, {t: 'ping', id: r.id, name: r.name, x, z, kind});
  } else if (m.t === 'voice') {
   // Opt-in proximity voice: who has their mic switched on. Audio itself goes peer to peer.
   r.voice = m.on === true; save();
   this.broadcast(s, {t: 'voice', id: r.id, on: r.voice});
  } else if (m.t === 'ptt') {
   if (!r.voice || now - (r.lastPtt || 0) < 150) return;
   r.lastPtt = now; save();
   this.broadcast(s, {t: 'ptt', id: r.id, on: m.on === true});
  } else if (m.t === 'rtc') {
   // WebRTC signalling relay between two voice-enabled players in the same city.
   if (!r.voice || typeof m.to !== 'string' || typeof m.d !== 'object' || m.d === null) return;
   if (now - (r.rtcT || 0) > 1000) { r.rtcT = now; r.rtcN = 0; }
   if ((r.rtcN = (r.rtcN || 0) + 1) > RTC_PER_SEC) return;
   save();
   const to = this.sockFor((o) => o.id === m.to && o.voice === true && cityOf(o) === cityOf(r));
   if (to) this.send(to, {t: 'rtc', from: r.id, d: m.d});
  } else if (cityOf(r) === 'prospect' && r.crew && ['crew-mission', 'crew-say'].includes(m.t)) {
   // PROSPECT: call the crew to a job, or a quick line in the warehouse (filtered like chat)
   if (m.t === 'crew-mission') { if (typeof m.job === 'string' && /^[a-z0-9]{2,16}$/.test(m.job) && now - (r.lastEv || 0) > 1500) { r.lastEv = now; save(); this.crewSend(s, r, {t: 'crew-mission', id: r.id, name: r.name, job: m.job}); } }
   else { const text = cleanChat(m.text); if (text && now - (r.lastChat || 0) > CHAT_GAP_MS) { r.lastChat = now; save(); this.crewSend(s, r, {t: 'crew-say', id: r.id, name: r.name, text}); } }
  } else if (cityOf(r) === 'heist' && r.crew && ['crew-job', 'boss-start', 'boss-hit', 'heist-loot', 'heist-out', 'heist-go'].includes(m.t)) {
   this.heist(s, r, m, now);
  } else if (cityOf(r) === 'sky' && ['deeds', 'ranch-who', 'raid', 'raid-join', 'hit', 'down', 'raid-clear', 'raid-quit', 'raid-toll'].includes(m.t)) {
   await this.ranch(s, r, m, now);
  } else if (m.t === 'quiz') {
   // Show-Me Bullet trivia: riders on the train answer the clock's question; everyone aboard sees who got it.
   if (cityOf(r) !== 'train' || !Number.isInteger(m.slot) || m.slot < 0 || now - (r.lastQuiz || 0) < 2000) return;
   r.lastQuiz = now; r.qs = (r.qs || 0) + (m.ok === true ? 1 : 0); save();
   this.broadcast(s, {t: 'quiz', id: r.id, name: r.name, slot: m.slot, ok: m.ok === true, score: r.qs});
  } else if (m.t === 'ev') {
   if (!EVENTS.includes(m.e) || now - r.lastEv < 1500) return;
   const n = typeof m.n === 'number' && Number.isInteger(m.n) && m.n >= 0 && m.n <= 9 ? m.n : 0;
   r.lastEv = now;
   if (r.role === 'runner') {
    if (m.e === 'claimed' || m.e === 'escaped' || m.e === 'sentinel') {
     r.b = true; save();
     if (m.e === 'claimed') this.bump(r.rid, 'captures');
     if (m.e === 'escaped') this.bump(r.rid, 'escapes');
     await this.bind(r, m.e);
     // Caught by the live Howard player: credit his ledger.
     if (m.e === 'claimed' && typeof m.by === 'string') {
      const hs = this.sockFor((o) => o.id === m.by && o.role === 'howard' && cityOf(o) === cityOf(r)), h = hs?.deserializeAttachment() as Runner | undefined;
      if (hs && h && Math.hypot(h.x - r.x, h.z - r.z) < 8) { this.bump(h.rid, 'souls_taken'); this.send(hs, {t: 'soul-taken', name: r.name}); }
     }
    } else if (m.e === 'free') { r.b = false; save(); this.bump(r.rid, 'escapes'); this.bump(r.rid, 'free_escapes'); this.free(r.rid, 'escaped with soul'); }
   }
   save();
   this.broadcast(s, {t: 'ev', id: r.id, name: r.name, e: m.e, n});
  } else if (m.t === 'rescue') {
   if (r.b || r.role !== 'runner' || now - r.lastRescue < 3000 || typeof m.id !== 'string') return;
   r.lastRescue = now; save();
   const target = this.sockFor((o) => o.id === m.id && cityOf(o) === cityOf(r)), cap = target?.deserializeAttachment() as Runner | undefined;
   if (!target || !cap || !cap.b) return this.send(s, {t: 'rescue-denied', reason: 'not-bound'});
   if (Math.hypot(cap.x - r.x, cap.z - r.z) > RESCUE_RANGE_M) return this.send(s, {t: 'rescue-denied', reason: 'out-of-range'});
   cap.b = false; target.serializeAttachment(cap);
   this.bump(r.rid, 'rescues'); this.free(cap.rid, 'rescued');
   this.broadcast(null, {t: 'rescued', id: cap.id, name: cap.name, by: r.id, byName: r.name});
  } else if (m.t === 'ransom') {
   // Ledger Ransom: paid with the player's own demo AFK on the device.
   if (r.role !== 'runner' || !r.rid) return;
   r.b = false; save(); this.free(r.rid, 'ransom paid');
   this.broadcast(s, {t: 'ev', id: r.id, name: r.name, e: 'free', n: 0});
  } else if (m.t === 'bid') {
   if (!this.db || !r.rid || now - r.lastBid < 800) return;
   r.lastBid = now; save();
   const amt = Number.isInteger(m.amt) && m.amt >= 25 && m.amt <= 5000 ? m.amt : 0, side = m.side === 'free' || m.side === 'claim' ? m.side : null;
   const a = this.db.exec("SELECT * FROM truth_auction WHERE id=? AND state='open'", m.id)[0] as any;
   if (!amt || !side || !a) return this.send(s, {t: 'bid-denied', amt, reason: !a ? 'closed' : 'invalid'});
   if (side === 'claim' && a.rid === r.rid) return this.send(s, {t: 'bid-denied', amt, reason: 'own-soul'});
   const p: Pledge[] = JSON.parse(a.pledges); p.push({rid: r.rid, name: r.name, side, amt});
   this.db.exec('UPDATE truth_auction SET pledges=? WHERE id=?', JSON.stringify(p), a.id);
   this.send(s, {t: 'bid-ok', id: a.id, side, amt});
   this.broadcast(null, {t: 'auctions', list: this.auctions()});
  }
 }
 close(ws: WebSocket) {
  const r = (ws as Sock).deserializeAttachment() as Runner;
  if (r && r.hub === 'truth') this.broadcast(ws as Sock, {t: 'leave', id: r.id});
  // a raider who logs off calls the raid off; an owner who logs off mid-fight leaves the ranch hands to hold it
  if (r && r.raid) { const ps = this.raidPeer(r); if (r.raid.side === 'raider' && ps) { const d = ps.deserializeAttachment() as Runner; d.raid = null; ps.serializeAttachment(d); this.send(ps, {t: 'raid-over', estate: r.raid.estate, result: 'called-off', by: r.name}); }
   else if (r.raid.side === 'defender' && ps) { const rr = ps.deserializeAttachment() as Runner; if (rr.raid) { rr.raid.joined = false; rr.raid.vs = ''; rr.raid.start = Math.min(rr.raid.start, this.now() - RAID_DEFEND_MS); ps.serializeAttachment(rr); } this.send(ps, {t: 'raid-defender-left', name: r.name}); } }
 }
}
