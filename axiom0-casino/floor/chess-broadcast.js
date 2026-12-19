// AfroTronTournamentBridge — live grandmaster chess from Lichess broadcasts, on both arenas.
//  · Relay: the round's PGN, then Lichess's live PGN stream for the same round.
//  · BroadcastMoveFrame timeline with LIVE / EXPLORE: scrub back through the game; new
//    moves keep arriving and a badge counts them until you return to LIVE.
//  · The Sankofa screens show the board, the players, clocks and the eval bar (CanvasTexture).
//  · SpectatorConstellation: one star per visitor actually in the world, linked like a sky map.
//  · C exports a short clip of the arena (MediaRecorder on the canvas).
import * as THREE from './three.module.js';

/** Accepts a lichess.org broadcast URL or a bare 8-character round id. */
export function roundIdFrom(input) {
  const s = String(input || '').trim();
  if (/^[A-Za-z0-9]{8}$/.test(s)) return s;
  const m = s.match(/lichess\.org\/broadcast\/[^/\s]+\/[^/\s]+\/([A-Za-z0-9]{8})/); return m ? m[1] : null;
}
/** Splits a multi-game PGN into games (each starts with an [Event tag). */
export function splitPgn(text) { return String(text).split(/\n\s*\n(?=\[Event )/).map((g) => g.trim()).filter((g) => g.startsWith('[')); }
export function tags(pgn) { const t = {}; for (const m of pgn.matchAll(/^\[(\w+)\s+"([^"]*)"\]/gm)) t[m[1]] = m[2]; return t; }
/** Clock comments ([%clk 1:23:45]) in move order. */
export function clocks(pgn) { return [...pgn.matchAll(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map((m) => +m[1] * 3600 + +m[2] * 60 + +m[3]); }

/** BroadcastMoveFrame list for one game. */
export function frames(Chess, pgn) {
  const g = new Chess(); try { g.loadPgn(pgn); } catch { return null; }
  const hist = g.history({ verbose: true }), clk = clocks(pgn), t = tags(pgn);
  const start = new Chess(); if (t.FEN) try { start.load(t.FEN); } catch { /* standard start */ }
  const out = [{ ply: 0, san: '', fen: start.fen(), move: null, clock: null }];
  for (let i = 0; i < hist.length; i++) { const mv = hist[i]; out.push({ ply: i + 1, san: mv.san, fen: mv.after, move: mv, clock: clk[i] ?? null }); }
  return { tags: t, frames: out, result: t.Result || '*' };
}

export class BroadcastTimelineController {
  constructor() { this.frames = []; this.index = 0; this.live = true; this.unseen = 0; }
  load(frames) {
    const grew = frames.length - this.frames.length; this.frames = frames;
    if (this.live) { this.index = frames.length - 1; this.unseen = 0; } else if (grew > 0) this.unseen += grew;
    return grew;
  }
  scrub(i) { this.index = Math.max(0, Math.min(this.frames.length - 1, i)); this.live = this.index === this.frames.length - 1; if (this.live) this.unseen = 0; return this.current; }
  step(d) { return this.scrub(this.index + d); }
  goLive() { this.live = true; this.unseen = 0; this.index = this.frames.length - 1; return this.current; }
  get current() { return this.frames[this.index] || null; }
}

export class BroadcastRelay {
  constructor(Chess, { onGames, onUpdate, onStatus }) { this.Chess = Chess; this.onGames = onGames; this.onUpdate = onUpdate; this.onStatus = onStatus; this.games = new Map(); this.ctl = null; this.round = null; }
  key(t) { return `${t.White || '?'} – ${t.Black || '?'}${t.Board ? ' · board ' + t.Board : ''}`; }
  ingest(text) {
    for (const pgn of splitPgn(text)) {
      const f = frames(this.Chess, pgn); if (!f) continue;
      const k = this.key(f.tags), had = this.games.get(k);
      this.games.set(k, f);
      if (!had) this.onGames?.([...this.games.keys()]);
      else if (f.frames.length !== had.frames.length || f.result !== had.result) this.onUpdate?.(k, f, had);
    }
  }
  async open(input) {
    const id = roundIdFrom(input); if (!id) { this.onStatus?.('Paste a lichess.org/broadcast/… round link or its 8-character id.'); return false; }
    this.close(); this.round = id; this.games.clear();
    try {
      this.onStatus?.('Loading the round from Lichess…');
      const r = await fetch(`https://lichess.org/api/broadcast/round/${id}.pgn`); if (!r.ok) throw Error(r.status);
      this.ingest(await r.text());
      if (!this.games.size) { this.onStatus?.('That round has no games yet.'); }
      else this.onStatus?.(`${this.games.size} board${this.games.size > 1 ? 's' : ''} loaded. Streaming live moves…`);
      this.stream(id);
      return true;
    } catch (e) { this.onStatus?.('Lichess did not answer for that round (' + (e.message || 'network') + ').'); return false; }
  }
  async stream(id) {
    const ctl = this.ctl = new AbortController();
    try {
      const r = await fetch(`https://lichess.org/api/stream/broadcast/round/${id}.pgn`, { signal: ctl.signal });
      if (!r.ok || !r.body) throw Error(r.status);
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        // Each update is a whole game PGN; a game is complete once its result token closes it.
        const parts = buf.split(/(?=\[Event )/);
        let keep = parts.pop() || '';
        if (/(1-0|0-1|1\/2-1\/2|\*)\s*\n\s*$/.test(keep) && /\n\s*\n/.test(keep)) { parts.push(keep); keep = ''; }
        if (parts.length) this.ingest(parts.join('\n\n'));
        buf = keep.length > 400000 ? '' : keep;
      }
      if (buf.trim()) this.ingest(buf);
      if (this.round === id) this.onStatus?.('The broadcast stream closed. The last position stays up.');
    } catch (e) { if (e.name !== 'AbortError') this.onStatus?.('Live stream interrupted. Reload the round to resume.'); }
  }
  close() { try { this.ctl?.abort(); } catch { /* ignore */ } this.ctl = null; }
}

/* ---------------- the Sankofa screen board ---------------- */
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
export class ScreenBoard {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 576;
    this.texture = new THREE.CanvasTexture(this.canvas); this.texture.colorSpace = THREE.SRGBColorSpace;
  }
  draw({ fen, last, white, black, wClock, bClock, evalShare = .5, evalLabel = '', status = '', title = '', live = true, unseen = 0 }) {
    const g = this.canvas.getContext('2d'), W = 1024, H = 576, S = 60, ox = 300, oy = 48;
    g.fillStyle = '#06050a'; g.fillRect(0, 0, W, H);
    const rows = fen.split(' ')[0].split('/');
    const lastSq = last ? [last.from, last.to] : [];
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = 'abcdefgh'[f] + (8 - r), light = (r + f) % 2 === 0;
      g.fillStyle = lastSq.includes(sq) ? (light ? '#e9c66f' : '#a8822f') : light ? '#bfa57a' : '#2a2140';
      g.fillRect(ox + f * S, oy + r * S, S, S);
    }
    g.font = `${S * .82}px "Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    rows.forEach((row, r) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { f += +ch; continue; } const white = ch === ch.toUpperCase();
      g.fillStyle = white ? '#fff6df' : '#0b0812'; g.strokeStyle = white ? '#5a4318' : '#d9a74a'; g.lineWidth = 2;
      g.strokeText(GLYPH[ch.toLowerCase()], ox + f * S + S / 2, oy + r * S + S / 2 + 3); g.fillText(GLYPH[ch.toLowerCase()], ox + f * S + S / 2, oy + r * S + S / 2 + 3); f++; } });
    // Eval bar.
    g.fillStyle = '#111'; g.fillRect(ox - 34, oy, 18, S * 8); g.fillStyle = '#f3c862'; const h = S * 8 * evalShare; g.fillRect(ox - 34, oy + S * 8 - h, 18, h);
    g.fillStyle = '#ffe3a0'; g.font = '600 20px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(evalLabel, ox - 44, oy + S * 4);
    // Players and clocks.
    const fmt = (s) => s == null ? '' : `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    g.textAlign = 'left'; g.font = '700 26px "Futura","Avenir Next",system-ui,sans-serif';
    g.fillStyle = '#c8b6ff'; g.fillText(black || 'Black', ox + S * 8 + 26, oy + 24); g.fillStyle = '#9fe8d8'; g.font = '600 30px ui-monospace,monospace'; g.fillText(fmt(bClock), ox + S * 8 + 26, oy + 64);
    g.font = '700 26px "Futura","Avenir Next",system-ui,sans-serif'; g.fillStyle = '#ffd98a'; g.fillText(white || 'White', ox + S * 8 + 26, oy + S * 8 - 52); g.fillStyle = '#9fe8d8'; g.font = '600 30px ui-monospace,monospace'; g.fillText(fmt(wClock), ox + S * 8 + 26, oy + S * 8 - 12);
    g.font = '700 18px system-ui,sans-serif'; g.fillStyle = live ? '#ff5a5a' : '#ffcf6e'; g.fillText(live ? '● LIVE' : `◷ EXPLORE${unseen ? ` · ${unseen} new` : ''}`, 24, 36);
    g.fillStyle = '#f0cf86'; g.font = '600 18px system-ui,sans-serif'; wrap(g, title, 24, 70, 250, 24);
    g.fillStyle = '#d8d2e8'; g.font = '500 17px system-ui,sans-serif'; wrap(g, status, 24, H - 120, 250, 22);
    g.fillStyle = 'rgba(255,220,160,.6)'; g.font = '500 13px system-ui,sans-serif'; g.fillText('Games relayed from lichess.org broadcasts', 24, H - 18);
    this.texture.needsUpdate = true;
  }
}
function wrap(g, text, x, y, w, lh) { let line = ''; for (const word of String(text || '').split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { g.fillText(line, x, y); y += lh; line = word; } else line = t; } if (line) g.fillText(line, x, y); }

/* ---------------- SpectatorConstellation ---------------- */
export class SpectatorConstellation {
  constructor(root, max = 60) {
    this.max = max;
    this.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.16), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), max);
    this.stars.count = 0; this.stars.frustumCulled = false; root.add(this.stars);
    this.lineGeo = new THREE.BufferGeometry(); this.linePos = new Float32Array(max * 6); this.lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePos, 3));
    this.lines = new THREE.LineSegments(this.lineGeo, new THREE.LineBasicMaterial({ color: 0xffc860, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); this.lines.frustumCulled = false; root.add(this.lines);
    this.flare = new Map(); this.m = new THREE.Matrix4(); this.c = new THREE.Color();
  }
  /** people: [{id, color}] — the visitors present (you included). */
  update(t, dt, people) {
    const n = Math.min(this.max, people.length); this.stars.count = n;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / Math.max(1, n) * Math.PI * 2 + t * .05, ring = 9 + (i % 3) * 1.2, y = 3.2 + Math.sin(i * 1.7 + t * .6) * .6;
      const fl = this.flare.get(people[i].id) || 0, s = 1 + fl * 2.5 + Math.sin(t * 3 + i) * .15;
      this.m.makeRotationY(t + i).scale(new THREE.Vector3(s, s, s)).setPosition(Math.cos(a) * ring, y, Math.sin(a) * ring);
      this.stars.setMatrixAt(i, this.m); this.stars.setColorAt(i, this.c.set(people[i].color || '#ffcf6e').multiplyScalar(1.6 + fl * 2));
      pts.push([Math.cos(a) * ring, y, Math.sin(a) * ring]);
      if (fl) this.flare.set(people[i].id, Math.max(0, fl - dt * 1.2));
    }
    let k = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (pts.length < 2) break; this.linePos.set([...a, ...b], k); k += 6; }
    this.lineGeo.setDrawRange(0, k / 3); this.lineGeo.attributes.position.needsUpdate = true;
    this.stars.instanceMatrix.needsUpdate = true; if (this.stars.instanceColor) this.stars.instanceColor.needsUpdate = true;
  }
  cheer(id) { this.flare.set(id, 1); }
}

/* ---------------- clip export ---------------- */
export function recordClip(canvas, seconds = 8, onDone = () => {}) {
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') { onDone(null, 'This browser cannot record the canvas.'); return false; }
  const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
  const rec = new MediaRecorder(canvas.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 6e6 } : undefined), chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `oracle-chess-${Date.now()}.${(rec.mimeType || '').includes('mp4') ? 'mp4' : 'webm'}`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); onDone(blob);
  };
  rec.start(250); setTimeout(() => { try { rec.stop(); } catch { /* stopped */ } }, seconds * 1000);
  return true;
}
