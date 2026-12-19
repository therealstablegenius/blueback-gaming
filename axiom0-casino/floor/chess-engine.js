// GrandmasterEnginePool — Howard's brain.
//  · Stockfish 19 (NNUE, WebAssembly, GPL-3.0, single-threaded lite net) in Web Workers:
//    MultiPV 3, WDL, skill/Elo limits for Howard's strength.
//  · Syzygy-perfect endgames (≤ 7 pieces) from the Lichess tablebase API.
//  · The masters opening explorer when it answers (it is often down); the local book otherwise.
//  · SovereignCore — the Rust bitboard engine compiled to WebAssembly for instant control
//    maps and a backup opponent; a JavaScript path covers browsers without the .wasm.
import { controlMap } from './chess-tactics.js';

const SF_URL = './stockfish-19-lite-single.js';

class EngineWorker {
  constructor(id) {
    this.id = id; this.ready = false; this.busy = false; this.job = null; this.lines = [];
    this.w = new Worker(SF_URL);
    this.boot = new Promise((res, rej) => {
      const fail = setTimeout(() => rej(Error('Stockfish did not start')), 20000);
      this.w.onmessage = (e) => {
        const line = typeof e.data === 'string' ? e.data : String(e.data);
        if (line === 'uciok') { this.send('setoption name UCI_ShowWDL value true'); this.send('setoption name Hash value 64'); this.send('isready'); }
        else if (line === 'readyok' && !this.ready) { this.ready = true; clearTimeout(fail); res(this); }
        else this.onLine(line);
      };
      this.w.onerror = (e) => { clearTimeout(fail); rej(e); };
    });
    this.send('uci');
  }
  send(cmd) { this.w.postMessage(cmd); }
  onLine(line) {
    const j = this.job; if (!j) return;
    if (line.startsWith('info ') && line.includes(' pv ')) {
      const info = parseInfo(line); if (!info) return;
      j.pvs[info.multipv - 1] = info; j.onInfo?.(j.pvs.filter(Boolean), info);
    } else if (line.startsWith('bestmove')) {
      const best = line.split(' ')[1]; this.job = null; this.busy = false;
      j.resolve({ best: best && best !== '(none)' ? best : null, lines: j.pvs.filter(Boolean) });
    }
  }
  run({ fen, moves = [], multipv = 3, depth = 0, movetime = 0, elo = 0, skill = 20 }, onInfo) {
    if (this.job) this.stop();
    return new Promise((resolve) => {
      this.busy = true; this.job = { resolve, onInfo, pvs: [] };
      this.send(`setoption name MultiPV value ${multipv}`);
      if (elo) { this.send('setoption name UCI_LimitStrength value true'); this.send(`setoption name UCI_Elo value ${Math.max(1320, Math.min(3190, elo))}`); }
      else { this.send('setoption name UCI_LimitStrength value false'); this.send(`setoption name Skill Level value ${skill}`); }
      this.send(`position fen ${fen}${moves.length ? ' moves ' + moves.join(' ') : ''}`);
      this.send(depth ? `go depth ${depth}` : `go movetime ${movetime || 1000}`);
    });
  }
  stop() { if (this.busy) this.send('stop'); }
  terminate() { try { this.w.terminate(); } catch { /* gone */ } }
}

/** Parses a UCI info line: depth, multipv, score (cp or mate, from side to move), wdl, pv. */
export function parseInfo(line) {
  const t = line.split(' '), at = (k) => t.indexOf(k);
  const pvAt = at('pv'); if (pvAt < 0) return null;
  const out = { depth: +t[at('depth') + 1] || 0, multipv: at('multipv') >= 0 ? +t[at('multipv') + 1] : 1, pv: t.slice(pvAt + 1), cp: null, mate: null, wdl: null, nodes: +t[at('nodes') + 1] || 0 };
  const s = at('score');
  if (s >= 0) { if (t[s + 1] === 'cp') out.cp = +t[s + 2]; else if (t[s + 1] === 'mate') out.mate = +t[s + 2]; }
  const w = at('wdl'); if (w >= 0) out.wdl = [+t[w + 1], +t[w + 2], +t[w + 3]];
  return out;
}
/** A single number for the eval bar, in centipawns from White's side. */
export function whiteCp(info, turn) {
  if (!info) return 0;
  const v = info.mate != null ? Math.sign(info.mate || 1) * (10000 - Math.abs(info.mate) * 10) : info.cp ?? 0;
  return turn === 'w' ? v : -v;
}
export function evalText(info, turn) {
  if (!info) return '…';
  if (info.mate != null) { const m = turn === 'w' ? info.mate : -info.mate; return (m > 0 ? '+' : '−') + 'M' + Math.abs(m); }
  const cp = whiteCp(info, turn) / 100; return (cp >= 0 ? '+' : '−') + Math.abs(cp).toFixed(2);
}

export class GrandmasterEnginePool {
  constructor() { this.workers = []; this.size = (navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1; this.failed = false; this.booting = null; }
  async start() {
    if (this.workers.length || this.failed) return this.workers.length > 0;
    this.booting ??= (async () => {
      try { for (let i = 0; i < this.size; i++) this.workers.push(await new EngineWorker(i).boot); }
      catch (e) { this.workers.forEach((w) => w.terminate()); this.workers = []; this.failed = true; console.warn('Stockfish unavailable', e); }
      return this.workers.length > 0;
    })();
    return this.booting;
  }
  get ok() { return this.workers.length > 0; }
  /** lane 0 = the game at the Sanctum; lane 1 = the broadcast (shares one worker on small machines). */
  lane(i) { return this.workers[Math.min(i, this.workers.length - 1)]; }
  analyse(lane, opts, onInfo) { const w = this.lane(lane); return w ? w.run(opts, onInfo) : Promise.resolve({ best: null, lines: [] }); }
  stop(lane) { this.lane(lane)?.stop(); }
}

/* ---------------- Syzygy via the Lichess tablebase ---------------- */
const tbCache = new Map();
export async function tablebase(fen) {
  const pieces = fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
  if (pieces > 7) return null;
  if (tbCache.has(fen)) return tbCache.get(fen);
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 3500);
    const r = await fetch('https://tablebase.lichess.ovh/standard?fen=' + encodeURIComponent(fen), { signal: ctl.signal }); clearTimeout(tm);
    if (!r.ok) return null;
    const j = await r.json(); tbCache.set(fen, j); return j;
  } catch { return null; }
}

/* ---------------- masters explorer (best effort, falls back to the local book) ---------------- */
let explorerDown = 0;
export async function masters(fen) {
  if (Date.now() - explorerDown < 600000) return null;
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 2200);
    const r = await fetch('https://explorer.lichess.ovh/masters?fen=' + encodeURIComponent(fen) + '&moves=6&topGames=0', { signal: ctl.signal }); clearTimeout(tm);
    if (!r.ok) throw Error(r.status);
    const j = await r.json();
    return (j.moves || []).map((m) => ({ san: m.san, from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), weight: m.white + m.draws + m.black, names: j.opening ? [j.opening.name] : [] }));
  } catch { explorerDown = Date.now(); return null; }
}

/* ---------------- SovereignCore (Rust → wasm) ---------------- */
export class SovereignCore {
  constructor(Chess) { this.Chess = Chess; this.wasm = null; this.loading = null; }
  async load() {
    this.loading ??= (async () => {
      try {
        if (typeof WebAssembly === 'undefined') return false;
        const r = await fetch('./sovereign.wasm'); if (!r.ok) return false;
        const { instance } = await WebAssembly.instantiate(await r.arrayBuffer(), {});
        const e = instance.exports; e.sb_init(); this.wasm = e; return true;
      } catch { return false; }
    })();
    return this.loading;
  }
  get native() { return !!this.wasm; }
  write(fen) { const e = this.wasm, b = new TextEncoder().encode(fen); new Uint8Array(e.memory.buffer, e.sb_io_ptr(), 1024).set(b.slice(0, 200)); return e.sb_load_fen(b.length) === 1; }
  /** Attack counts per square for both colours (heat map under the board). */
  control(fen) {
    if (this.wasm && this.write(fen) && this.wasm.sb_control()) return new Uint8Array(this.wasm.memory.buffer, this.wasm.sb_io_ptr(), 128).slice();
    return controlMap(new this.Chess(fen));
  }
  /** Backup opponent: alpha-beta to `depth` within `nodes`. Returns a UCI move or null. */
  search(fen, depth = 5, nodes = 150000) {
    if (!this.wasm || !this.write(fen)) return null;
    const m = this.wasm.sb_search(depth, nodes); if (!m) return null;
    const F = 'abcdefgh', s = (i) => F[i & 7] + ((i >> 3) + 1), promo = (m >> 12) & 7;
    return s(m & 63) + s((m >> 6) & 63) + (promo ? ' nbrq'[promo] : '');
  }
}
