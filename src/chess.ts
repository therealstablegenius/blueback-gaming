// The Oracle's chess hall: visitor-vs-visitor tables inside the casino's Durable Object.
// Rides on the world presence socket (/world/ws). Every move is validated here with
// chess.js — clients only propose. Clocks are kept server-side (Fischer increment).
// Tables persist in SQLite so a game survives the object sleeping or a reconnect.
// Practice only: no stakes, no wagers, no ratings sold or exchanged.
import {Chess} from 'chess.js';
import type {Store} from './machine.ts';

export const TABLES = 4;
export const CONTROLS: Record<string, {base: number; inc: number; label: string}> = {
 blitz: {base: 300_000, inc: 3_000, label: '5 + 3'},
 rapid: {base: 600_000, inc: 5_000, label: '10 + 5'},
 classical: {base: 1_800_000, inc: 10_000, label: '30 + 10'},
};
const SCHEMA = 'CREATE TABLE IF NOT EXISTS chess_tables(id INTEGER PRIMARY KEY,state TEXT NOT NULL,updated INTEGER NOT NULL)';

type Seat = {peer: string; name: string; token: string} | null;
export type Table = {
 id: number; control: string; white: Seat; black: Seat; pgn: string; fen: string;
 clock: {w: number; b: number}; turnStarted: number; status: 'open' | 'playing' | 'over';
 result: string; reason: string; drawOffer: '' | 'w' | 'b'; last: {from: string; to: string; san: string} | null; moves: number;
};
type Send = (msg: any) => void;

const blank = (id: number): Table => ({id, control: 'blitz', white: null, black: null, pgn: '', fen: new Chess().fen(),
 clock: {w: CONTROLS.blitz.base, b: CONTROLS.blitz.base}, turnStarted: 0, status: 'open', result: '', reason: '', drawOffer: '', last: null, moves: 0});

/** What every visitor may see (seat tokens stay private). */
export function publicTable(t: Table, now = Date.now()) {
 const clock = {...t.clock};
 if (t.status === 'playing' && t.turnStarted) { const side = t.fen.split(' ')[1] as 'w' | 'b'; clock[side] = Math.max(0, clock[side] - (now - t.turnStarted)); }
 return {id: t.id, control: t.control, label: CONTROLS[t.control].label, white: t.white && t.white.name, black: t.black && t.black.name,
  whiteId: t.white && t.white.peer, blackId: t.black && t.black.peer, fen: t.fen, pgn: t.pgn, clock, status: t.status, result: t.result,
  reason: t.reason, drawOffer: t.drawOffer, last: t.last, moves: t.moves, turn: t.fen.split(' ')[1]};
}

export class ChessHall {
 db: Store; tables: Table[] = []; now: () => number;
 constructor(db: Store, now = () => Date.now()) {
  this.db = db; this.now = now; db.exec(SCHEMA);
  const rows = new Map(db.exec('SELECT id,state FROM chess_tables').map((r: any) => [r.id, r.state]));
  for (let i = 1; i <= TABLES; i++) {
   let t = blank(i);
   try { const s = rows.get(i); if (s) t = {...t, ...JSON.parse(s as string)}; } catch { /* corrupt row: fresh table */ }
   this.tables.push(t);
  }
 }
 save(t: Table) { this.db.exec('INSERT INTO chess_tables VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state,updated=excluded.updated', t.id, JSON.stringify(t), this.now()); }
 list() { return this.tables.map((t) => publicTable(t, this.now())); }
 table(id: any) { return this.tables.find((t) => t.id === id) || null; }
 sideOf(t: Table, peer: string): 'w' | 'b' | null { return t.white?.peer === peer ? 'w' : t.black?.peer === peer ? 'b' : null; }

 /** A clock that has run out ends the game (checked on every message, no timers needed). */
 flagCheck(t: Table) {
  if (t.status !== 'playing' || !t.turnStarted) return false;
  const side = t.fen.split(' ')[1] as 'w' | 'b';
  if (t.clock[side] - (this.now() - t.turnStarted) > 0) return false;
  t.clock[side] = 0;
  // Insufficient material for the side with time left is a draw (FIDE 6.9).
  const g = new Chess(t.fen), other = side === 'w' ? 'b' : 'w';
  const mat = g.board().flat().filter((p) => p && p.color === other && p.type !== 'k');
  const canMate = mat.some((p) => p!.type !== 'b' && p!.type !== 'n') || mat.length >= 2;
  this.finish(t, canMate ? (side === 'w' ? '0-1' : '1-0') : '1/2-1/2', canMate ? 'time' : 'time vs insufficient material');
  return true;
 }
 finish(t: Table, result: string, reason: string) { t.status = 'over'; t.result = result; t.reason = reason; t.drawOffer = ''; t.turnStarted = 0; this.save(t); }

 /**
  * Handles one chess message from visitor `peer`. Returns the messages to broadcast to
  * everyone (table updates) — `reply` gets private answers (seat token, errors).
  */
 handle(peer: {id: string; name: string}, m: any, reply: Send): any[] {
  const out: any[] = [];
  const upd = (t: Table, extra: any = {}) => { out.push({t: 'chess-table', table: publicTable(t, this.now()), ...extra}); };
  if (m.t === 'chess-list') { this.tables.forEach((t) => this.flagCheck(t)); reply({t: 'chess-tables', tables: this.list()}); return out; }
  const t = this.table(m.id); if (!t) { reply({t: 'chess-error', error: 'No such table.'}); return out; }
  if (this.flagCheck(t)) upd(t);
  const side = this.sideOf(t, peer.id);
  switch (m.t) {
   case 'chess-sit': {
    if (t.status === 'playing') return reply({t: 'chess-error', error: 'That game is in progress — watch it, or take another table.'}), out;
    if (side) return out;
    if (t.status === 'over') { const keep = t.control; Object.assign(t, blank(t.id), {control: keep, clock: {w: CONTROLS[keep].base, b: CONTROLS[keep].base}}); }
    const want = m.side === 'b' ? 'black' : m.side === 'w' ? 'white' : (!t.white ? 'white' : 'black');
    if (t[want]) return reply({t: 'chess-error', error: 'That seat is taken.'}), out;
    if (typeof m.control === 'string' && CONTROLS[m.control] && !t.white && !t.black) { t.control = m.control; t.clock = {w: CONTROLS[m.control].base, b: CONTROLS[m.control].base}; }
    const token = crypto.randomUUID();
    t[want] = {peer: peer.id, name: peer.name, token};
    if (t.white && t.black) { t.status = 'playing'; t.turnStarted = this.now(); }
    this.save(t); reply({t: 'chess-seat', id: t.id, side: want === 'white' ? 'w' : 'b', token}); upd(t, {event: 'sit', by: peer.name}); return out;
   }
   case 'chess-resume': {
    // A visitor who reconnects (new socket id) takes their seat back with its private token.
    for (const k of ['white', 'black'] as const) {
     const s = t[k];
     if (s && typeof m.token === 'string' && m.token === s.token) { s.peer = peer.id; this.save(t); reply({t: 'chess-seat', id: t.id, side: k === 'white' ? 'w' : 'b', token: s.token}); upd(t); return out; }
    }
    return reply({t: 'chess-error', error: 'That seat is no longer yours.'}), out;
   }
   case 'chess-leave': {
    if (!side) return out;
    if (t.status === 'playing') { this.finish(t, side === 'w' ? '0-1' : '1-0', 'resignation (left the table)'); upd(t, {event: 'resign', by: peer.name}); return out; }
    t[side === 'w' ? 'white' : 'black'] = null; if (t.status === 'over' && !t.white && !t.black) Object.assign(t, blank(t.id));
    this.save(t); upd(t); return out;
   }
   case 'chess-move': {
    if (t.status !== 'playing' || !side) return reply({t: 'chess-error', error: 'You are not playing at this table.'}), out;
    if (t.fen.split(' ')[1] !== side) return reply({t: 'chess-error', error: 'Not your move yet.'}), out;
    if (typeof m.from !== 'string' || typeof m.to !== 'string' || !/^[a-h][1-8]$/.test(m.from) || !/^[a-h][1-8]$/.test(m.to)) return out;
    const g = new Chess(); if (t.pgn) g.loadPgn(t.pgn); else g.load(t.fen);
    let mv; try { mv = g.move({from: m.from, to: m.to, promotion: ['q', 'r', 'b', 'n'].includes(m.promotion) ? m.promotion : 'q'}); } catch { mv = null; }
    if (!mv) return reply({t: 'chess-error', error: 'Illegal move.', fen: t.fen}), out;
    const now = this.now(), spent = now - t.turnStarted, ctl = CONTROLS[t.control];
    t.clock[side] = Math.max(0, t.clock[side] - spent) + ctl.inc;
    t.turnStarted = now; t.pgn = g.pgn(); t.fen = g.fen(); t.moves++; t.drawOffer = ''; t.last = {from: mv.from, to: mv.to, san: mv.san};
    if (g.isCheckmate()) this.finish(t, side === 'w' ? '1-0' : '0-1', 'checkmate');
    else if (g.isStalemate()) this.finish(t, '1/2-1/2', 'stalemate');
    else if (g.isInsufficientMaterial()) this.finish(t, '1/2-1/2', 'insufficient material');
    else if (g.isThreefoldRepetition()) this.finish(t, '1/2-1/2', 'threefold repetition');
    else if (g.isDrawByFiftyMoves()) this.finish(t, '1/2-1/2', 'fifty-move rule');
    else this.save(t);
    upd(t, {event: 'move', san: mv.san, captured: mv.captured || '', check: g.inCheck()}); return out;
   }
   case 'chess-resign': if (t.status === 'playing' && side) { this.finish(t, side === 'w' ? '0-1' : '1-0', 'resignation'); upd(t, {event: 'resign', by: peer.name}); } return out;
   case 'chess-draw': {
    if (t.status !== 'playing' || !side) return out;
    if (t.drawOffer && t.drawOffer !== side) { this.finish(t, '1/2-1/2', 'agreement'); upd(t, {event: 'draw'}); return out; }
    t.drawOffer = side; this.save(t); upd(t, {event: 'offer', by: peer.name}); return out;
   }
   case 'chess-flag': return out; // flagCheck above already ran
  }
  return out;
 }
 /** A seated visitor who drops keeps the seat (token resumes it); nothing else to do. */
}
