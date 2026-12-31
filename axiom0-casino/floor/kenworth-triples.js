// KENWORTH TRIPLE BOTTOM — the ACC linehaul triples rig as a real working
// sim. Built ON the SimKit yard model (simkit-dynamics yardStart/yardStep:
// the hitch-chain articulation IS the physics — every trailer and dolly
// tracks and swings on its own hitch) and the triples layout in
// simkit-rig.js. Grade 2 on the Aerospace-Grade Spec: per-trailer loads
// that change how the rig pulls and stops, coupling and uncoupling at the
// hitches, the air system as a hard interlock, a walk-around done as
// actions at the rig's stations, backing scored at the bay, and a yard
// route. The fleet tractor is the shared fleet geometry — an original
// Blueback shape, not an OEM scan; "Kenworth" is the house's name for her.
// Fictional loads and rates; a game, not driver training.
import { yardStart, yardStep } from './simkit-dynamics.js';
import { rigLayout, rigFor } from './simkit-rig.js';

export const KENWORTH_DISCLAIMER = 'Fictional linehaul simulator. Loads, air pressures, rates and geometry are game abstractions on the shared fleet model; no real operating, coupling or driving guidance is given or implied.';
export const KW = Object.freeze({
  rigId: 'kenworth-triples', maxLoadKg: 12000, tareKg: 6800,
  lowAirInhibitPsi: 60, lowAirLockPsi: 40,
  jackknifeWarnDeg: 35, // per-hitch warning; the yard model itself stops the rig at 65
  bay: Object.freeze({ x: 0, z: -52, tol: 2.5 }),       // backing bay: tail target
  gate: Object.freeze({ x: 0, z: 55 }),                  // yard gate waypoint
  market: Object.freeze({ x: 55, z: 80 }),               // River Market dock waypoint
  pad: Object.freeze({ x: 0, z: 0, r: 14 }),             // loading pad around the start
});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export class KenworthTriples {
  constructor({ bus } = {}) {
    this.bus = bus || null;
    this.s = yardStart('triples');
    this.layout = rigLayout('triples');
    this.loads = [0, 0, 0];            // kg per trailer, by trailer number-1
    this.coupled = 3;                 // trailers currently on the rig
    this.dropped = [];                // [{ parts:[trailerPart, dollyPart?], at:{x,z,yaw} }] tail-first stack
    this.fuel = 380;                  // litres, fictional
    this.walk = [];                   // stations inspected, in order visited
    this.walkDone = false;
    this.events = [];                 // decisions for the report card
    this.lowAirEvents = 0; this.coupledEvents = 0;
    this.backing = { active: false, maxArt: 0, minDist: Infinity };
    this.route = { gate: false, market: false };
    this.t = 0; this.hash = 2166136261;
    this.stations = rigFor(KW.rigId).stations();
  }
  get speed() { return this.s.speed; }
  get psi() { return this.s.psi; }
  get totalLoadKg() { return this.loads.slice(0, this.coupled).reduce((a, b) => a + b, 0); }
  get massFactor() { return 1 + this.totalLoadKg / 45000; } // stated model: 45 t of load doubles stopping distance
  get tractor() { return this.s.parts[0]; }
  get tail() { return this.s.parts[this.s.parts.length - 1]; }
  atPad() { const t = this.tractor; return Math.hypot(t.x - KW.pad.x, t.z - KW.pad.z) <= KW.pad.r; }
  emit(type, detail) { this.events.push({ type, ...detail }); this.bus?.emit(type, detail); }

  /** Walk-around as actions: visit a rig station. The full walk in order
   *  (cab → fifth wheel → each trailer/dolly → tail) marks the rig ready. */
  inspect(stationId) {
    if (!this.stations.some(s => s.id === stationId)) return { ok: false, note: 'No such station on this rig.' };
    if (this.walk[this.walk.length - 1] !== stationId) this.walk.push(stationId);
    const order = ['cab', 'fifth-wheel', 'trailer-1', 'dolly-1', 'trailer-2', 'dolly-2', 'trailer-3', 'tail'];
    let i = 0; for (const id of this.walk) if (id === order[i]) i++;
    this.walkDone = i >= order.length;
    return { ok: true, visited: [...this.walk], walkDone: this.walkDone };
  }
  /** Set the load on a coupled trailer. Only at the pad, only stopped. */
  setLoad(trailerN, kg) {
    if (this.s.speed !== 0) return { ok: false, note: 'Stopped rigs only — you cannot load a moving trailer.' };
    if (!this.atPad()) return { ok: false, note: 'Loading happens on the pad.' };
    if (trailerN < 1 || trailerN > this.coupled) return { ok: false, note: 'That trailer is not on the rig.' };
    this.loads[trailerN - 1] = clamp(Math.round(kg), 0, KW.maxLoadKg);
    this.emit('load', { trailer: trailerN, kg: this.loads[trailerN - 1] });
    return { ok: true, loads: [...this.loads], massFactor: this.massFactor };
  }
  /** Uncouple the tail trailer (and the dolly ahead of it). Stopped, near-straight. */
  dropTail() {
    if (this.s.speed !== 0) return { ok: false, note: 'Stopped rigs only.' };
    if (this.coupled <= 1) return { ok: false, note: 'One trailer left — the rig keeps her.' };
    if (Math.abs(this.s.art || 0) > 5) return { ok: false, note: `Rig is bent ${(this.s.art || 0).toFixed(1)}° at a hitch — straighten her before you drop.` };
    // parts: [tractor, t1, d1, t2, d2, t3] — drop from the tail
    const parts = this.s.parts;
    const trailer = parts[parts.length - 1];
    const dolly = this.coupled > 1 && parts[parts.length - 2]?.kind === 'dolly' ? parts[parts.length - 2] : null;
    const keep = dolly ? parts.length - 2 : parts.length - 1;
    this.dropped.push({ parts: dolly ? [dolly, trailer] : [trailer], load: this.loads[this.coupled - 1] });
    this.s.parts = parts.slice(0, keep);
    this.loads[this.coupled - 1] = 0;
    this.coupled--;
    this.coupledEvents++;
    this.emit('drop', { coupled: this.coupled });
    return { ok: true, coupled: this.coupled };
  }
  /** Back onto the most recently dropped trailer and hook her up. */
  hookUp() {
    if (this.s.speed !== 0) return { ok: false, note: 'Stopped rigs only.' };
    const d = this.dropped[this.dropped.length - 1];
    if (!d) return { ok: false, note: 'Nothing dropped to hook.' };
    // You back onto the FRONT of the dropped set — the dolly's drawbar
    // (the trailer's drawbar already has the dolly in it). Measuring to
    // the trailer past the dolly put the target a dolly-length away and
    // made an in-place drop unhookable; fixed 2026-12-26.
    const front = d.parts[0];
    const tail = this.tail;
    const hx = tail.x + Math.sin(tail.yaw) * tail.hitch, hz = tail.z + Math.cos(tail.yaw) * tail.hitch;
    const fx = front.x + Math.sin(front.yaw) * front.drawbar, fz = front.z + Math.cos(front.yaw) * front.drawbar;
    const dist = Math.hypot(hx - fx, hz - fz);
    if (dist > 1.6) return { ok: false, note: `Hitch is ${dist.toFixed(1)} m from the dropped set's drawbar — back her closer.` };
    this.dropped.pop();
    this.s.parts.push(...d.parts);
    this.coupled++;
    this.loads[this.coupled - 1] = d.load;
    this.coupledEvents++;
    this.emit('hook', { coupled: this.coupled });
    return { ok: true, coupled: this.coupled };
  }
  /** One fixed step. input: { throttle -1..1, steer -1..1, brake, air } */
  step(dt, input = {}) {
    const s = this.s;
    const inp = { ...input };
    // AIR INTERLOCK: below the inhibit the throttle is dead; below the lock
    // the spring brakes hold the rig where she sits.
    if (s.psi < KW.lowAirInhibitPsi && inp.throttle) { if (!this._airWarned) { this.lowAirEvents++; this.emit('low-air', { psi: Math.round(s.psi) }); this._airWarned = true; } inp.throttle = 0; }
    if (s.psi >= KW.lowAirInhibitPsi + 5) this._airWarned = false;
    if (s.psi < KW.lowAirLockPsi) { inp.throttle = 0; inp.brake = true; }
    if (inp.air && s.speed === 0) s.psi = Math.min(125, s.psi + 22 * dt); // the compressor, worked by hand at the pad
    yardStep(s, inp, dt, [], { massFactor: this.massFactor });
    this.fuel = Math.max(0, this.fuel - Math.abs(inp.throttle || 0) * this.massFactor * dt * 0.9);
    this.t += dt;
    // route + backing bookkeeping
    const tr = this.tractor;
    if (!this.route.gate && Math.hypot(tr.x - KW.gate.x, tr.z - KW.gate.z) < 6) { this.route.gate = true; this.emit('waypoint', { id: 'gate' }); }
    if (!this.route.market && Math.hypot(tr.x - KW.market.x, tr.z - KW.market.z) < 7) { this.route.market = true; this.emit('waypoint', { id: 'market' }); }
    if (s.speed < -0.05) {
      this.backing.active = true;
      this.backing.maxArt = Math.max(this.backing.maxArt, s.art || 0);
      const tail = this.tail;
      this.backing.minDist = Math.min(this.backing.minDist, Math.hypot(tail.x - KW.bay.x, tail.z - KW.bay.z));
    }
    // determinism hash over the whole train
    let str = '';
    for (const p of s.parts) str += `${p.x.toFixed(3)},${p.z.toFixed(3)},${p.yaw.toFixed(4)};`;
    str += `${s.speed.toFixed(3)}|${s.psi.toFixed(1)}|${this.loads.join('/')}|${this.coupled}`;
    this.hash = fnv(this.hash, str);
    return this;
  }
  /** Backing score 0..100 from tail placement, articulation and cones of silence (no stop events). */
  backingScore() {
    if (!this.backing.active) return null;
    const place = Math.max(0, 40 - (this.backing.minDist === Infinity ? 40 : this.backing.minDist) * 8);
    const art = Math.max(0, 40 - Math.max(0, this.backing.maxArt - 12) * 1.2);
    const clean = this.s.stopped ? 0 : 20;
    return Math.round(place + art + clean);
  }
  state() {
    const s = this.s;
    return {
      rig: KW.rigId, t: +this.t.toFixed(2), hash: this.hash,
      speed: +s.speed.toFixed(2), steer: +s.steer.toFixed(2), psi: Math.round(s.psi), temp: Math.round(s.temp),
      fuel: +this.fuel.toFixed(1), loads: [...this.loads], coupled: this.coupled, massFactor: +this.massFactor.toFixed(3),
      maxArt: +(s.maxArt || 0).toFixed(1), art: +(s.art || 0).toFixed(1), stopped: s.stopped, reason: s.reason || null,
      parts: s.parts.map(p => ({ kind: p.kind, x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: +wrap(p.yaw).toFixed(3) })),
      walkDone: this.walkDone, route: { ...this.route }, backing: { active: this.backing.active, maxArt: +this.backing.maxArt.toFixed(1), minDist: this.backing.minDist === Infinity ? null : +this.backing.minDist.toFixed(2), score: this.backingScore() },
    };
  }
  /** Report card in the house shape (kc3d-report decisions). */
  reportCard() {
    const decisions = [
      { label: 'walk-around completed before rolling', ok: this.walkDone, note: this.walkDone ? 'Every station visited in order.' : 'Stations missed: ' + ['cab', 'fifth-wheel', 'trailer-1', 'dolly-1', 'trailer-2', 'dolly-2', 'trailer-3', 'tail'].filter(id => !this.walk.includes(id)).join(', ') },
      { label: 'air kept above the inhibit', ok: this.lowAirEvents === 0, note: this.lowAirEvents ? `${this.lowAirEvents} low-air inhibit event(s).` : 'Pressure held.' },
      { label: 'gate waypoint', ok: this.route.gate, note: this.route.gate ? 'Out the gate.' : 'Never reached the gate.' },
      { label: 'River Market dock', ok: this.route.market, note: this.route.market ? 'Made the dock.' : 'The dock run is still out there.' },
      { label: 'backing at the bay', ok: (this.backingScore() ?? 0) >= 55, note: this.backing.active ? `Score ${this.backingScore()} — worst hitch ${this.backing.maxArt.toFixed(1)}°.` : 'No backing done.' },
      { label: 'rig never bent past the limit', ok: !this.s.stopped, note: this.s.stopped ? this.s.reason : `Worst articulation ${this.s.maxArt.toFixed(1)}°.` },
    ];
    return { decisions, state: this.state() };
  }
}
