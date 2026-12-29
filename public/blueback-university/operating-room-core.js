// Blueback University Operating Room: the tissue field, with no rendering in it,
// so the cutting and binding logic can be tested in Node.
//
// The surface the student sees is a triangle mesh. Under it sits a slab of
// soft-tissue particles simulated by MLS-MPM (operating-room-mpm.js, run in a
// worker). Each surface vertex follows its 4 nearest particles. A scalpel
// stroke splits the triangles it crosses, gives each side its own vertices,
// and cuts the bindings that reach across the blade, so the wound opens.
//
// This is a skills trainer for a learning game. It is not a medical device,
// and its numbers are model values, not clinical measurements.

export const MM_PER_UNIT = 20;          // one scene unit = 20 mm, so a 4.6-unit field is 92 mm across
export const MAX_VERTICES = 60000;      // past this the field asks for a reset rather than slowing down
export const K = 4;

// Procedures. Names are ours; nothing here stands for a commercial simulator.
export const PROCEDURES = [
  { id: 'incision', group: 'Foundations', name: 'Incision and tissue handling', shape: 'flat', view: 'optical', color: 0xd88a80,
    goal: 'Make one straight, even incision across the marked line, then retract both edges without tearing.',
    skills: ['Steady blade path', 'Even depth', 'Gentle retraction'] },
  { id: 'hemostasis', group: 'Foundations', name: 'Bleeding control', shape: 'flat', view: 'optical', color: 0xcf7a72, bleedy: true,
    goal: 'Every cut here bleeds. Keep the field clear with suction and stop each bleed with cautery or a clip.',
    skills: ['Find the source', 'Suction before cautery', 'Minimal burn'] },
  { id: 'craniotomy', group: 'Neurosurgery', name: 'Cortex exposure', shape: 'cortex', view: 'optical', color: 0xe3a5a1, layers: true,
    goal: 'Open the skull flap, then the dura. Make a short corticotomy away from the midline fissure and control bleeding.',
    skills: ['Layer order', 'Stay off the midline', 'Short, controlled cuts'] },
  { id: 'laparotomy', group: 'General surgery', name: 'Open abdomen', shape: 'abdomen', view: 'optical', color: 0xd9867c,
    goal: 'Make a midline incision, retract the wound edges, and clip any bleeding vessel.',
    skills: ['Midline path', 'Retractor placement', 'Clip placement'] },
  { id: 'cardiac', group: 'Cardiothoracic', name: 'Beating-heart field', shape: 'heart', view: 'optical', color: 0xc9605e, beat: true, bleedy: true,
    goal: 'The surface moves with every beat. Time short cuts between beats and keep blood loss low.',
    skills: ['Timing with motion', 'Economy of motion', 'Fast hemostasis'] },
  { id: 'endovascular', group: 'Image guided', name: 'Vessel access under fluoroscopy', shape: 'vessel', view: 'fluoro', color: 0x9fb6c8,
    goal: 'Work from the X-ray-style view only. Place clips along the vessel ridge without cutting beside it.',
    skills: ['Reading a 2D image', 'Hand-eye mapping', 'Precise placement'] },
  { id: 'ultrasound', group: 'Image guided', name: 'Ultrasound-guided probe', shape: 'dome', view: 'ultrasound', color: 0x9ec9b2,
    goal: 'Use the probe (retractor) to press and read the tissue. Find the stiff nodule and mark it with one clip.',
    skills: ['Probe pressure', 'Reading echo texture', 'Single accurate mark'], nodule: [0.6, -0.4] },
];

export function heightFn(shape) {
  switch (shape) {
    case 'cortex': return (x, z) => {
      const dome = Math.max(0, 1 - (x * x + z * z) / 6.2) * 1.15;
      const folds = 0.08 * Math.sin(x * 3.8 + Math.sin(z * 2.2)) + 0.06 * Math.cos(z * 4.2 + Math.cos(x * 2.5));
      return dome + folds - 0.18 * Math.exp(-x * x * 18);   // longitudinal fissure along x = 0
    };
    case 'abdomen': return (x, z) => 0.55 * Math.exp(-(x * x) / 5) * Math.exp(-(z * z) / 9) + 0.03 * Math.sin(z * 5);
    case 'heart': return (x, z) => Math.max(0, 1.15 - (x * x + z * z) * 0.28) + 0.08 * Math.sin(x * 3) * Math.cos(z * 3);
    case 'vessel': return (x, z) => 0.12 + 0.32 * Math.exp(-((x - 0.25 * Math.sin(z * 1.3)) ** 2) * 6);
    case 'dome': return (x, z) => 0.45 * Math.exp(-(x * x + z * z) / 4);
    default: return (x, z) => 0.06 * Math.cos(x * 1.1) * Math.cos(z * 1.1);
  }
}

// World (scene units) <-> MPM domain ([0, 2] cube, grid 32).
export function makeMapping(size, yBase) {
  const s = 1.6 / size;
  return {
    s,
    toDomain: (x, y, z) => [x * s + 1, (y - yBase) * s + 0.17, z * s + 1],
    toWorld: (dx, dy, dz) => [(dx - 1) / s, (dy - 0.17) / s + yBase, (dz - 1) / s],
  };
}

export class TissueField {
  constructor({ shape = 'flat', grid = 28, size = 4.6, depth = 0.55 } = {}) {
    this.shape = shape; this.grid = grid; this.size = size; this.depth = depth;
    this.h = heightFn(shape);
    this.reset();
  }

  reset() {
    const { grid, size, h } = this;
    this.pos = []; this.rest = []; this.side = []; this.plane = [];
    this.indices = []; this.bIdx = []; this.bW = [];
    this.planes = []; this.splits = 0; this.cuts = 0;
    let minH = Infinity;
    for (let iz = 0; iz <= grid; iz++) for (let ix = 0; ix <= grid; ix++) {
      const x = (ix / grid - 0.5) * size, z = (iz / grid - 0.5) * size, y = h(x, z);
      minH = Math.min(minH, y);
      this.pos.push(x, y, z); this.rest.push(x, y, z); this.side.push(0); this.plane.push(-1);
    }
    const st = grid + 1;
    for (let iz = 0; iz < grid; iz++) for (let ix = 0; ix < grid; ix++) {
      const a = iz * st + ix, b = a + 1, c = a + st, d = c + 1;
      this.indices.push(a, c, b, b, c, d);
    }
    this.yBase = minH - this.depth - 0.25;
    this.map = makeMapping(size, this.yBase);
    this.seedParticles();
    this.bindAll();
  }

  // A slab of particles that follows the surface, one MPM cell apart.
  seedParticles() {
    const step = 0.0625 / this.map.s, half = this.size * 0.52, out = [];
    for (let x = -half; x <= half + 1e-6; x += step) for (let z = -half; z <= half + 1e-6; z += step) {
      const top = this.h(x, z) - 0.04;
      for (let y = top; y >= top - this.depth; y -= step) out.push(x, y, z);
    }
    this.particleRest = new Float32Array(out);                         // world units
    this.particleCount = out.length / 3;
    const d = new Float32Array(out.length);
    for (let i = 0; i < out.length; i += 3) d.set(this.map.toDomain(out[i], out[i + 1], out[i + 2]), i);
    this.particleDomain = d;                                           // what the worker starts from
  }

  bindVertex(v) {
    const px = this.rest[v * 3], py = this.rest[v * 3 + 1], pz = this.rest[v * 3 + 2];
    const best = [Infinity, Infinity, Infinity, Infinity], bi = [0, 0, 0, 0], P = this.particleRest;
    for (let p = 0; p < this.particleCount; p++) {
      const dx = px - P[p * 3], dy = py - P[p * 3 + 1], dz = pz - P[p * 3 + 2], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < best[3]) {
        let s = 3;
        while (s > 0 && d2 < best[s - 1]) { best[s] = best[s - 1]; bi[s] = bi[s - 1]; s--; }
        best[s] = d2; bi[s] = p;
      }
    }
    let sum = 0;
    const w = best.map(d => { const x = 1 / (d + 0.02); sum += x; return x; });
    for (let j = 0; j < K; j++) { this.bIdx[v * K + j] = bi[j]; this.bW[v * K + j] = w[j] / sum; }
  }

  bindAll() { for (let v = 0; v < this.rest.length / 3; v++) this.bindVertex(v); }

  get vertexCount() { return this.pos.length / 3; }

  duplicate(v, side, planeId) {
    const n = this.vertexCount;
    for (let k = 0; k < 3; k++) { this.pos.push(this.pos[v * 3 + k]); this.rest.push(this.rest[v * 3 + k]); }
    this.side.push(side); this.plane.push(planeId);
    for (let j = 0; j < K; j++) { this.bIdx.push(this.bIdx[v * K + j]); this.bW.push(this.bW[v * K + j]); }
    return n;
  }

  static segXZ(ax, az, bx, bz, cx, cz, dx, dz) {
    const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-9) return false;
    const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  // One scalpel stroke from a to b (world [x, y, z]). Returns triangles split.
  cut(a, b, now = 0) {
    let dx = b[0] - a[0], dz = b[2] - a[2];
    const len = Math.hypot(dx, dz);
    if (len < 0.02 || this.vertexCount > MAX_VERTICES) return 0;
    dx /= len; dz /= len;
    const n = [-dz, dx];                                   // blade-plane normal in XZ
    const planeId = this.planes.length;
    const R = this.rest, P = this.particleRest;
    const sideOf = (x, z) => (n[0] * (x - a[0]) + n[1] * (z - a[2]) >= 0 ? 1 : -1);
    const next = [];
    let split = 0;
    for (let t = 0; t < this.indices.length; t += 3) {
      const tri = [this.indices[t], this.indices[t + 1], this.indices[t + 2]];
      let hit = false;
      for (let e = 0; e < 3 && !hit; e++) {
        const p = tri[e], q = tri[(e + 1) % 3];
        hit = TissueField.segXZ(R[p * 3], R[p * 3 + 2], R[q * 3], R[q * 3 + 2], a[0], a[2], b[0], b[2]);
      }
      if (!hit) { next.push(...tri); continue; }
      split++;
      const dup = tri.map(v => {
        const s = sideOf(R[v * 3], R[v * 3 + 2]);
        const d = this.duplicate(v, s, planeId);
        // Cut the bindings that reach across the blade; renormalise the rest.
        let sum = 0;
        for (let j = 0; j < K; j++) {
          const p = this.bIdx[d * K + j];
          if (sideOf(P[p * 3], P[p * 3 + 2]) !== s) this.bW[d * K + j] = 0; else sum += this.bW[d * K + j];
        }
        if (sum > 1e-6) for (let j = 0; j < K; j++) this.bW[d * K + j] /= sum;
        return d;
      });
      // A triangle that straddles the blade is opened out of the surface, so the
      // wound bed below shows through; triangles wholly on one side keep their place.
      if (this.side[dup[0]] === this.side[dup[1]] && this.side[dup[1]] === this.side[dup[2]]) next.push(...dup);
    }
    if (split) {
      this.indices = next;
      this.planes.push({ ox: a[0], oz: a[2], nx: n[0], nz: n[1], born: now });
      this.splits += split; this.cuts++;
    }
    return split;
  }

  // Surface positions from the particles' current domain positions.
  // open(t) gives how far each lip has retracted, in scene units.
  deform(out, particleNow, now = 0, open = age => 0.07 * Math.min(1, age / 0.6)) {
    const n = this.vertexCount, s = this.map.s, D = this.particleDomain, R = this.rest;
    for (let v = 0; v < n; v++) {
      let x = 0, y = 0, z = 0, wsum = 0;
      if (particleNow) for (let j = 0; j < K; j++) {
        const w = this.bW[v * K + j]; if (!w) continue;
        const p = this.bIdx[v * K + j] * 3;
        x += w * (particleNow[p] - D[p]); y += w * (particleNow[p + 1] - D[p + 1]); z += w * (particleNow[p + 2] - D[p + 2]);
        wsum += w;
      }
      x /= s; y /= s; z /= s;
      const side = this.side[v];
      if (side) {
        const pl = this.planes[this.plane[v]];
        if (pl) { const o = open(now - pl.born); x += pl.nx * side * o; z += pl.nz * side * o; y -= o * 0.45; }
      }
      out[v * 3] = R[v * 3] + x; out[v * 3 + 1] = R[v * 3 + 1] + y; out[v * 3 + 2] = R[v * 3 + 2] + z;
    }
    return out;
  }
}

// Motion metrics from the tool path, in millimetres and seconds.
export class MotionMeter {
  constructor() { this.reset(); }
  reset() {
    this.path = 0; this.strokes = 0; this.econSum = 0; this.jerkSum = 0; this.jerkN = 0;
    this.speed = 0; this.peak = 0; this.contactTime = 0; this._last = null; this._v = null; this._a = null; this._start = null; this._strokePath = 0;
  }
  down(p, t) { this._last = { p, t }; this._start = p; this._strokePath = 0; this._v = null; this._a = null; }
  move(p, t) {
    const L = this._last; if (!L) return;
    const dt = Math.max(1e-3, t - L.t);
    const d = Math.hypot(p[0] - L.p[0], p[1] - L.p[1], p[2] - L.p[2]) * MM_PER_UNIT;
    this.path += d; this._strokePath += d; this.contactTime += dt;
    const v = [(p[0] - L.p[0]) / dt, (p[1] - L.p[1]) / dt, (p[2] - L.p[2]) / dt].map(c => c * MM_PER_UNIT);
    const sp = Math.hypot(...v);
    this.speed = this.speed * 0.7 + sp * 0.3; this.peak = Math.max(this.peak, sp);
    if (this._v) {
      const a = v.map((c, i) => (c - this._v[i]) / dt);
      if (this._a) { this.jerkSum += Math.hypot(...a.map((c, i) => (c - this._a[i]) / dt)); this.jerkN++; }
      this._a = a;
    }
    this._v = v; this._last = { p, t };
  }
  up() {
    if (this._start && this._last && this._strokePath > 2) {
      const s = this._start, e = this._last.p;
      this.econSum += Math.min(1, Math.hypot(e[0] - s[0], e[1] - s[1], e[2] - s[2]) * MM_PER_UNIT / this._strokePath);
      this.strokes++;
    }
    this._last = null; this.speed = 0;
  }
  get economy() { return this.strokes ? this.econSum / this.strokes : 1; }   // 1 = every stroke perfectly straight
  get meanJerk() { return this.jerkN ? this.jerkSum / this.jerkN : 0; }       // mm/s^3, lower is smoother
}

// A training model of the patient's response to blood loss. Illustrative only.
export function vitals(state, dt) {
  state.loss += state.bleeds * dt * 2.2;
  const target = 72 + state.bleeds * 4 + (state.loss > 120 ? 15 : 0) + (state.loss > 400 ? 20 : 0);
  state.hr += (target - state.hr) * Math.min(1, dt * 1.5);
  state.sys = Math.max(78, Math.round(118 - state.loss * 0.08));
  state.dia = Math.max(48, Math.round(76 - state.loss * 0.05));
  state.spo2 = Math.max(88, Math.round(99 - state.loss * 0.02));
  return state;
}
