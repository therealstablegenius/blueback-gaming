// Blueback SimKit — Structure-of-Arrays agent store (Simulation
// Standards, charter §8). Ported this cycle from the proven standards-work
// copy (floor/standards/soa-agents.js, Cycle 1: integrate bitwise-identical
// to the AoS reference over 600 steps x 500 agents; 5,000 x 120 steps +
// 50 scans measured there) into the canonical simkit-v2 tree, next to
// simkit-orca.js — the crowd pair is now complete in one tree. The
// standards-work copy is now the duplicate, not the source; arithmetic is
// unchanged from that proven copy.
//
// House rule (charter §8): hot-loop state for >1,000 entities lives in
// typed arrays; object-per-entity is for the named, woken few. KC3D
// carries 50,000 statistical citizens and 64 named/woken — the layout
// question is not academic there. One Float64Array per field, swap-remove,
// zero allocation inside integrate/countWithin.
//
// Honest JS note (from the charter): typed arrays remove pointer-chasing
// and GC pressure and keep fields contiguous; "64-byte cache-line
// alignment" is a design intent in JavaScript, not a hardware guarantee.
// The benchmark in sim-soa.test.mjs reports whatever the numbers are.
//
// Scope/honesty: this is a storage + integration layout for statistical
// agents. Citizens are semi-soul / wake-on-talk; this store holds numbers
// for the statistical hot loop only and claims nothing about minds or
// sentience. No citizen step reads it yet: standalone, ready to compose
// (KC3D citizen step, via its owners' pass, is the named first customer;
// the woken few are expected to be materialised as simkit-orca.js
// OrcaAgents from a snapshot of this store — proven as a composition
// smoke test in sim-soa.test.mjs, not wired into any sim).

export class SoaAgents {
  constructor(capacity = 1024) {
    this.capacity = capacity;
    this.count = 0;
    this.x = new Float64Array(capacity);
    this.z = new Float64Array(capacity);
    this.vx = new Float64Array(capacity);
    this.vz = new Float64Array(capacity);
    this.speed = new Float64Array(capacity);
    this.heading = new Float64Array(capacity);
    this.state = new Uint8Array(capacity);
    this.id = new Int32Array(capacity);
  }

  add(id, x, z, heading, speed, state = 0) {
    if (this.count >= this.capacity) this.#grow();
    const i = this.count++;
    this.id[i] = id; this.x[i] = x; this.z[i] = z;
    this.heading[i] = heading; this.speed[i] = speed; this.state[i] = state;
    this.vx[i] = Math.sin(heading) * speed;
    this.vz[i] = Math.cos(heading) * speed;
    return i;
  }

  #grow() {
    const n = this.capacity * 2;
    for (const k of ['x', 'z', 'vx', 'vz', 'speed', 'heading']) {
      const a = new Float64Array(n); a.set(this[k]); this[k] = a;
    }
    const s = new Uint8Array(n); s.set(this.state); this.state = s;
    const d = new Int32Array(n); d.set(this.id); this.id = d;
    this.capacity = n;
  }

  /** Swap-remove: the last agent fills the hole. Returns the moved agent's id. */
  remove(i) {
    const last = --this.count;
    if (i !== last) {
      for (const k of ['x', 'z', 'vx', 'vz', 'speed', 'heading']) this[k][i] = this[k][last];
      this.state[i] = this.state[last]; this.id[i] = this.id[last];
    }
    return this.id[i];
  }

  /** Advance all agents: velocity follows heading/speed, position integrates. No allocation. */
  integrate(dt) {
    const { x, z, vx, vz, speed, heading, count } = this;
    for (let i = 0; i < count; i++) {
      vx[i] = Math.sin(heading[i]) * speed[i];
      vz[i] = Math.cos(heading[i]) * speed[i];
      x[i] += vx[i] * dt;
      z[i] += vz[i] * dt;
    }
  }

  /** Count agents within radius of (cx, cz), brute force. No allocation. */
  countWithin(cx, cz, radius) {
    const { x, z, count } = this, r2 = radius * radius;
    let n = 0;
    for (let i = 0; i < count; i++) {
      const dx = x[i] - cx, dz = z[i] - cz;
      if (dx * dx + dz * dz <= r2) n++;
    }
    return n;
  }
}

/**
 * AoS reference with byte-identical arithmetic to SoaAgents.integrate —
 * the equivalence oracle for tests and the layout benchmark's other arm.
 */
export function makeAosAgents(list) {
  return list.map((a) => ({
    id: a.id, x: a.x, z: a.z, heading: a.heading, speed: a.speed,
    vx: Math.sin(a.heading) * a.speed, vz: Math.cos(a.heading) * a.speed, state: a.state ?? 0,
  }));
}

export function aosIntegrate(agents, dt) {
  for (const a of agents) {
    a.vx = Math.sin(a.heading) * a.speed;
    a.vz = Math.cos(a.heading) * a.speed;
    a.x += a.vx * dt;
    a.z += a.vz * dt;
  }
}

export function aosCountWithin(agents, cx, cz, radius) {
  const r2 = radius * radius;
  let n = 0;
  for (const a of agents) {
    const dx = a.x - cx, dz = a.z - cz;
    if (dx * dx + dz * dz <= r2) n++;
  }
  return n;
}
