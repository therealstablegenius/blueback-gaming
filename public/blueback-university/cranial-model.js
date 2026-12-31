import {FSW} from './cranial-flight.js';
import {CaseRun} from './cranial-training.js';
const A = (() => {
// anatomy.js: the patient as mathematics. Units are centimetres in the head frame:
// +x anterior (face), +y superior (crown), +z toward the surgeon (patient's right side).
const { clamp } = FSW;

const ell = (x, y, z, a, b, c, r, s, t) => {
  x -= a; y -= b; z -= c;
  const X = x / r, Y = y / s, Z = z / t, k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.sqrt(X * X / (r * r) + Y * Y / (s * s) + Z * Z / (t * t));
  return k1 < 1e-9 ? -Math.min(r, s, t) : k0 * (k0 - 1) / k1;
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);

function headSDF(x, y, z) {
  const Z = Math.abs(z);
  let d = ell(x, y, z, -1, 1.2, 0, 9.4, 7.9, 7.3);
  if (x > -2 || y < 2) {
    d = smin(d, ell(x, y, z, 3.4, 1.9, 0, 5.3, 5.2, 5.9), 2);
    d = smin(d, ell(x, y, z, 3.6, -4.6, 0, 4.9, 6, 5.3), 2.4);
    d = smin(d, ell(x, y, z, 3.4, -8.4, 0, 5, 2.8, 4.4), 2);
    d = smin(d, ell(x, y, Z, 5.2, -3.3, 4.2, 2.6, 1.1, 1.3), 1.6);      // zygoma
    d = smin(d, ell(x, y, Z, 7.7, .35, 2.7, 1.1, .7, 2.5), 1.3);         // brow ridge
    d = smax(d, -ell(x, y, Z, 8.6, -1.3, 3.3, 1.35, .9, 1.7), .9);      // orbit
    d = smin(d, ell(x, y, Z, 6.5, -1.4, 3.2, 1.4, 1.15, 1.45), .25);      // closed eye
    d = smin(d, ell(x, y, z, 8.6, -2.6, 0, 1.3, 2.3, .75), .9);          // nose bridge
    d = smin(d, ell(x, y, z, 9.6, -4.1, 0, 1.25, .95, 1.15), .8);        // nose tip
    d = smin(d, ell(x, y, z, 7.9, -6.6, 0, 1.1, .9, 2.1), .8);           // lips
    d = smin(d, ell(x, y, z, -3, -9, 0, 5.2, 9, 5), 2.5);                // neck
  }
  return d;
}
// Distance along a ray from the head centre to the surface at a given depth (cm) beneath the skin.
function surfT(dx, dy, dz, depth = 0) {
  let t = 22;
  for (let i = 0; i < 90; i++) { const d = headSDF(dx * t, dy * t, dz * t) + depth; if (d < .0008) break; t -= d * .92; if (t < 1) return 1; }
  return t;
}
function normalAt(p, out) {
  const e = .03, [x, y, z] = p;
  const a = headSDF(x + e, y, z) - headSDF(x - e, y, z), b = headSDF(x, y + e, z) - headSDF(x, y - e, z), c = headSDF(x, y, z + e) - headSDF(x, y, z - e), n = 1 / (Math.hypot(a, b, c) || 1);
  out[0] = a * n; out[1] = b * n; out[2] = c * n; return out;
}

// Operative-site chart: azimuthal-equidistant map, so distances in (u,v) are close to true arc length.
const nz = Math.hypot(.04, .53, .85);
const N0 = [-.04 / nz, .53 / nz, .85 / nz];
const vy = 1 - N0[1] * N0[1], vl = Math.hypot(N0[0] * N0[1], vy, N0[1] * N0[2]);
const V0 = [-N0[0] * N0[1] / vl, vy / vl, -N0[1] * N0[2] / vl];
const U0 = [V0[1] * N0[2] - V0[2] * N0[1], V0[2] * N0[0] - V0[0] * N0[2], V0[0] * N0[1] - V0[1] * N0[0]];
const RAD = surfT(...N0);
function uvDir(u, v, out) {
  const r = Math.hypot(u, v), a = r / RAD, s = r < 1e-9 ? 0 : Math.sin(a) / r, c = Math.cos(a);
  for (let i = 0; i < 3; i++) out[i] = c * N0[i] + s * (u * U0[i] + v * V0[i]);
  return out;
}
const D = [0, 0, 0];
function uvPoint(u, v, depth, out) { uvDir(u, v, D); const t = surfT(D[0], D[1], D[2], depth); out[0] = D[0] * t; out[1] = D[1] * t; out[2] = D[2] * t; return out; }
function pointUV(x, y, z, out) {
  const l = 1 / Math.hypot(x, y, z), n = (x * N0[0] + y * N0[1] + z * N0[2]) * l, a = Math.acos(clamp(n, -1, 1));
  const pu = (x * U0[0] + y * U0[1] + z * U0[2]) * l, pv = (x * V0[0] + y * V0[1] + z * V0[2]) * l, s = Math.hypot(pu, pv) || 1;
  out[0] = pu / s * a * RAD; out[1] = pv / s * a * RAD; return out;
}

// Scalp flap: an inferiorly based superellipse, so its blood supply enters through the hinge.
const FLAP = { a: 3.6, h: 5.6, v0: -2.6, n: 2.4 };
const BONE = { a: 2.35, b: 1.95, v0: .15, n: 2.4 };
const SKIN_MM = 4, BONE_TOP = .45, BONE_MM = 6.5, DURA = 1.13;
const insideFlap = (u, v) => v > FLAP.v0 && Math.abs(u / FLAP.a) ** FLAP.n + ((v - FLAP.v0) / FLAP.h) ** FLAP.n < 1;
const insideBone = (u, v) => Math.abs(u / BONE.a) ** BONE.n + Math.abs((v - BONE.v0) / BONE.b) ** BONE.n < 1;
const sp = (x, p) => Math.sign(x) * Math.abs(x) ** p;
function resample(f, n, closed) {
  const M = 2000, P = [], L = [0];
  for (let i = 0; i <= M; i++) { P.push(f(i / M)); if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  const out = [], tot = L[M]; let k = 0;
  for (let i = 0; i < n; i++) { const s = tot * i / (closed ? n : n - 1); while (k < M - 1 && L[k + 1] < s) k++; const q = (s - L[k]) / (L[k + 1] - L[k] || 1); out.push([P[k][0] + (P[k + 1][0] - P[k][0]) * q, P[k][1] + (P[k + 1][1] - P[k][1]) * q]); }
  out.length_cm = tot; return out;
}
const flapEdge = (f, g = 0) => { const p = Math.PI * f; return [-sp(Math.cos(p), 2 / FLAP.n) * (FLAP.a + g), FLAP.v0 + Math.abs(Math.sin(p)) ** (2 / FLAP.n) * (FLAP.h + g)]; };
const boneEdge = (f, g = 0) => { const p = 2 * Math.PI * (f + .125); return [sp(Math.cos(p), 2 / BONE.n) * (BONE.a + g), BONE.v0 + sp(Math.sin(p), 2 / BONE.n) * (BONE.b + g)]; };
const INCISION = resample(f => flapEdge(f), 160, false);
const KERF = resample(f => boneEdge(f), 160, true);
const BURRS = [0, .25, .5, .75].map(f => boneEdge(f));
const p2uv = (x, y) => { let z = 9; for (let i = 0; i < 60; i++) { const d = headSDF(x, y, z); if (d < .001) break; z -= d; } return pointUV(x, y, z, [0, 0]); };
const PTERION = p2uv(3.9, 1.2);
const TEMPORAL_LINE = resample(t => { const a = [[6.4, 1.4], [4.4, 4.9], [-.6, 6.1], [-5.2, 5.2], [-7.4, 2.4]], k = Math.min(3.999, t * 4), i = Math.floor(k), f = k - i, g = j => a[clamp(j, 0, 4)];
  const c = n => { const [p, q, r, s] = [g(i - 1)[n], g(i)[n], g(i + 1)[n], g(i + 2)[n]]; return .5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f * f * f); }; return p2uv(c(0), c(1)); }, 60, false);
function nearest(curve, u, v, from = 0, to = curve.length) { let b = 1e9, k = from; for (let i = from; i < to; i++) { const d = (curve[i][0] - u) ** 2 + (curve[i][1] - v) ** 2; if (d < b) { b = d; k = i; } } nearest.d = Math.sqrt(b); return k; }
return { headSDF, surfT, normalAt, N0, V0, U0, RAD, uvDir, uvPoint, pointUV, FLAP, BONE, SKIN_MM, insideFlap, insideBone, flapEdge, boneEdge, INCISION, KERF, BURRS, PTERION, TEMPORAL_LINE, nearest, BONE_TOP, BONE_MM, DURA };
})();

const TIS = (() => {
// tissue.js: what the instruments touch. Fields live on a 384 x 384 grid over the operative site.
const { clamp, lerp } = FSW;
const { FLAP, insideFlap } = A;
const N = 384, SPAN = 14, HALF = SPAN / 2, CELL = SPAN / N, FULL = 8; // FULL: mm represented by 255

// Cutting resistance R(depth) in newtons through the scalp, tuned for teaching (not patient data).
// epidermis -> dermis -> fat -> galea -> loose areolar plane -> pericranium -> bone
const RD = [0, 2, 3.2, 4, 4.6, 5.2, 6], RN = [.35, 1, 1.3, 1.75, 1.9, 2.6, 9];
function resist(d) { for (let i = 1; i < RD.length; i++) if (d < RD[i]) return lerp(RN[i - 1], RN[i], (d - RD[i - 1]) / (RD[i] - RD[i - 1])); return RN[6]; }
const layerName = d => d < .15 ? 'Surface' : d < 2 ? 'Dermis' : d < 3.2 ? 'Subcutaneous fat' : d < 4 ? 'Galea' : d < 4.6 ? 'Areolar plane' : d < 5.6 ? 'Pericranium' : 'Bone';
const boneHard = z => z < 2 ? 1 : z < 4.5 ? .35 : 1.2;
const boneName = z => z < 2 ? 'Outer table' : z < 4.5 ? 'Diploë' : z < 6.5 ? 'Inner table' : 'Epidural space';

const DROPS = 96;
class Tissue {
  constructor(rng) {
    this.rng = rng; const n = N * N;
    this.cut = new Float32Array(n); this.blood = new Float32Array(n); this.char = new Float32Array(n); this.bone = new Float32Array(n);
    this.tex = new Uint8Array(n * 4); this.dirty = true;
    this.drop = new Float32Array(DROPS * 5); this.head = 0; // u, v, life, size, wander
    this.bleeders = [];
  }
  idx(u, v) { return clamp((v + HALF) / CELL | 0, 0, N - 1) * N + clamp((u + HALF) / CELL | 0, 0, N - 1); }
  at(f, u, v) {
    const x = clamp((u + HALF) / CELL - .5, 0, N - 1.001), y = clamp((v + HALF) / CELL - .5, 0, N - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * N + i;
    return lerp(lerp(f[k], f[k + 1], a), lerp(f[k + N], f[k + N + 1], a), b);
  }
  stamp(f, u, v, r, fn) {
    const i0 = clamp((u - r + HALF) / CELL | 0, 0, N - 1), i1 = clamp((u + r + HALF) / CELL | 0, 0, N - 1), j0 = clamp((v - r + HALF) / CELL | 0, 0, N - 1), j1 = clamp((v + r + HALF) / CELL | 0, 0, N - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = Math.hypot((i + .5) * CELL - HALF - u, (j + .5) * CELL - HALF - v) / r;
      if (q < 1) f[j * N + i] = fn(f[j * N + i], q);
    }
    this.dirty = true;
  }
  maxNear(f, u, v, r) { let m = 0; const s = r / 3; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= 9) { const x = this.at(f, u + a * s, v + b * s); if (x > m) m = x; } return m; }
  incise(u, v, c) { this.stamp(this.cut, u, v, .055 + .036 * c, (o, q) => Math.max(o, c * (1 - q * q * q * q))); }
  bore(u, v, z) { this.stamp(this.bone, u, v, .6, (o, q) => q < .9 ? Math.max(o, z) : Math.max(o, z * (1 - q) * 10)); }
  kerf(u, v) { this.stamp(this.bone, u, v, .125, (o, q) => q < .8 ? Math.max(o, 7) : o); }
  addBleeder(u, v, flow, deep) { this.bleeders.push({ u, v, flow:flow*(this.flowFactor||1), deep, on: true, temp: 37, dose: 0, how: '', acc: 0 }); }
  flow() { let q = 0; for (const b of this.bleeders) if (b.on) q += b.flow; return q; }
  // 60 Hz: emit droplets, run them downhill, stain the field.
  bleed(dt, flapOpen) {
    for (const b of this.bleeders) {
      if (!b.on) continue;
      b.acc += dt * (.5 + b.flow * .16);
      if (b.acc > 1) { b.acc -= 1; const o = this.head * 5; this.head = (this.head + 1) % DROPS; const D = this.drop; D[o] = b.u; D[o + 1] = b.v; D[o + 2] = 1.2 + this.rng.next() * 2.2; D[o + 3] = .05 + .013 * b.flow * this.rng.next(); D[o + 4] = this.rng.next() * 6.28; }
      this.stamp(this.blood, b.u, b.v, .16, (x, q) => Math.min(1, x + (1 - q) * .1));
    }
    const D = this.drop;
    for (let k = 0; k < DROPS; k++) {
      const o = k * 5; if (D[o + 2] <= 0) continue;
      D[o + 2] -= dt; D[o + 4] += dt * 3;
      D[o] += dt * (.12 + .3 * Math.sin(D[o + 4])); D[o + 1] -= dt * .75 * Math.min(1, D[o + 2]);
      if (Math.abs(D[o]) < HALF - .3 && D[o + 1] > -HALF + .3) this.stamp(this.blood, D[o], D[o + 1], D[o + 3], (x, q) => Math.min(1, x + (1 - q) * .3));
    }
  }
  wetness() { let s = 0, n = 0; for (let j = 60; j < 330; j += 3) for (let i = 70; i < 314; i += 3) { s += this.blood[j * N + i]; n++; } return s / n; }
  wetInFlap() { let s = 0, n = 0; for (let v = -2.4; v < 2.8; v += .12) for (let u = -3; u < 3; u += .12) if (insideFlap(u, v)) { s += this.at(this.blood, u, v) > .25 ? 1 : 0; n++; } return s / n; }
  pack() {
    const t = this.tex, a = this.cut, b = this.blood, c = this.char, d = this.bone, k = 255 / FULL;
    for (let i = 0, o = 0; i < N * N; i++, o += 4) { t[o] = a[i] * k; t[o + 1] = b[i] * 255; t[o + 2] = c[i] * 255; t[o + 3] = d[i] * k; }
    this.dirty = false;
  }
}

// Patient physiology: a small cardiovascular ODE integrated with classical RK4.
// state: [blood volume mL, mean arterial pressure mmHg, heart rate bpm, SpO2 %, vagal/ICP reflex 0..1]
const f = (s, q, o) => {
  const deficit = clamp((5000 - s[0]) / 5000, 0, 1);
  const pSet = 92 * (1 - 2.1 * deficit) + 26 * s[4];
  o[0] = -q / 60; o[1] = (pSet + .12 * (s[2] - 74) - s[1]) / 6; o[2] = (74 + 1.7 * (92 - s[1]) * (1 - s[4]) - 26 * s[4] - s[2]) / 4;
  o[3] = (98.2 - 30 * Math.max(0, deficit - .15) - s[3]) / 9; o[4] = -s[4] / 25;
};
class Patient {
  constructor() { this.s = new Float64Array([5000, 92, 74, 98, 0]); this.k = [0, 1, 2, 3].map(() => new Float64Array(5)); this.t = new Float64Array(5); this.loss = 0; this.phase = 0; this.time = 0; }
  step(q, dt) {
    const { s, k, t } = this;
    f(s, q, k[0]);
    for (let i = 0; i < 5; i++) t[i] = s[i] + k[0][i] * dt / 2; f(t, q, k[1]);
    for (let i = 0; i < 5; i++) t[i] = s[i] + k[1][i] * dt / 2; f(t, q, k[2]);
    for (let i = 0; i < 5; i++) t[i] = s[i] + k[2][i] * dt; f(t, q, k[3]);
    for (let i = 0; i < 5; i++) s[i] += dt / 6 * (k[0][i] + 2 * k[1][i] + 2 * k[2][i] + k[3][i]);
    s[1] = clamp(s[1], 20, 180); s[2] = clamp(s[2], 25, 190);
    this.loss = 5000 - s[0]; this.time += dt; this.phase += s[2] / 60 * dt; if (this.phase >= 1) this.phase -= 1;
  }
  get hr() { return this.s[2] + .8 * Math.sin(this.time * .9); }
  get sys() { return this.s[1] * 1.326; } get dia() { return this.s[1] * .848; }
  get spo2() { return this.s[3]; } get etco2() { return 38 + (this.s[1] - 92) * .09 + .5 * Math.sin(this.time * .5); }
  ecg(p) { const g = (c, w, a) => a * Math.exp(-((p - c) ** 2) / (2 * w * w)); return g(.16, .025, .13) + g(.262, .008, -.12) + g(.285, .009, 1.05) + g(.312, .009, -.25) + g(.5, .04, .26); }
}
return { N, resist, layerName, boneHard, boneName, Tissue, Patient, SPAN, HALF, CELL, FULL };
})();

const SIM = (() => {
// sim.js: the whole operation as one deterministic state machine. step() is called at exactly 240 Hz.
const { HZ, DT, SUB, clamp, lerp, finite, Rng, Attitude, LowPass2, Triplex, Recorder, quatFromBasis, crc32, Executive } = FSW;
const { Tissue, Patient, resist, boneHard, layerName, boneName } = TIS;

const TOOLS = [
  { id: 'probe', name: 'Probe', note: 'Landmarks', unit: 'N', lo: .1, hi: 1, max: 1.5, def: .4 },
  { id: 'scalpel', name: 'Scalpel', note: 'No. 10 blade', unit: 'N', lo: .5, hi: 2, max: 3, def: 1.45 },
  { id: 'suction', name: 'Suction', note: 'Frazier tip', unit: 'mmHg', lo: 60, hi: 150, max: 200, def: 120 },
  { id: 'cautery', name: 'Cautery', note: '60–95 °C', unit: 'W', lo: 15, hi: 30, max: 45, def: 25 },
  { id: 'clip', name: 'Clips', note: 'Scalp edge', unit: 'N', lo: .1, hi: 2, max: 3, def: 1 },
  { id: 'retractor', name: 'Retractor', note: 'Drag flap', unit: 'N', lo: .1, hi: 2.5, max: 4, def: 1.5 },
  { id: 'drill', name: 'Drill', note: 'Burr holes', unit: 'N', lo: 5, hi: 13, max: 20, def: 10 },
  { id: 'saw', name: 'Craniotome', note: 'Join holes', unit: 'N', lo: 1, hi: 5, max: 8, def: 3 }];
const T = Object.fromEntries(TOOLS.map((t, i) => [t.id, i]));
const PHASES = [
  { name: 'Landmarks', goal: 'Touch the pterion, then the superior temporal line', tool: T.probe },
  { name: 'Skin and galea', goal: 'Incise along the dashed line to 4.0 mm', tool: T.scalpel },
  { name: 'Scalp bleeders', goal: 'Seal every bleeding point on the scalp edge', tool: T.cautery },
  { name: 'Scalp flap', goal: 'Drag the flap down toward the ear', tool: T.retractor },
  { name: 'Burr holes', goal: 'Drill four holes and stop at breakthrough', tool: T.drill },
  { name: 'Bone flap', goal: 'Cut from hole to hole, then lift the bone', tool: T.saw },
  { name: 'Dura', goal: 'Seal the dural bleeders and clear the field', tool: T.cautery },
  { name: 'Debrief', goal: 'Operation complete', tool: T.probe }];
const MODES = ['STANDBY', 'OPERATE', 'HOLD', 'COMPLETE'];

const M = .08, KT = .9, KV = .35, BV = .0106, BN = .012; // kg, N/mm, N/mm, N s/mm, N s/mm

class Sim {
  constructor(seed = 1989, opt = {}) {
    this.rng = new Rng(seed); this.tissue = new Tissue(this.rng);
    this.training=new CaseRun(opt.assignment||{key:'standard',seed,fault:'none',after:25});
    this.boneMm=this.training.preset.bone;this.tissue.flowFactor=this.training.preset.flow; this.patient = new Patient();
    this.enc = new Triplex(new Rng(seed ^ 0x5bd1)); this.att = new Attitude(); this.lpU = new LowPass2(4.5); this.lpV = new LowPass2(4.5);
    this.rec = new Recorder(opt.cap);
    this.cmd = { u: 1.5, v: 3.4, engage: false, level: TOOLS[0].def }; // operator input, the only way in
    this.tool = 0; this.phase = 0; this.frame = 0; this.mode = 0; this.assist = { tremor: true, clutch: true };
    this.pos = new Float64Array([1.5, 3.4]); this.vel = new Float64Array(2); this.d = -9; this.vd = 0; this.c = 0;
    this.fn = 0; this.fs = 0; this.fh = 0; this.speed = 0; this.grab = null; this.lock = null; this.engaged = false; this.wasEng = false;
    this.tan = [1, 0]; this.qt = new Float64Array([0, 0, 0, 1]); this.tip = [0, 0, 0]; this.nrm = [0, 0, 1];
    this.flap = 0; this.flapV = 0; this.flapT = 0; this.lift = 0; this.tension = 0;
    this.marks = [null, null]; this.clips = []; this.burr = [0, 0, 0, 0]; this.temp = 37; this.linkOut = 0; this.wdt = 0;
    this.sites = [.07, .19, .32, .43, .55, .66, .8, .92].map(f => Math.round(f * 159)); this.opened = new Set();
    this.prog = { cut: 0, kerf: 0, burr: 0 }; this.log = []; this.auto = false; this.autoFrames = 0; this.ap = {}; this.on = () => {};
    this.m = { path: 0, ideal: 0, over: 0, contact: 0, dev2: 0, devN: 0, trem: 0, jerk: 0, deep: 0, chars: 0, tears: 0, dura: 0, landmark: [], wrong: 0, peak: 0, tear: 1, econ: 1 }; this.win = { u: 0, v: 0, s: 0, n: 0 };
    this.hp = [0, 0]; this.pa = [0, 0]; this.pv = [0, 0];
    A.uvPoint(this.pos[0], this.pos[1], 0, this.tip); this.pose(0); this.att.q.set(this.qt);
  }
  get time() { return this.frame * DT; }
  say(kind, text) { const e = { t: this.time, kind, text }; this.log.push(e); if (this.log.length > 200) this.log.shift(); this.on(e); }
  pick(i) { if (i === this.tool || !TOOLS[i]) return; this.tool = i; this.cmd.engage = false; this.cmd.level = TOOLS[i].def; this.c = 0; this.grab = null; this.lock = null; this.temp = 37; }
  go(p) { this.phase = p; this.ap = {}; this.on({ kind: 'phase', phase: p }); }
  fault(k) { if (k === 'link') { this.linkOut = 2.5; this.say('warn', 'Fault injected: control link lost'); } else { this.enc.inject(1); this.say('warn', 'Fault injected: encoder lane B is drifting'); } }

  step() {
    if (this.mode === 3) return;
    const c = this.cmd;
    if (this.auto) { this.autopilot(); this.autoFrames++; }
    // 1. Input conditioning: range check, tremor, triplex vote, filter
    let u = clamp(finite(c.u, 0), -6.6, 6.6), v = clamp(finite(c.v, 0), -6.6, 6.6); const lim = TOOLS[this.tool]; c.level = clamp(finite(c.level, lim.def), 0, lim.max);
    const t = this.time, env = .011 * (1 + .5 * Math.sin(t * 1.7));
    u += env * Math.sin(t * 56.5) + .004 * Math.sin(t * 71); v += env * Math.cos(t * 59.7);
    const before = this.enc.isolated, o = this.enc.step(u, v);
    if (this.enc.isolated > before) this.say('info', 'Voter isolated a failed encoder lane; control continues on the rest');
    let tu = o[0], tv = o[1]; const fu = this.lpU.step(tu), fv = this.lpV.step(tv); if (this.assist.tremor) { tu = fu; tv = fv; }
    // 2. Link watchdog: 50 ms without a heartbeat forces a safe hold
    if (this.linkOut > 0) { this.linkOut -= DT; this.wdt++; if (this.linkOut <= 0) { this.wdt = 0; this.say('info', 'Control link restored; press again to resume'); this.needRelease = true; } }
    const held = this.wdt > 12; if (held && this.mode !== 2) this.say('warn', 'Watchdog tripped: instrument retracted to safe hold');
    if (!c.engage) this.needRelease = false;
    this.engaged = c.engage && !held && !this.needRelease;
    this.mode = held ? 2 : this.phase || this.engaged || this.marks[0] ? 1 : 0;
    // 3. Physics at 960 Hz
    if (this.engaged && !this.wasEng) this.touch();
    const pu = this.pos[0], pv = this.pos[1];
    for (let i = 0; i < SUB; i++) this.dyn(tu, tv, DT / SUB);
    // 4. Tool effects
    this.training.step(this,T,A,lim,DT);
    if(!this.training.hold)this.effect(); this.wasEng = this.engaged;
    // 5. Metrics
    const du = (this.pos[0] - pu) * 10, dv = (this.pos[1] - pv) * 10, ds = Math.hypot(du, dv);
    const vx = du * HZ, vy = dv * HZ, m = this.m, on = this.engaged && this.fn > .05;
    for (let k = 0; k < 2; k++) { const w = k ? vy : vx; this.hp[k] = lerp(this.hp[k], w, .12); const ac = (w - this.pv[k]) * HZ; if (on && (this.tool === T.scalpel || this.tool === T.saw)) m.trem = lerp(m.trem, Math.abs(w - this.hp[k]), .004),  m.jerk = lerp(m.jerk, Math.abs(ac - this.pa[k]) * HZ / 1e3, .004); this.pa[k] = ac; this.pv[k] = w; }
    if (on) { m.path += ds; m.contact += DT; const g = this.tool === T.cautery || this.tool === T.suction ? c.level : this.fn; if (g > lim.hi * 1.02) m.over += DT;
      m.peak = Math.max(m.peak, this.tool === T.drill ? 0 : this.fn);
      if (this.tool === T.scalpel) m.tear = clamp(m.tear + (this.fn > 2 ? (this.fn - 2) * 14 : -.4) * DT, 1, 99); // tear risk climbs above the 2.0 N envelope
      const W = this.win; if (!W.n) { W.u = this.pos[0]; W.v = this.pos[1]; W.s = 0; } W.s += ds; // economy: chord over arc, half-second windows
      if (++W.n >= 120) { if (W.s > 4) m.econ = lerp(m.econ, clamp(Math.hypot(this.pos[0] - W.u, this.pos[1] - W.v) * 10 / W.s, 0, 1), .15); W.n = 0; } } else this.win.n = 0;
    if (this.speed > 3) { const r = 1 / Math.hypot(this.vel[0], this.vel[1]); this.tan[0] = lerp(this.tan[0], this.vel[0] * r, .06); this.tan[1] = lerp(this.tan[1], this.vel[1] * r, .06); }
    // 6. Attitude and slower rate groups
    this.pose(DT);
    if (this.frame % 4 === 0) { this.patient.step(this.tissue.flow(), 4 * DT); this.tissue.bleed(4 * DT); this.flapDyn(4 * DT); }
    if (this.frame % 24 === 0) this.procedure();
    // 7. Telemetry
    const b = this.rec.b, r = this.rec.row(), P = this.patient;
    b[r] = t; b[r + 1] = this.pos[0] * 10; b[r + 2] = this.pos[1] * 10; b[r + 3] = this.depth; b[r + 4] = this.fn; b[r + 5] = this.fs; b[r + 6] = this.speed; b[r + 7] = this.tool; b[r + 8] = this.phase; b[r + 9] = +this.engaged; b[r + 10] = P.hr; b[r + 11] = P.s[1]; b[r + 12] = P.loss; b[r + 13] = this.mode;
    this.frame++;
  }
  get depth() { return this.tool === T.drill ? this.z || 0 : this.tool === T.scalpel ? this.c : Math.max(0, this.d); }
  get layer() { return this.tool === T.drill || this.tool === T.saw ? boneName((this.z||0)*6.5/this.boneMm) : this.tool === T.scalpel ? layerName(this.c) : ''; }

  dyn(tu, tv, dt) {
    const p = this.pos, w = this.vel, sc = this.tool === T.scalpel, dr = this.tool === T.drill;
    if (this.lock) { tu = this.lock[0]; tv = this.lock[1]; }
    // lateral: virtual coupling (spring-damper) between hand and instrument, minus tissue drag
    this.speed = Math.hypot(w[0], w[1]);
    let ex = (tu - p[0]) * 10, ey = (tv - p[1]) * 10; const cap = this.tool === T.saw && this.engaged ? 1.2 : 14, e = Math.hypot(ex, ey); if (e > cap) { ex *= cap / e; ey *= cap / e; }
    const fsN = (sc ? .12 * this.fn + .045 * this.c : this.tool === T.saw ? .05 * this.fn : .04 * this.fn), g = fsN / (this.speed + 2);
    this.fs = fsN * this.speed / (this.speed + 2);
    w[0] += (KV * ex - (BV + g) * w[0]) / M * 1000 * dt; w[1] += (KV * ey - (BV + g) * w[1]) / M * 1000 * dt;
    p[0] += w[0] * dt / 10; p[1] += w[1] * dt / 10;
    // normal: hand force against the tissue
    const want = this.engaged ? (this.tool === T.suction || this.tool === T.cautery ? .3 : this.tool === T.probe ? .4 : this.cmd.level) : 0;
    this.fh = lerp(this.fh, want, dt / .06);
    const floor = sc ? this.c : dr ? 0 : 0, k = dr ? 6 : KT;
    this.fn = this.d > floor ? k * (this.d - floor) : 0;
    const lift = this.engaged ? 0 : .15 * (-9 - this.d);
    this.vd += (this.fh + lift - this.fn - BN * this.vd * (dr ? 4 : 1)) / M * 1000 * dt; this.d += this.vd * dt;
    if (!sc) return;
    if (this.fn > 0) {
      const old = this.tissue.at(this.tissue.cut, p[0], p[1]);
      const R = resist(this.c) - .1 * resist(Math.min(this.c, old));
      this.c = Math.max(0, this.c + 1.6 * this.speed * (this.fn - R) * dt); // slicing, not stabbing: depth needs travel
      if (this.c < old) this.c += (old - this.c) * Math.min(1, 40 * dt);
    } else if (!this.engaged) this.c = 0;
  }

  touch() { // rising edge of contact
    const [u, v] = this.pos, t = this.tissue;
    if (this.tool === T.probe) this.needMark = true;
    if (this.tool === T.retractor) this.grab = { v: this.cmd.v, f: this.flap, l: this.lift };
    if (this.tool === T.clip) this.needClip = true;
    if (this.tool === T.drill) {
      if (this.flap < .8) { this.m.wrong++; this.say('warn', 'Raise the scalp flap before drilling'); this.cmd.engage = this.engaged = false; }
      else { let q = [this.cmd.u, this.cmd.v]; for (const b of A.BURRS) if (Math.hypot(b[0] - q[0], b[1] - q[1]) < .5) q = b; this.lock = q; this.z = t.at(t.bone, q[0], q[1]); this.through = this.z >= this.boneMm; }
    }
  }

  effect() {
    const t = this.tissue, [u, v] = this.pos, m = this.m, on = this.engaged && this.fn > .02;
    if (!this.engaged) { this.lock = null; if (this.tool === T.drill) this.z = 0; }
    if (this.tool === T.probe && this.needMark && this.fn > .2 && this.speed < 60) {
      this.needMark = false; if (this.phase > 0) return;
      const i = this.marks[0] ? 1 : 0; let e;
      if (!i) e = Math.hypot(u - A.PTERION[0], v - A.PTERION[1]) * 10; else { A.nearest(A.TEMPORAL_LINE, u, v); e = A.nearest.d * 10; }
      if (e < 9) { this.marks[i] = [u, v]; m.landmark.push(e); this.say('good', `${i ? 'Superior temporal line' : 'Pterion'} verified, ${e.toFixed(1)} mm off`); }
      else { m.wrong++; this.say('warn', `That point is ${e.toFixed(0)} mm from the ${i ? 'superior temporal line' : 'pterion'}`); }
    }
    if (this.tool === T.scalpel && on && this.flap < .02 && this.c > .05 && this.speed > 1) {
      t.incise(u, v, this.c); A.nearest(A.INCISION, u, v); m.dev2 += A.nearest.d ** 2 * 100; m.devN++; if (this.c > m.deep) { m.deep = this.c; if (this.c > 4.8 && !this.deepSaid) { this.deepSaid = 1; this.say('warn', 'Too deep: blade has reached the pericranium'); } }
    }
    if (this.tool === T.suction && on) t.stamp(t.blood, u, v, .55, (x, q) => x * (1 - .05 * this.cmd.level / 120 * (1 - q * q)));
    if (this.tool === T.cautery) {
      this.temp += (on ? this.cmd.level * 2.2 * DT : 0) - (this.temp - 37) / .9 * DT;
      if (on) {
        let best = null, bd = .55; for (const b of t.bleeders) { const d = Math.hypot(b.u - u, b.v - v); if (b.on && d < bd) { bd = d; best = b; } }
        this.target = best;
        if (best && this.temp > 60) { best.dose += DT; if (best.dose > .7) { best.on = false; best.how = 'sealed'; t.stamp(t.char, best.u, best.v, .17, (x, q) => Math.max(x, .75 * (1 - q))); this.say('good', `Bleeder sealed, ${t.bleeders.filter(b => b.on).length} left`); } }
        if (this.temp > 98) { m.chars += DT; t.stamp(t.char, u, v, .2, (x, q) => Math.min(1, x + (1 - q) * .02)); if (!this.charSaid) { this.charSaid = 1; this.say('warn', 'Tip above 98 °C: tissue is charring. Lower the power'); } }
      }
    }
    if (this.tool === T.clip && this.needClip && on) {
      this.needClip = false; const k = A.nearest(A.INCISION, u, v);
      if (A.nearest.d < .7 && this.prog.cut > .3) { const p = A.INCISION[k]; this.clips.push({ u: p[0], v: p[1], k }); let n = 0; for (const b of t.bleeders) if (b.on && !b.deep && Math.hypot(b.u - p[0], b.v - p[1]) < .7) { b.on = false; b.how = 'clipped'; n++; } this.say(n ? 'good' : 'info', n ? `Clip placed, ${t.bleeders.filter(b => b.on).length} bleeders left` : 'Clip placed, no bleeder under it'); }
      else this.say('info', 'Clips grip the cut scalp edge');
    }
    if (this.tool === T.retractor && this.grab && this.engaged) {
      const dv = (this.grab.v - this.cmd.v);
      if (this.phase >= 3 && this.flap < .97) this.flapT = clamp(this.grab.f + dv / 3.6, 0, 1);
      else if (this.phase === 5 && this.prog.kerf > .985) this.lift = Math.max(this.lift, clamp(this.grab.l + Math.abs(dv) / (2.2*this.training.preset.adhesion), 0, 1));
      else if (this.phase < 3 && !this.retSaid) { this.retSaid = 1; this.say('info', 'Finish the incision and stop the bleeding before lifting the flap'); }
    } else this.grab = null;
    if (this.tool === T.drill && this.lock && on) {
      const F = this.fn;
      if (!this.through) { this.z += Math.max(0, F - 2) * .12 / boneHard(this.z*6.5/this.boneMm) * DT; if (this.z >= this.boneMm) { this.through = true; this.say('good', this.assist.clutch ? 'Breakthrough: clutch released the bit' : 'Breakthrough: ease off now'); } }
      else if (!this.assist.clutch) { this.z += F * .35 * DT; if (this.z > this.boneMm+1.5 && !this.hitDura) { this.hitDura = 1; m.dura++; this.patient.s[4] = 1; this.say('warn', 'Bit plunged into the dura'); } }
      if (this.frame % 4 === 0) t.bore(this.lock[0], this.lock[1], Math.min(this.z, 7.9));
    }
    if (this.tool === T.saw && on) {
      if (this.phase < 5) { if (!this.sawSaid) { this.sawSaid = 1; this.say('info', 'The craniotome footplate needs burr holes first'); } }
      else { this.z = this.boneMm; if (t.maxNear(t.bone, u, v, .24) >= this.boneMm - .1) { t.kerf(u, v); A.nearest(A.KERF, u, v); m.dev2 += A.nearest.d ** 2 * 100; m.devN++; } else if (!this.sawHole) { this.sawHole = 1; this.say('info', 'Start inside a burr hole so the footplate can pass under the bone'); } }
    }
  }

  flapDyn(dt) { // flap opening as a damped second-order hinge; the bone chain in rig.js follows it
    if (this.flap > .9 && !this.grab) this.flapT = 1;
    const e = this.flapT - this.flap; this.tension = this.grab && this.phase === 3 ? 4.2 * Math.abs(e) + .5 : 0;
    this.flapV += (38 * e - 11 * this.flapV) * dt; this.flap = clamp(this.flap + this.flapV * dt, 0, 1.03);
    if (this.tension > 3.2) { this.m.tears += dt; this.m.tear = clamp(this.m.tear + 30 * dt, 1, 99); if (!this.tearSaid) { this.tearSaid = 1; this.say('warn', 'Flap tension is high: pull more slowly'); } }
    if (this.lift > .55 && !this.grab) this.lift = Math.min(1, this.lift + dt * 1.2);
  }

  procedure() { // 10 Hz: progress and phase logic
    const t = this.tissue, p = this.prog;
    if (this.phase <= 2) {
      let n = 0; for (let i = 0; i < 160; i++) { const c = A.INCISION[i], d = t.maxNear(t.cut, c[0], c[1], .3); if (d > 3.4) n++;
        const s = this.sites.indexOf(i); if (s >= 0 && d > 2.4 && !this.opened.has(i)) { this.opened.add(i); const a = A.flapEdge(i / 159, 0); const j = Math.min(158, Math.max(1, i)), q = A.INCISION[j + 1], r = A.INCISION[j - 1], l = Math.hypot(q[0] - r[0], q[1] - r[1]); t.addBleeder(c[0] - (q[1] - r[1]) / l * .16, c[1] + (q[0] - r[0]) / l * .16, 3 + 6 * this.rng.next(), false); } }
      p.cut = n / 160;
    }
    if (this.phase === 4) { let n = 0; for (let i = 0; i < 4; i++) { this.burr[i] = t.at(t.bone, ...A.BURRS[i]); if (this.burr[i] >= this.boneMm - .05) n++; } p.burr = n / 4; }
    if (this.phase === 5) { let n = 0; for (const c of A.KERF) if (t.maxNear(t.bone, c[0], c[1], .2) >= this.boneMm-.1) n++; p.kerf = n / 160; if (p.kerf > .985 && !this.kerfSaid) { this.kerfSaid = 1; this.say('good', 'Bone flap is free: take the retractor and drag it off'); } }
    if(this.training.hold||t.bleeders.some(b=>b.injury&&(b.on||t.at(t.blood,b.u,b.v)>.25)))return;
    const act = t.bleeders.filter(b => b.on).length;
    if (this.phase === 0 && this.marks[1]) this.go(1);
    else if (this.phase === 1 && p.cut > .945) { this.say('good', 'Incision complete through skin and galea'); this.go(2); }
    else if (this.phase === 2 && !act) this.go(3);
    else if (this.phase === 3 && this.flap > .93 && !this.grab) { this.say('good', 'Flap held by the second arm'); this.go(4); }
    else if (this.phase === 4 && p.burr === 1 && !this.engaged) this.go(5);
    else if (this.phase === 5 && this.lift >= 1) { this.go(6); t.addBleeder(-1.1, .9, 2.4, true); t.addBleeder(.5, -.35, 3, true); t.addBleeder(1.2, 1, 2, true); }
    else if (this.phase === 6 && !act && t.wetInFlap() < .06) this.finish();
  }
  finish() { if (this.mode === 3) return; this.auto = false; this.done = this.phase >= 6; this.go(7); this.mode = 3; }

  pose() {
    const inBone = this.flap > .5 && A.insideFlap(this.pos[0], this.pos[1]), base = (inBone ? this.lift > .5 && A.insideBone(this.pos[0], this.pos[1]) ? A.DURA : A.BONE_TOP : 0);
    this.base = lerp(this.base ?? base, base, .08);
    const p = A.uvPoint(this.pos[0], this.pos[1], this.base, this.tip); A.normalAt(p, this.nrm);
    const n = this.nrm, z = this.tool === T.drill && this.engaged ? this.z || 0 : this.d; for (let i = 0; i < 3; i++) p[i] -= n[i] * z / 10;
    // instrument attitude: long axis leans up and toward the surgeon's right; the edge follows travel
    const lean = this.tool === T.drill ? .12 : this.tool === T.saw ? .3 : .85, Y = [0, 0, 0], X = [0, 0, 0];
    for (let i = 0; i < 3; i++) { Y[i] = n[i] + lean * (.8 * A.U0[i] + .5 * A.V0[i]); X[i] = this.tan[0] * A.U0[i] + this.tan[1] * A.V0[i]; }
    let l = 1 / Math.hypot(...Y); for (let i = 0; i < 3; i++) Y[i] *= l;
    const k = X[0] * Y[0] + X[1] * Y[1] + X[2] * Y[2]; for (let i = 0; i < 3; i++) X[i] -= k * Y[i]; l = Math.hypot(...X); if (l < .05) return this.att.step(this.qt, DT); for (let i = 0; i < 3; i++) X[i] /= l;
    quatFromBasis(this.qt, X, Y, [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]);
    this.att.step(this.qt, DT);
  }

  // Where the next action belongs, for the guide ring.
  target_uv() {
    const t = this.tissue, near = (C, f, r, z) => { const k = A.nearest(C, this.pos[0], this.pos[1]), n = C.length; for (let j = 0; j < n; j++) { const i = (k + j) % n; if (t.maxNear(f, C[i][0], C[i][1], r) < z) return C[i]; } return null; };
    if (this.phase === 0) return this.marks[0] ? A.TEMPORAL_LINE[26] : A.PTERION;
    if (this.phase === 1) return near(A.INCISION, t.cut, .3, 3.4);
    if (this.phase === 2 || this.phase === 6) { const b = t.bleeders.find(b => b.on); return b ? [b.u, b.v] : null; }
    if (this.phase === 3) return [0, 2.4 - 3.6 * this.flap];
    if (this.phase === 4) { const i = this.burr.findIndex(z => z < this.boneMm - .05); return i < 0 ? null : A.BURRS[i]; }
    if (this.phase === 5) return this.prog.kerf > .985 ? [0, .3] : near(A.KERF, t.bone, .2, 6.4);
    return null;
  }

  // Autopilot: flies the current step through the same input path as a human hand.
  autopilot() {
    const a = this.ap, c = this.cmd, t = this.tissue, goto = (u, v, s) => { const du = u - c.u, dv = v - c.v, l = Math.hypot(du, dv), k = Math.min(1, s * DT / (l || 1)); c.u += du * k; c.v += dv * k; return l < .02 && Math.hypot(this.pos[0] - u, this.pos[1] - v) < .08; };
    const use = i => { if (this.tool !== i) { this.pick(i); a.st = 0; } };
    a.st ??= 0; a.w = (a.w || 0) + 1;
    if (this.phase === 0) { use(T.probe); const g = this.marks[0] ? A.TEMPORAL_LINE[26] : A.PTERION; if (this.speed < 1 && goto(...g, 7)) { if (a.w > 110) { c.engage = !c.engage; a.w = 0; } } else { goto(...g, 7); if (Math.hypot(c.u - g[0], c.v - g[1]) > .1) c.engage = false; } }
    else if (this.phase === 1) { use(T.scalpel); c.level = 1.45; if (!a.st) { c.engage = false; a.i = 0; if (goto(...A.INCISION[0], 8) && this.speed < 2) { a.st = 1; c.engage = true; a.w = 0; } }
      else if (a.w > 60) { if (goto(...A.INCISION[a.i | 0], 2.7) || Math.hypot(c.u - A.INCISION[a.i | 0][0], c.v - A.INCISION[a.i | 0][1]) < .05) { if (a.i < 159) a.i++; else if (a.w > 100) { a.e = (a.e || 0) + 1; if (a.e > 40) { a.e = 0; a.st = 0; } } } } }
    else if (this.phase === 2 || this.phase === 6) {
      const b = t.bleeders.find(b => b.on);
      if (b) { use(T.cautery); c.level = 25; if (goto(b.u, b.v, 9)) c.engage = true; else if (Math.hypot(b.u - c.u, b.v - c.v) > .1) c.engage = false; a.s = 0; }
      else { use(T.suction); c.engage = true; a.s = (a.s || 0) + DT; const w = a.s * .16 % 1, r = Math.floor(w * 12); goto((r & 1 ? 1 : -1) * 2.7, 2.4 - r * .4, 9); } }
    else if (this.phase === 3) { use(T.retractor); if (!a.st) { if (goto(0, 2.4, 8)) { c.engage = true; a.st = 1; a.w = 0; } } else if (a.w > 50) { if (goto(0, -1.6, 1.7) || this.flap > .96) c.engage = false; } }
    else if (this.phase === 4) { use(T.drill); c.level = 7; const i = this.burr.findIndex(z => z < this.boneMm - .05); if (i < 0) { c.engage = false; return; } if (c.engage) { if (this.through) { c.engage = false; a.w = 0; } } else if (a.w > 40 && goto(...A.BURRS[i], 7)) c.engage = true; }
    else if (this.phase === 5) { if (this.prog.kerf <= .985) { use(T.saw); if (!a.st) { a.i = 0; c.engage = false; if (goto(...A.KERF[0], 7)) { a.st = 1; c.engage = true; a.w = 0; } } else if (a.w > 60) { const k = A.KERF[(a.i | 0) % 160]; goto(...k, 1.9); if (Math.hypot(this.pos[0] - k[0], this.pos[1] - k[1]) < .2) a.i++; } }
      else { use(T.retractor); if (!a.st) { if (goto(0, .3, 7)) { c.engage = true; a.st = 1; a.w = 0; } } else if (a.w > 50 && goto(0, 2.6, 2)) c.engage = false; } }
  }

  // Technique score: five 0-5 scales in the style of OSATS, computed from the recording. Not a validated assessment.
  score() {
    const m = this.m, P = this.patient, f = x => clamp(x, 0, 5), dev = m.devN ? Math.sqrt(m.dev2 / m.devN) : 0, over = m.contact ? m.over / m.contact : 0;
    const s = [
      ['Respect for tissue', f(5 - this.training.penalty - 14 * over - 2 * Math.max(0, m.deep - 4.8) - m.chars - 1.5 * m.tears - 3 * m.dura), `${(over * 100).toFixed(0)}% of contact over the force limit, deepest cut ${m.deep.toFixed(1)} mm`],
      ['Accuracy', f(5 - 1.1 * Math.max(0, dev - .4) - .25 * m.wrong - .06 * m.landmark.reduce((a, b) => a + b, 0)), `${dev.toFixed(1)} mm RMS from the planned line`],
      ['Steadiness', f(5.4 - .2 * m.trem - .06 * m.jerk), `Tremor index ${m.trem.toFixed(2)} mm/s, jerk ${m.jerk.toFixed(2)} m/s³`],
      ['Bleeding control', f(5.3 - P.loss / 45), `${P.loss.toFixed(0)} mL lost`],
      ['Time and motion', f(5.6 - this.training.late - Math.max(0, this.time - 120) / 110 - 3 * Math.max(0, .85 - m.econ)), `${(m.econ * 100).toFixed(0)}% path economy, ${Math.floor(this.time / 60)} min ${Math.floor(this.time % 60)} s on the clock`]];
    const progress=this.mode===3&&(!this.done||this.manualEnd)?(this.stopAt||0)/7:1;
    const cap=this.training.hold||this.training.hemo.state.criticalBleed||this.tissue.bleeders.some(b=>b.on)?79:100;
    const raw=s.reduce((a,r)=>a+r[1],0)*4;
    return {rows:s, pct:Math.min(raw*progress,cap),factor:raw>0?Math.min(progress,cap/raw):0};
  }
  hash() { let h = crc32(new Uint8Array(this.rec.b.buffer, 0, Math.min(this.rec.n, this.rec.cap) * this.rec.w * 4)); return h.toString(16).padStart(8, '0'); }
}

// Built-in test, run at power-up like any avionics box.
function selfTest() {
  const R = [], T_ = (n, ok, d) => R.push({ n, ok: !!ok, d });
  T_('CRC-32', crc32(new TextEncoder().encode('123456789')) === 0xCBF43926, 'check value cbf43926');
  const at = new Attitude(), g = new Float64Array([.5, .5, .5, .5]); for (let i = 0; i < 480; i++) at.step(g, DT); T_('Attitude loop', at.err < .01 && Math.abs(Math.hypot(...at.q) - 1) < 1e-9, `${(at.err * 57.3).toFixed(3)}° error after 2 s`);
  const tr = new Triplex(new Rng(7)); tr.inject(1); let e = 0, k = 0; for (; k < 480; k++) { tr.step(1, 1); e = Math.max(e, Math.abs(tr.out[0] - 1)); } T_('Triplex voter', !tr.ok[1] && tr.ok[0] && tr.ok[2] && e < .03, `drifting lane cut off, ${(e * 10).toFixed(2)} mm peak error`);
  const p = new Patient(); for (let i = 0; i < 3600; i++) p.step(60, 1 / 60); T_('RK4 physiology', Math.abs(p.loss - 60) < .001, '60 mL/min for 60 s = 60.000 mL');
  const run = () => { const s = new Sim(42, { cap: 1400 }); s.phase = 1; s.auto = true; for (let i = 0; i < 1400; i++) s.step(); return s; }, a = run(), b = run();
  T_('Tissue model', a.c > 3.3 && a.c < 4.2, `1.45 N slices to ${a.c.toFixed(2)} mm`);
  T_('Determinism', a.hash() === b.hash(), `two runs, same hash ${a.hash()}`);
  return R;
}
return { TOOLS, T, PHASES, MODES, Sim, selfTest };
})();
export {A,TIS,SIM};
