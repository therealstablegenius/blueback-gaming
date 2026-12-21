/**
 * OZARK DEEP · dive physiology — a game version of real technical-diving rules.
 *  Pressure: fresh water (the lake), 1 bar per 10.2 m (34 ft).
 *  Gas:      travel air above 40 m, bottom trimix 10/50 below it, EAN50 deco gas from 21 m up on the way home.
 *            Consumption scales with depth (a breath at 390 ft is ~13× a breath at the surface).
 *  Deco:     Bühlmann ZHL-16C nitrogen + helium loading (16 tissue compartments, gradient factor 85%). Go above the
 *            ceiling and you get bent. Ascend faster than 10 m (33 ft) a minute and the computer screams.
 *  Clock:    dive time runs at TIME_X × real time (STOP_X × while you hang on a deco stop) so a 390 ft dive
 *            with its decompression fits in a game session. Deco gas comes from bottles hung on the line.
 * Simplified for play — never use it to plan a real dive.
 */
export const FT = 3.28084;
export const TIME_X = 10;
export const SURFACE = 1.013, BAR_PER_M = 0.0981, WATER_VAPOUR = 0.0627;
export const MAX_ASCENT = 10, WARN_ASCENT = 12;
export const GASES = Object.freeze({
  travel: { name: 'AIR (travel)', o2: 0.21, he: 0, inert: 0.79 },
  bottom: { name: 'TRIMIX 10/50', o2: 0.10, he: 0.50, inert: 0.90 },
  deco: { name: 'EAN50 (deco)', o2: 0.50, he: 0, inert: 0.50 },
});
const HT = [5.0, 8.0, 12.5, 18.5, 27.0, 38.3, 54.3, 77.0, 109, 146, 187, 239, 305, 390, 498, 635];
const A = [1.1696, 1.0, 0.8618, 0.7562, 0.62, 0.5043, 0.441, 0.4, 0.375, 0.35, 0.3295, 0.3065, 0.2835, 0.261, 0.248, 0.2327];
const B = [0.5578, 0.6514, 0.7222, 0.7825, 0.8126, 0.8434, 0.8693, 0.891, 0.9092, 0.9222, 0.9319, 0.9403, 0.9477, 0.9544, 0.9602, 0.9653];
const HT_HE = [1.88, 3.02, 4.72, 6.99, 10.21, 14.48, 20.53, 29.11, 41.2, 55.19, 70.69, 90.34, 115.29, 147.42, 188.24, 240.03];
const A_HE = [1.6189, 1.383, 1.1919, 1.0458, 0.922, 0.8205, 0.7305, 0.6502, 0.595, 0.5545, 0.5333, 0.5189, 0.5181, 0.5176, 0.5172, 0.5119];
const B_HE = [0.477, 0.5747, 0.6527, 0.7223, 0.7582, 0.7957, 0.8279, 0.8553, 0.8757, 0.8903, 0.8997, 0.9073, 0.9122, 0.9171, 0.9217, 0.9267];
/** Load nitrogen and helium for dm minutes at depth m on gas g (in place). */
function load(n2, he, m, dm, g) {
  const pw = pAmb(m) - WATER_VAPOUR, pn = pw * (g.inert - g.he), ph = pw * g.he;
  for (let i = 0; i < 16; i++) { n2[i] += (pn - n2[i]) * (1 - Math.pow(2, -dm / HT[i])); he[i] += (ph - he[i]) * (1 - Math.pow(2, -dm / HT_HE[i])); }
}
function ceilingOf(n2, he, gf) {
  let tol = 0;
  for (let i = 0; i < 16; i++) { const p = n2[i] + he[i], a = (A[i] * n2[i] + A_HE[i] * he[i]) / p, b = (B[i] * n2[i] + B_HE[i] * he[i]) / p; tol = Math.max(tol, (p - a * gf) / (gf / b - gf + 1)); }
  return depthOfP(tol);
}
/** Dive minutes per real second while you hold a deco stop (the computer fast-forwards the hang). */
export const STOP_X = 60;

export const pAmb = (m) => SURFACE + Math.max(0, m) * BAR_PER_M;
export const depthOfP = (p) => Math.max(0, (p - SURFACE) / BAR_PER_M);

/** Which gas the diver breathes at depth m (ascending = after the deepest point). */
export function gasFor(m, ascending) {
  if (m > 40) return 'bottom';
  if (ascending && m <= 21 && m > 0.5) return 'deco';
  return 'travel';
}

export class Diver {
  constructor() {
    this.n2 = HT.map(() => (SURFACE - WATER_VAPOUR) * 0.79); this.he = HT.map(() => 0);
    this.gasL = 5568 + 2 * 2200; this.gasMax = this.gasL; // twin 12 L @ 232 bar + two 11 L stages @ 200 bar
    this.depth = 0; this.maxDepth = 0; this.diveMin = 0; this.ascending = false; this.gas = 'travel';
    this.bent = 0; this.fastT = 0; this.violation = 0;
  }
  /** dtReal seconds of play; returns dive minutes advanced. exertion 1 = calm, 1.6 = sprinting / scared. */
  step(dtReal, depth, rateMpm, exertion = 1, holding = false) {
    const dm = dtReal * (holding ? STOP_X : TIME_X) / 60; this.diveMin += dm;
    this.depth = Math.max(0, depth); if (this.depth > this.maxDepth) this.maxDepth = this.depth;
    if (this.maxDepth > 45 && this.depth < this.maxDepth - 20) this.ascending = true;
    this.gas = gasFor(this.depth, this.ascending);
    const pa = pAmb(this.depth); load(this.n2, this.he, this.depth, dm, GASES[this.gas]);
    // gas: 20 L/min at the surface, more when working hard. Deco gas comes from the bottles hung on the line.
    if (this.gas !== 'deco') this.gasL = Math.max(0, this.gasL - 20 * exertion * (pa / SURFACE) * dm);
    // ascent rate and the ceiling
    this.fastT = rateMpm > WARN_ASCENT ? this.fastT + dtReal : Math.max(0, this.fastT - dtReal);
    const ceil = this.ceiling();
    if (this.depth < ceil - 1) this.violation += dtReal; else this.violation = Math.max(0, this.violation - dtReal * 0.5);
    if (this.violation > 4 || this.fastT > 12) this.bent = 1;
    return dm;
  }
  /** Ceiling in metres (0 = you could go straight up). */
  ceiling(gf = 0.85, n2 = this.n2, he = this.he) { return ceilingOf(n2, he, gf); }
  /** The stop you must hold: ceiling rounded up to 3 m (10 ft) steps; 0 if none. */
  stop() { const c = this.ceiling(); return c <= 0.01 ? 0 : Math.ceil(c / 3) * 3; }
  /** No-decompression time left at this depth, in dive minutes (99 = plenty), 0 = in deco. */
  ndl() {
    if (this.stop() > 0) return 0;
    const n2 = this.n2.slice(), he = this.he.slice(), g = GASES[gasFor(this.depth, this.ascending)];
    for (let m = 1; m <= 99; m++) { load(n2, he, this.depth, 1, g); if (ceilingOf(n2, he, 0.85) > 0.01) return m - 1; }
    return 99;
  }
  /** Time to surface in dive minutes: ascend 9 m/min, hold each 3 m stop until it clears (deco gas from 21 m). */
  tts() {
    const n2 = this.n2.slice(), he = this.he.slice(); let d = this.depth, min = 0;
    for (let guard = 0; guard < 900 && d > 0; guard++) {
      const stop = Math.ceil(ceilingOf(n2, he, 0.85) / 3) * 3;
      if (d > stop) { const nd = Math.max(stop, d - 9); load(n2, he, (d + nd) / 2, (d - nd) / 9, GASES[gasFor((d + nd) / 2, true)]); min += (d - nd) / 9; d = nd; }
      else { load(n2, he, d, 1, GASES[gasFor(d, true)]); min += 1; }
    }
    return Math.round(min);
  }
  /** Narcosis 0..1 (equivalent narcotic depth of the gas you're breathing). */
  narcosis() { const g = GASES[this.gas], end = (this.depth + 10) * ((g.inert - g.he) / 0.79) - 10; return Math.max(0, Math.min(1, (end - 30) / 40)); }
  ppO2() { return pAmb(this.depth) * GASES[this.gas].o2; }
  get bar() { return Math.round(232 * this.gasL / this.gasMax); }
}
