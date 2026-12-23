// The Pinnacle Game — 3D chess at the heart of the Oracle world.
// Play Howard Rice (Stockfish 19 NNUE with Syzygy endgames), sit at a table with another
// visitor (server-validated moves, server clocks), run the Oracle Gauntlet (Lichess puzzles),
// Beat the GM inside the immortal games, or watch live grandmaster broadcasts on the
// Sanctum board and the Sankofa screens at once.
// Practice play only: XP and ranks are bragging rights; nothing is staked, sold or redeemable.
import * as THREE from './three.module.js';
import { Chess } from './chess-rules.js';
import { buildArena, ARENA } from './chess-arena.js';
import { GrandmasterEnginePool, SovereignCore, tablebase, masters, whiteCp, evalText } from './chess-engine.js';
import { HarmonicBoardAcoustics } from './chess-audio.js';
import { filaments, outposts, buildBook, bookMoves, openingName, GM_GAMES, PUZZLES } from './chess-tactics.js';
import { FlowMomentumEngine, HowardMemory, OracleCommentaryEngine, OracleProsodyEngine, OracleTypographyHUD, grade, narrative, rankFor, RANKS } from './chess-oracle.js';
import { BroadcastRelay, BroadcastTimelineController, ScreenBoard, SpectatorConstellation, recordClip } from './chess-broadcast.js';

const $ = (id) => document.getElementById(id);
const store = (() => { try { localStorage.setItem('bb-t', '1'); localStorage.removeItem('bb-t'); return localStorage; } catch { return null; } })();
const share = (cp) => 1 / (1 + Math.exp(-cp / 260));            // centipawns → gold's share of the bar
const STRENGTHS = [{ id: 'club', label: 'Club · 1400', elo: 1400 }, { id: 'expert', label: 'Expert · 1900', elo: 1900 }, { id: 'master', label: 'Master · 2350', elo: 2350 },
  { id: 'gm', label: 'Grandmaster · 2700', elo: 2700 }, { id: 'oracle', label: 'The Oracle · full strength', elo: 0 }];

export class ChessMaster {
  constructor(ctx) {
    Object.assign(this, ctx);           // scene, camera, renderer, LOW, audio, amph, presence, say, isSoundOn, setFlowGlow, duckWorld, exitPointerLock
    this.arena = buildArena(this.scene, { LOW: this.LOW });
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 3, 12), new THREE.MeshBasicMaterial({ visible: false }));
    this.hit.position.set(ARENA.x, ARENA.y + .8, ARENA.z); this.hit.userData = { kind: 'chess' }; this.scene.add(this.hit);
    this.pool = new GrandmasterEnginePool(); this.sovereign = new SovereignCore(Chess);
    this.acoustics = new HarmonicBoardAcoustics();
    this.flow = new FlowMomentumEngine(store); this.memory = new HowardMemory(store); this.talk = new OracleCommentaryEngine();
    this.hud = new OracleTypographyHUD($('ocSubs'));
    this.voice = new OracleProsodyEngine({ hud: this.hud, enabled: () => this.isSoundOn(), onDuck: (d) => { this.acoustics.setDuck(d); this.duckWorld?.(d); } });
    this.book = buildBook(Chess);
    this.constellation = new SpectatorConstellation(this.arena.root);
    this.screen = new ScreenBoard(); this.timeline = new BroadcastTimelineController();
    this.relay = new BroadcastRelay(Chess, { onGames: (g) => this.onBroadcastGames(g), onUpdate: (k, f, had) => this.onBroadcastUpdate(k, f, had), onStatus: (s) => { this.bStatus = s; this.setText('ocBStatus', s); this.drawScreen(); } });
    this.active = false; this.mode = 'idle'; this.side = 'w'; this.view = 'player';
    this.opts = { overlay: false, mind: false, pv: false, explorer: true };
    this.game = new Chess(); this.sel = null; this.premoves = []; this.evals = []; this.grades = []; this.cache = new Map(); this.busy = false; this.lastSpeech = 0;
    this.tables = []; this.seats = {}; this.tableId = 0; this.netGame = null;
    this.pose = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
    this.arena.setPosition(this.game.fen());
    this.flow.on((r) => this.flowHud(r));
    this.wire(); this.flowHud();
    this.sovereign.load().then((ok) => { this.refreshControl(); this.setText('ocCore', ok ? 'Sovereign core: Rust/WebAssembly' : 'Sovereign core: JavaScript'); });
  }

  /* ================= UI ================= */
  setText(id, t) { const el = $(id); if (el) el.textContent = t; }
  wire() {
    const on = (id, fn) => $(id)?.addEventListener('click', fn);
    on('ocOpen', () => this.openMenu());
    on('ocMenuClose', () => this.closeMenu());
    on('ocPlay', () => this.startHoward());
    on('ocGauntlet', () => this.startGauntlet());
    on('ocAnalysis', () => this.startAnalysis(new Chess().fen()));
    on('ocBLoad', () => this.startBroadcast($('ocBUrl')?.value));
    on('ocForget', () => { this.memory.forget(); this.say('Howard forgot your history. Fresh start.'); });
    on('ocExit', () => this.leave());
    on('ocTop', () => this.toggle('top')); on('ocOverlay', () => this.toggle('overlay')); on('ocMind', () => this.toggle('mind')); on('ocLines', () => this.toggle('pv')); on('ocExplorer', () => this.toggle('explorer'));
    if(this.arena.reducedMotion){const d=$('ocDirector');if(d){d.disabled=true;d.setAttribute('aria-pressed','false');d.title='Disabled by your reduced-motion preference';}}
    on('ocClip', () => this.clip()); on('ocDirector', () => this.toggle('director')); on('ocHint', () => this.hint()); on('ocFlip', () => this.flip());
    on('ocResign', () => this.resign()); on('ocDraw', () => this.offerDraw()); on('ocRematch', () => this.rematch()); on('ocMirror', () => this.mirror()); on('ocLive', () => this.goLive());
    $('ocTimeline')?.addEventListener('input', (e) => this.scrub(+e.target.value));
    $('ocBGame')?.addEventListener('change', (e) => this.pickBroadcastGame(e.target.value));
    const gm = $('ocGMList'); if (gm) gm.replaceChildren(...GM_GAMES.map((g) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ow-btn'; b.textContent = `${g.title} · ${g.year}`; b.title = `${g.white} vs ${g.black}, ${g.place}`; b.addEventListener('click', () => this.startGM(g.id)); return b; }));
    const st = $('ocStrength'); if (st) st.replaceChildren(...STRENGTHS.map((s) => Object.assign(document.createElement('option'), { value: s.id, textContent: s.label, selected: s.id === 'expert' })));
    document.querySelectorAll('[data-oc-promo]').forEach((b) => b.addEventListener('click', () => this.promoChosen?.(b.dataset.ocPromo)));
  }
  openMenu() {
    this.exitPointerLock?.(); const m = $('ocMenu'); if (!m) return;
    m.hidden = false; this.renderTables(); this.presence?.send({ t: 'chess-list' });
    const r = this.flow.rank; this.setText('ocRank', `${r.name} · ${this.flow.xp.toLocaleString()} XP${r.next ? ` · ${(r.next.xp - this.flow.xp).toLocaleString()} to ${r.next.name}` : ''}`);
    this.setText('ocMemory', this.memory.greeting());
  }
  closeMenu() { const m = $('ocMenu'); if (m) m.hidden = true; }
  enter(mode, title) {
    this.mode = mode; this.active = true; this.closeMenu(); this.exitPointerLock?.();
    document.body.classList.add('oc-playing'); $('ocHud').hidden = false; this.setText('ocMode', title);
    ['ocResign', 'ocDraw'].forEach((id) => { const el = $(id); if (el) el.hidden = mode !== 'table'; });
    const hint = $('ocHint'); if (hint) hint.hidden = !['howard', 'gauntlet', 'gm', 'analysis'].includes(mode);
    const tl = $('ocTimelineRow'); if (tl) tl.hidden = !['broadcast', 'analysis'].includes(mode);
    ['ocMirror', 'ocLive'].forEach((id) => { const el = $(id); if (el) el.hidden = mode !== 'broadcast'; });
    $('ocRematch').hidden = true; this.setText('ocResult', '');
    if (mode !== 'broadcast') { this.amph?.setBroadcast(null); this.relay.close(); }
    this.acoustics.setOn(this.isSoundOn()); this.premoves = []; this.sel = null; this.arena.setSelect(null); this.arena.setArrows([]); this.arena.setPV(null, []);
    this.say({ howard: 'Howard is at the board. Click a piece, then a square. T: control map · Space: top view · F: tactics · P: engine lines · C: clip · Esc: back to the city.',
      table: 'At the table. Moves are checked by the casino server; clocks run on the server too.', gauntlet: 'The Oracle Gauntlet: find the best move. Three lives.',
      gm: 'Beat the GM: you sit in the master’s chair at the turning point. Find the move.', broadcast: 'Live broadcast: ←/→ scrub, L back to live, M to take this position to the board and play it out.',
      analysis: 'Analysis board: move both sides. Engine lines on.' }[mode] || '');
  }
  leave() {
    this.active = false; this.mode = 'idle'; document.body.classList.remove('oc-playing'); $('ocHud').hidden = true; this.closeMenu();
    this.voice.stop(); this.pool.stop(0); this.pool.stop(1); this.relay.close(); this.amph?.setBroadcast(null);
    if (this.tableId && this.seats[this.tableId] === undefined) this.tableId = 0;
    this.arena.overlay(false); this.arena.setFilaments([]); this.arena.setPV(null, []); this.arena.setArrows([]); this.arena.setFlow(0); this.setFlowGlow?.(0); this.acoustics.flow(0);
    this.say('Back in the city. The board keeps floating over the Sanctum — click it any time.');
  }
  toggle(what) {
    if (what === 'top') { this.view = this.view === 'top' ? 'player' : 'top'; this.say(this.view === 'top' ? 'Top-down view.' : 'Player view.'); }
    else if (what === 'director') { if(this.arena.reducedMotion)return;this.arena.director.enabled = !this.arena.director.enabled; this.say(this.arena.director.enabled ? 'Cinematic camera on.' : 'Cinematic camera off.'); }
    else { this.opts[what] = !this.opts[what]; this.say({ overlay: this.opts.overlay ? 'Control map: gold squares are yours, violet are theirs; diamonds are outposts.' : 'Control map off.', mind: this.opts.mind ? 'Mind space: pins, forks, x-rays and batteries light up.' : 'Mind space off.', pv: this.opts.pv ? 'Engine lines: ghost pieces show the best continuation.' : 'Engine lines off.', explorer: this.opts.explorer ? 'Opening explorer arrows on.' : 'Opening arrows off.' }[what]); }
    const pressed = { top: this.view === 'top', overlay: this.opts.overlay, mind: this.opts.mind, pv: this.opts.pv, explorer: this.opts.explorer, director: this.arena.director.enabled };
    for (const [k, id] of Object.entries({ top: 'ocTop', overlay: 'ocOverlay', mind: 'ocMind', pv: 'ocLines', explorer: 'ocExplorer', director: 'ocDirector' })) $(id)?.setAttribute('aria-pressed', String(pressed[k]));
    this.arena.overlay(this.opts.overlay); this.decorate();
  }
  flowHud(r) {
    const f = this.flow, rank = f.rank;
    const bar = $('ocFlow'); if (bar) bar.style.setProperty('--flow', f.flow.toFixed(3));
    this.setText('ocMult', `${f.multiplier}×`); this.setText('ocStreak', `streak ${f.streak}`);
    this.setText('ocXP', `${rank.name} · ${f.xp.toLocaleString()} XP`);
    $('ocHud')?.classList.toggle('overdrive', !!f.overdrive);
    if (!r) return;
    if (r.gained) this.floatText(`+${r.gained} XP${r.multiplier > 1 ? ` (${r.multiplier}×)` : ''}`);
    if (r.overdrive) { this.speakLine('overdrive', true); this.arena.juice.addTrauma(.4); }
    if (r.streak && [3, 6, 10].includes(r.streak)) this.speakLine('streak', true, ['Three clean in a row — double points.', 'Six! Quadruple.', 'Ten straight. Eight times. I am sweating.'][[3, 6, 10].indexOf(r.streak)]);
    if (r.rankUp) { this.acoustics.rank(); this.voice.speak(`Rank up. You are now ${r.rankUp.name}.`, 'SYMPHONIC_FLOW'); this.floatText(r.rankUp.name, true); }
  }
  floatText(t, big = false) { const el = $('ocFloat'); if (!el) return; const s = document.createElement('span'); s.textContent = t; if (big) s.className = 'big'; el.append(s); setTimeout(() => s.remove(), 1600); }
  speakLine(kind, force = false, text = null) {
    const line = text || this.talk.line(kind, Date.now(), force); if (!line) return;
    this.voice.speak(line, this.mood(), { interrupt: force });
  }
  mood() { return narrative(this.evals, this.grades); }

  /* ================= board state ================= */
  status() {
    const g = this.game, over = g.isGameOver();
    const checkSq = g.inCheck() ? g.board().flat().find((p) => p && p.type === 'k' && p.color === g.turn())?.square : null;
    this.arena.setCheck(checkSq || null);
    return { over, mate: g.isCheckmate(), draw: g.isDraw(), check: !!checkSq, checkSq };
  }
  refreshControl() { this.arena.setControl(this.sovereign.control(this.game.fen())); }
  async decorate() {
    const g = this.game, fen = g.fen();
    this.refreshControl();
    this.arena.setMarks({ legal: [], outposts: this.opts.overlay ? outposts(g) : { w: [], b: [] }, premoves: this.premoves });
    this.arena.setFilaments(this.opts.mind ? filaments(g) : []);
    const c = this.cache.get(fen); this.arena.setPV(fen, this.opts.pv && c ? c.pv : [], Chess);
    let arrows = this.premoves.map((m) => ({ ...m, kind: 'premove' }));
    if (this.opts.explorer && g.history().length < 24 && this.mode !== 'gauntlet' && this.mode !== 'gm') {
      let book = bookMoves(this.book, fen);
      if (!book.length) { const live = await masters(fen); if (live && this.game.fen() === fen) book = live; }
      const top = book.slice(0, 4), max = Math.max(1, ...top.map((b) => b.weight));
      arrows = arrows.concat(top.map((b) => ({ from: b.from, to: b.to, kind: 'book', weight: b.weight / max })));
      const name = openingName(Chess, g.history()); if (name) this.setText('ocOpening', name);
    }
    if (this.game.fen() === fen) this.arena.setArrows(arrows);
  }
  show(move = null) {
    const g = this.game; this.arena.setPosition(g.fen(), move);
    if (move) this.arena.setLast(move.from, move.to); else { const h = g.history({ verbose: true }).at(-1); this.arena.setLast(h?.from, h?.to); }
    const st = this.status(); this.decorate();
    if (move) {
      this.acoustics.move(move.from, move.to, move.piece, { capture: !!move.captured, check: st.check, castle: /[kq]/.test(move.flags) });
      if (st.mate) { this.arena.cue('mate', move.to); this.acoustics.mate(this.isMine(move.color)); }
      else if (move.captured) this.arena.cue('capture', move.to);
      else if (st.check) this.arena.cue('check', st.checkSq);
    }
    this.setText('ocTurn', st.over ? '' : g.turn() === 'w' ? 'Gold to move' : 'Obsidian to move');
    return st;
  }
  isMine(color) { return this.mode === 'analysis' || this.mode === 'mirror' ? true : color === this.side; }
  flip() { this.side = this.side === 'w' ? 'b' : 'w'; this.arena.setOrientation(this.side); }

  /* ================= engine ================= */
  async evaluate(fen, ms = 500, lane = 0) {
    if (this.cache.has(fen)) return this.cache.get(fen);
    const turn = fen.split(' ')[1];
    const tb = await tablebase(fen);
    if (tb && tb.category) {
      const best = tb.moves?.[0]; const cp = { win: 9000, 'syzygy-win': 9000, 'maybe-win': 600, cursed: 50, draw: 0, blessed: -50, 'maybe-loss': -600, 'syzygy-loss': -9000, loss: -9000 }[tb.category] ?? 0;
      const r = { white: turn === 'w' ? cp : -cp, best: best?.uci || null, pv: best ? [best.uci] : [], label: tb.category.includes('win') ? 'TB win' : tb.category.includes('loss') ? 'TB loss' : 'TB draw', tb: true, wdl: null };
      this.cache.set(fen, r); return r;
    }
    if (!(await this.pool.start())) return null;
    let last = null;
    const res = await this.pool.analyse(lane, { fen, multipv: 3, movetime: ms }, (lines) => { last = lines; });
    const top = (res.lines && res.lines[0]) || (last && last[0]);
    if (!top) return null;
    const r = { white: whiteCp(top, turn), best: res.best, pv: top.pv, label: evalText(top, turn), lines: res.lines, wdl: top.wdl ? (turn === 'w' ? top.wdl : [top.wdl[2], top.wdl[1], top.wdl[0]]) : null };
    this.cache.set(fen, r); if (this.cache.size > 600) this.cache.delete(this.cache.keys().next().value);
    return r;
  }
  showEval(e) {
    if (!e) return;
    const w = e.wdl ? (e.wdl[0] + e.wdl[1] / 2) / 1000 : share(e.white);
    this.arena.setEval(w, e.wdl ? e.wdl[1] / 1000 : 0);
    this.setText('ocEval', e.label); const bar = $('ocEvalBar'); if (bar) bar.style.setProperty('--w', w.toFixed(3));
    if (this.opts.pv) this.arena.setPV(this.game.fen(), e.pv, Chess);
  }
  /** Howard's move: Syzygy when it applies, Stockfish at the chosen strength, then the Rust core, then a last-resort JS search. */
  async howardMove(fen) {
    const tb = await tablebase(fen); if (tb?.moves?.[0]) return tb.moves[0].uci;
    if (await this.pool.start()) {
      const s = STRENGTHS.find((x) => x.id === this.strength) || STRENGTHS[1];
      const ms = s.elo ? 500 + Math.random() * 900 : 1600;
      const r = await this.pool.analyse(0, { fen, multipv: 1, movetime: ms, elo: s.elo }); if (r.best) return r.best;
    }
    return this.sovereign.search(fen, 5) || fallbackMove(fen);
  }

  /* ================= input ================= */
  pointer(type, ndc) {
    if (!this.active) return false;
    const ray = new THREE.Raycaster(); this.camera.updateMatrixWorld(); ray.setFromCamera(ndc, this.camera);
    const sq = this.arena.squareFromRay(ray);
    if (type === 'move') { this.arena.setHover(sq); if (this.drag && sq !== this.drag) this.dragged = true; return true; }
    if (type === 'down') {
      this.prevSel = this.sel; this.drag = sq; this.dragged = false;
      if (sq && this.game.get(sq)?.color === this.myColor()) this.select(sq);
      return true;
    }
    if (type === 'up') {
      const from = this.sel, drag = this.drag, dragged = this.dragged; this.drag = null;
      if (!sq || !from) return true;
      if (dragged && drag === from && sq !== from) this.tryMove(from, sq);
      else if (!dragged && sq === from && this.prevSel === sq) this.deselect();
      else if (!dragged && sq !== from && this.game.get(sq)?.color !== this.myColor()) this.tryMove(from, sq);
      return true;
    }
    return true;
  }
  canMove() {
    const turn = this.game.turn();
    if (this.mode === 'analysis' || this.mode === 'mirror') return !this.busy;
    if (this.mode === 'table') return this.netGame && this.netGame.status === 'playing' && this.seats[this.tableId] === turn;
    if (['howard', 'gauntlet', 'gm'].includes(this.mode)) return !this.busy && turn === this.side && !this.game.isGameOver() && !this.locked;
    return false;
  }
  myColor() { return this.mode === 'table' ? this.seats[this.tableId] : this.mode === 'analysis' || this.mode === 'mirror' ? this.game.turn() : this.side; }
  select(sq) {
    const p = this.game.get(sq), mine = this.myColor();
    if (p && p.color === mine) {
      this.sel = sq; this.arena.setSelect(sq);
      const moves = this.canMove() ? this.game.moves({ square: sq, verbose: true }) : [];
      this.arena.setMarks({ legal: moves.filter((m) => !m.captured).map((m) => m.to), captures: moves.filter((m) => m.captured).map((m) => m.to), outposts: this.opts.overlay ? outposts(this.game) : { w: [], b: [] }, premoves: this.premoves });
      this.arena.lift(sq, true); if (this.lifted && this.lifted !== sq) this.arena.lift(this.lifted, false); this.lifted = sq;
    }
  }
  deselect() { if (this.lifted) this.arena.lift(this.lifted, false); this.lifted = null; this.sel = null; this.arena.setSelect(null); this.decorate(); }
  tryMove(from, to) {
    const piece = this.game.get(from);
    if (!piece) return this.deselect();
    const needsPromo = piece.type === 'p' && (to[1] === '8' || to[1] === '1');
    if (!this.canMove()) {
      // Premove queue: up to four, checked when the turn comes back.
      if (['howard', 'table'].includes(this.mode) && piece.color === this.myColor() && this.premoves.length < 4) { this.premoves.push({ from, to }); if (this.premoves.length === 1) this.speakLine('premove'); this.acoustics.move(from, to, piece.type, { premove: true }); }
      return this.deselect();
    }
    const legal = this.game.moves({ square: from, verbose: true }).some((m) => m.to === to);
    if (!legal) { this.deselect(); if (this.game.get(to)?.color === this.myColor()) this.select(to); return; }
    if (needsPromo) return this.askPromotion((p) => this.play(from, to, p));
    this.play(from, to, 'q');
  }
  askPromotion(cb) {
    const el = $('ocPromo'); if (!el) return cb('q');
    el.hidden = false; this.promoChosen = (p) => { el.hidden = true; this.promoChosen = null; cb(p); };
  }
  key(e) {
    if (!this.active) return false;
    const k = e.key;
    if (k === 'Tab') return false; // keep standard keyboard focus navigation
    if (k === ' ' && !/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(e.target?.tagName||'')) { e.preventDefault(); this.toggle('top'); return true; }
    if (k === 'Escape') { if (!$('ocPromo').hidden) return true; this.leave(); return true; }
    const l = k.toLowerCase();
    if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName||''))return false;
    if(l==='t'){this.toggle('overlay');return true;}
    if (l === 'f') { this.toggle('mind'); return true; }
    if (l === 'p') { this.toggle('pv'); return true; }
    if (l === 'o') { this.toggle('explorer'); return true; }
    if (l === 'c') { this.clip(); return true; }
    if (l === 'h') { this.hint(); return true; }
    if (l === 'm' && this.mode === 'broadcast') { this.mirror(); return true; }
    if (l === 'l' && this.mode === 'broadcast') { this.goLive(); return true; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { if (['broadcast', 'analysis'].includes(this.mode)) { this.scrub((this.mode === 'broadcast' ? this.timeline.index : this.viewPly ?? this.game.history().length) + (k === 'ArrowLeft' ? -1 : 1)); return true; } }
    return ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'm', 'e', 'enter'].includes(l);   // no walking while seated
  }

  /* ================= playing a move ================= */
  async play(from, to, promotion) {
    this.deselect();
    if (this.mode === 'table') { this.presence?.send({ t: 'chess-move', id: this.tableId, from, to, promotion }); return; }
    const before = this.game.fen();
    let mv; try { mv = this.game.move({ from, to, promotion }); } catch { mv = null; } if (!mv) return;
    const st = this.show(mv);
    if (this.mode === 'gauntlet') return this.gauntletMove(mv, st);
    if (this.mode === 'gm') return this.gmMove(mv, before);
    if (this.mode === 'analysis' || this.mode === 'mirror') { this.trimRedo(); this.analyse(); if (this.mode === 'mirror' && this.game.turn() !== this.side && !st.over) this.howardTurn(); else this.timelineSync(); return; }
    if (this.mode === 'howard') {
      this.busy = true;
      const prev = await this.evaluate(before, 500), after = st.over ? null : await this.evaluate(this.game.fen(), 450);
      const me = this.side === 'w' ? 1 : -1;
      const prevCp = prev ? prev.white * me : 0, afterCp = st.mate ? 10000 : after ? after.white * me : prevCp;
      const loss = Math.max(0, prevCp - afterCp), isBest = prev && prev.best === mv.from + mv.to + (mv.promotion || '');
      const q = grade(loss, isBest); this.grades.push(q); this.evals.push(afterCp);
      this.flow.record(q, { capture: !!mv.captured, check: st.check, mate: st.mate });
      this.showEval(after || prev); this.moveLine(q, mv, st);
      if (st.over) return this.finish();
      await this.howardTurn();
    }
  }
  trimRedo() { this.redo = []; this.viewPly = null; }
  moveLine(q, mv, st) {
    const big = q === 'brilliant' || q === 'blunder' || q === 'mistake';
    if (st.mate) return;
    if (Date.now() - this.lastSpeech > 14000 && this.grades.length % 7 === 0 && this.grades.length) {
      this.lastSpeech = Date.now(); this.voice.speak(this.voice.paragraph(this.mood(), { opening: openingName(Chess, this.game.history()) }), this.mood()); return;
    }
    if (big || Math.random() < .25) this.speakLine(q, big);
    if (q === 'brilliant') this.memory.moment(`${mv.san} (${openingName(Chess, this.game.history()) || 'move ' + Math.ceil(this.game.history().length / 2)})`);
  }
  async howardTurn() {
    this.busy = true; this.setText('ocTurn', 'Howard is thinking…');
    if (Math.random() < .2) this.speakLine('thinking');
    const fen = this.game.fen(), uci = await this.howardMove(fen);
    if (this.game.fen() !== fen || !this.active) { this.busy = false; return; }
    let mv = null; try { mv = uci && this.game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); } catch { mv = null; }
    if (!mv) { const any = this.game.moves({ verbose: true })[0]; if (any) mv = this.game.move(any); }
    this.busy = false; if (!mv) return;
    const st = this.show(mv);
    if (st.mate) this.speakLine('mated', true); else if (mv.captured) this.speakLine('capture'); else if (st.check) this.speakLine('check');
    if (st.over) return this.finish();
    if (this.mode === 'mirror') this.timelineSync();
    this.analyse();
    this.runPremoves();
  }
  async analyse() { const fen = this.game.fen(); const e = await this.evaluate(fen, 600); if (this.game.fen() === fen) this.showEval(e); }
  runPremoves() {
    while (this.premoves.length) {
      const { from, to } = this.premoves.shift();
      const ok = this.game.moves({ square: from, verbose: true }).some((m) => m.to === to);
      if (ok) { this.decorate(); setTimeout(() => this.play(from, to, 'q'), 60); return; }
      this.premoves = []; this.say('Premoves cleared — that move was no longer legal.');
    }
    this.decorate();
  }
  async hint() {
    if (!this.canMove() && this.mode !== 'analysis') return;
    const e = await this.evaluate(this.game.fen(), 800); if (!e?.best) return this.say('No hint right now — the engine is still waking up.');
    this.arena.setArrows([{ from: e.best.slice(0, 2), to: e.best.slice(2, 4), kind: 'hint', weight: 1 }]);
    if (this.mode === 'howard' || this.mode === 'gauntlet') { this.flow.reset(); this.flowHud(); this.say('Hint shown. Your streak resets — Howard saw that.'); }
  }
  finish() {
    const g = this.game, st = this.status(); this.busy = false;
    let result = 'draw', text = 'Draw.';
    if (st.mate) { const winner = g.turn() === 'w' ? 'b' : 'w'; result = winner === this.side ? 'win' : 'loss'; text = result === 'win' ? 'Checkmate — you beat Howard.' : 'Checkmate — Howard wins.'; }
    else if (g.isStalemate()) text = 'Stalemate.'; else if (g.isThreefoldRepetition()) text = 'Draw by repetition.'; else if (g.isInsufficientMaterial()) text = 'Draw — insufficient material.';
    this.setText('ocResult', text); $('ocRematch').hidden = false;
    if (this.mode === 'howard') {
      this.memory.result(result, openingName(Chess, g.history()), g.history()[this.side === 'w' ? 0 : 1]);
      if (result === 'win') { const bonus = 400 + (STRENGTHS.findIndex((s) => s.id === this.strength) + 1) * 250; this.flow.bonus(bonus); this.voice.speak(this.talk.line('mating', Date.now(), true) + ' ' + this.voice.paragraph('TRAGIC_OVERREACH'), 'TRAGIC_OVERREACH', { interrupt: true }); }
      else if (result === 'loss') this.voice.speak(this.voice.paragraph('SERENE_DOMINANCE'), 'SERENE_DOMINANCE');
      else this.speakLine('draw', true);
    }
  }
  rematch() { if (this.mode === 'howard') this.startHoward(this.side === 'w' ? 'b' : 'w'); else if (this.mode === 'gauntlet') this.startGauntlet(); else if (this.mode === 'table') this.sit(this.tableId); }

  /* ================= modes ================= */
  startHoward(side) {
    const pickSide = side || $('ocSide')?.value || 'w';
    this.side = pickSide === 'random' ? (Math.random() < .5 ? 'w' : 'b') : pickSide;
    this.strength = $('ocStrength')?.value || 'expert';
    this.game = new Chess(); this.evals = []; this.grades = []; this.flow.reset(); this.flowHud();
    this.arena.setOrientation(this.side); this.enter('howard', `vs Howard Rice · ${STRENGTHS.find((s) => s.id === this.strength).label}`);
    this.setText('ocPlayers', `${this.side === 'w' ? 'You (Gold)' : 'Howard (Gold)'} vs ${this.side === 'b' ? 'You (Obsidian)' : 'Howard (Obsidian)'}`);
    this.show(); this.memory.meet(); this.voice.speak(this.memory.greeting(), 'SYMPHONIC_FLOW', { interrupt: true });
    this.pool.start().then((ok) => { if (!ok) this.say('Stockfish could not start in this browser — Howard plays with his backup engine.'); else this.analyse(); });
    if (this.side === 'b') this.howardTurn();
  }
  startAnalysis(fen) {
    this.game = new Chess(fen); this.enter('analysis', 'Analysis board'); this.opts.pv = false; this.toggle('pv');
    this.viewPly = null; this.redo = []; this.show(); this.analyse(); this.timelineSync();
  }
  mirror() {
    const f = this.timeline.current; if (!f) return;
    this.side = f.fen.split(' ')[1]; this.strength = 'oracle';
    this.game = new Chess(f.fen); this.relay.close(); this.amph?.setBroadcast(null);
    this.enter('mirror', 'Mirror: your move from the grandmaster position (vs Howard at full strength)');
    this.arena.setOrientation(this.side); this.show(); this.analyse();
    this.voice.speak('Same position the grandmasters had. Your move. Let us see who you are.', 'DESPERATE_IMPROVISATION', { interrupt: true });
  }
  timelineSync() {
    const tl = $('ocTimeline'); if (!tl) return;
    if (this.mode === 'broadcast') { tl.max = Math.max(0, this.timeline.frames.length - 1); tl.value = this.timeline.index; return; }
    const n = this.game.history().length + (this.redo?.length || 0); tl.max = n; tl.value = this.viewPly ?? this.game.history().length;
  }
  scrub(i) {
    if (this.mode === 'broadcast') { const was = this.timeline.current; const f = this.timeline.scrub(i); if (f && f !== was) this.showFrame(f, Math.abs(f.ply - (was?.ply ?? 0)) === 1 && f.ply > (was?.ply ?? 0)); this.timelineSync(); return; }
    // Analysis / GM: walk back and forth through the game's own moves.
    this.redo ??= [];
    const target = Math.max(0, Math.min(this.game.history().length + this.redo.length, i));
    while (this.game.history().length > target) this.redo.unshift(this.game.undo());
    let last = null; while (this.game.history().length < target && this.redo.length) { const m = this.redo.shift(); last = this.game.move(m.san); }
    this.viewPly = target; this.show(target === this.game.history().length && last ? last : null); this.analyse(); this.timelineSync();
  }

  /* ----- Oracle Gauntlet ----- */
  async startGauntlet() {
    this.gauntlet = { lives: 3, solved: 0, idx: 0, fallback: 0, started: Date.now() };
    this.enter('gauntlet', 'The Oracle Gauntlet'); this.flow.reset(); this.flowHud();
    this.voice.speak('The Gauntlet. Real positions from real games. Find the move. You get three lives — spend them wisely.', 'DESPERATE_IMPROVISATION', { interrupt: true });
    this.nextPuzzle();
  }
  async nextPuzzle() {
    const G = this.gauntlet; this.locked = true; this.setText('ocResult', '');
    let p = null;
    try {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 4000);
      const r = await fetch('https://lichess.org/api/puzzle/next', { headers: { Accept: 'application/json' }, signal: ctl.signal }); clearTimeout(tm);
      if (r.ok) { const j = await r.json(); const g = new Chess(); g.loadPgn(j.game.pgn); p = { fen: g.fen(), solution: j.puzzle.solution, theme: (j.puzzle.themes || []).slice(0, 2).join(', '), rating: j.puzzle.rating, id: j.puzzle.id, source: 'Lichess puzzle ' + j.puzzle.id }; }
    } catch { p = null; }
    if (!p) { const f = PUZZLES[G.fallback++ % PUZZLES.length]; p = { ...f, source: 'Oracle classic' }; }
    if (!this.active || this.mode !== 'gauntlet') return;
    G.p = p; G.step = 0; G.t0 = Date.now(); this.game = new Chess(p.fen); this.side = this.game.turn(); this.arena.setOrientation(this.side);
    this.setText('ocPlayers', `Puzzle ${G.solved + 1} · ${p.rating ? 'rated ' + p.rating : ''} ${p.theme ? '· ' + p.theme : ''} · ♥ ${'♥'.repeat(G.lives - 1)}`);
    this.setText('ocOpening', p.source); this.show(); this.locked = false;
    this.say(`${this.side === 'w' ? 'Gold' : 'Obsidian'} to play. Find the best move.`);
  }
  gauntletMove(mv, st) {
    const G = this.gauntlet, want = G.p.solution[G.step], got = mv.from + mv.to + (mv.promotion && want?.length === 5 ? mv.promotion : '');
    if (got === want || st.mate) {
      G.step++;
      this.flow.record('brilliant', { capture: !!mv.captured, check: st.check, mate: st.mate });
      if (G.step >= G.p.solution.length || st.mate) {
        G.solved++; const secs = (Date.now() - G.t0) / 1000; const bonus = Math.max(0, Math.round(120 - secs)) * 2; if (bonus) this.flow.bonus(bonus);
        this.speakLine('brilliant', true); this.setText('ocResult', `Solved in ${secs.toFixed(0)} s${bonus ? ` · +${bonus} speed XP` : ''}`);
        this.locked = true; setTimeout(() => this.nextPuzzle(), 1700); return;
      }
      const reply = G.p.solution[G.step++]; this.locked = true;
      setTimeout(() => { let r; try { r = this.game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] || 'q' }); } catch { r = null; } if (r) this.show(r); this.locked = false; }, 550);
      return;
    }
    // Wrong: show the move that was there, lose a life.
    G.lives--; this.flow.record('blunder'); this.speakLine('blunder', true);
    this.locked = true;
    setTimeout(() => {
      this.game.undo(); this.show();
      this.arena.setArrows([{ from: want.slice(0, 2), to: want.slice(2, 4), kind: 'hint', weight: 1 }]);
      if (G.lives <= 0) { this.setText('ocResult', `Gauntlet over — ${G.solved} solved.`); this.voice.speak(`${G.solved} puzzles. ${G.solved >= 5 ? 'That is a real run.' : 'The Gauntlet keeps score. Come back sharper.'}`, G.solved >= 5 ? 'SYMPHONIC_FLOW' : 'SERENE_DOMINANCE'); $('ocRematch').hidden = false; return; }
      this.setText('ocResult', `The move was ${want.slice(0, 2)}→${want.slice(2, 4)}. ${G.lives} ${G.lives === 1 ? 'life' : 'lives'} left.`);
      setTimeout(() => this.nextPuzzle(), 2600);
    }, 700);
  }

  /* ----- Beat the GM (time capsule) ----- */
  startGM(id) {
    const gm = GM_GAMES.find((g) => g.id === id); if (!gm) return;
    const full = new Chess(); full.loadPgn(gm.pgn);
    this.gm = { gm, moves: full.history({ verbose: true }), tp: 0, tries: 0 };
    this.enter('gm', `Beat the GM · ${gm.title} (${gm.year})`);
    this.setText('ocPlayers', `${gm.white} vs ${gm.black} · ${gm.place}`); this.gmTurning();
  }
  gmTurning() {
    const S = this.gm, tp = S.gm.turning[S.tp]; if (!tp) return this.gmDone();
    this.game = new Chess(); S.moves.slice(0, tp.ply).forEach((m) => this.game.move(m.san));
    this.side = this.game.turn(); this.arena.setOrientation(this.side); this.redo = []; this.viewPly = null; S.tries = 0; this.locked = false;
    this.show(); this.timelineSync();
    this.voice.speak(`${S.gm.year}. ${S.gm.place}. You are ${this.side === 'w' ? S.gm.white : S.gm.black}. ${tp.note.replace(/^.*?—\s*/, '')} Find the move.`.replace(/Find the move\.$/, 'Find the move.'), 'DESPERATE_IMPROVISATION', { interrupt: true });
    this.setText('ocOpening', `Turning point ${S.tp + 1} of ${S.gm.turning.length}: move ${Math.floor(tp.ply / 2) + 1}${this.side === 'w' ? '.' : '…'}`);
  }
  async gmMove(mv, before) {
    const S = this.gm, tp = S.gm.turning[S.tp], want = S.moves[tp.ply];
    if (mv.san === want.san) {
      this.flow.record('brilliant', { capture: !!mv.captured, check: this.game.inCheck() }); this.flow.bonus(400 - S.tries * 100);
      this.voice.speak(`${want.san}. That is exactly what ${this.side === 'w' ? S.gm.white : S.gm.black} played. ${tp.note}`, 'SYMPHONIC_FLOW', { interrupt: true });
      this.locked = true; return setTimeout(() => this.gmReplay(tp.ply + 1), 2600);
    }
    this.locked = true;
    const [mine, theirs] = await Promise.all([this.evaluate(this.game.fen(), 700), (async () => { const g = new Chess(before); g.move(want.san); return this.evaluate(g.fen(), 700); })()]);
    const me = this.side === 'w' ? 1 : -1;
    if (mine && theirs && mine.white * me >= theirs.white * me - 30) {
      this.flow.record('good'); this.flow.bonus(150);
      this.voice.speak(`Not the historical move — ${want.san} was — but the engine rates yours just as strong. You forked history.`, 'SYMPHONIC_FLOW', { interrupt: true });
      this.locked = false; this.mode = 'mirror'; this.strength = 'oracle'; this.setText('ocMode', `${S.gm.title}: your history (vs Howard at full strength)`);
      return this.howardTurn();
    }
    S.tries++; this.flow.record(S.tries > 2 ? 'mistake' : 'inaccuracy');
    setTimeout(() => {
      this.game.undo(); this.show();
      if (S.tries >= 3) { this.arena.setArrows([{ from: want.from, to: want.to, kind: 'hint', weight: 1 }]); this.voice.speak(`The master played ${want.san}. ${tp.note}`, 'TRAGIC_OVERREACH', { interrupt: true }); setTimeout(() => this.gmReplay(tp.ply), 2800); }
      else { this.say(`Not the master's move. ${3 - S.tries} ${3 - S.tries === 1 ? 'try' : 'tries'} left.`); this.speakLine('inaccuracy', true); this.locked = false; }
    }, 650);
  }
  /** Plays the game on from `ply` to the next turning point (or to the end). */
  gmReplay(ply) {
    const S = this.gm; S.tp++;
    const stop = S.gm.turning[S.tp]?.ply ?? S.moves.length;
    this.game = new Chess(); S.moves.slice(0, ply).forEach((m) => this.game.move(m.san)); this.show();
    let i = ply; const step = () => {
      if (!this.active || this.mode !== 'gm') return;
      if (i >= stop) return S.gm.turning[S.tp] ? this.gmTurning() : this.gmDone();
      const mv = this.game.move(S.moves[i++].san); this.show(mv); setTimeout(step, 900);
    };
    setTimeout(step, 600);
  }
  gmDone() { this.setText('ocResult', `${this.gm.gm.title}: complete.`); this.voice.speak(`And that is how ${this.gm.gm.title} ends. You were in the chair.`, 'SERENE_DOMINANCE'); this.locked = true; }

  /* ----- visitor tables (server-validated) ----- */
  onNet(m) {
    if (m.t === 'chess-open') { this.presence.send({ t: 'chess-list' }); for (let id = 1; id <= 4; id++) { const tok = sessionGet('bb-chess-seat-' + id); if (tok) this.presence.send({ t: 'chess-resume', id, token: tok }); } return; }
    if (m.t === 'chess-tables') { this.tables = m.tables; this.renderTables(); return; }
    if (m.t === 'chess-seat') { this.seats[m.id] = m.side; sessionSet('bb-chess-seat-' + m.id, m.token); return; }
    if (m.t === 'chess-error') { this.say(m.error); if (m.fen && this.mode === 'table') { this.game = new Chess(m.fen); this.show(); } return; }
    if (m.t === 'chess-table') {
      const t = m.table, i = this.tables.findIndex((x) => x.id === t.id); if (i >= 0) this.tables[i] = t; else this.tables.push(t);
      if (this.seats[t.id] && t.status !== 'over' && !(t.whiteId === this.presence.id || t.blackId === this.presence.id)) { delete this.seats[t.id]; sessionSet('bb-chess-seat-' + t.id, ''); }
      this.renderTables();
      if (this.mode === 'table' && this.tableId === t.id) this.applyTable(t, m);
      else if (m.event === 'sit' && this.seats[t.id] && t.status === 'playing') this.say(`${m.by} sat down at table ${t.id}. Your game is on — open Chess to play.`);
    }
  }
  renderTables() {
    const box = $('ocTables'); if (!box) return;
    if (!this.presence?.online) { box.textContent = 'Connect to the world to see the tables.'; return; }
    box.replaceChildren(...this.tables.map((t) => {
      const row = document.createElement('div'); row.className = 'oc-table';
      const mine = this.seats[t.id];
      row.append(Object.assign(document.createElement('span'), { textContent: `Table ${t.id} · ${t.label} · ${t.white || '—'} vs ${t.black || '—'} · ${t.status === 'playing' ? 'in play' : t.status === 'over' ? (t.result + ' ' + t.reason) : 'open'}` }));
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'ow-btn' + (mine ? ' ow-gold' : '') });
      b.textContent = mine ? (t.status === 'playing' ? 'Resume' : 'Waiting…') : t.status === 'playing' ? 'Watch' : 'Sit';
      b.addEventListener('click', () => (mine || t.status === 'playing' ? this.watch(t.id) : this.sit(t.id)));
      row.append(b); return row;
    }));
  }
  sit(id) { this.presence.send({ t: 'chess-sit', id, control: $('ocControl')?.value || 'blitz' }); this.watch(id); }
  watch(id) {
    this.tableId = id; const t = this.tables.find((x) => x.id === id);
    this.enter('table', `Table ${id}`); this.netGame = null; if (t) this.applyTable(t, {});
  }
  applyTable(t, m) {
    const prev = this.netGame; this.netGame = { ...t, at: performance.now() };
    const mine = this.seats[t.id]; this.side = mine || 'w'; this.arena.setOrientation(this.side);
    let mv = null;
    if (prev && t.moves === prev.moves + 1 && t.last) { const g = new Chess(prev.fen); try { mv = g.move({ from: t.last.from, to: t.last.to, promotion: t.last.san.match(/=([QRBN])/)?.[1]?.toLowerCase() || 'q' }); } catch { mv = null; } }
    this.game = new Chess(); try { if (t.pgn) this.game.loadPgn(t.pgn); else this.game.load(t.fen); } catch { this.game.load(t.fen); }
    const st = this.show(mv);
    this.setText('ocPlayers', `${t.white || 'empty seat'} (Gold) vs ${t.black || 'empty seat'} (Obsidian) · ${t.label}`);
    if (t.status === 'over') { this.setText('ocResult', `${t.result} · ${t.reason}`); $('ocRematch').hidden = !mine; if (m.event) this.acoustics.mate(t.result === (mine === 'w' ? '1-0' : '0-1')); }
    else if (t.status === 'open') this.setText('ocResult', mine ? 'Waiting for an opponent…' : 'Seat open — sit from the Chess menu.');
    else this.setText('ocResult', t.drawOffer ? `${t.drawOffer === 'w' ? 'Gold' : 'Obsidian'} offers a draw.` : '');
    if (mv && mine && mv.color !== mine && !st.over) this.runPremoves();
    if (mv && mine && mv.color === mine) this.flow.record('good', { capture: !!mv.captured, check: st.check, mate: st.mate });
  }
  resign() { if (this.mode === 'table') this.presence.send({ t: 'chess-resign', id: this.tableId }); else if (this.mode === 'howard') { this.memory.result('loss'); this.setText('ocResult', 'You resigned. Howard bows.'); this.speakLine('mated', true); $('ocRematch').hidden = false; } }
  offerDraw() { if (this.mode === 'table') this.presence.send({ t: 'chess-draw', id: this.tableId }); }
  tickClocks() {
    const t = this.netGame; if (!t || this.mode !== 'table') return;
    const spent = t.status === 'playing' ? performance.now() - t.at : 0, turn = t.turn;
    const w = Math.max(0, t.clock.w - (turn === 'w' ? spent : 0)), b = Math.max(0, t.clock.b - (turn === 'b' ? spent : 0));
    const fmt = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
    this.setText('ocClocks', `Gold ${fmt(w)} · Obsidian ${fmt(b)}`);
    const mine = this.seats[t.id], left = mine === 'w' ? w : b;
    if (t.status === 'playing' && mine && turn === mine && left < 10000 && Math.floor(left / 1000) !== this.lastTick) { this.lastTick = Math.floor(left / 1000); this.acoustics.tick(left < 5000); }
    if (t.status === 'playing' && (w === 0 || b === 0) && !this.flagSent) { this.flagSent = true; this.presence.send({ t: 'chess-flag', id: t.id }); setTimeout(() => { this.flagSent = false; }, 3000); }
  }

  /* ----- live broadcast ----- */
  async startBroadcast(input) {
    this.enter('broadcast', 'Live broadcast · Lichess'); this.timeline = new BroadcastTimelineController(); this.bGame = null;
    this.amph?.setBroadcast(this.screen.texture); this.drawScreen();
    const ok = await this.relay.open(input); if (!ok) return;
    this.voice.speak('We are live. Real grandmasters, real clocks. I will call it as I see it.', 'SYMPHONIC_FLOW', { interrupt: true });
  }
  onBroadcastGames(keys) {
    const sel = $('ocBGame'); if (sel) sel.replaceChildren(...keys.map((k) => Object.assign(document.createElement('option'), { value: k, textContent: k, selected: k === this.bGame })));
    if (!this.bGame && keys[0]) this.pickBroadcastGame(keys[0]);
  }
  pickBroadcastGame(k) {
    this.bGame = k; const f = this.relay.games.get(k); if (!f) return;
    this.timeline = new BroadcastTimelineController(); this.timeline.load(f.frames); this.bTags = f.tags;
    this.setText('ocPlayers', `${f.tags.White || '?'} (${f.tags.WhiteElo || '—'}) vs ${f.tags.Black || '?'} (${f.tags.BlackElo || '—'})`);
    this.setText('ocOpening', f.tags.Opening || f.tags.Event || ''); this.side = 'w'; this.arena.setOrientation('w');
    this.showFrame(this.timeline.current, false); this.timelineSync();
  }
  onBroadcastUpdate(k, f) {
    if (k !== this.bGame || this.mode !== 'broadcast') return;
    const was = this.timeline.current, grew = this.timeline.load(f.frames);
    if (this.timeline.live && grew > 0) { const cur = this.timeline.current; this.showFrame(cur, grew === 1); if (grew === 1 && cur.move?.captured) this.amph?.pulse(1); }
    if (f.result !== '*' && was) this.voice.speak(`Result: ${f.result}. ${f.result === '1-0' ? f.tags.White : f.result === '0-1' ? f.tags.Black : 'Nobody'} takes it.`, 'SERENE_DOMINANCE');
    this.timelineSync(); this.drawScreen();
  }
  async showFrame(f, animate) {
    if (!f) return;
    this.game = new Chess(f.fen);
    this.arena.setPosition(f.fen, animate ? f.move : null); this.arena.setLast(f.move?.from, f.move?.to);
    const st = this.status(); this.decorate();
    if (animate && f.move) { this.acoustics.move(f.move.from, f.move.to, f.move.piece, { capture: !!f.move.captured, check: st.check }); if (f.move.captured) this.arena.cue('capture', f.move.to); else if (st.check) this.arena.cue('check', st.checkSq); }
    this.drawScreen();
    const e = await this.evaluate(f.fen, 900, 1); if (this.timeline.current !== f) return;
    this.showEval(e); this.drawScreen(e);
    // Howard on the call: big swings and captures get a line, ducking the stage.
    const prev = this.bLastEval; this.bLastEval = e?.white ?? prev;
    if (animate && e && prev != null && Math.abs(e.white - prev) > 180 && Date.now() - this.lastSpeech > 8000) {
      this.lastSpeech = Date.now(); const who = e.white > prev ? (this.bTags?.White || 'White') : (this.bTags?.Black || 'Black');
      this.voice.speak(`${f.san}. That swings it — ${who} is pulling ahead. ${e.label}.`, Math.abs(e.white) > 300 ? 'SERENE_DOMINANCE' : 'DESPERATE_IMPROVISATION');
    }
  }
  drawScreen(e) {
    if (this.mode !== 'broadcast') return;
    const f = this.timeline.current, t = this.bTags || {};
    const ply = f?.ply ?? 0, frames = this.timeline.frames;
    const lastClock = (side) => { for (let i = ply; i > 0; i--) if ((i % 2 === 1) === (side === 'w') && frames[i]?.clock != null) return frames[i].clock; return null; };
    const c = e || (f && this.cache.get(f.fen));
    this.screen.draw({ fen: f?.fen || new Chess().fen(), last: f?.move, white: `${t.White || ''} ${t.WhiteElo ? '(' + t.WhiteElo + ')' : ''}`, black: `${t.Black || ''} ${t.BlackElo ? '(' + t.BlackElo + ')' : ''}`,
      wClock: lastClock('w'), bClock: lastClock('b'), evalShare: c ? share(c.white) : .5, evalLabel: c?.label || '', title: t.Event || 'Lichess broadcast', status: this.bStatus || '', live: this.timeline.live, unseen: this.timeline.unseen });
    this.setText('ocLive', this.timeline.live ? '● Live' : `Go live${this.timeline.unseen ? ` (${this.timeline.unseen} new)` : ''}`);
  }
  goLive() { const f = this.timeline.goLive(); if (f) this.showFrame(f, false); this.timelineSync(); }

  clip() { this.say('Recording an 8-second clip of the arena…'); recordClip(this.renderer.domElement, 8, (blob, err) => this.say(err || 'Clip saved to your downloads.')); }
  setSound(on) { this.acoustics.setOn(on && this.active); if (!on) this.voice.stop(); }

  /* ================= frame ================= */
  update(t, dt) {
    this.arena.update(t, dt);
    this.flow.decay(dt);
    const f = this.active ? this.flow.flow : 0;
    this.arena.setFlow(f); this.setFlowGlow?.(f); if (this.active) this.acoustics.flow(this.flow.overdrive ? 1 : f * .4);
    const people = this.presence ? [{ id: 'me', color: this.presence.color }, ...[...this.presence.peers.values()].map((p) => ({ id: p.id, color: p.color, emote: p.emote, emoteT: p.emoteT }))] : [];
    for (const p of people) if (p.emote && p.emoteT < dt * 1.5) this.constellation.cheer(p.id);
    this.constellation.update(t, dt, this.presence?.online ? people : []);
    if (this.active) this.tickClocks();
  }
  /** Camera pose while seated (eased by the caller). */
  cameraPose() {
    this.arena.root.updateMatrixWorld();
    const view=this.mode==='broadcast'&&this.view!=='top'?'broadcast':this.view;
    const pose=this.arena.cameraPose(view,this.side,this.pose);
    // Keep the board inside the safe band between controls on narrow and short
    // screens. Only apply to normal board shots; cinematic framing is unchanged.
    const h=this.renderer.domElement.clientHeight,a=this.camera.aspect;
    if((a<.8||h<=520)&&!this.arena.director.shot){
      const key=[view,this.side,a,this.camera.fov,h].join('/');
      if(this.fitKey!==key){
        const test=new THREE.PerspectiveCamera(this.camera.fov,a,.1,900),origin=this.arena.root.position;
        const corners=[];for(const x of [-4.6,4.6])for(const z of [-4.6,4.6])for(const y of [.20,1.45])corners.push(new THREE.Vector3(origin.x+x,origin.y+y,origin.z+z));
        const delta=pose.pos.clone().sub(pose.target);let scale=1;
        const shortLandscape=h<=520&&a>=1.2;
        const yLimit=shortLandscape?.70:h<520?.47:.64,xLimit=shortLandscape?.46:.89;
        for(let n=0;n<16;n++){
          test.position.copy(pose.target).addScaledVector(delta,scale);test.lookAt(pose.target);test.updateMatrixWorld();
          if(corners.every(p=>{const v=p.clone().project(test);return Math.abs(v.x)<=xLimit&&Math.abs(v.y)<=yLimit;}))break;
          scale*=1.09;
        }
        this.fitKey=key;this.fitScale=scale;
      }
      pose.pos.sub(pose.target).multiplyScalar(this.fitScale).add(pose.target);
    }
    return pose;
  }
}

function sessionGet(k) { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } }
function sessionSet(k, v) { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch { /* ignore */ } }
/** Last resort when no engine can run: prefer mates, then the biggest capture, else develop. */
function fallbackMove(fen) {
  const g = new Chess(fen), moves = g.moves({ verbose: true }); if (!moves.length) return null;
  const V = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  let best = moves[0], score = -1e9;
  for (const m of moves) { g.move(m); let s = g.isCheckmate() ? 1e6 : 0; s += (V[m.captured] || 0) * 10 - (g.moves({ verbose: true }).filter((r) => r.to === m.to).length ? V[m.piece] * 9 : 0) + Math.random(); g.undo(); if (s > score) { score = s; best = m; } }
  return best.from + best.to + (best.promotion || '');
}
export { RANKS, rankFor };
