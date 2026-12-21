/**
 * Run record: the same three guarantees for every Blueback 3D game (Truth Ave and its cities have theirs in the engine).
 *  1. Time cut from long frames (tab switches, stalls) is counted, never hidden.
 *  2. Every frame's game state goes into a chained hash: every number at full precision, not a rounded slice.
 *  3. Once a second the frames are sealed with SHA-256 on top of the last seal, and the final seal goes in the receipt.
 * It shows a record was not altered after it was sealed. It runs on the player's device, so it does not prove nobody
 * cheated. Nothing is sent anywhere and only hashes are kept: no names, no chat, no location. Play credits only.
 */
import { SealChain } from './truth-ave-seal.js';

const LIMIT = 256, DEPTH = 3, BYTES = 262144;
const skip = (v) => v.isObject3D || v.isMaterial || v.isTexture || v.isBufferGeometry || v.nodeType || typeof v.then === 'function' || v instanceof Map || v instanceof Set || v instanceof WeakMap || (typeof EventTarget !== 'undefined' && v instanceof EventTarget);
const word = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };

/** Writes every number, true/false and word found in the state (3 levels deep, 256 values at most) into out; returns the new length. */
export function pack(v, out, n = 0, depth = 0) {
  if (n >= LIMIT || v === undefined) return n;
  if (typeof v === 'number') { out[n] = v; return n + 1; }
  if (typeof v === 'boolean' || v === null) { out[n] = v ? 1 : 0; return n + 1; }
  if (typeof v === 'bigint') { out[n] = Number(v); return n + 1; }
  if (typeof v === 'string') { out[n] = word(v); return n + 1; }
  if (typeof v !== 'object' || depth > DEPTH || skip(v)) return n;
  if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let i = 0; i < v.length && n < LIMIT; i++) n = pack(v[i], out, n, depth + 1); return n; }
  for (const k in v) { if (n >= LIMIT) break; n = pack(v[k], out, n, depth + 1); }
  return n;
}

export class RunRecord {
  /** state(): the values that decide the run. playing(): true only while the clock counts (not in menus or paused). */
  constructor({ game, state, playing = () => true, badge = true }) {
    this.game = game; this.state = state; this.playing = playing; this.seals = new SealChain();
    this._vals = new Float64Array(LIMIT + 4); this._u32 = new Uint32Array(this._vals.buffer); this._u8 = new Uint8Array(this._vals.buffer);
    this._block = new Uint8Array(BYTES); this.last = null; this.clear();
    if (badge && typeof document !== 'undefined') this.badge = makeBadge(this);
  }
  clear() { this.frames = 0; this.played = 0; this.cut = 0; this.hash = 0x811c9dc5; this.open = false; this._len = 0; this._since = 0; this.seals.reset(); }
  /** Call once a frame. raw = seconds since the last frame, dt = the seconds the game is about to simulate. */
  frame(raw, dt) {
    if (!this.playing()) return;
    if (!this.open) { this.clear(); this.open = true; raw = dt; } // time spent in the menu is not part of the run
    this.frames++; this.played += dt; if (raw > dt) this.cut += raw - dt;
    const v = this._vals; v[0] = this.frames; v[1] = dt; v[2] = this.cut;
    let n = 3; for (const part of this.state()) { v[n] = 0; n = Math.min(LIMIT, pack(part, v, n)); }
    let h = this.hash; for (let i = 0; i < n * 2; i++) h = Math.imul(h ^ this._u32[i], 0x01000193); this.hash = h >>> 0;
    if (this._len + n * 8 > BYTES) this.flush();
    this._block.set(this._u8.subarray(0, n * 8), this._len); this._len += n * 8;
    if ((this._since += dt) >= 1) this.flush();
    if (this.badge) this.badge(false);
  }
  flush() { this._since = 0; if (this._len) this.seals.add(this._block.slice(0, this._len)); this._len = 0; }
  /** End of a run. Returns the receipt; safe to call twice. */
  async end(result = 'finished') {
    if (!this.open) return this.last;
    this.open = false; this.flush();
    const r = { game: this.game, result: String(result), frames: this.frames, played: +this.played.toFixed(2), cut: +this.cut.toFixed(2), chain: '0x' + this.hash.toString(16).padStart(8, '0') };
    Object.assign(r, await this.seals.finish()); this.last = r; if (this.badge) this.badge(true); return r;
  }
}

/** A small tag on the left edge. Tap it for the numbers; it never covers the game's own controls while closed. */
function makeBadge(rec) {
  const box = document.createElement('div'), tag = document.createElement('button'), panel = document.createElement('div'); box.dataset.real = ''; box.id = 'run-record';
  Object.assign(box.style, { position: 'fixed', left: '0', top: '46%', zIndex: '45', font: '11px/1.5 ui-monospace, Menlo, Consolas, monospace', color: '#e2e8f0', display: 'none' });
  tag.type = 'button'; tag.textContent = '◆'; tag.title = 'Run record'; tag.setAttribute('aria-label', 'Run record'); tag.setAttribute('aria-expanded', 'false');
  Object.assign(tag.style, { width: '22px', height: '30px', padding: '0', border: '1px solid rgba(245,185,66,.5)', borderLeft: '0', borderRadius: '0 6px 6px 0', background: 'rgba(8,10,18,.6)', color: '#f5b942', opacity: '.65', cursor: 'pointer' });
  Object.assign(panel.style, { display: 'none', maxWidth: '270px', margin: '4px 0 0 4px', padding: '8px 10px', background: 'rgba(8,10,18,.94)', border: '1px solid rgba(245,185,66,.5)', borderRadius: '6px', overflowWrap: 'anywhere', whiteSpace: 'pre-line' });
  box.append(tag, panel); document.body.append(box);
  let open = false, at = 0;
  const show = () => {
    const l = rec.last, live = rec.open;
    panel.textContent = live ? `RUN RECORD\nFrames ${rec.frames} · time cut ${rec.cut.toFixed(1)} s\nSeals ${rec.seals.failed ? 'not available in this browser' : rec.seals.count}\nChain 0x${rec.hash.toString(16).padStart(8, '0')}`
      : l ? `RUN RECEIPT · ${l.result}\nPlayed ${l.played} s · time cut ${l.cut} s\nSHA-256: ${l.seal ? `${l.seal} (${l.seals} blocks)` : 'not available in this browser'}` : '';
  };
  tag.addEventListener('click', (e) => { e.stopPropagation(); open = !open; tag.setAttribute('aria-expanded', String(open)); panel.style.display = open ? 'block' : 'none'; show(); });
  return (force) => { box.style.display = 'block'; const now = performance.now(); if (open && (force || now - at > 500)) { at = now; show(); } };
}

/** window.BluebackRecord lets support and tests read the record. */
export function createRecord(options) { const r = new RunRecord(options); if (typeof window !== 'undefined') window.BluebackRecord = r; return r; }
