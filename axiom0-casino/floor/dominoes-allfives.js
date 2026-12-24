'use strict';
/**
 * ALL FIVES DOMINOES — double-six, four-way spinner, scoring in fives. Pure logic: no DOM, no network, no money.
 * Play credits score only. Exported for tests and used by dominoes.js.
 *
 * Rules built here:
 *  - Every play scores the sum of the open ends when that sum is a multiple of five. A double at an end counts both halves.
 *    A lone opening tile counts all its pips.
 *  - The first double played is the spinner. Its up/down arms open once both sides of it are played.
 *  - Going out scores the other hand's pips rounded to the nearest five; a locked board scores the pip difference to the
 *    lower hand. First to the target takes the match.
 *  - Long arms fold 90 degrees so the layout stays on the table (layout only, no rule change).
 * The house AI sees only its own hand, the board and the passes the player has made. It never reads the player's hand.
 * Its look-ahead is a sampled guess at the player's tiles, not a search of the whole game, and it is labeled that way.
 */
(function (root) {
  const ARMS = ['LEFT', 'RIGHT', 'UP', 'DOWN'];
  const FOLD_X = 9, FOLD_Y = 5;
  const round5 = (n) => Math.round(n / 5) * 5;
  const pips = (hand) => hand.reduce((s, t) => s + t.a + t.b, 0);

  function buildSet() {
    const set = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) set.push({ id: a + '-' + b, a, b, dbl: a === b });
    return set;
  }
  function shuffle(list, rng) {
    const t = list.slice();
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  }
  /** Sum of the open ends for a set of arms. n = tiles on the table. */
  function openSum(arms, n, lone) {
    if (n === 0) return 0;
    if (lone) return lone.a + lone.b;
    let s = 0;
    for (const k of ARMS) { const e = arms[k]; if (!e || !e.live) continue; if ((k === 'UP' || k === 'DOWN') && e.count === 0) continue; s += e.dbl ? e.pip * 2 : e.pip; }
    return s;
  }
  const scoreOf = (sum) => (sum > 0 && sum % 5 === 0 ? sum : 0);

  class AllFives {
    constructor(opts = {}) {
      this.rng = opts.rng || Math.random; this.target = opts.target || 100;
      this.scores = { player: 0, ai: 0 }; this.round = 0; this.matchOver = false; this.matchWinner = null;
      this.newRound();
    }
    newRound(starterHint) {
      const deck = shuffle(buildSet(), this.rng);
      this.hands = { player: deck.slice(0, 7), ai: deck.slice(7, 14) }; this.boneyard = deck.slice(14);
      this.tiles = []; this.spinner = null; this.lone = null; this.roundOver = false; this.roundWinner = null; this.roundNote = '';
      this.voids = { player: new Set(), ai: new Set() }; this.arms = { LEFT: null, RIGHT: null, UP: null, DOWN: null };
      this.round++;
      // highest double leads; with no double, the heaviest tile
      let best = -1, who = 'player';
      for (const w of ['player', 'ai']) for (const t of this.hands[w]) { const k = t.dbl ? 100 + t.a : t.a + t.b; if (k > best) { best = k; who = w; } }
      this.turn = starterHint || who; return this;
    }
    activeArms() {
      if (!this.tiles.length) return [];
      const out = ['LEFT', 'RIGHT'];
      if (this.spinner && this.spinnerOpen()) out.push('UP', 'DOWN');
      return out;
    }
    spinnerOpen() {
      const sp = this.spinner; if (!sp) return false;
      if (sp.center) return this.arms.LEFT.count >= 1 && this.arms.RIGHT.count >= 1;
      return this.arms[sp.arm].count > sp.armCount;
    }
    /** Legal plays for a hand. Opening: any tile on 'CENTER'. */
    legalMoves(who) {
      const hand = this.hands[who], out = [];
      if (this.roundOver) return out;
      if (!this.tiles.length) { for (const t of hand) out.push({ tile: t, arm: 'CENTER', flip: false, points: scoreOf(t.a + t.b) }); return out; }
      for (const t of hand) for (const k of this.activeArms()) {
        const e = this.arms[k];
        if (t.a === e.pip) out.push({ tile: t, arm: k, flip: false, points: this._preview(t, k, false) });
        else if (t.b === e.pip) out.push({ tile: t, arm: k, flip: true, points: this._preview(t, k, true) });
      }
      return out;
    }
    _clone() { const c = {}; for (const k of ARMS) c[k] = this.arms[k] && { ...this.arms[k] }; return c; }
    _preview(tile, arm, flip) {
      const a = this._clone(), e = a[arm], exposed = flip ? tile.a : tile.b;
      e.pip = exposed; e.dbl = tile.dbl; e.count++;
      let sp = this.spinner;
      if (!sp && tile.dbl) sp = { center: false, arm, armCount: e.count };
      let live = { ...a };
      if (sp && !this.spinner && !sp.center) { // a new arm spinner: its up/down arms stay closed until the next tile
        live.UP = live.DOWN = { ...e, live: false, count: 0 };
      }
      return scoreOf(openSum(live, this.tiles.length + 1, null));
    }
    play(who, tileId, arm) {
      if (this.roundOver || this.turn !== who) return null;
      const m = this.legalMoves(who).find((x) => x.tile.id === tileId && x.arm === arm); if (!m) return null;
      const hand = this.hands[who]; hand.splice(hand.indexOf(m.tile), 1);
      if (arm === 'CENTER') this._center(m.tile); else this._branch(m.tile, arm, m.flip);
      const pts = scoreOf(this._sum()); this.scores[who] += pts; this.lastPoints = pts; this.lastMover = who;
      if (!hand.length) this._out(who);
      else if (this.scores[who] >= this.target) this._matchWin(who);
      else this.turn = who === 'player' ? 'ai' : 'player';
      return { points: pts, tile: m.tile, arm };
    }
    _sum() { return openSum(this.arms, this.tiles.length, this.tiles.length === 1 ? this.tiles[0] : null); }
    _arm(pip, dbl, x, y, dx, dy, live, foldDx, foldDy) { return { pip, dbl, x, y, dx, dy, live, count: 0, turned: false, foldDx, foldDy }; }
    _center(t) {
      const h = t.dbl ? 0.5 : 1, v = t.dbl ? 1 : 0.5;
      this.tiles.push({ id: t.id, a: t.a, b: t.b, dbl: t.dbl, cx: 0, cy: 0, rot: t.dbl ? 90 : 0, arm: 'CENTER' });
      this.arms.LEFT = this._arm(t.a, t.dbl, -h, 0, -1, 0, true, 0, -1); this.arms.RIGHT = this._arm(t.b, t.dbl, h, 0, 1, 0, true, 0, 1);
      this.arms.UP = this._arm(t.a, t.dbl, 0, -v - (t.dbl ? 0 : 0), 0, -1, !!t.dbl, 1, 0); this.arms.DOWN = this._arm(t.b, t.dbl, 0, v, 0, 1, !!t.dbl, -1, 0);
      if (!t.dbl) { this.arms.UP.live = this.arms.DOWN.live = false; } else { this.arms.UP.pip = this.arms.DOWN.pip = t.a; this.spinner = { center: true, pip: t.a }; this.arms.UP.y = -1; this.arms.DOWN.y = 1; }
    }
    _branch(t, arm, flip) {
      const e = this.arms[arm], exposed = flip ? t.a : t.b, joined = flip ? t.b : t.a;
      const lastAcross = e.lastDbl ? 2 : 1;
      const lim = (arm === 'LEFT' || arm === 'RIGHT') ? Math.abs(e.x) > FOLD_X : Math.abs(e.y) > FOLD_Y;
      if (lim && !e.turned) { // fold 90 degrees, clear of the last tile
        e.cx0 = e.x; e.turned = true; const od = { x: e.dx, y: e.dy };
        e.dx = e.foldDx; e.dy = e.foldDy; e.x += e.dx * (lastAcross / 2) + od.x * 0.5; e.y += e.dy * (lastAcross / 2) + od.y * 0.5;
      }
      const len = t.dbl ? 1 : 2, horiz = e.dx !== 0;
      const cx = e.x + e.dx * len / 2, cy = e.y + e.dy * len / 2;
      const rot = t.dbl ? (horiz ? 90 : 0) : (horiz ? 0 : 90);
      // a = first half (left / top). The joined half is the near side.
      const near = e.dx > 0 || e.dy > 0; const a = t.dbl ? t.a : (near ? joined : exposed), b = t.dbl ? t.b : (near ? exposed : joined);
      this.tiles.push({ id: t.id, a, b, dbl: t.dbl, cx, cy, rot, arm });
      e.x += e.dx * len; e.y += e.dy * len; e.pip = exposed; e.dbl = t.dbl; e.lastDbl = t.dbl; e.count++;
      if (t.dbl && !this.spinner) { // first double played: the spinner
        this.spinner = { center: false, arm, armCount: e.count, pip: t.a };
        const horizArm = horiz, px = cx, py = cy;
        const up = this._arm(t.a, true, horizArm ? px : px - 1, horizArm ? py - 1 : py, horizArm ? 0 : -1, horizArm ? -1 : 0, true, horizArm ? 1 : 0, horizArm ? 0 : -1);
        const dn = this._arm(t.a, true, horizArm ? px : px + 1, horizArm ? py + 1 : py, horizArm ? 0 : 1, horizArm ? 1 : 0, true, horizArm ? -1 : 0, horizArm ? 0 : 1);
        this.arms.UP = up; this.arms.DOWN = dn;
      }
    }
    /** Draw from the boneyard until something plays. The pips the player could not match are remembered for the AI. */
    drawOrPass(who) {
      if (this.roundOver || this.turn !== who) return null;
      if (this.tiles.length) for (const k of this.activeArms()) this.voids[who].add(this.arms[k].pip);
      let drew = 0;
      while (this.boneyard.length && !this.legalMoves(who).length) { this.hands[who].push(this.boneyard.pop()); drew++; }
      if (this.legalMoves(who).length) return { drew, passed: false };
      this.turn = who === 'player' ? 'ai' : 'player';
      if (!this.legalMoves('player').length && !this.legalMoves('ai').length && !this.boneyard.length) this._locked();
      return { drew, passed: true };
    }
    /** One draw only (for a tap-to-draw button). Returns true if a tile came out. */
    drawOne(who) {
      if (this.roundOver || this.turn !== who || !this.boneyard.length) return false;
      if (this.tiles.length) for (const k of this.activeArms()) this.voids[who].add(this.arms[k].pip);
      this.hands[who].push(this.boneyard.pop()); return true;
    }
    pass(who) {
      if (this.roundOver || this.turn !== who || this.boneyard.length || this.legalMoves(who).length) return false;
      this.turn = who === 'player' ? 'ai' : 'player';
      if (!this.legalMoves('player').length && !this.legalMoves('ai').length) this._locked(); return true;
    }
    _out(who) {
      const other = who === 'player' ? 'ai' : 'player', bonus = round5(pips(this.hands[other]));
      this.scores[who] += bonus; this.roundOver = true; this.roundWinner = who; this.roundNote = 'out +' + bonus;
      if (this.scores[who] >= this.target) this._matchWin(who);
    }
    _locked() {
      const p = pips(this.hands.player), a = pips(this.hands.ai); this.roundOver = true;
      if (p === a) { this.roundNote = 'locked, level'; return; }
      const w = p < a ? 'player' : 'ai', bonus = round5(Math.abs(p - a)); this.scores[w] += bonus; this.roundWinner = w; this.roundNote = 'locked +' + bonus;
      if (this.scores[w] >= this.target) this._matchWin(w);
    }
    _matchWin(who) { this.roundOver = true; this.matchOver = true; this.matchWinner = who; this.roundWinner = this.roundWinner || who; }
    unseen(who) {
      const seen = new Set(this.hands[who].map((t) => t.id)); for (const t of this.tiles) seen.add(t.id);
      return buildSet().filter((t) => !seen.has(t.id));
    }
    /**
     * House AI. Reads only its own hand, the table and the player's passes. For each play it samples guesses at the player's
     * tiles (never the real ones) and weighs the points it scores now against the best the player could score back.
     */
    aiMove(samples = 24) {
      const moves = this.legalMoves('ai'); if (!moves.length) return null;
      const pool = this.unseen('ai'), oppN = this.hands.player.length, voids = this.voids.player;
      const pref = pool.filter((t) => !voids.has(t.a) && !voids.has(t.b)), src = pref.length >= oppN ? pref : pool;
      const guesses = [];
      for (let i = 0; i < samples; i++) guesses.push(shuffle(src, this.rng).slice(0, Math.min(oppN, src.length)));
      let best = null, bestU = -Infinity;
      for (const m of moves) {
        let u = m.points * 12 + (m.tile.a + m.tile.b) * 1.2;
        if (m.arm !== 'CENTER') {
          const exposed = m.flip ? m.tile.a : m.tile.b; if (voids.has(exposed)) u += 14;
          if (m.tile.dbl && !this.spinner) u += 6;
          let back = 0;
          for (const g of guesses) { let top = 0; for (const t of g) for (const k of ['LEFT', 'RIGHT']) { const e = this.arms[k]; if (k === m.arm) { if (t.a === exposed || t.b === exposed) top = Math.max(top, this._previewAfter(m, t, k)); } else if (e && (t.a === e.pip || t.b === e.pip)) top = Math.max(top, this._previewAfter(m, t, k)); } back += top; }
          u -= (back / guesses.length) * 5;
        }
        if (u > bestU) { bestU = u; best = m; }
      }
      return best;
    }
    _previewAfter(m, reply, armName) { // points the player could score by `reply` on `armName` after move m (left/right only; a close guess)
      const arms = this._clone(), mv = arms[m.arm]; if (mv) { mv.pip = m.flip ? m.tile.a : m.tile.b; mv.dbl = m.tile.dbl; mv.count++; }
      const e = arms[armName]; if (!e) return 0; const exp = reply.a === e.pip ? reply.b : reply.a; e.pip = exp; e.dbl = reply.dbl; e.count++;
      return scoreOf(openSum(arms, this.tiles.length + 2, null));
    }
    snapshot() {
      return { turn: this.turn, scores: { ...this.scores }, round: this.round, target: this.target, boneyard: this.boneyard.length, player: this.hands.player.slice(), aiCount: this.hands.ai.length,
        tiles: this.tiles.slice(), arms: this._clone(), active: this.activeArms(), sum: this._sum(), roundOver: this.roundOver, roundWinner: this.roundWinner, roundNote: this.roundNote, matchOver: this.matchOver, matchWinner: this.matchWinner };
    }
  }
  const api = { AllFives, buildSet, openSum, scoreOf, round5, ARMS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.AllFivesDominoes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
