/**
 * Wicked Cricket's rules, on top of HEAVELL's sword and Show Me the Dark's nights. New here: the swarm (he calls, they come), the shadow
 * that walks after him, rooms with no marker where the crickets get louder as you get close, and one thorn of the crown for every series.
 * No drawing and no DOM, so a test can play every episode to the end (test-wicked.mjs).
 */
import { Night } from './stl-core.js';
import { Saga } from './heavell-core.js';
import { DEED, newSim } from './wicked-hell.js';
import { SatanLedger, computeBrownoutProfile } from './satan-ledger.js';
import { Visitors } from './wicked-dread.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const SWARM = Object.freeze({ cost: 40, reach: 11 });
export const KNITS = ['Mother Odessa', 'They sew themselves back up, baby. Turn his hand first, then cut. Or light the blade.'], LITS = ['Shadow', 'That\u2019s your blood on the blade. That goes in the book.'], AGAIN = 'Not yet. Get up.';
export class Rite extends Night {
  constructor(stage, game) { super(stage, game); this.pull = 0; this.sang = 0; this.visit = new Visitors(this); }
  /** Nothing to look at until the room is quiet. */
  open(q) { return super.open(q) && (!this.stage.waves || this.cleared()); }
  goal() { const m = this.spots.find((q) => q.must && this.open(q)); if (m && this.stage.deaf) return { text: 'Follow the crickets', at: far(m, this.p) < 6 ? m : null }; if (this.stage.nave && this.king) return { text: this.king.hp <= 0 ? 'It\u2019s finished' : this.king.state === 'FALLEN' ? 'He\u2019s down. Cut him' : 'Turn his light back at him', at: null }; if (this.stage.nave) return { text: this.stage.goalText || 'Put out the Ushers', at: null }; return super.goal(); }
  /** What the crickets are doing: nearer is louder, and he has to walk it. */
  chirp(dt) { if (this.visit.quiet) return; const m = this.spots.find((q) => q.must && this.open(q)) || this.secrets.filter((q) => !q.got).sort((a, b) => far(a, this.p) - far(b, this.p))[0]; const r = m ? far(m, this.p) : 60; this.near4 = Math.max(0, 1 - r / 46); if ((this.pull -= dt) <= 0) { this.pull = this.stage.deaf ? 0.18 + Math.min(1.5, r * 0.034) : 1.5 + Math.min(3, r * 0.05); this.game.emit('chirp', { near: this.near4, deaf: !!this.stage.deaf }); } }
  /** He calls, and they come. Everything close to him forgets what it was doing. */
  swarm() {
    const g = this.game, p = this.p; if (this.sang > 0) return; if (g.blood < SWARM.cost) { this.sang = 0.4; g.emit('dry', {}); return; } g.blood -= SWARM.cost; this.sang = 1.6; g.swarms = (g.swarms || 0) + 1; const by = (o, r = SWARM.reach) => far(o, p) < r && Math.abs(o.y - p.y) < 6;
    for (const f of this.foes) if (f.hp > 0 && by(f)) { this.damage(f, 22); f.stagger = 1.6; } for (const w of this.wardens) if (w.state !== 'DEAD' && w.state !== 'KNIT' && by(w)) { w.awake = true; w.state = 'STAGGERED'; w.t = 0; } for (const d of this.dolls) if (by(d)) { d.broken = 7; g.emit('shatter', d); } for (const c of this.copies) c.broken = 5;
    for (const e of this.eyes) if (by(e, 16)) { e.mad = 0; e.look = { x: -Math.sign(p.x || 1) * 8, z: e.home.z - 9, t: 4 }; } if (this.eyes.length) this.seen = 0; const k = this.king; if (k?.hp > 0 && k.state !== 'FALLEN' && far(k, p) < 16) { k.hp -= 20; this.topple(2); this.law(); } this.shots = this.shots.filter((q) => !by(q)); g.emit('swarm', { x: p.x, y: p.y, z: p.z });
  }
  wound(w, n, sever) { const up = w.state !== 'DEAD'; const said = this.game.knit; this.game.knit = true; super.wound(w, n, sever); if (!said) { if (w.state === 'KNIT') this.game.emit('lines', { lines: [KNITS] }); else this.game.knit = false; } /* every Usher put out is a rift shut: the grid gets some of itself back, and ARC_LOCK lets go */ if (up && w.state === 'DEAD') { const was = this.game.sim.arcLocked; this.game.sim.shatterRift(); this.game.emit('rift', { freed: was && !this.game.sim.arcLocked }); } }
  step(dt, i) { const was = this.game.play, g0 = this.p.guard; super.step(dt, { ...i, gun: false }); /* down there the grid sags, and the time you get to turn a blow sags with it */ if (this.stage.circle && this.p.guard > g0 + 0.2) this.p.guard = computeBrownoutProfile(this.game.sim.world.gridVoltageSag).inputWindowMs / 1000 + 0.06; if (this.over || this.game.asking || this.stop > 0 || this.game.play !== was) return; this.sang -= dt; if (i.gun) this.swarm(); this.visit.step(dt, i.yaw ?? this.p.yaw); this.chirp(dt); const p = this.p; if (this.stage.drop && p.y < this.safe.y - this.stage.drop) this.fall(); }
  /** The one at the end of a series. When he's finished, so is the room. */
  throne(dt) { const k = this.king; if (k && k.hp <= 0) { k.t += dt; k.y += (0 - k.y) * Math.min(1, dt * 5); if (k.t > 3.4 && !this.over) { this.over = true; this.game.next(); } return; } super.throne(dt); if (!k && this.king) { this.king.hp = this.king.max = (this.stage.might || 700) * (1 + (this.game.loop || 0) * 0.2); if (this.stage.sovereign) this.speak(); } if (this.stage.sovereign && this.king?.hp > 0 && (this.quiet7 = (this.quiet7 ?? 17) - dt) <= 0) { this.game.sim._evaluateSatanState(); this.speak(); } }
  /** The Sovereign says whatever his state says. */
  speak() { this.game.emit('lines', { lines: [['Sovereign', this.game.sim.satan.lastLine]] }); this.quiet7 = 19; }
  law() {
    const k = this.king, g = this.game, W = this.stage.words; if (k.hp <= 0) { k.hp = 0; k.t = 0; this.shots = []; for (const w of this.wardens) if (w.state !== 'DEAD') { w.state = 'DEAD'; w.dead = 0; g.emit('down', w); } g.emit('throne', k); g.emit('lines', { lines: W.fall }); return; }
    if (k.phase === 1 && k.hp < k.max * 0.66) { k.phase = 2; this.rise(1); if (this.stage.sovereign) g.ask(this.stage.deal, (o) => { g.ledger.add(o.ledger[0], o.ledger[1], g.level.id); if (o.owe) { g.hp = 100; g.blood = 100; g.owed++; } g.emit('lines', { lines: o.lines }); this.speak(); }); else g.emit('lines', { lines: W.half }); } else if (k.phase === 2 && k.hp < k.max * 0.33) { k.phase = 3; this.rise(1 + Math.min(2, g.owed || 0), true); if (this.stage.sovereign) { g.sim.recordPlayerAction('defy'); this.speak(); } else g.emit('lines', { lines: W.last }); }
  }
  /** Even at the end, a cold blade still goes in. */
  smite(n, lit) { super.smite(this.king.phase === 3 && !lit ? n * 2 : n, lit); }
}
/** One episode. The same book as HEAVELL's, kept by his shadow. */
export class Sermon extends Saga {
  /** Every time round, there's more of them and they hit harder. */
  get hard() { return this.loop > 0; } get loop() { return this.level?.loop || 0; }
  get grudge() { return (this.book7 ||= new SatanLedger()); }
  get sim() { return (this.grid ||= newSim(undefined, this.grudge)); }
  /** Howard's wiring: every sermon he picks goes to the grid. */
  answer(k) { const o = this.asking?.options[k], d = o?.ledger && DEED[o.ledger[0]]; if (d) { const c = this.play.stage.circle, R = this.sim.recordPlayerAction(d, { episodeId: this.level.hell ? `C${c}` : String(this.level.id) }); this.caught = R.isContradiction; if (this.level.hell && (R.blocked || R.isContradiction)) this.emit('lines', { lines: [['Sovereign', this.sim.satan.lastLine]] }); if (c) this.sim.sealCircleVerdict(c, d === 'defy' ? 'ASCEND' : 'CORRUPT'); this.emit('deed', { kind: o.ledger[0], sim: this.sim }); } super.answer(k); }
  ignite() { if (!this.blade) return; if (this.lit || this.blood < 25) { super.ignite(); return; } this.lit = true; const line = 'Lit the blade with his own blood.'; if (!this.ledger.lines.some((l) => l.ch === this.level.id && l.text === line)) { this.ledger.add('seen', line, this.level.id); if (!this.told) this.emit('lines', { lines: [LITS] }); this.told = true; } this.emit('ignite', {}); }
  hurt(n, why) { this.hp -= n; this.quiet = 0; this.emit('hurt', { n, why }); if (this.hp <= 0) this.retry(AGAIN); }
}
