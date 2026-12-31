export const FSW = (() => {
// fsw.js: flight-software core. No rendering, no DOM, no clocks: everything here is deterministic.
// House rules (after NASA/JPL "Power of Ten"): bounded loops, no allocation inside the 240 Hz step,
// every external input range-checked, every fault latched and counted.
const HZ = 240, DT = 1 / HZ, SUB = 4;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const finite = (x, safe) => Number.isFinite(x) ? x : safe;

// xorshift32: one seeded stream per simulation, so a run can be repeated bit for bit.
class Rng {
  constructor(seed) { this.s = (seed | 0) || 1; }
  next() { let s = this.s; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.s = s | 0; return (s >>> 0) / 4294967296; }
  gauss() { return (this.next() + this.next() + this.next() + this.next() - 2) * 1.7320508; }
}

const CRC_T = new Uint32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; }
function crc32(bytes, crc = 0) {
  let c = ~crc >>> 0;
  for (let i = 0; i < bytes.length; i++) c = CRC_T[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}

// Quaternions [x,y,z,w]
function quatNorm(q) { const n = 1 / (Math.hypot(q[0], q[1], q[2], q[3]) || 1); q[0] *= n; q[1] *= n; q[2] *= n; q[3] *= n; return q; }
function quatFromBasis(out, X, Y, Z) {
  const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2], t = m00 + m11 + m22;
  let s;
  if (t > 0) { s = .5 / Math.sqrt(t + 1); out[3] = .25 / s; out[0] = (m21 - m12) * s; out[1] = (m02 - m20) * s; out[2] = (m10 - m01) * s; }
  else if (m00 > m11 && m00 > m22) { s = 2 * Math.sqrt(1 + m00 - m11 - m22); out[3] = (m21 - m12) / s; out[0] = .25 * s; out[1] = (m01 + m10) / s; out[2] = (m02 + m20) / s; }
  else if (m11 > m22) { s = 2 * Math.sqrt(1 + m11 - m00 - m22); out[3] = (m02 - m20) / s; out[0] = (m01 + m10) / s; out[1] = .25 * s; out[2] = (m12 + m21) / s; }
  else { s = 2 * Math.sqrt(1 + m22 - m00 - m11); out[3] = (m10 - m01) / s; out[0] = (m02 + m20) / s; out[1] = (m12 + m21) / s; out[2] = .25 * s; }
  return quatNorm(out);
}
// Quaternion-feedback attitude controller: the same PD law used to point a spacecraft, here pointing the instrument.
class Attitude {
  constructor() { this.q = new Float64Array([0, 0, 0, 1]); this.w = new Float64Array(3); this.err = 0; }
  step(t, dt, kp = 260, kd = 32) {
    const q = this.q, w = this.w, ax = -q[0], ay = -q[1], az = -q[2], aw = q[3];
    let ex = t[3] * ax + t[0] * aw + t[1] * az - t[2] * ay, ey = t[3] * ay - t[0] * az + t[1] * aw + t[2] * ax,
      ez = t[3] * az + t[0] * ay - t[1] * ax + t[2] * aw, ew = t[3] * aw - t[0] * ax - t[1] * ay - t[2] * az;
    if (ew < 0) { ex = -ex; ey = -ey; ez = -ez; ew = -ew; }
    this.err = 2 * Math.acos(clamp(ew, -1, 1));
    w[0] += (kp * 2 * ex - kd * w[0]) * dt; w[1] += (kp * 2 * ey - kd * w[1]) * dt; w[2] += (kp * 2 * ez - kd * w[2]) * dt;
    const h = .5 * dt, x = q[0], y = q[1], z = q[2], s = q[3];
    q[0] += h * (w[0] * s + w[1] * z - w[2] * y); q[1] += h * (w[1] * s + w[2] * x - w[0] * z);
    q[2] += h * (w[2] * s + w[0] * y - w[1] * x); q[3] += h * (-w[0] * x - w[1] * y - w[2] * z);
    quatNorm(q);
  }
}

// Second-order Butterworth low-pass, used as the tremor filter.
class LowPass2 {
  constructor(fc) { const k = Math.tan(Math.PI * fc / HZ), n = 1 / (1 + Math.SQRT2 * k + k * k); this.b = k * k * n; this.a1 = 2 * (k * k - 1) * n; this.a2 = (1 - Math.SQRT2 * k + k * k) * n; this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  reset(v) { this.x1 = this.x2 = this.y1 = this.y2 = v; }
  step(x) { const y = this.b * (x + 2 * this.x1 + this.x2) - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}

// Triplex position sensing: three encoder lanes, mid-value select, and persistence-based fault isolation.
class Triplex {
  constructor(rng) { this.rng = rng; this.v = new Float64Array(6); this.bad = new Int32Array(3); this.ok = [true, true, true]; this.fault = [0, 0, 0]; this.out = new Float64Array(2); this.isolated = 0; }
  inject(lane) { this.fault[lane] = 1e-6; }
  clear() { this.fault.fill(0); this.ok.fill(true); this.bad.fill(0); }
  step(u, v) {
    const L = this.v;
    for (let i = 0; i < 3; i++) {
      if (this.fault[i] > 0) this.fault[i] += .8 * DT; // cm of drift
      L[i * 2] = u + this.rng.gauss() * .0015 + this.fault[i]; L[i * 2 + 1] = v + this.rng.gauss() * .0015 - this.fault[i] * .6;
    }
    this.out[0] = this.vote(0); this.out[1] = this.vote(1);
    for (let i = 0; i < 3; i++) {
      if (!this.ok[i]) continue;
      const miss = Math.abs(L[i * 2] - this.out[0]) + Math.abs(L[i * 2 + 1] - this.out[1]) > .06;
      this.bad[i] = miss ? this.bad[i] + 1 : Math.max(0, this.bad[i] - 1);
      if (this.bad[i] > 12) { this.ok[i] = false; this.isolated++; } // 50 ms persistence
    }
    return this.out;
  }
  vote(k) {
    const a = this.v[k], b = this.v[2 + k], c = this.v[4 + k], o = this.ok, n = o[0] + o[1] + o[2];
    if (n === 3) return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
    if (n === 0) return b;
    return ((o[0] ? a : 0) + (o[1] ? b : 0) + (o[2] ? c : 0)) / n;
  }
}

// Fixed-step executive: rendering may stutter, physics may not.
class Executive {
  constructor(step) { this.stepFn = step; this.acc = 0; this.frame = 0; this.overruns = 0; this.load = 0; }
  advance(wall, maxSteps = 24) {
    this.acc += clamp(finite(wall, 0), 0, 1);
    let n = 0; const t0 = performance.now();
    while (this.acc >= DT && n < maxSteps) { this.stepFn(); this.acc -= DT; this.frame++; n++; }
    if (this.acc >= DT) { this.overruns++; this.acc = 0; }
    if (n) this.load = lerp(this.load, (performance.now() - t0) / (n * DT * 1000), .05);
    return n;
  }
}

const FIELDS = ['t', 'u_mm', 'v_mm', 'depth_mm', 'fn_N', 'fs_N', 'speed_mm_s', 'tool', 'phase', 'engaged', 'hr', 'map', 'loss_mL', 'mode'];
class Recorder {
  constructor(cap = HZ * 60 * 12) { this.cap = cap; this.w = FIELDS.length; this.b = new Float32Array(cap * this.w); this.n = 0; }
  row() { return (this.n++ % this.cap) * this.w; }
  head(meta) { const m = Math.min(this.n, this.cap); return { schema: 'blueback.or.kinematics.v2', hz: HZ, fields: FIELDS, frames: m, first_frame: this.n - m, ...meta }; }
  json(meta, metrics) { // compact columnar rows; use NDJSON for line-by-line integrity checks
    const h = this.head(meta), rows = []; for (let i = 0; i < h.frames; i++) { const o = ((h.first_frame + i) % this.cap) * this.w; rows.push(Array.from(this.b.subarray(o, o + this.w), x => +x.toFixed(4))); }
    return JSON.stringify({ ...h, metrics, rows });
  }
  ndjson(meta) {
    const enc = new TextEncoder(), out = [], m = Math.min(this.n, this.cap), first = this.n - m;
    out.push(JSON.stringify({ ...this.head(meta), crc: 'crc32 of the "d" array text' }));
    for (let i = 0; i < m; i++) {
      const o = ((first + i) % this.cap) * this.w, d = JSON.stringify(Array.from(this.b.subarray(o, o + this.w), x => +x.toFixed(4)));
      out.push(`{"f":${first + i},"d":${d},"crc":"${crc32(enc.encode(d)).toString(16).padStart(8, '0')}"}`);
    }
    return out.join('\n') + '\n';
  }
}
return { HZ, clamp, lerp, finite, Rng, crc32, quatNorm, quatFromBasis, Attitude, LowPass2, Triplex, Executive, FIELDS, Recorder, DT, SUB };
})();
