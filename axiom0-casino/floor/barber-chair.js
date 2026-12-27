// THE CHAIR — the barber workstation as a real working sim.
// Grade 1 on the Aerospace-Grade Spec, replacing the deck workflow in
// simkit-barber.js: no questions anywhere. Hair is a field — five zones,
// ten sections a zone, every section with a length. Tools are worked by
// hand: a stroke has a tool, a path across the sections, a direction, a
// speed and a pressure, and what comes off is what the stroke does —
// guards set the floor a clipper can reach, speed decides what gets
// missed, pressure decides what gets nicked. The grade is computed from
// the RESULT on the head: zone lengths against the style the client
// asked for, evenness inside a zone, the fade gradient between zones,
// edge sharpness, nicks, and the clock. The shop around it — queue,
// consultation read, reputation, play-money economics — is the lab's own
// ShopDay (simkit-barber.js); toServiceState() hands it a finished chair
// in exactly the shape it already grades.
import { CUTS, ZONES, TEXTURES } from './simkit-barber.js';

export const CHAIR_DISCLAIMER = 'Fictional barbering simulator. Lengths, tools and grades are game abstractions; no real barbering instruction is given or implied.';
export const SECTIONS = 10;
export const STYLES = Object.freeze({
  ...CUTS,
  skin_fade: [0, 1, 3, 10, 0],
  wave_crop: [4, 4, 6, 8, 1],
});
export const GUARDS = Object.freeze([0, 1.5, 3, 6, 10, 13]); // mm a clipper guard leaves
export const TOOLS = Object.freeze(['clippers', 'shears', 'trimmer', 'razor', 'comb']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cellHash = (z, s, n) => { let h = (z * 131 + s * 17 + n * 7919) >>> 0; h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

export class ChairSim {
  constructor({ texture = 'coily', style = 'mid_fade', startLen = 26, timeBudgetSec = 600 } = {}) {
    if (!STYLES[style]) throw Error('Unknown style: ' + style);
    this.texture = TEXTURES[texture] ? texture : 'coily';
    this.shrink = TEXTURES[this.texture].shrinkage;
    this.style = style;
    this.target = STYLES[style];
    this.field = Array.from({ length: 5 }, () => Array.from({ length: SECTIONS }, () => startLen));
    this.combed = [false, false, false, false, false];
    this.edges = { hairline: 0, templeL: 0, templeR: 0, nape: 0 }; // sharpness 0..1
    this.nicks = 0; this.strokes = 0; this.missed = 0; this.timeSec = 0; this.timeBudgetSec = timeBudgetSec;
    this.irritation = 0;
  }
  /** One stroke of work. { tool, zone, from, to, dir, speed (0..2), pressure (0..1), guard (mm, clippers), target (mm, shears) } */
  stroke({ tool, zone, from = 0, to = SECTIONS - 1, dir = 'up', speed = 1, pressure = 0.5, guard = 3, target = 6 } = {}) {
    if (!TOOLS.includes(tool)) return { ok: false, note: 'No such tool on the station.' };
    if (!Number.isInteger(zone) || zone < 0 || zone > 4) return { ok: false, note: 'No such zone.' };
    from = clamp(Math.round(from), 0, SECTIONS - 1); to = clamp(Math.round(to), 0, SECTIONS - 1);
    if (from > to) [from, to] = [to, from];
    this.strokes++;
    this.timeSec += tool === 'comb' ? 4 : 3 + Math.abs(to - from);
    const cells = this.field[zone];
    if (tool === 'comb') { this.combed[zone] = true; return { ok: true, note: 'Combed out — the next pass runs even.' }; }
    if (tool === 'trimmer' || tool === 'razor') {
      // edge work: sharpens the boundary the stroke runs along; rushed or
      // heavy-handed edges nick
      const key = zone === 0 ? 'templeL' : zone === 1 ? 'templeR' : zone === 3 ? 'hairline' : 'nape';
      const gain = (speed <= 1.1 ? 0.45 : 0.2) * (tool === 'razor' ? 0.8 : 1);
      this.edges[key] = clamp(this.edges[key] + gain, 0, 1);
      if (pressure > 0.82) { this.nicks++; this.irritation += 0.3; return { ok: true, note: 'Edge sharpened — and a nick. Pressure tells.', nick: true }; }
      if (tool === 'razor') this.irritation += 0.08;
      // a trimmer also cleans the sections it runs to the skin line of the zone target's floor
      for (let s = from; s <= to; s++) if (cells[s] > this.target[zone] && this.target[zone] <= 1) cells[s] = Math.max(this.target[zone], cells[s] - 4);
      return { ok: true, note: 'Edge sharpened.' };
    }
    // clippers and shears remove length along the path
    const floorMm = tool === 'clippers' ? guard : Math.max(0, target);
    const variance = this.combed[zone] ? 0.25 : 0.8; // an uncombed zone cuts ragged
    for (let s = from; s <= to; s++) {
      const missP = Math.max(0, (speed - 1.25)) * 0.55;
      if (cellHash(zone, s, this.strokes) < missP) { this.missed++; continue; } // flew past it — the hair is still there
      const wobble = (cellHash(s, zone, this.strokes * 3) - 0.5) * variance;
      const cutTo = clamp(floorMm + wobble, 0, 40);
      if (cells[s] > cutTo) cells[s] = +cutTo.toFixed(2);
      if (tool === 'clippers' && guard === 0 && pressure > 0.85 && cellHash(zone, s, this.strokes * 7) < 0.3) { this.nicks++; }
    }
    if (dir === 'down' && tool === 'clippers') this.missed += 0; // against the grain is a choice, not an error — the field shows it
    return { ok: true, note: `${tool} pass over ${ZONES[zone]}.` };
  }
  zoneResult(z) {
    const cells = this.field[z];
    const mean = cells.reduce((a, b) => a + b, 0) / cells.length;
    const sd = Math.sqrt(cells.reduce((a, b) => a + (b - mean) ** 2, 0) / cells.length);
    return { zone: ZONES[z], mean: +mean.toFixed(2), sd: +sd.toFixed(2), target: this.target[z], err: +Math.abs(mean - this.target[z]).toFixed(2) };
  }
  /** Grade from the RESULT on the head. 0..100. */
  grade() {
    const zones = [0, 1, 2, 3, 4].map(z => this.zoneResult(z));
    const lenScore = zones.reduce((a, z) => a + Math.max(0, 14 - z.err * 3.2), 0);           // 70 max
    const evenScore = zones.reduce((a, z) => a + Math.max(0, 2 - z.sd * 0.8), 0);              // 10 max
    let gradErr = 0; for (let z = 0; z < 4; z++) { // fade gradient: the step between zones should be met halfway across the boundary sections
      const a = this.field[z][SECTIONS - 1], b = this.field[z + 1][0];
      gradErr += Math.abs((a + b) / 2 - (this.target[z] + this.target[z + 1]) / 2);
    }
    const gradScore = Math.max(0, 8 - gradErr * 0.55);                                          // 8 max
    const edgeScore = (this.edges.hairline + this.edges.templeL + this.edges.templeR + this.edges.nape) / 4 * 12; // 12 max
    const nickPenalty = this.nicks * 6 + this.irritation * 4;
    const timePenalty = Math.max(0, (this.timeSec - this.timeBudgetSec) / 60) * 2;
    const grade = Math.max(0, Math.min(100, Math.round(lenScore + evenScore + gradScore + edgeScore - nickPenalty - timePenalty)));
    return {
      grade, zones, edge: +((this.edges.hairline + this.edges.templeL + this.edges.templeR + this.edges.nape) / 4).toFixed(2),
      nicks: this.nicks, strokes: this.strokes, missed: this.missed, timeSec: this.timeSec,
      band: grade >= 85 ? 'chair-master' : grade >= 70 ? 'steady-chair' : grade >= 50 ? 'building' : 'butchered',
    };
  }
  /** The finished chair in the shape ShopDay.serve already grades:
   *  hair per zone snapped to the nearest service height, finished when
   *  every zone sits within tolerance of the style, failures = nicks. */
  toServiceState() {
    const heights = [0, 1, 3, 6, 13];
    const hair = [0, 1, 2, 3, 4].map(z => {
      const mean = this.zoneResult(z).mean;
      return heights.reduce((best, h) => Math.abs(h - mean) < Math.abs(best - mean) ? h : best, heights[0]);
    });
    const finished = [0, 1, 2, 3, 4].every(z => Math.abs(this.zoneResult(z).mean - this.target[z]) <= 1.6);
    return { hair, finished, failures: this.nicks, grade: this.grade().grade };
  }
  state() { return { style: this.style, texture: this.texture, field: this.field.map(r => [...r]), edges: { ...this.edges }, grade: this.grade() }; }
  reportCard() {
    const g = this.grade();
    const decisions = [
      { label: 'lengths on target', ok: g.zones.every(z => z.err <= 1.6), note: g.zones.map(z => `${z.zone} ${z.mean}mm vs ${z.target}`).join(' · ') },
      { label: 'evenness', ok: g.zones.every(z => z.sd <= 1.6), note: 'Worst spread ' + Math.max(...g.zones.map(z => z.sd)) + ' mm inside a zone.' },
      { label: 'edges lined up', ok: g.edge >= 0.6, note: `Edge sharpness ${(g.edge * 100).toFixed(0)}%.` },
      { label: 'skin intact', ok: this.nicks === 0, note: this.nicks ? `${this.nicks} nick(s) — pressure and bare blades.` : 'No nicks.' },
      { label: 'inside the clock', ok: this.timeSec <= this.timeBudgetSec, note: `${this.timeSec}s of chair time against a ${this.timeBudgetSec}s patience.` },
    ];
    return { decisions, grade: g };
  }
}
/** A full service performed as strokes — the reference barber. Used by the
 *  harness and by any host that wants the chair worked well: comb, clipper
 *  passes at the guard the zone wants, shear work where the style is long,
 *  then the edges. */
export function referenceCut(sim) {
  const log = [];
  for (let z = 0; z < 5; z++) {
    log.push(sim.stroke({ tool: 'comb', zone: z }));
    const t = sim.target[z];
    if (t >= 13) { for (let k = 0; k < 3; k++) log.push(sim.stroke({ tool: 'shears', zone: z, target: t, speed: 0.9, pressure: 0.5 })); }
    else {
      const guard = GUARDS.reduce((b, g) => Math.abs(g - t) < Math.abs(b - t) ? g : b, GUARDS[0]);
      for (let k = 0; k < 3; k++) log.push(sim.stroke({ tool: 'clippers', zone: z, guard, speed: 0.9, pressure: 0.5 }));
      if (Math.abs(guard - t) > 0.4) log.push(sim.stroke({ tool: 'shears', zone: z, target: t, speed: 0.85, pressure: 0.5 }));
    }
  }
  for (const z of [0, 1, 3, 4]) { log.push(sim.stroke({ tool: 'trimmer', zone: z, speed: 0.8, pressure: 0.5 })); log.push(sim.stroke({ tool: 'trimmer', zone: z, speed: 0.8, pressure: 0.5 })); }
  return log;
}
