// Killa City Arena — authoritative co-op wave server (Howard's server.mjs, ported to the
// casino's Durable Object; hibernation WebSockets on their own 'arena' tag).
//
// The server owns the bots: it spawns escalating waves, moves them (nearest live runner,
// preferred range, strafing, building push-out), fires validated shots (walls block them),
// applies damage reported by runners (capped, rate-limited), simulates launcher rounds and
// frags, and broadcasts a 20 Hz WORLD_STATE. Runners own their own movement, aim and health.
// Shared on the wire: callsign, position, weapon, HP/armor, kills — nothing else.
// AfroKoin rewards are paid by each runner's own device (Blueback demo credits, no real money).
import {cleanChat, cleanName} from './world.ts';

export const ARENA_MAX = 16;
export const TICK_HZ = 20;
const DT = 1 / TICK_HZ;
export const BOT_SPECS: Record<string, {name: string; hp: number; speed: number; range: number; fireRate: number; damage: number; score: number; color: number}> = {
 enforcer: {name: 'Syndicate Enforcer', hp: 120, speed: 5.2, range: 18, fireRate: 1.4, damage: 14, score: 150, color: 0xff5555},
 breacher: {name: 'CQB Shock Breacher', hp: 160, speed: 7.8, range: 6, fireRate: 0.85, damage: 34, score: 200, color: 0xfbbf24},
 marksman: {name: 'Ghost-Line Marksman', hp: 90, speed: 3.8, range: 42, fireRate: 0.42, damage: 44, score: 250, color: 0xc084fc},
 juggernaut: {name: 'Aegis Juggernaut', hp: 360, speed: 3.1, range: 12, fireRate: 2.2, damage: 16, score: 500, color: 0xf59e0b},
 howard_boss: {name: 'HOWARD, KEEPER OF THE LEDGER', hp: 1200, speed: 6.4, range: 4.5, fireRate: 1 / 1.15, damage: 22, score: 1000, color: 0xff0033},
};
/** Truth Ave extraction fold (KCLandmarksAndExtraction spec). */
export const EXTRACT = {x: 0, z: -48, radius: 5.5, hold: 15, unlockKills: 8, payout: 1500};
export const CREWS = ['IND', '18V', 'PRS', 'PAS', 'TRV'];
const RID = /^[a-f0-9]{24}$/;
const SCHEMA = [
 'CREATE TABLE IF NOT EXISTS arena_runners(runner_id TEXT PRIMARY KEY,handle TEXT NOT NULL,afk_earned INTEGER NOT NULL DEFAULT 0,total_kills INTEGER NOT NULL DEFAULT 0,extractions INTEGER NOT NULL DEFAULT 0,highest_wave INTEGER NOT NULL DEFAULT 1,updated_at INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS arena_tx(tx_id INTEGER PRIMARY KEY AUTOINCREMENT,runner_id TEXT NOT NULL,delta INTEGER NOT NULL,reason TEXT NOT NULL,created_at INTEGER NOT NULL)',
];
type Store = {exec: (sql: string, ...a: any[]) => any[]};
/** Arena buildings + cover (x, z, w, d, h) — must match killa-city.js ARENA_LAYOUT. */
export const ARENA_BLOCKS: [number, number, number, number, number][] = [
 [0, -18, 18, 14, 4.2], [-32, 16, 16, 22, 7.5], [32, 16, 16, 22, 7.5], [-34, -34, 18, 18, 9], [34, -34, 18, 18, 9],
 [-10, 8, 4.5, 1.5, 1.4], [10, 8, 4.5, 1.5, 1.4], [0, 18, 6, 1.6, 1.5], [-18, -2, 3.2, 3.2, 2.2], [18, -2, 3.2, 3.2, 2.2], [0, -38, 8, 2, 1.6],
];
const BOXES = ARENA_BLOCKS.map(([x, z, w, d, h]) => ({minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h}));
export const ARENA_HALF = 62;

export function waveRoster(n: number) {
 const r = ['enforcer', 'enforcer', 'breacher'];
 if (n >= 2) r.push('marksman', 'breacher');
 if (n >= 3) r.push('juggernaut', 'enforcer');
 if (n >= 4) r.push('juggernaut', 'marksman', 'breacher');
 return r;
}
/** Circle-vs-AABB push-out + perimeter clamp (keeps bots out of buildings). */
export function resolveCollisions(pos: {x: number; z: number}, radius = 0.65) {
 pos.x = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, pos.x)); pos.z = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, pos.z));
 for (const b of BOXES) {
  const cx = Math.max(b.minX, Math.min(pos.x, b.maxX)), cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
  const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
  if (d2 < radius * radius) {
   const d = Math.sqrt(d2);
   if (d > 1e-4) { pos.x += dx / d * (radius - d); pos.z += dz / d * (radius - d); }
   else { // centre inside the box: leave by the nearest face
    const e = [pos.x - b.minX, b.maxX - pos.x, pos.z - b.minZ, b.maxZ - pos.z], k = e.indexOf(Math.min(...e));
    if (k === 0) pos.x = b.minX - radius; else if (k === 1) pos.x = b.maxX + radius; else if (k === 2) pos.z = b.minZ - radius; else pos.z = b.maxZ + radius;
   }
  }
 }
}
/** Does a shot from a to b (at chest height) cross a building or tall cover? */
export function blocked(ax: number, az: number, bx: number, bz: number, minH = 1.3) {
 for (const b of BOXES) {
  if (b.h < minH) continue;
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  const clip = (p: number, q: number) => { if (Math.abs(p) < 1e-9) return q >= 0; const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
  if (clip(-dx, ax - b.minX) && clip(dx, b.maxX - ax) && clip(-dz, az - b.minZ) && clip(dz, b.maxZ - az) && t0 <= t1) return true;
 }
 return false;
}

type Player = {hub: 'arena'; id: string; rid: string; zone: number; name: string; x: number; y: number; z: number; rotY: number; pitch: number; weaponId: string; hp: number; armor: number; kills: number; score: number; hits: number[]; pvp: number[]; proj: number[]};
type Bot = {id: string; archetype: string; name: string; hp: number; maxHp: number; pos: {x: number; y: number; z: number}; rotY: number; strafeDir: number; strafeTimer: number; fireCooldown: number; stunnedUntil: number};
type Proj = {id: string; ownerId: string; kind: string; pos: {x: number; y: number; z: number}; vel: {x: number; y: number; z: number}; damage: number; radius: number; life: number; color: number};
type Sock = WebSocket & {serializeAttachment(v: any): void; deserializeAttachment(): any};
type State = {acceptWebSocket(ws: WebSocket, tags?: string[]): void; getWebSockets(tag?: string): WebSocket[]};

const num = (v: any, lim: number, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : d);
const pub = (p: Player) => ({id: p.id, name: p.name, pos: {x: p.x, y: p.y, z: p.z}, rotY: p.rotY, pitch: p.pitch, weaponId: p.weaponId, hp: p.hp, armor: p.armor, kills: p.kills, score: p.score});
const r2 = (v: number) => Math.round(v * 100) / 100;
const WEAPONS = /^[a-z0-9_]{2,32}$/;

export class ArenaHub {
 ctx: State; db: Store | null; now: () => number; rand: () => number; lbAt = 0;
 bots = new Map<string, Bot>(); projectiles = new Map<string, Proj>();
 wave = 0; intermission = 0; timer: any = null; seq = 0;
 constructor(ctx: State, db: Store | null = null, now: () => number = Date.now, rand: () => number = Math.random) {
  this.ctx = ctx; this.db = db; this.now = now; this.rand = rand;
  if (db) for (const q of SCHEMA) db.exec(q);
 }
 /* ---------- Runner ledger (DO SQLite): career stats + every AfroKoin reward, audited ---------- */
 profile(rid: string) { return this.db && RID.test(rid) ? (this.db.exec('SELECT runner_id,handle,afk_earned,total_kills,extractions,highest_wave FROM arena_runners WHERE runner_id=?', rid)[0] as any) ?? null : null; }
 upsert(rid: string, handle: string) {
  if (!this.db || !RID.test(rid)) return;
  this.db.exec('INSERT INTO arena_runners(runner_id,handle,updated_at) VALUES(?,?,?) ON CONFLICT(runner_id) DO UPDATE SET handle=excluded.handle,updated_at=excluded.updated_at', rid, handle, this.now());
 }
 reward(p: Player, afk: number, kills: number, extract: number, reason: string) {
  if (!this.db || !RID.test(p.rid)) return null;
  const t = this.now();
  this.db.exec('UPDATE arena_runners SET afk_earned=afk_earned+?,total_kills=total_kills+?,extractions=extractions+?,highest_wave=MAX(highest_wave,?),updated_at=? WHERE runner_id=?', afk, kills, extract, Math.max(1, this.wave), t, p.rid);
  if (afk) this.db.exec('INSERT INTO arena_tx(runner_id,delta,reason,created_at) VALUES(?,?,?,?)', p.rid, afk, reason.slice(0, 48), t);
  return this.profile(p.rid);
 }
 leaderboard() {
  if (!this.db) return [];
  return (this.db.exec('SELECT runner_id,handle,afk_earned,total_kills,extractions,highest_wave FROM arena_runners ORDER BY extractions DESC,afk_earned DESC,total_kills DESC LIMIT 10') as any[])
   .map((r) => ({id: String(r.runner_id).slice(0, 6), handle: r.handle, afk: r.afk_earned, kills: r.total_kills, extractions: r.extractions, wave: r.highest_wave}));
 }
 pushLeaderboard(force = false) { const t = this.now(); if (!force && t - this.lbAt < 1000) return; this.lbAt = t; this.broadcast({type: 'LEADERBOARD_UPDATE', leaderboard: this.leaderboard()}); }
 sockets() { return this.ctx.getWebSockets('arena') as Sock[]; }
 player(s: Sock) { try { const p = s.deserializeAttachment() as Player; return p && p.hub === 'arena' ? p : null; } catch { return null; } }
 players() { return this.sockets().map((s) => this.player(s)).filter(Boolean) as Player[]; }
 sockOf(id: string) { return this.sockets().find((s) => this.player(s)?.id === id); }
 send(s: Sock | undefined, msg: any) { if (s) try { s.send(JSON.stringify(msg)); } catch { /* closing */ } }
 broadcast(msg: any, except: Sock | null = null) { const d = JSON.stringify(msg); for (const s of this.sockets()) if (s !== except) { try { s.send(d); } catch { /* closing */ } } }
 save(s: Sock, p: Player) { s.serializeAttachment(p); }

 accept(req: Request) {
  const url = new URL(req.url);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', {status: 426});
  if (req.headers.get('Origin') !== url.origin) return new Response('Same-origin only', {status: 403});
  const pair = new WebSocketPair(), client = pair[0], server = pair[1] as Sock;
  this.ctx.acceptWebSocket(server, ['arena']);
  if (this.sockets().length > ARENA_MAX) { server.send(JSON.stringify({type: 'FULL'})); server.close(1013, 'Arena full'); return new Response(null, {status: 101, webSocket: client}); }
  this.join(server);
  this.start();
  return new Response(null, {status: 101, webSocket: client});
 }
 /** New runner (also used by tests with a fake socket). */
 join(server: Sock) {
  const id = crypto.randomUUID().slice(0, 8);
  const p: Player = {hub: 'arena', id, rid: '', zone: 0, name: `Runner-${id.slice(0, 4).toUpperCase()}`, x: r2((this.rand() - 0.5) * 14), y: 1.75, z: r2(26 + (this.rand() - 0.5) * 4), rotY: 0, pitch: 0, weaponId: 'pulse_carbine', hp: 100, armor: 50, kills: 0, score: 0, hits: [], pvp: [], proj: []};
  this.save(server, p);
  if (this.bots.size === 0 && this.intermission <= 0) this.spawnWave(this.wave ? this.wave : 1);
  this.send(server, {type: 'WELCOME', id, wave: this.wave, spawnPos: {x: p.x, y: p.y, z: p.z}, players: this.players().map(pub), bots: [...this.bots.values()].map((b) => this.pubBot(b)), leaderboard: this.leaderboard()});
  this.broadcast({type: 'PLAYER_JOINED', player: pub(p)}, server);
  return p;
 }
 start() { if (!this.timer && typeof setInterval === 'function') this.timer = setInterval(() => this.tick(), 1000 / TICK_HZ); }
 stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }

 spawnWave(n: number) {
  this.wave = n;
  const roster = waveRoster(n), scale = n > 4 ? 1 + (n - 4) * 0.08 : 1;
  roster.forEach((arch, idx) => {
   const spec = BOT_SPECS[arch], a = idx / roster.length * Math.PI * 2 + this.rand() * 0.4, id = `bot_${(++this.seq).toString(36)}${Math.floor(this.rand() * 1e6).toString(36)}`;
   const pos = {x: Math.cos(a) * 34, y: 0, z: Math.sin(a) * 34}; resolveCollisions(pos);
   const hp = Math.round(spec.hp * scale);
   this.bots.set(id, {id, archetype: arch, name: spec.name, hp, maxHp: hp, pos, rotY: 0, strafeDir: this.rand() < 0.5 ? 1 : -1, strafeTimer: 1.5 + this.rand() * 2, fireCooldown: 1 + this.rand(), stunnedUntil: 0});
  });
  this.broadcast({type: 'WAVE_STARTED', wave: n, roster});
 }
 pubBot(b: Bot) { return {id: b.id, archetype: b.archetype, pos: {x: r2(b.pos.x), y: 0, z: r2(b.pos.z)}, rotY: r2(b.rotY), hp: Math.max(0, Math.round(b.hp)), maxHp: b.maxHp, stunned: this.now() < b.stunnedUntil}; }
 /** Sliding-window rate limit: at most n events per second. */
 allow(list: number[], n: number) { const t = this.now(); while (list.length && t - list[0] > 1000) list.shift(); if (list.length >= n) return false; list.push(t); return true; }
 killBot(b: Bot, killer: Player | null, head: boolean) {
  this.bots.delete(b.id);
  const reward = BOT_SPECS[b.archetype]?.score ?? 150;
  let profile = null;
  if (killer) { killer.kills++; killer.score += reward; const s = this.sockOf(killer.id); if (s) this.save(s, killer); profile = this.reward(killer, Math.round(reward / 5), 1, 0, `BOT_ELIM_${b.archetype.toUpperCase()}`); }
  this.broadcast({type: 'BOT_KILLED', botId: b.id, killerId: killer?.id ?? null, killerName: killer?.name ?? 'Runner', botName: b.name, archetype: b.archetype, reward, isHeadshot: head, boss: b.archetype === 'howard_boss'});
  if (profile && killer) this.send(this.sockOf(killer.id), {type: 'PROFILE_SYNC', profile});
  this.pushLeaderboard();
  if (b.archetype === 'howard_boss') { this.bossDown = true; return; } // the boss never ends a wave on its own
  if (this.waveLeft() === 0 && this.intermission <= 0) { this.intermission = 5; this.broadcast({type: 'WAVE_INTERMISSION', nextWave: this.wave + 1, seconds: 5}); }
 }
 waveLeft() { let n = 0; for (const b of this.bots.values()) if (b.archetype !== 'howard_boss') n++; return n; }
 boss() { for (const b of this.bots.values()) if (b.archetype === 'howard_boss') return b; return null; }
 spawnBoss() {
  if (this.boss() || this.bossDown) return;
  const id = 'boss_howard', hp = BOT_SPECS.howard_boss.hp;
  this.bots.set(id, {id, archetype: 'howard_boss', name: BOT_SPECS.howard_boss.name, hp, maxHp: hp, pos: {x: 0, y: 0, z: -40}, rotY: 0, strafeDir: 1, strafeTimer: 99, fireCooldown: 1.2, stunnedUntil: 0});
  this.broadcast({type: 'BOSS_SPAWNED', botId: id, name: BOT_SPECS.howard_boss.name, hp});
 }
 bossDown = false;

 message(ws: WebSocket, raw: string | ArrayBuffer) {
  const s = ws as Sock, me = this.player(s); if (!me) return;
  if (typeof raw !== 'string' || raw.length > 2048) return;
  let d: any; try { d = JSON.parse(raw); } catch { return; }
  switch (d && d.type) {
   case 'HELLO': case 'AUTH_RUNNER': {
    // callsign + KC corridor division badge: "[IND] Qriket"
    const n = cleanName(d.handle ?? d.name), crew = CREWS.includes(d.crew) ? d.crew : null;
    if (n) me.name = (crew ? `[${crew}] ` : '') + (cleanChat(n) || 'Runner');
    if (typeof d.runnerId === 'string' && RID.test(d.runnerId)) { me.rid = d.runnerId; this.upsert(me.rid, me.name); }
    this.save(s, me);
    this.broadcast({type: 'PLAYER_RENAMED', id: me.id, name: me.name});
    this.send(s, {type: 'PROFILE_SYNC', profile: this.profile(me.rid), leaderboard: this.leaderboard()});
    break;
   }
   case 'EXTRACT_ENTER': { // a runner stepped into the Truth Ave fold: Howard rises
    if (Math.hypot(me.x - EXTRACT.x, me.z - EXTRACT.z) > EXTRACT.radius + 1.5) return;
    if (me.kills < EXTRACT.unlockKills && this.wave < 2) return;
    this.spawnBoss(); break;
   }
   case 'EXTRACTION_COMPLETE': {
    // validated: inside the fold now, and the server saw this runner hold it long enough
    if (Math.hypot(me.x - EXTRACT.x, me.z - EXTRACT.z) > EXTRACT.radius + 1.5 || me.zone < EXTRACT.hold * 0.9) return;
    me.zone = 0; this.save(s, me);
    const profile = this.reward(me, EXTRACT.payout, 0, 1, `TRUTH_AVE_EXTRACTION_W${this.wave}`);
    this.send(s, {type: 'EXTRACTED', payout: EXTRACT.payout, wave: this.wave, profile});
    this.broadcast({type: 'RUNNER_EXTRACTED', id: me.id, name: me.name, wave: this.wave}, s);
    this.pushLeaderboard(true); break;
   }
   case 'TRANSFORM': {
    if (!d.pos) return;
    me.x = r2(num(d.pos.x, ARENA_HALF + 6)); me.y = r2(num(d.pos.y, 40, 1.75)); me.z = r2(num(d.pos.z, ARENA_HALF + 6));
    me.rotY = r2(num(d.rotY, 1e4)); me.pitch = r2(num(d.pitch, 2));
    if (typeof d.weaponId === 'string' && WEAPONS.test(d.weaponId)) me.weaponId = d.weaponId;
    if (typeof d.hp === 'number') me.hp = Math.round(num(d.hp, 100)); if (typeof d.armor === 'number') me.armor = Math.round(num(d.armor, 100));
    this.save(s, me); break;
   }
   case 'FIRE_EFFECT': {
    if (!d.start || !d.end || !this.allow(me.proj, 30)) return;
    const v = (p: any) => ({x: r2(num(p.x, 400)), y: r2(num(p.y, 80)), z: r2(num(p.z, 400))});
    this.broadcast({type: 'REMOTE_FIRE', shooterId: me.id, start: v(d.start), end: v(d.end), color: Math.round(num(d.color, 0xffffff, 0x00f0ff))}, s); break;
   }
   case 'SPAWN_PROJECTILE': {
    if (!d.pos || !d.vel || !this.allow(me.proj, 30)) return;
    const id = `proj_${(++this.seq).toString(36)}`;
    this.projectiles.set(id, {id, ownerId: me.id, kind: d.kind === 'frag' ? 'frag' : 'plasma', pos: {x: num(d.pos.x, 80), y: num(d.pos.y, 40), z: num(d.pos.z, 80)}, vel: {x: num(d.vel.x, 80), y: num(d.vel.y, 80), z: num(d.vel.z, 80)},
     damage: Math.min(200, Math.max(0, Number(d.damage) || 140)), radius: Math.min(9, Math.max(1, Number(d.radius) || 6.5)), life: Math.min(4, Math.max(0.1, Number(d.fuse) || 3.5)), color: Math.round(num(d.color, 0xffffff, 0xff2a55))});
    break;
   }
   case 'BOT_HIT': {
    const b = this.bots.get(d.botId); if (!b || b.hp <= 0 || !this.allow(me.hits, 40)) return;
    b.hp -= Math.max(1, Math.min(350, Number(d.damage) || 0));
    const stun = Math.min(6, Math.max(0, Number(d.stunDuration) || 0)); if (stun > 0) b.stunnedUntil = this.now() + stun * 1000;
    if (b.hp <= 0) this.killBot(b, me, Boolean(d.isHeadshot));
    break;
   }
   case 'PVP_HIT': {
    const ts = this.sockOf(String(d.targetId)), t = ts && this.player(ts); if (!t || t.id === me.id || t.hp <= 0 || !this.allow(me.pvp, 20)) return;
    const raw0 = Math.max(1, Math.min(250, Number(d.damage) || 0)); let dmg = raw0;
    if (t.armor > 0) { const a = Math.min(t.armor, dmg * 0.7); t.armor = Math.max(0, Math.round(t.armor - a)); dmg = Math.round(dmg - a); }
    t.hp = Math.max(0, t.hp - dmg); this.save(ts!, t);
    this.send(ts, {type: 'DAMAGED', attackerName: me.name, attackerPos: {x: me.x, y: me.y, z: me.z}, damage: raw0});
    if (t.hp <= 0) { me.kills++; me.score += 250; this.save(s, me); const profile = this.reward(me, 50, 1, 0, 'PVP_ELIM'); this.broadcast({type: 'PVP_KILL', killerId: me.id, killerName: me.name, victimId: t.id, victimName: t.name}); if (profile) this.send(s, {type: 'PROFILE_SYNC', profile}); this.pushLeaderboard(); }
    break;
   }
   case 'RESPAWN': {
    me.hp = 100; me.armor = 50; me.x = r2((this.rand() - 0.5) * 18); me.y = 1.75; me.z = 26; this.save(s, me);
    this.send(s, {type: 'RESPAWN_OK', pos: {x: me.x, y: me.y, z: me.z}}); break;
   }
  }
 }
 close(ws: WebSocket) {
  const p = this.player(ws as Sock);
  if (p) this.broadcast({type: 'PLAYER_LEFT', id: p.id}, ws as Sock);
  if (this.sockets().filter((s) => s !== ws).length === 0) { this.bots.clear(); this.projectiles.clear(); this.wave = 0; this.intermission = 0; this.bossDown = false; this.stop(); }
 }

 /** One 20 Hz authoritative step: waves, bot AI + fire, projectiles, snapshot. */
 tick() {
  const all = this.players();
  if (!all.length) { this.stop(); return; }
  const now = this.now(), live = all.filter((p) => p.hp > 0);
  for (const s of this.sockets()) { // server-side clock on how long each runner has held the Truth Ave fold
   const p = this.player(s); if (!p) continue;
   const inside = Math.hypot(p.x - EXTRACT.x, p.z - EXTRACT.z) <= EXTRACT.radius + 1;
   const z = inside ? p.zone + DT : Math.max(0, p.zone - DT * 0.6);
   if (Math.abs(z - p.zone) > 1e-9) { p.zone = r2(z); this.save(s, p); }
  }
  if (this.intermission > 0) { this.intermission -= DT; if (this.intermission <= 0) { this.intermission = 0; this.spawnWave(this.wave + 1); } }
  for (const b of this.bots.values()) {
   if (now < b.stunnedUntil || !live.length) continue;
   let near: Player | null = null, best = Infinity;
   for (const p of live) { const d = Math.hypot(p.x - b.pos.x, p.z - b.pos.z); if (d < best) { best = d; near = p; } }
   if (!near) continue;
   const spec = BOT_SPECS[b.archetype], dx = near.x - b.pos.x, dz = near.z - b.pos.z, dist = Math.max(0.001, Math.hypot(dx, dz)), fx = dx / dist, fz = dz / dist;
   b.rotY = Math.atan2(dx, dz);
   b.strafeTimer -= DT; if (b.strafeTimer <= 0) { b.strafeDir *= -1; b.strafeTimer = 1.4 + this.rand() * 2; }
   const los = !blocked(b.pos.x, b.pos.z, near.x, near.z);
   const want = los ? spec.range : Math.max(3, spec.range * 0.4); // no clean line: close in / flank
   let mx = -fz * b.strafeDir * 0.65, mz = fx * b.strafeDir * 0.65;
   if (dist > want + 2.5) { mx += fx; mz += fz; } else if (dist < want - 3) { mx -= fx * 0.6; mz -= fz * 0.6; }
   const ml = Math.hypot(mx, mz) || 1;
   b.pos.x += mx / ml * spec.speed * DT; b.pos.z += mz / ml * spec.speed * DT; resolveCollisions(b.pos);
   b.fireCooldown -= DT;
   if (b.fireCooldown <= 0 && dist <= (b.archetype === 'marksman' ? 80 : b.archetype === 'howard_boss' ? 45 : 52)) {
    b.fireCooldown = 1 / spec.fireRate * (0.85 + this.rand() * 0.3);
    if (!los) continue;
    const hit = b.archetype === 'howard_boss' ? true : this.rand() < Math.max(0.18, 0.72 - dist * 0.01); // Howard's tether beam never misses
    this.broadcast({type: 'BOT_SHOT', botId: b.id, start: {x: r2(b.pos.x), y: 1.35, z: r2(b.pos.z)}, end: {x: near.x, y: near.y - 0.3, z: near.z}, color: spec.color, targetId: near.id, hit});
    if (hit) this.send(this.sockOf(near.id), {type: 'DAMAGED', attackerName: spec.name, attackerPos: {x: r2(b.pos.x), y: 1.35, z: r2(b.pos.z)}, damage: spec.damage});
   }
  }
  for (const [id, pr] of this.projectiles) {
   pr.life -= DT; pr.vel.y -= 16 * DT;
   pr.pos.x += pr.vel.x * DT; pr.pos.y += pr.vel.y * DT; pr.pos.z += pr.vel.z * DT;
   let boom = pr.pos.y <= 0.15 || pr.life <= 0;
   if (!boom && pr.kind === 'plasma') for (const b of this.bots.values()) if (Math.hypot(b.pos.x - pr.pos.x, b.pos.z - pr.pos.z) < 0.9 && pr.pos.y < 2.2) { boom = true; break; }
   if (!boom) for (const bx of BOXES) if (pr.pos.x > bx.minX && pr.pos.x < bx.maxX && pr.pos.z > bx.minZ && pr.pos.z < bx.maxZ && pr.pos.y < bx.h) {
    if (pr.kind === 'frag') { pr.vel.x *= -0.48; pr.vel.z *= -0.48; pr.pos.x += pr.vel.x * DT * 2; pr.pos.z += pr.vel.z * DT * 2; } else boom = true; break;
   }
   if (pr.kind === 'frag' && pr.pos.y <= 0.15 && pr.life > 0) { pr.pos.y = 0.15; pr.vel.y = Math.abs(pr.vel.y) * 0.48; pr.vel.x *= 0.72; pr.vel.z *= 0.72; boom = false; }
   if (!boom) continue;
   const owner = all.find((p) => p.id === pr.ownerId) || null;
   for (const b of [...this.bots.values()]) {
    const d = Math.hypot(b.pos.x - pr.pos.x, b.pos.z - pr.pos.z);
    if (d <= pr.radius) { b.hp -= Math.round(pr.damage * (1 - d / pr.radius)); if (b.hp <= 0) this.killBot(b, owner, false); }
   }
   this.broadcast({type: 'PROJECTILE_DETONATE', projId: id, ownerId: pr.ownerId, pos: {x: r2(pr.pos.x), y: r2(Math.max(0.2, pr.pos.y)), z: r2(pr.pos.z)}, radius: pr.radius, damage: pr.damage, color: pr.color});
   this.projectiles.delete(id);
  }
  this.broadcast({type: 'WORLD_STATE', wave: this.wave, intermission: r2(this.intermission), players: all.map(pub), bots: [...this.bots.values()].map((b) => this.pubBot(b)),
   projectiles: [...this.projectiles.values()].map((p) => ({id: p.id, pos: {x: r2(p.pos.x), y: r2(p.pos.y), z: r2(p.pos.z)}, color: p.color}))});
 }
}
