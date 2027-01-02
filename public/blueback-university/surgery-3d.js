// build/surgery-3d/fsw.js
var HZ = 240;
var DT = 1 / HZ;
var SUB = 4;
var clamp = (x, a2, b2) => x < a2 ? a2 : x > b2 ? b2 : x;
var lerp = (a2, b2, t) => a2 + (b2 - a2) * t;
var finite = (x, safe) => Number.isFinite(x) ? x : safe;
var Rng = class {
  constructor(seed) {
    this.s = seed | 0 || 1;
  }
  next() {
    let s = this.s;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    this.s = s | 0;
    return (s >>> 0) / 4294967296;
  }
  gauss() {
    return (this.next() + this.next() + this.next() + this.next() - 2) * 1.7320508;
  }
};
var CRC_T = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c2 = n;
  for (let k = 0; k < 8; k++) c2 = c2 & 1 ? 3988292384 ^ c2 >>> 1 : c2 >>> 1;
  CRC_T[n] = c2 >>> 0;
}
function crc32(bytes, crc = 0) {
  let c2 = ~crc >>> 0;
  for (let i = 0; i < bytes.length; i++) c2 = CRC_T[(c2 ^ bytes[i]) & 255] ^ c2 >>> 8;
  return ~c2 >>> 0;
}
function quatNorm(q) {
  const n = 1 / (Math.hypot(q[0], q[1], q[2], q[3]) || 1);
  q[0] *= n;
  q[1] *= n;
  q[2] *= n;
  q[3] *= n;
  return q;
}
function quatFromBasis(out2, X, Y, Z) {
  const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2], t = m00 + m11 + m22;
  let s;
  if (t > 0) {
    s = 0.5 / Math.sqrt(t + 1);
    out2[3] = 0.25 / s;
    out2[0] = (m21 - m12) * s;
    out2[1] = (m02 - m20) * s;
    out2[2] = (m10 - m01) * s;
  } else if (m00 > m11 && m00 > m22) {
    s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    out2[3] = (m21 - m12) / s;
    out2[0] = 0.25 * s;
    out2[1] = (m01 + m10) / s;
    out2[2] = (m02 + m20) / s;
  } else if (m11 > m22) {
    s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    out2[3] = (m02 - m20) / s;
    out2[0] = (m01 + m10) / s;
    out2[1] = 0.25 * s;
    out2[2] = (m12 + m21) / s;
  } else {
    s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    out2[3] = (m10 - m01) / s;
    out2[0] = (m02 + m20) / s;
    out2[1] = (m12 + m21) / s;
    out2[2] = 0.25 * s;
  }
  return quatNorm(out2);
}
var Attitude = class {
  constructor() {
    this.q = new Float64Array([0, 0, 0, 1]);
    this.w = new Float64Array(3);
    this.err = 0;
  }
  step(t, dt, kp = 260, kd = 32) {
    const q = this.q, w2 = this.w, ax = -q[0], ay = -q[1], az = -q[2], aw = q[3];
    let ex = t[3] * ax + t[0] * aw + t[1] * az - t[2] * ay, ey = t[3] * ay - t[0] * az + t[1] * aw + t[2] * ax, ez = t[3] * az + t[0] * ay - t[1] * ax + t[2] * aw, ew = t[3] * aw - t[0] * ax - t[1] * ay - t[2] * az;
    if (ew < 0) {
      ex = -ex;
      ey = -ey;
      ez = -ez;
      ew = -ew;
    }
    this.err = 2 * Math.acos(clamp(ew, -1, 1));
    w2[0] += (kp * 2 * ex - kd * w2[0]) * dt;
    w2[1] += (kp * 2 * ey - kd * w2[1]) * dt;
    w2[2] += (kp * 2 * ez - kd * w2[2]) * dt;
    const h = 0.5 * dt, x = q[0], y = q[1], z = q[2], s = q[3];
    q[0] += h * (w2[0] * s + w2[1] * z - w2[2] * y);
    q[1] += h * (w2[1] * s + w2[2] * x - w2[0] * z);
    q[2] += h * (w2[2] * s + w2[0] * y - w2[1] * x);
    q[3] += h * (-w2[0] * x - w2[1] * y - w2[2] * z);
    quatNorm(q);
  }
};
var LowPass2 = class {
  constructor(fc) {
    const k = Math.tan(Math.PI * fc / HZ), n = 1 / (1 + Math.SQRT2 * k + k * k);
    this.b = k * k * n;
    this.a1 = 2 * (k * k - 1) * n;
    this.a2 = (1 - Math.SQRT2 * k + k * k) * n;
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
  }
  reset(v) {
    this.x1 = this.x2 = this.y1 = this.y2 = v;
  }
  step(x) {
    const y = this.b * (x + 2 * this.x1 + this.x2) - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
};
var Triplex = class {
  constructor(rng) {
    this.rng = rng;
    this.v = new Float64Array(6);
    this.bad = new Int32Array(3);
    this.ok = [true, true, true];
    this.fault = [0, 0, 0];
    this.out = new Float64Array(2);
    this.isolated = 0;
  }
  inject(lane) {
    this.fault[lane] = 1e-6;
  }
  clear() {
    this.fault.fill(0);
    this.ok.fill(true);
    this.bad.fill(0);
  }
  step(u, v) {
    const L = this.v;
    for (let i = 0; i < 3; i++) {
      if (this.fault[i] > 0) this.fault[i] += 0.8 * DT;
      L[i * 2] = u + this.rng.gauss() * 15e-4 + this.fault[i];
      L[i * 2 + 1] = v + this.rng.gauss() * 15e-4 - this.fault[i] * 0.6;
    }
    this.out[0] = this.vote(0);
    this.out[1] = this.vote(1);
    for (let i = 0; i < 3; i++) {
      if (!this.ok[i]) continue;
      const miss = Math.abs(L[i * 2] - this.out[0]) + Math.abs(L[i * 2 + 1] - this.out[1]) > 0.06;
      this.bad[i] = miss ? this.bad[i] + 1 : Math.max(0, this.bad[i] - 1);
      if (this.bad[i] > 12) {
        this.ok[i] = false;
        this.isolated++;
      }
    }
    return this.out;
  }
  vote(k) {
    const a2 = this.v[k], b2 = this.v[2 + k], c2 = this.v[4 + k], o = this.ok, n = o[0] + o[1] + o[2];
    if (n === 3) return Math.max(Math.min(a2, b2), Math.min(Math.max(a2, b2), c2));
    if (n === 0) return b2;
    return ((o[0] ? a2 : 0) + (o[1] ? b2 : 0) + (o[2] ? c2 : 0)) / n;
  }
};
var Executive = class {
  constructor(step) {
    this.stepFn = step;
    this.acc = 0;
    this.frame = 0;
    this.overruns = 0;
    this.load = 0;
  }
  advance(wall, maxSteps = 24) {
    this.acc += clamp(finite(wall, 0), 0, 1);
    let n = 0;
    const t0 = performance.now();
    while (this.acc >= DT && n < maxSteps) {
      this.stepFn();
      this.acc -= DT;
      this.frame++;
      n++;
    }
    if (this.acc >= DT) {
      this.overruns++;
      this.acc = 0;
    }
    if (n) this.load = lerp(this.load, (performance.now() - t0) / (n * DT * 1e3), 0.05);
    return n;
  }
};
var FIELDS = ["t", "u_mm", "v_mm", "depth_mm", "fn_N", "fs_N", "speed_mm_s", "tool", "phase", "engaged", "hr", "map", "loss_mL", "mode"];
var Recorder = class {
  constructor(cap = HZ * 60 * 12) {
    this.cap = cap;
    this.w = FIELDS.length;
    this.b = new Float32Array(cap * this.w);
    this.n = 0;
  }
  row() {
    return this.n++ % this.cap * this.w;
  }
  head(meta) {
    const m = Math.min(this.n, this.cap);
    return { schema: "blueback.or.kinematics.v2", hz: HZ, fields: FIELDS, frames: m, first_frame: this.n - m, ...meta };
  }
  json(meta, metrics2) {
    const h = this.head(meta), rows = [];
    for (let i = 0; i < h.frames; i++) {
      const o = (h.first_frame + i) % this.cap * this.w;
      rows.push(Array.from(this.b.subarray(o, o + this.w), (x) => +x.toFixed(4)));
    }
    return JSON.stringify({ ...h, metrics: metrics2, rows });
  }
  ndjson(meta) {
    const enc = new TextEncoder(), out2 = [], m = Math.min(this.n, this.cap), first = this.n - m;
    out2.push(JSON.stringify({ ...this.head(meta), crc: 'crc32 of the "d" array text' }));
    for (let i = 0; i < m; i++) {
      const o = (first + i) % this.cap * this.w, d = JSON.stringify(Array.from(this.b.subarray(o, o + this.w), (x) => +x.toFixed(4)));
      out2.push(`{"f":${first + i},"d":${d},"crc":"${crc32(enc.encode(d)).toString(16).padStart(8, "0")}"}`);
    }
    return out2.join("\n") + "\n";
  }
};

// build/surgery-3d/anatomy.js
var ell = (x, y, z, a2, b2, c2, r, s, t) => {
  x -= a2;
  y -= b2;
  z -= c2;
  const X = x / r, Y = y / s, Z = z / t, k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.sqrt(X * X / (r * r) + Y * Y / (s * s) + Z * Z / (t * t));
  return k1 < 1e-9 ? -Math.min(r, s, t) : k0 * (k0 - 1) / k1;
};
var smin = (a2, b2, k) => {
  const h = Math.max(k - Math.abs(a2 - b2), 0) / k;
  return Math.min(a2, b2) - h * h * k * 0.25;
};
var smax = (a2, b2, k) => -smin(-a2, -b2, k);
function headSDF(x, y, z) {
  const Z = Math.abs(z);
  let d = ell(x, y, z, -1, 1.2, 0, 9.4, 7.9, 7.3);
  if (x > -2 || y < 2) {
    d = smin(d, ell(x, y, z, 3.4, 1.9, 0, 5.3, 5.2, 5.9), 2);
    d = smin(d, ell(x, y, z, 3.6, -4.6, 0, 4.9, 6, 5.3), 2.4);
    d = smin(d, ell(x, y, z, 3.4, -8.4, 0, 5, 2.8, 4.4), 2);
    d = smin(d, ell(x, y, Z, 5.2, -3.3, 4.2, 2.6, 1.1, 1.3), 1.6);
    d = smin(d, ell(x, y, Z, 7.7, 0.35, 2.7, 1.1, 0.7, 2.5), 1.3);
    d = smax(d, -ell(x, y, Z, 8.6, -1.3, 3.3, 1.35, 0.9, 1.7), 0.9);
    d = smin(d, ell(x, y, Z, 6.5, -1.4, 3.2, 1.4, 1.15, 1.45), 0.25);
    d = smin(d, ell(x, y, z, 8.6, -2.6, 0, 1.3, 2.3, 0.75), 0.9);
    d = smin(d, ell(x, y, z, 9.6, -4.1, 0, 1.25, 0.95, 1.15), 0.8);
    d = smin(d, ell(x, y, z, 7.9, -6.6, 0, 1.1, 0.9, 2.1), 0.8);
    d = smin(d, ell(x, y, z, -3, -9, 0, 5.2, 9, 5), 2.5);
  }
  return d;
}
function surfT(dx, dy, dz, depth = 0) {
  let t = 22;
  for (let i = 0; i < 90; i++) {
    const d = headSDF(dx * t, dy * t, dz * t) + depth;
    if (d < 8e-4) break;
    t -= d * 0.92;
    if (t < 1) return 1;
  }
  return t;
}
function normalAt(p, out2) {
  const e = 0.03, [x, y, z] = p;
  const a2 = headSDF(x + e, y, z) - headSDF(x - e, y, z), b2 = headSDF(x, y + e, z) - headSDF(x, y - e, z), c2 = headSDF(x, y, z + e) - headSDF(x, y, z - e), n = 1 / (Math.hypot(a2, b2, c2) || 1);
  out2[0] = a2 * n;
  out2[1] = b2 * n;
  out2[2] = c2 * n;
  return out2;
}
var nz = Math.hypot(0.04, 0.53, 0.85);
var N0 = [-0.04 / nz, 0.53 / nz, 0.85 / nz];
var vy = 1 - N0[1] * N0[1];
var vl = Math.hypot(N0[0] * N0[1], vy, N0[1] * N0[2]);
var V0 = [-N0[0] * N0[1] / vl, vy / vl, -N0[1] * N0[2] / vl];
var U0 = [V0[1] * N0[2] - V0[2] * N0[1], V0[2] * N0[0] - V0[0] * N0[2], V0[0] * N0[1] - V0[1] * N0[0]];
var RAD = surfT(...N0);
function uvDir(u, v, out2) {
  const r = Math.hypot(u, v), a2 = r / RAD, s = r < 1e-9 ? 0 : Math.sin(a2) / r, c2 = Math.cos(a2);
  for (let i = 0; i < 3; i++) out2[i] = c2 * N0[i] + s * (u * U0[i] + v * V0[i]);
  return out2;
}
var D = [0, 0, 0];
function uvPoint(u, v, depth, out2) {
  uvDir(u, v, D);
  const t = surfT(D[0], D[1], D[2], depth);
  out2[0] = D[0] * t;
  out2[1] = D[1] * t;
  out2[2] = D[2] * t;
  return out2;
}
function pointUV(x, y, z, out2) {
  const l = 1 / Math.hypot(x, y, z), n = (x * N0[0] + y * N0[1] + z * N0[2]) * l, a2 = Math.acos(clamp(n, -1, 1));
  const pu = (x * U0[0] + y * U0[1] + z * U0[2]) * l, pv = (x * V0[0] + y * V0[1] + z * V0[2]) * l, s = Math.hypot(pu, pv) || 1;
  out2[0] = pu / s * a2 * RAD;
  out2[1] = pv / s * a2 * RAD;
  return out2;
}
var FLAP = { a: 3.6, h: 5.6, v0: -2.6, n: 2.4 };
var BONE = { a: 2.35, b: 1.95, v0: 0.15, n: 2.4 };
var BONE_TOP = 0.45;
var BONE_MM = 6.5;
var DURA = 1.13;
var insideFlap = (u, v) => v > FLAP.v0 && Math.abs(u / FLAP.a) ** FLAP.n + ((v - FLAP.v0) / FLAP.h) ** FLAP.n < 1;
var insideBone = (u, v) => Math.abs(u / BONE.a) ** BONE.n + Math.abs((v - BONE.v0) / BONE.b) ** BONE.n < 1;
var sp = (x, p) => Math.sign(x) * Math.abs(x) ** p;
function resample(f2, n, closed) {
  const M2 = 2e3, P = [], L = [0];
  for (let i = 0; i <= M2; i++) {
    P.push(f2(i / M2));
    if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  }
  const out2 = [], tot = L[M2];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const s = tot * i / (closed ? n : n - 1);
    while (k < M2 - 1 && L[k + 1] < s) k++;
    const q = (s - L[k]) / (L[k + 1] - L[k] || 1);
    out2.push([P[k][0] + (P[k + 1][0] - P[k][0]) * q, P[k][1] + (P[k + 1][1] - P[k][1]) * q]);
  }
  out2.length_cm = tot;
  return out2;
}
var flapEdge = (f2, g = 0) => {
  const p = Math.PI * f2;
  return [-sp(Math.cos(p), 2 / FLAP.n) * (FLAP.a + g), FLAP.v0 + Math.abs(Math.sin(p)) ** (2 / FLAP.n) * (FLAP.h + g)];
};
var boneEdge = (f2, g = 0) => {
  const p = 2 * Math.PI * (f2 + 0.125);
  return [sp(Math.cos(p), 2 / BONE.n) * (BONE.a + g), BONE.v0 + sp(Math.sin(p), 2 / BONE.n) * (BONE.b + g)];
};
var INCISION = resample((f2) => flapEdge(f2), 160, false);
var KERF = resample((f2) => boneEdge(f2), 160, true);
var BURRS = [0, 0.25, 0.5, 0.75].map((f2) => boneEdge(f2));
var p2uv = (x, y) => {
  let z = 9;
  for (let i = 0; i < 60; i++) {
    const d = headSDF(x, y, z);
    if (d < 1e-3) break;
    z -= d;
  }
  return pointUV(x, y, z, [0, 0]);
};
var PTERION = p2uv(3.9, 1.2);
var TEMPORAL_LINE = resample((t) => {
  const a2 = [[6.4, 1.4], [4.4, 4.9], [-0.6, 6.1], [-5.2, 5.2], [-7.4, 2.4]], k = Math.min(3.999, t * 4), i = Math.floor(k), f2 = k - i, g = (j) => a2[clamp(j, 0, 4)];
  const c2 = (n) => {
    const [p, q, r, s] = [g(i - 1)[n], g(i)[n], g(i + 1)[n], g(i + 2)[n]];
    return 0.5 * (2 * q + (r - p) * f2 + (2 * p - 5 * q + 4 * r - s) * f2 * f2 + (3 * q - p - 3 * r + s) * f2 * f2 * f2);
  };
  return p2uv(c2(0), c2(1));
}, 60, false);
var DURAL = resample((f2) => {
  const e = boneEdge(f2 * 0.8 - 0.15);
  return [e[0] * 0.7, BONE.v0 + (e[1] - BONE.v0) * 0.7];
}, 120, false);
var poly = (P) => resample((t) => {
  const k = Math.min(P.length - 1.001, t * (P.length - 1)), i = k | 0;
  return [P[i][0] + (P[i + 1][0] - P[i][0]) * (k - i), P[i][1] + (P[i + 1][1] - P[i][1]) * (k - i)];
}, 60, false);
var ZONES = [
  { id: "mmaA", name: "Meningeal artery, front branch", path: poly([[3.7, -3.2], [3.05, -1], [2.8, 0.8], [2.5, 3]]), margin: 0.28, flow: 16 },
  { id: "mmaP", name: "Meningeal artery, back branch", path: poly([[3.7, -3.2], [1.2, -2.35], [-1.6, -2.3], [-4, -1]]), margin: 0.28, flow: 14 },
  { id: "sinus", name: "Transverse and sigmoid sinus", path: poly([p2uv(-8.6, -1.2), p2uv(-7, -2.2), p2uv(-5.4, -2.8), p2uv(-4.6, -4.6)]), margin: 0.6, flow: 60 },
  { id: "motor", name: "Motor cortex", path: poly([[-2, 1.9], [-1.75, 0.2], [-1.35, -1.6]]), margin: 0.3, flow: 0, thermal: true }
];
function nearest(curve, u, v, from = 0, to = curve.length) {
  let b2 = 1e9, k = from;
  for (let i = from; i < to; i++) {
    const d = (curve[i][0] - u) ** 2 + (curve[i][1] - v) ** 2;
    if (d < b2) {
      b2 = d;
      k = i;
    }
  }
  nearest.d = Math.sqrt(b2);
  return k;
}

// build/surgery-3d/surface.js
var headSurface = {
  kind: "head",
  U: U0,
  V: V0,
  point: uvPoint,
  normal: normalAt,
  pick(o, d, depth, out2) {
    let t = 8;
    for (let i = 0; i < 80; i++) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, s = headSDF(x, y, z) + depth;
      if (s < 4e-3) {
        pointUV(x, y, z, out2);
        return Math.hypot(out2[0], out2[1]) < 9;
      }
      t += s * 0.93;
      if (t > 90) return false;
    }
    return false;
  }
};
function fieldSurface(site) {
  const [ru, rv] = site.R, B = site.bumps || [], h = (u, v) => {
    let z = -u * u / (2 * ru) - v * v / (2 * rv);
    for (const b2 of B) z += b2[2] * Math.exp(-((u - b2[0]) ** 2 + (v - b2[1]) ** 2) / (b2[3] * b2[3]));
    return z;
  };
  return {
    kind: "field",
    U: [1, 0, 0],
    V: [0, 1, 0],
    h,
    point(u, v, depth, out2) {
      out2[0] = u;
      out2[1] = v;
      out2[2] = h(u, v) - depth;
      return out2;
    },
    normal(p, out2) {
      const e = 0.02, a2 = (h(p[0] - e, p[1]) - h(p[0] + e, p[1])) / (2 * e), b2 = (h(p[0], p[1] - e) - h(p[0], p[1] + e)) / (2 * e), l = 1 / Math.hypot(a2, b2, 1);
      out2[0] = a2 * l;
      out2[1] = b2 * l;
      out2[2] = l;
      return out2;
    },
    pick(o, d, depth, out2) {
      if (d.z > -0.02) return false;
      let t = -o.z / d.z;
      for (let i = 0; i < 14; i++) t = (h(Math.max(-12, Math.min(12, o.x + d.x * t)), Math.max(-12, Math.min(12, o.y + d.y * t))) - depth - o.z) / d.z;
      out2[0] = o.x + d.x * t;
      out2[1] = o.y + d.y * t;
      return Math.hypot(out2[0], out2[1]) < 10;
    }
  };
}

// build/surgery-3d/library.js
var SITES = {
  abdomen: { R: [17, 40], bumps: [[0, -0.2, -0.45, 0.38], [0, -0.2, 0.12, 0.8]] },
  flank: { R: [14, 30] },
  groin: { R: [16, 22] },
  pelvis: { R: [18, 26] },
  neck: { R: [8, 26], bumps: [[0, 1.6, 0.5, 1]] },
  chest: { R: [20, 34] },
  side: { R: [15, 24], bumps: [[0, 2.6, 0.16, 0.9], [0, -2.6, 0.16, 0.9]] },
  breast: { R: [30, 30], bumps: [[0, 0, 2.4, 3.6], [0, -0.4, 0.28, 0.34]] },
  limb: { R: [4.6, 90] },
  knee: { R: [6.4, 24], bumps: [[0, 0.4, 0.9, 2]] },
  hand: { R: [15, 24], bumps: [[2.6, -1.2, 0.4, 1.5], [-2.4, -1.2, 0.3, 1.5]] },
  foot: { R: [5.2, 26] },
  back: { R: [26, 60], bumps: [[0, 3, 0.1, 0.5], [0, 0, 0.1, 0.5], [0, -3, 0.1, 0.5]] },
  scrotum: { R: [6, 7] },
  face: { R: [9, 14] },
  arm: { R: [4.2, 90] }
};
var blob = (id2, c2, p, r, o = {}) => ({ id: id2, k: "blob", c: c2, p, r, ...o });
var tube = (id2, c2, p, r, o = {}) => ({ id: id2, k: "tube", c: c2, p, r, ...o });
var sheet = (id2, c2, p, r, o = {}) => ({ id: id2, k: "sheet", c: c2, p, r, ...o });
var H = { hide: true };
var danger = (name, m = 0.22, flow = 12) => ({ name, danger: m, flow });
var find = (t, p) => ["find", t, [p]];
var clip = (t, ...p) => ["clip", t, p];
var cut = (t, a2, b2, o) => ["cut", t, [a2, b2], o];
var burn = (t, ...p) => ["burn", t, p];
var out = (t, id2, o) => ["out", t, [], { id: id2, ...o }];
var put = (t, id2, p, o) => ["put", t, [p], { id: id2, ...o }];
var sew = (t, ...p) => ["sew", t, p];
var drill = (t, mm, ...p) => ["drill", t, p, { mm }];
var screw = (t, ...p) => ["screw", t, p];
var saw = (t, a2, b2) => ["saw", t, [a2, b2]];
var drain = (t, p, r, c2) => ["drain", t, [p], { r, c: c2 }];
var hold = (t, p) => ["hold", t, [p]];
var ring = (u, v, r, n, a2 = 0) => Array.from({ length: n }, (_, i) => [u + r * Math.cos(a2 + i / n * 6.283), v + r * Math.sin(a2 + i / n * 6.283)]);
var row = (a2, b2, n) => Array.from({ length: n }, (_, i) => [a2[0] + (b2[0] - a2[0]) * i / (n - 1), a2[1] + (b2[1] - a2[1]) * i / (n - 1)]);
var bowel = (z) => [tube("loops", "bowel", [[-3.4, 2.6, z + 0.8], [-1.4, 3, z + 0.6], [1.6, 2.5, z + 0.8], [3.5, 1.4, z + 0.8]], 0.62), tube("loops2", "bowel", [[3.6, -1.8, z + 0.9], [1.8, -2.8, z + 0.7], [-1, -2.6, z + 0.9], [-3.3, -2.9, z + 0.9]], 0.6)];
var HI = Math.PI / 2;
var RAW = [
  // ---- general
  ["appendectomy", "Appendectomy, open", "General", { site: "groin", ang: -0.6, L: 2.9, W: 2, D: 22, mark: "McBurney's point", organs: [blob("cecum", "bowel", [-1, 0.5, 2.7], [1.4, 1.25, 0.8]), tube("appendix", "inflamed", [[-0.5, -0.2, 2.2], [0.3, -0.7, 1.8], [1.1, -0.6, 1.75]], 0.24), tube("artery", "artery", [[1.5, 0.9, 2.3], [0.7, 0.1, 2], [0.4, -0.4, 1.95]], 0.07)], mid: [find("Find the appendix at the base of the cecum", [0.4, -0.7]), clip("Clip the appendiceal artery", [0.95, 0.35], [0.7, 0.1]), cut("Divide the artery between clips", [1.05, 0.05], [0.6, 0.4]), clip("Close the base of the appendix", [-0.4, -0.28], [-0.1, -0.45]), cut("Divide the appendix", [-0.1, -0.15], [0.02, -0.72]), out("Lift the appendix out", "appendix")] }],
  ["lapappendectomy", "Appendectomy, laparoscopic", "General", { site: "abdomen", lap: 1, organs: [...bowel(2), blob("cecum", "bowel", [-1.8, 0.4, 2.6], [1.6, 1.4, 0.9]), tube("appendix", "inflamed", [[-1.1, -0.3, 2.1], [0, -0.7, 1.8], [1.1, -0.4, 1.8]], 0.26), tube("artery", "artery", [[0.9, 1.3, 2.3], [0.3, 0.4, 2], [0, -0.3, 1.9]], 0.07)], mid: [find("Trace the colon to the appendix", [0, -0.7]), burn("Seal the mesoappendix", [0.55, 0.8], [0.3, 0.4]), cut("Divide the mesoappendix", [0.05, 0.75], [0.75, 0.4]), clip("Loop the appendix base twice", [-0.95, -0.35], [-0.65, -0.5]), cut("Divide between the loops", [-0.65, -0.15], [-0.42, -0.85]), out("Bag and remove the appendix", "appendix")] }],
  ["lapchole", "Cholecystectomy, laparoscopic", "General", { site: "abdomen", lap: 1, organs: [blob("liver", "liver", [-0.6, 2.4, 2.4], [4, 1.8, 1.1]), blob("gallbladder", "gall", [0.1, 0.9, 1.7], [0.72, 1.25, 0.62]), tube("duct", "gall", [[0.2, -0.2, 1.8], [0.45, -0.8, 1.95], [0.95, -1.5, 2.1]], 0.1), tube("cartery", "artery", [[0.5, 0.3, 1.75], [1.1, -0.1, 1.95], [1.8, -0.5, 2.1]], 0.07), tube("cbd", "bile", [[1.15, 0.8, 2.4], [1.35, -1, 2.2], [1.3, -3, 2.3]], 0.2, danger("Common bile duct", 0.2, 3))], mid: [find("Show the critical view: only two structures enter the gallbladder", [0.35, -0.45]), clip("Clip the cystic duct", [0.3, -0.42], [0.52, -0.92]), cut("Divide the cystic duct", [0.18, -0.75], [0.68, -0.6]), clip("Clip the cystic artery", [0.7, 0.18], [1, -0.05]), cut("Divide the cystic artery", [0.72, -0.12], [0.98, 0.24]), burn("Free the gallbladder from the liver bed", [-0.5, 1.7], [0.1, 2], [0.7, 1.7]), out("Bag and remove the gallbladder", "gallbladder", { with: ["duct"] })] }],
  ["openchole", "Cholecystectomy, open", "General", { site: "abdomen", ang: 0.6, L: 4.4, W: 2.4, D: 26, mark: "Right costal margin", organs: [blob("liver", "liver", [-0.4, 1.6, 2.9], [3.4, 1.4, 0.9]), blob("gallbladder", "gall", [0, 0.5, 2.4], [0.7, 1.05, 0.55]), tube("duct", "gall", [[0.1, -0.4, 2.4], [0.4, -1, 2.5]], 0.1), tube("cbd", "bile", [[1.4, 1, 3], [1.4, -0.8, 2.9], [1.2, -2, 3]], 0.2, danger("Common bile duct", 0.2, 3))], mid: [find("Find the cystic duct", [0.15, -0.55]), clip("Clip the cystic duct", [0.13, -0.5], [0.35, -0.9]), cut("Divide the cystic duct", [0, -0.78], [0.48, -0.6]), burn("Peel it off the liver", [-0.4, 1.1], [0.4, 1.1]), out("Remove the gallbladder", "gallbladder", { with: ["duct"] })] }],
  ["inguinalhernia", "Inguinal hernia repair with mesh", "General", { site: "groin", ang: -0.45, L: 3, W: 1.9, D: 14, mark: "Two finger-breadths above the inguinal ligament", organs: [tube("cord", "muscle", [[-2, 1.4, 1.7], [0, 0.2, 1.4], [2, -1.2, 1.6]], 0.3, { name: "spermatic cord" }), blob("sac", "fat", [-0.5, 1, 1.4], [0.65, 0.5, 0.4]), tube("nerve", "nerve", [[-2.2, 0.4, 1.55], [0, -0.65, 1.4], [1.6, -1.6, 1.55]], 0.05, danger("Ilioinguinal nerve", 0.15, 1)), sheet("mesh", "mesh", [0, 0.35, 1.2], [1.5, 0.75, 0.03], H)], mid: [find("Isolate the hernia sac from the cord", [-0.5, 1]), clip("Tie off the neck of the sac", [-0.9, 1.15]), out("Reduce the sac", "sac"), put("Lay the mesh over the floor", "mesh", [0, 0.5]), sew("Anchor the mesh", [-1.2, 0.75], [-0.3, 0.95], [0.6, 0.95], [1.2, 0.5])] }],
  ["umbilicalhernia", "Umbilical hernia repair", "General", { site: "abdomen", ang: 0, L: 2, W: 1.5, D: 12, mark: "Below the navel", organs: [sheet("fascia", "fascia", [0, 0, 1.7], [2.6, 1.8, 0.08]), blob("sac", "fat", [0, 0.1, 1.3], [0.6, 0.55, 0.4])], mid: [find("Find the edge of the hernia", [0.5, 0.1]), out("Reduce the sac", "sac"), sew("Close the fascia side to side", [-0.7, 0.1], [-0.25, 0.1], [0.25, 0.1], [0.7, 0.1])] }],
  ["bowelresection", "Small-bowel resection and anastomosis", "General", { site: "abdomen", ang: HI, L: 5, W: 2.7, D: 28, mark: "Midline", organs: [tube("left", "bowel", [[-2.2, 1.6, 2.7], [-1.8, 0.4, 2.5], [-1, 0, 2.4]], 0.52), tube("dead", "dead", [[-1, 0, 2.4], [0, -0.15, 2.3], [1, 0, 2.4]], 0.54), tube("right", "bowel", [[1, 0, 2.4], [1.8, 0.4, 2.5], [2.2, 1.6, 2.7]], 0.52), tube("mes", "artery", [[0, 1.9, 2.7], [-0.1, 1, 2.5], [0, 0.5, 2.4]], 0.08), tube("join", "bowel", [[-1.8, 0.4, 2.45], [0, -0.1, 2.3], [1.8, 0.4, 2.45]], 0.5, H)], mid: [find("Find where healthy bowel begins", [-1, 0]), clip("Clip the mesenteric vessel", [-0.05, 1.3], [-0.05, 0.8]), cut("Divide the mesentery", [-0.5, 1.1], [0.5, 1.1]), clip("Clamp both ends", [-1, 0.1], [1, 0.1]), cut("Divide the bowel on the left", [-0.9, 0.5], [-0.9, -0.5]), cut("Divide the bowel on the right", [0.9, 0.5], [0.9, -0.5]), out("Remove the dead segment", "dead", { with: ["mes"] }), put("Bring the ends together", "join", [0, -0.1], { drop: ["left", "right"] }), sew("Sew the anastomosis", ...ring(0, -0.1, 0.48, 6))] }],
  ["hemicolectomy", "Right hemicolectomy", "General", { site: "abdomen", ang: HI, L: 5.2, W: 2.8, D: 28, mark: "Midline", organs: [tube("colon", "bowel", [[-1.9, -2, 2.7], [-1.9, 0, 2.5], [-1.5, 1.6, 2.5], [0, 1.9, 2.5]], 0.62), blob("mass", "tumor", [-1.9, -0.2, 2.1], [0.6, 0.6, 0.4]), tube("ileo", "artery", [[1, -1, 2.8], [-0.2, -0.9, 2.6], [-1.3, -1.2, 2.6]], 0.1), tube("ureter", "nerve", [[0.9, 2.4, 3], [0.7, 0, 2.9], [0.8, -2.4, 3]], 0.08, danger("Ureter", 0.18, 2)), tube("ileum", "bowel", [[1.9, -1.9, 2.7], [1, -2.2, 2.6], [0, -2.1, 2.6]], 0.45), tube("join", "bowel", [[0, -2.1, 2.5], [-0.7, -0.4, 2.3], [0, 1.9, 2.4]], 0.48, H)], mid: [find("Find the tumor in the right colon", [-1.9, -0.2]), clip("Clip the ileocolic artery at its root", [0.1, -0.92], [-0.3, -0.92]), cut("Divide the ileocolic artery", [-0.1, -0.6], [-0.1, -1.25]), burn("Free the colon from the side wall", [-2.35, -1.2], [-2.4, 0], [-2.1, 1.3]), cut("Divide the transverse colon", [-0.1, 2.4], [-0.1, 1.3]), out("Remove the right colon", "colon", { with: ["mass", "ileo"] }), put("Join ileum to colon", "join", [-0.6, -0.1]), sew("Sew the anastomosis", [-0.5, 1.1], [-0.6, 0.6], [-0.7, 0.1], [-0.7, -0.4], [-0.6, -0.9])] }],
  ["perforatedulcer", "Perforated ulcer, omental patch", "General", { site: "abdomen", ang: HI, L: 4.4, W: 2.6, D: 26, mark: "Upper midline", organs: [blob("stomach", "bowel", [0.5, 0.6, 2.9], [2, 1.5, 0.9]), blob("hole", "dark", [-0.4, 0.2, 2.12], [0.17, 0.17, 0.1]), blob("omentum", "fat", [0, -2, 2.8], [2, 0.8, 0.5]), blob("patch", "fat", [-0.4, 0.2, 1.98], [0.55, 0.5, 0.2], H)], mid: [drain("Suction the spilled contents", [0, -0.4], [1.9, 1.6], "bile"), find("Find the perforation", [-0.4, 0.2]), sew("Place three sutures across it", [-0.75, 0.45], [-0.75, 0.2], [-0.75, -0.05]), put("Lay the omental patch", "patch", [-0.4, 0.2]), sew("Tie down over the patch", [-0.05, 0.45], [-0.05, 0.2], [-0.05, -0.05])] }],
  ["splenectomy", "Splenectomy for trauma", "Trauma", { site: "abdomen", ang: HI, L: 5.2, W: 2.8, D: 28, mark: "Midline", organs: [blob("spleen", "spleen", [0.9, 0.5, 2.6], [1.3, 1.7, 0.8]), tube("hilumA", "artery", [[-1.8, -0.3, 2.8], [-0.9, 0, 2.6], [-0.1, 0.2, 2.4]], 0.11), tube("hilumV", "vein", [[-1.8, -0.8, 2.8], [-0.9, -0.5, 2.6], [0, -0.2, 2.5]], 0.14), blob("tail", "pancreas", [-1.9, 0.9, 3], [1, 0.5, 0.4], danger("Pancreatic tail", 0.1, 3))], mid: [drain("Suction the blood", [0, 0], [2, 2.2], "blood"), hold("Pack the spleen", [0.9, 1.2]), clip("Clip the splenic artery", [-1, -0.03], [-0.65, 0.06]), cut("Divide the splenic artery", [-0.9, 0.28], [-0.75, -0.22]), clip("Clip the splenic vein", [-1, -0.53], [-0.6, -0.41]), cut("Divide the splenic vein", [-0.85, -0.25], [-0.75, -0.75]), out("Remove the spleen", "spleen")] }],
  ["liverpacking", "Damage control, liver packing", "Trauma", { site: "abdomen", ang: HI, L: 5.2, W: 2.8, D: 28, mark: "Midline", organs: [blob("liver", "liver", [-0.2, 0.6, 2.9], [2.7, 1.8, 1]), tube("tear", "dark", [[-1, 1.1, 1.98], [-0.4, 0.6, 1.92], [0.3, 0.3, 1.96]], 0.1), sheet("pack1", "gauze", [-0.4, 2.1, 1.7], [1.3, 0.5, 0.14], H), sheet("pack2", "gauze", [-0.4, -0.7, 1.7], [1.3, 0.5, 0.14], H)], mid: [drain("Suction the blood", [0, 0], [2.1, 2.4], "blood"), hold("Compress the liver by hand", [-0.4, 0.6]), burn("Seal the visible vessels", [-0.8, 0.95], [0.1, 0.4]), put("Pack above the liver", "pack1", [-0.4, 2]), put("Pack below the liver", "pack2", [-0.4, -0.7])] }],
  ["fasciotomy", "Leg fasciotomy", "Trauma", { site: "limb", ang: HI, L: 5.4, W: 1.7, D: 9, mark: "Outer leg, between fibula and tibia", organs: [tube("ant", "muscle", [[0.7, 5, 1.7], [0.75, 0, 1.6], [0.7, -5, 1.7]], 0.72), tube("lat", "muscle", [[-0.7, 5, 1.7], [-0.75, 0, 1.6], [-0.7, -5, 1.7]], 0.72), tube("nerve", "nerve", [[-0.15, 5, 1.2], [-0.1, 2, 1.15], [-0.3, -1, 1.1], [0.1, -5, 1.2]], 0.06, danger("Superficial peroneal nerve", 0.2, 1))], mid: [find("Find the wall between the compartments", [0, 0]), cut("Open the anterior compartment", [0.75, 3.4], [0.75, -3.4]), cut("Open the lateral compartment", [-0.85, 3.4], [-0.85, -3.4])], closeText: "Loosely tack the skin" }],
  ["liverwedge", "Liver wedge resection", "General", { site: "abdomen", ang: 0.5, L: 4.6, W: 2.6, D: 26, mark: "Right costal margin", organs: [blob("liver", "liver", [0, 0.3, 3], [2.9, 1.7, 1.1]), blob("tumor", "tumor", [0.2, -0.4, 2.05], [0.6, 0.55, 0.4])], mid: [find("Find the tumor and its margin", [0.2, -0.4]), burn("Score a 1 cm margin", ...ring(0.2, -0.4, 0.95, 6)), clip("Clip the crossing vessels", [-0.6, 0.1], [1, 0.1]), out("Lift out the wedge", "tumor"), burn("Seal the raw surface", [0, -0.2], [0.4, -0.6])] }],
  ["abscess", "Abscess incision and drainage", "General", { site: "back", ang: 0, L: 1.6, W: 1.1, D: 7, mark: "Softest point of the swelling", organs: [blob("cavity", "dark", [0, 0, 1.6], [1.3, 0.9, 0.6]), sheet("wick", "gauze", [0, 0, 0.95], [0.8, 0.3, 0.08], H)], mid: [drain("Evacuate the pus", [0, 0], [1.2, 0.85], "pus"), find("Break up the pockets", [0.4, 0.1]), put("Pack the cavity", "wick", [0, 0])], noClose: 1 }],
  // ---- endocrine, breast
  ["thyroidectomy", "Thyroid lobectomy", "Endocrine", { site: "neck", ang: 0, L: 3.2, W: 1.9, D: 12, mark: "Skin crease above the collarbones", organs: [tube("trachea", "cartilage", [[0, 3, 2.2], [0, 0, 2.1], [0, -3, 2.2]], 0.55), blob("lobe", "gland", [1.05, 0.1, 1.6], [0.62, 1.2, 0.5]), blob("other", "gland", [-1.05, 0.1, 1.7], [0.6, 1.1, 0.45]), tube("sup", "artery", [[1.9, 1.7, 1.9], [1.4, 1.3, 1.6], [1.1, 1, 1.4]], 0.07), tube("inf", "artery", [[2.2, -0.9, 1.9], [1.7, -0.7, 1.7], [1.3, -0.6, 1.5]], 0.07), tube("rln", "nerve", [[0.72, -2.4, 1.75], [0.62, -0.8, 1.7], [0.55, 1.2, 1.7]], 0.05, danger("Recurrent laryngeal nerve", 0.16, 1))], mid: [find("See the recurrent laryngeal nerve before you cut", [0.62, -1.35]), clip("Clip the superior pole vessels", [1.62, 1.48], [1.3, 1.2]), cut("Divide the superior pole", [1.25, 1.55], [1.65, 1.1]), clip("Clip the inferior thyroid artery", [1.95, -0.8], [1.6, -0.68]), cut("Divide the inferior artery", [1.72, -0.4], [1.82, -1.05]), out("Remove the lobe", "lobe")] }],
  ["parathyroidectomy", "Parathyroidectomy", "Endocrine", { site: "neck", ang: 0, L: 2.4, W: 1.6, D: 12, mark: "Low neck crease", organs: [tube("trachea", "cartilage", [[0, 3, 2.2], [0, 0, 2.1], [0, -3, 2.2]], 0.55), blob("lobe", "gland", [1.2, 0.5, 1.75], [0.6, 1, 0.42]), blob("adenoma", "adenoma", [1.15, -0.75, 1.55], [0.36, 0.28, 0.22]), tube("foot", "artery", [[1.9, -1.2, 1.7], [1.5, -0.9, 1.6]], 0.05), tube("rln", "nerve", [[0.6, -2.4, 1.75], [0.55, -0.8, 1.7], [0.5, 1.2, 1.7]], 0.05, danger("Recurrent laryngeal nerve", 0.16, 1))], mid: [find("Find the enlarged gland", [1.15, -0.75]), clip("Clip its small artery", [1.62, -0.98]), cut("Divide the pedicle", [1.45, -0.7], [1.65, -1.15]), out("Remove the adenoma", "adenoma")] }],
  ["adrenalectomy", "Adrenalectomy, laparoscopic", "Endocrine", { site: "flank", lap: 1, organs: [blob("kidney", "kidney", [-0.4, -1.8, 2.8], [1.6, 1.9, 1]), blob("adrenal", "adenoma", [0.2, 0.7, 2.2], [0.95, 0.55, 0.35]), tube("vein", "vein", [[2.3, 0.4, 2.5], [1.6, 0.6, 2.3], [1, 0.7, 2.1]], 0.12), tube("ivc", "vein", [[2.5, 3.6, 2.7], [2.5, 0, 2.6], [2.5, -3.6, 2.7]], 0.42, danger("Vena cava", 0.3, 40))], mid: [find("Find the adrenal above the kidney", [0.2, 0.7]), clip("Clip the adrenal vein first", [1.75, 0.57], [1.4, 0.64]), cut("Divide the adrenal vein", [1.55, 0.95], [1.6, 0.25]), burn("Free the gland", [-0.6, 1.1], [0.2, 1.3], [-0.6, 0.3]), out("Bag and remove the gland", "adrenal")] }],
  ["lumpectomy", "Breast lumpectomy", "Breast", { site: "breast", ang: 0.2, L: 2.3, W: 1.6, D: 9, mark: "Over the lump", organs: [blob("fat", "fat", [0, 0, 2.3], [2.6, 2, 0.9]), blob("lump", "tumor", [0.1, 0, 1.35], [0.62, 0.55, 0.45])], mid: [find("Feel for the lump", [0.1, 0]), burn("Cut around it with a clear margin", ...ring(0.1, 0, 0.85, 6)), out("Remove the lump", "lump"), clip("Mark the cavity for radiation", [-0.5, 0], [0.7, 0], [0.1, 0.5])] }],
  ["sentinelnode", "Sentinel lymph node biopsy", "Breast", { site: "side", ang: 0.3, L: 1.9, W: 1.4, D: 10, mark: "Below the armpit hair line", organs: [blob("fat", "fat", [0, 0, 2.2], [2.2, 1.6, 0.7]), blob("node", "bluenode", [0.3, 0.1, 1.5], [0.36, 0.28, 0.24]), tube("lymph", "bluenode", [[-1.8, -0.8, 1.6], [-0.8, -0.2, 1.55], [0.1, 0.05, 1.5]], 0.05), tube("icb", "nerve", [[-1.6, 0.9, 1.7], [0, 0.85, 1.6], [1.8, 0.9, 1.7]], 0.05, danger("Intercostobrachial nerve", 0.15, 1))], mid: [find("Follow the blue channel to the node", [0.3, 0.1]), clip("Clip the lymph channel", [-0.3, -0.02], [-0.02, 0.03]), cut("Divide the channel", [-0.17, 0.25], [-0.15, -0.25]), out("Remove the node", "node")] }],
  // ---- vascular, cardiac, thoracic
  ["carotid", "Carotid endarterectomy", "Vascular", { site: "neck", ang: 1.25, L: 3.6, W: 1.8, D: 13, mark: "Front edge of the neck muscle", organs: [tube("cca", "artery", [[-0.1, -3.4, 1.8], [0, -1, 1.7], [0.1, 0.1, 1.65]], 0.34, { beat: 1 }), tube("ica", "artery", [[0.1, 0.1, 1.65], [0.4, 1.4, 1.65], [0.5, 3.4, 1.8]], 0.27, { beat: 1 }), tube("eca", "artery", [[0.1, 0.1, 1.65], [-0.45, 1.2, 1.65], [-0.8, 3.2, 1.8]], 0.2, { beat: 1 }), tube("plaque", "fat", [[0, -0.9, 1.42], [0.12, 0.1, 1.38], [0.32, 1, 1.4]], 0.17, H), tube("patch", "graft", [[0, -0.9, 1.36], [0.12, 0.1, 1.32], [0.32, 1, 1.34]], 0.16, H), tube("vagus", "nerve", [[0.75, -3.4, 1.9], [0.8, 0, 1.85], [1, 3.4, 1.9]], 0.08, danger("Vagus nerve", 0.2, 1))], mid: [find("Find the carotid fork", [0.1, 0.1]), clip("Clamp internal, common, then external", [0.47, 2.2], [-0.03, -1.9], [-0.65, 2.2]), cut("Open the artery along its front", [0, -0.95], [0.34, 1.05], { show: ["plaque"] }), out("Peel out the plaque", "plaque"), put("Lay the patch", "patch", [0.12, 0.1]), sew("Sew the patch", [-0.25, -0.6], [-0.13, 0.1], [0.1, 0.8], [0.6, 0.8], [0.4, 0.1], [0.25, -0.6]), ["unclip", "Release the clamps", [[-0.65, 2.2], [-0.03, -1.9], [0.47, 2.2]]]] }],
  ["aaa", "Aortic aneurysm repair, open", "Vascular", { site: "abdomen", ang: HI, L: 5.4, W: 2.8, D: 28, mark: "Midline", organs: [tube("aorta", "artery", [[0, 4, 3.2], [0, 2.2, 3]], 0.42, { beat: 1 }), blob("sac", "aneurysm", [0, 0.5, 3], [1.15, 1.6, 0.95], { beat: 1 }), tube("iliacL", "artery", [[0, -1, 3], [-0.7, -2, 3], [-1.4, -3.4, 3.1]], 0.27), tube("iliacR", "artery", [[0, -1, 3], [0.7, -2, 3], [1.4, -3.4, 3.1]], 0.27), tube("graft", "graft", [[0, 2.3, 2.6], [0, 0.6, 2.45], [0, -1, 2.6]], 0.42, H), tube("ivc", "vein", [[-1.8, 4, 3.3], [-1.8, 0, 3.2], [-1.8, -3, 3.3]], 0.4, danger("Vena cava", 0.28, 40))], mid: [find("Find the neck of the aneurysm", [0, 2.3]), clip("Clamp the iliacs, then the aorta", [-0.75, -2.05], [0.75, -2.05], [0, 2.6]), cut("Open the sac", [0, 1.7], [0, -0.7]), drain("Clear the clot inside", [0, 0.5], [0.9, 1.2], "clot"), put("Seat the tube graft", "graft", [0, 0.6], { drop: ["sac"] }), sew("Sew the top end", [-0.35, 2.15], [0, 2.25], [0.35, 2.15]), sew("Sew the bottom end", [-0.35, -0.85], [0, -0.95], [0.35, -0.85]), ["unclip", "Release the clamps one at a time", [[-0.75, -2.05], [0.75, -2.05], [0, 2.6]]]] }],
  ["avfistula", "Dialysis fistula at the wrist", "Vascular", { site: "arm", ang: HI, L: 2.4, W: 1.3, D: 6, mark: "Between the radial artery and the vein", organs: [tube("radial", "artery", [[0.6, 4, 1.15], [0.5, 0, 1], [0.55, -4, 1.15]], 0.16, { beat: 1 }), tube("ceph", "vein", [[-0.7, 4, 1], [-0.6, 0.4, 0.95], [-0.7, -4, 1]], 0.18), tube("link", "vein", [[-0.6, 0.9, 0.92], [-0.1, 0.1, 0.85], [0.48, -0.1, 0.88]], 0.18, H)], mid: [find("Find the artery by its pulse", [0.5, 0.2]), clip("Tie the far end of the vein", [-0.65, -0.9]), cut("Divide the vein", [-0.9, -0.55], [-0.3, -0.55]), clip("Clamp the artery", [0.5, 0.9], [0.5, -0.9]), cut("Open the artery", [0.5, 0.3], [0.5, -0.4]), put("Bring the vein to the artery", "link", [0.2, 0]), sew("Sew the join", [0.3, 0.2], [0.3, -0.1], [0.45, -0.35], [0.7, -0.1], [0.7, 0.2]), ["unclip", "Release the clamps", [[0.5, -0.9], [0.5, 0.9]]]] }],
  ["embolectomy", "Femoral embolectomy", "Vascular", { site: "groin", ang: 1.4, L: 2.8, W: 1.7, D: 14, mark: "Over the femoral pulse", organs: [tube("cfa", "artery", [[0.2, 3, 1.9], [0.1, 0.4, 1.7], [0, -0.2, 1.7]], 0.28, { beat: 1 }), tube("sfa", "artery", [[0, -0.2, 1.7], [0.3, -1.4, 1.75], [0.3, -3, 1.9]], 0.22), tube("pfa", "artery", [[0, -0.2, 1.7], [-0.5, -1.2, 1.9], [-0.8, -2.6, 2.1]], 0.18), tube("clot", "dark", [[0.1, 0.5, 1.42], [0, -0.2, 1.4], [0.2, -0.9, 1.45]], 0.13, H), tube("fv", "vein", [[-0.75, 3, 1.95], [-0.85, 0.6, 1.8], [-1.1, -0.4, 1.9]], 0.3, danger("Femoral vein", 0.2, 25))], mid: [find("Find the femoral fork", [0, -0.2]), clip("Control all three arteries", [0.15, 1.6], [0.32, -1.8], [-0.62, -1.7]), cut("Open the artery", [0.12, 0.5], [0.02, -0.15], { show: ["clot"] }), out("Pull the clot with the balloon catheter", "clot"), sew("Close the artery", [0.12, 0.45], [0.08, 0.2], [0.04, -0.05]), ["unclip", "Restore flow", [[0.15, 1.6], [0.32, -1.8], [-0.62, -1.7]]]] }],
  ["cabg", "Coronary bypass, one graft", "Cardiac", { site: "chest", ang: HI, L: 5.4, W: 2.8, D: 14, bone: 11, mark: "Midline of the breastbone", organs: [blob("heart", "heart", [0.2, -0.3, 3.1], [2.1, 2.5, 1.3], { beat: 1 }), tube("lad", "artery", [[-0.4, 1.7, 2], [0.1, 0.2, 1.78], [0.6, -1.6, 2.1]], 0.08), tube("aorta", "artery", [[-0.7, 3.2, 2.6], [-0.7, 2.4, 2.2], [-0.6, 1.8, 2.3]], 0.5), tube("graft", "vein", [[-0.6, 2.3, 1.72], [0.8, 1.3, 1.6], [0.7, 0, 1.66], [0.3, -0.5, 1.75]], 0.1, H)], mid: [clip("Clamp the aorta and stop the heart", [-0.7, 2.95]), cut("Open the coronary past the blockage", [0.18, -0.1], [0.4, -0.85]), put("Bring down the vein graft", "graft", [0.3, -0.5]), sew("Sew graft to coronary", [0.12, -0.3], [0.16, -0.62], [0.34, -0.86], [0.5, -0.62], [0.46, -0.3]), sew("Sew graft to aorta", [-0.8, 2.45], [-0.6, 2.6], [-0.4, 2.45], [-0.6, 2.15]), ["unclip", "Remove the clamp; the heart restarts", [[-0.7, 2.95]]]], sternum: 1 }],
  ["avr", "Aortic valve replacement", "Cardiac", { site: "chest", ang: HI, L: 5.4, W: 2.8, D: 14, mark: "Midline of the breastbone", organs: [blob("heart", "heart", [0.3, -1.1, 3.1], [2, 2, 1.3], { beat: 1 }), tube("aorta", "artery", [[-0.3, 3.6, 2.7], [-0.3, 2, 2.3], [-0.1, 0.4, 2.4]], 0.72), blob("valve", "calcified", [-0.2, 1, 1.72], [0.42, 0.42, 0.12], H), blob("prosthesis", "metal", [-0.2, 1, 1.62], [0.46, 0.46, 0.1], H)], mid: [clip("Clamp the aorta and stop the heart", [-0.3, 2.7]), cut("Open the aorta across", [-0.8, 1.6], [0.35, 1.55], { show: ["valve"] }), out("Cut out the calcified valve", "valve"), sew("Place the ring sutures", ...ring(-0.2, 1, 0.5, 6)), put("Seat the new valve", "prosthesis", [-0.2, 1]), sew("Close the aorta", [-0.7, 1.6], [-0.2, 1.6], [0.3, 1.56]), ["unclip", "Remove the clamp", [[-0.3, 2.7]]]], sternum: 1 }],
  ["pacemaker", "Pacemaker implantation", "Cardiac", { site: "chest", ang: 0.3, L: 2.3, W: 1.6, D: 7, mark: "Below the collarbone", organs: [blob("pocket", "muscle", [0, -0.2, 2], [2.4, 1.6, 0.8]), tube("vein", "vein", [[-2.4, 1.4, 1.4], [-0.8, 0.9, 1.25], [1.6, 1.3, 1.4]], 0.2), tube("lead", "metal", [[-1.6, 1.1, 1.05], [-0.3, 0.8, 0.95], [0.3, 0.2, 0.95]], 0.05, H), sheet("can", "metal", [0, -0.3, 1.05], [0.85, 0.7, 0.14], H)], mid: [find("Find the vein", [-0.6, 0.9]), put("Pass the lead through the vein", "lead", [-0.6, 0.85]), put("Seat the generator in its pocket", "can", [0, -0.3]), sew("Anchor the generator", [-0.8, 0.2], [0.8, 0.2])] }],
  ["lobectomy", "Lung lobectomy", "Thoracic", { site: "side", ang: 0.2, L: 4.8, W: 2.5, D: 20, mark: "Fifth rib space", organs: [blob("lobe", "lung", [0.7, 0.8, 2.7], [1.9, 1.3, 0.8]), blob("lower", "lung", [-0.6, -1.6, 3], [2.4, 1.1, 0.8]), tube("pa", "vein", [[-2.8, 0.8, 2.8], [-1.8, 0.7, 2.5], [-1, 0.7, 2.3]], 0.16), tube("pv", "artery", [[-2.8, 0, 2.8], [-1.8, 0.1, 2.5], [-0.9, 0.3, 2.4]], 0.16), tube("bronchus", "cartilage", [[-2.9, 1.5, 2.9], [-1.9, 1.35, 2.6], [-0.9, 1.2, 2.4]], 0.22), tube("phrenic", "nerve", [[-2.6, 3, 2.4], [-2.55, 0, 2.3], [-2.6, -3, 2.4]], 0.05, danger("Phrenic nerve", 0.18, 1))], mid: [find("Find the root of the upper lobe", [-1.6, 0.65]), clip("Staple the pulmonary artery", [-1.95, 0.72], [-1.35, 0.7]), cut("Divide the artery", [-1.65, 0.95], [-1.65, 0.45]), clip("Staple the vein", [-1.95, 0.08], [-1.35, 0.2]), cut("Divide the vein", [-1.65, 0.38], [-1.6, -0.12]), clip("Staple the bronchus", [-1.5, 1.28]), cut("Divide the bronchus", [-1.25, 1.6], [-1.2, 0.98]), out("Remove the lobe", "lobe")] }],
  ["chesttube", "Chest tube insertion", "Thoracic", { site: "side", ang: 0, L: 1.4, W: 0.9, D: 16, mark: "Fifth space, front of the mid-axillary line", organs: [tube("rib5", "bone", [[-4, 0.8, 1.9], [0, 0.95, 1.8], [4, 0.8, 1.9]], 0.36), tube("rib6", "bone", [[-4, -0.95, 1.9], [0, -0.8, 1.8], [4, -0.95, 1.9]], 0.36), tube("bundle", "artery", [[-4, 0.42, 1.8], [0, 0.52, 1.68], [4, 0.42, 1.8]], 0.06, danger("Vessels under the rib", 0.14, 9)), tube("drainT", "graft", [[0, -0.35, 2.4], [0, -0.4, 1.2], [0.4, -1.4, -0.5], [1.4, -3, -1]], 0.24, H)], mid: [find("Feel the top edge of the lower rib", [0, -0.35]), cut("Enter the chest just above that rib", [-0.45, -0.3], [0.45, -0.3]), drain("Release the trapped fluid", [0, -0.1], [0.8, 0.5], "blood"), put("Pass the tube", "drainT", [0, -0.35]), sew("Anchor the tube", [-0.4, -0.4], [0.4, -0.4])], noSeal: 1 }],
  // ---- orthopedic, hand, foot, spine
  ["radiusplate", "Wrist fracture plating", "Orthopedic", { site: "arm", ang: HI, L: 3.9, W: 1.5, D: 8, mark: "Over the wrist flexor tendon", organs: [tube("radius", "bone", [[0, 4.5, 1.8], [0, 0, 1.7], [0.1, -4, 1.75]], 0.58), tube("fracture", "dark", [[-0.5, -0.9, 1.2], [0, -0.7, 1.1], [0.5, -1, 1.2]], 0.05), sheet("plate", "metal", [0, 0.1, 1.08], [0.36, 2.1, 0.06], H), tube("median", "nerve", [[-1, 4.5, 1.5], [-0.95, 0, 1.4], [-0.9, -4, 1.5]], 0.1, danger("Median nerve", 0.22, 1))], mid: [find("Clear the fracture line", [0, -0.75]), hold("Reduce the fracture", [0, -0.8]), put("Set the plate", "plate", [0, 0.1]), drill("Drill through both cortices", 9, [0, 1.7], [0, 0.8], [0, -1.3], [0.15, -1.75]), screw("Drive the screws", [0, 1.7], [0, 0.8], [0, -1.3], [0.15, -1.75])] }],
  ["femurnail", "Hip fracture, sliding screw", "Orthopedic", { site: "limb", ang: HI, L: 4.8, W: 1.8, D: 16, mark: "Outer thigh below the hip bump", organs: [tube("femur", "bone", [[0, 4.6, 2.5], [0, 0, 2.3], [0, -4.6, 2.4]], 0.85), sheet("plate", "metal", [0, -0.6, 1.42], [0.42, 2.4, 0.08], H)], mid: [find("Find the entry point under the hip bump", [0, 1.7]), drill("Ream for the hip screw", 14, [0, 1.7]), screw("Drive the hip screw", [0, 1.7]), put("Slide the side plate on", "plate", [0, -0.6]), drill("Drill the shaft", 9, [0, 0.3], [0, -0.9], [0, -2.1]), screw("Fix the plate", [0, 0.3], [0, -0.9], [0, -2.1])] }],
  ["kneereplacement", "Total knee replacement", "Orthopedic", { site: "knee", ang: HI, L: 5, W: 2.6, D: 12, mark: "Midline over the kneecap", organs: [blob("femur", "bone", [0, 1.7, 2.7], [1.9, 1.5, 1.2]), blob("tibia", "bone", [0, -1.8, 2.8], [1.9, 1.2, 1.1]), blob("wear", "calcified", [0.7, 0.9, 1.75], [0.6, 0.4, 0.2]), blob("femcap", "metal", [0, 1.45, 2.4], [1.95, 1.35, 1.05], H), sheet("tray", "metal", [0, -1.35, 1.65], [1.6, 0.5, 0.1], H), sheet("liner", "graft", [0, -0.5, 1.55], [1.5, 0.3, 0.14], H)], mid: [find("Expose the worn cartilage", [0.7, 0.9]), saw("Cut the end of the femur", [-1.5, 0.8], [1.5, 0.8]), saw("Cut the top of the tibia", [-1.5, -1.2], [1.5, -1.2]), drill("Drill the peg holes", 12, [-0.7, 1.6], [0.7, 1.6]), put("Cement the femoral part", "femcap", [0, 1.5], { drop: ["wear"] }), put("Cement the tibial tray", "tray", [0, -1.35]), put("Snap in the liner", "liner", [0, -0.5])] }],
  ["carpaltunnel", "Carpal tunnel release", "Hand", { site: "hand", ang: HI, L: 1.7, W: 0.95, D: 5, mark: "Palm, in line with the ring finger", organs: [sheet("ligament", "fascia", [0, 0, 0.95], [1.7, 1.2, 0.1]), tube("median", "nerve", [[-0.6, 3, 1.35], [-0.5, 0, 1.2], [-0.6, -3, 1.3]], 0.16, danger("Median nerve", 0.22, 1)), tube("tendons", "tendon", [[0.4, 3, 1.5], [0.4, 0, 1.45], [0.5, -3, 1.5]], 0.2)], mid: [find("Find the ligament", [0.2, 0]), cut("Divide the ligament on the ring-finger side", [0.2, 1.05], [0.2, -1.05]), find("Check that the nerve is free", [-0.5, 0.2])] }],
  ["triggerfinger", "Trigger finger release", "Hand", { site: "hand", ang: 0, L: 1.2, W: 0.9, D: 4, mark: "Crease at the finger base", organs: [tube("tendon", "tendon", [[0, 3, 1.1], [0, 0, 1.05], [0, -3, 1.1]], 0.24), sheet("pulley", "fascia", [0, 0, 0.74], [0.36, 0.55, 0.05]), tube("dnA", "nerve", [[0.62, 3, 1], [0.6, 0, 0.95], [0.62, -3, 1]], 0.05, danger("Digital nerve", 0.16, 1)), tube("dnB", "nerve", [[-0.62, 3, 1], [-0.6, 0, 0.95], [-0.62, -3, 1]], 0.05, danger("Digital nerve", 0.16, 1))], mid: [find("Find the A1 pulley", [0, 0]), cut("Split the pulley", [0, 0.5], [0, -0.5]), find("Watch the tendon glide", [0, 0.3])], noSeal: 1 }],
  ["achilles", "Achilles tendon repair", "Foot and ankle", { site: "foot", ang: HI, L: 3.6, W: 1.3, D: 6, mark: "Just inside the midline of the heel cord", organs: [tube("top", "tendon", [[0, 4, 1.4], [0, 1.5, 1.2], [0.05, 0.55, 1.15]], 0.42), tube("bot", "tendon", [[-0.05, -0.5, 1.15], [0, -1.5, 1.2], [0, -4, 1.4]], 0.42), tube("whole", "tendon", [[0, 4, 1.38], [0, 0, 1.1], [0, -4, 1.38]], 0.43, H), tube("sural", "nerve", [[0.95, 4, 1.4], [0.9, 0, 1.3], [0.85, -4, 1.4]], 0.06, danger("Sural nerve", 0.18, 1))], mid: [find("Find both torn ends", [0, 0.5]), sew("Core stitch in the upper end", [-0.25, 1.3], [0.25, 1.3]), sew("Core stitch in the lower end", [-0.25, -1.3], [0.25, -1.3]), put("Bring the ends together", "whole", [0, 0], { drop: ["top", "bot"] }), sew("Run a stitch around the join", [-0.35, 0.15], [0, 0.2], [0.35, 0.15], [0.35, -0.2], [-0.35, -0.2])] }],
  ["bunion", "Bunion correction", "Foot and ankle", { site: "foot", ang: HI, L: 2.8, W: 1.3, D: 5, mark: "Inner side of the big toe joint", organs: [tube("meta", "bone", [[0.1, -3.6, 1.4], [0, -0.6, 1.3], [-0.1, 0.5, 1.25]], 0.45), blob("bump", "bone", [-0.25, 0.8, 1.05], [0.55, 0.5, 0.4]), tube("toe", "bone", [[0, 1.4, 1.3], [0.1, 3.4, 1.4]], 0.38)], mid: [find("Find the bony bump", [-0.25, 0.8]), saw("Shave the bump", [-0.7, 0.3], [-0.45, 1.25]), saw("Cut the metatarsal", [-0.45, -0.7], [0.45, -0.7]), hold("Shift the head into line", [0, 0]), drill("Drill for the screw", 7, [0, -0.35]), screw("Compress the cut", [0, -0.35])] }],
  ["discectomy", "Lumbar microdiscectomy", "Spine", { site: "back", ang: HI, L: 2.6, W: 1.5, D: 22, mark: "L4-L5, checked by X-ray", organs: [tube("lamT", "bone", [[-1.8, 1.4, 2.6], [0, 1.6, 2.5], [1.8, 1.4, 2.6]], 0.5), tube("lamB", "bone", [[-1.8, -1.4, 2.6], [0, -1.6, 2.5], [1.8, -1.4, 2.6]], 0.5), tube("dura", "dura", [[-0.55, 3, 3], [-0.5, 0, 2.85], [-0.55, -3, 3]], 0.5, danger("Dural sac", 0.1, 3)), tube("root", "nerve", [[-0.2, 1, 2.75], [0.3, 0, 2.65], [0.7, -1.1, 2.75]], 0.12, danger("L5 nerve root", 0.16, 1)), blob("disc", "disc", [0.95, 0.25, 2.7], [0.34, 0.34, 0.24])], mid: [find("Find the nerve root", [0.3, 0]), drill("Open a window in the lamina", 6, [0.9, 1.35]), cut("Open the disc", [0.78, 0.3], [1.15, 0.2]), out("Remove the loose fragment", "disc"), find("Check that the root moves freely", [0.4, -0.3])] }],
  ["laminectomy", "Lumbar laminectomy", "Spine", { site: "back", ang: HI, L: 3.8, W: 1.9, D: 22, mark: "Over the L3 to L5 spines", organs: [tube("dura", "dura", [[0, 4, 3], [0, 0, 2.9], [0, -4, 3]], 0.55, danger("Dural sac", 0.05, 3)), blob("lamina", "bone", [0, 0, 2.4], [1.3, 0.9, 0.45]), tube("lamT", "bone", [[-1.7, 2.3, 2.6], [0, 2.4, 2.4], [1.7, 2.3, 2.6]], 0.5), tube("lamB", "bone", [[-1.7, -2.3, 2.6], [0, -2.4, 2.4], [1.7, -2.3, 2.6]], 0.5)], mid: [find("Confirm the level", [0, 0]), drill("Thin the lamina on both sides", 6, [-0.95, 0.3], [-0.95, -0.3], [0.95, 0.3], [0.95, -0.3]), saw("Cut the left edge", [-1, 0.8], [-1, -0.8]), saw("Cut the right edge", [1, 0.8], [1, -0.8]), out("Lift off the lamina", "lamina"), find("See the dura expand", [0, 0])] }],
  ["acdf", "Neck disc fusion (ACDF)", "Spine", { site: "neck", ang: 0, L: 2.8, W: 1.9, D: 16, mark: "Skin crease at C5-C6", organs: [blob("c5", "bone", [0, 1.15, 2.4], [1.05, 0.62, 0.5]), blob("c6", "bone", [0, -1.15, 2.4], [1.05, 0.62, 0.5]), blob("disc", "disc", [0, 0, 2.35], [0.95, 0.38, 0.4]), blob("cage", "metal", [0, 0, 2.2], [0.7, 0.36, 0.3], H), sheet("plate", "metal", [0, 0, 1.82], [0.62, 1.25, 0.06], H), tube("esoph", "muscle", [[-1.75, 3, 2.1], [-1.75, 0, 2], [-1.75, -3, 2.1]], 0.32, danger("Esophagus", 0.2, 2)), tube("carotidA", "artery", [[1.85, 3, 2.1], [1.85, 0, 2], [1.85, -3, 2.1]], 0.26, danger("Carotid artery", 0.22, 40))], mid: [find("Confirm the disc level", [0, 0]), cut("Open the disc", [-0.7, 0], [0.7, 0]), out("Remove the disc", "disc"), put("Tap in the cage", "cage", [0, 0]), put("Set the plate", "plate", [0, 0]), drill("Drill the screw holes", 8, [-0.38, 1.02], [0.38, 1.02], [-0.38, -1.02], [0.38, -1.02]), screw("Drive the screws", [-0.38, 1.02], [0.38, 1.02], [-0.38, -1.02], [0.38, -1.02])] }],
  // ---- head and neck
  ["tracheostomy", "Tracheostomy", "Ear, nose and throat", { site: "neck", ang: 0, L: 2, W: 1.4, D: 10, mark: "Halfway from cricoid to breastbone", organs: [tube("trachea", "cartilage", [[0, 3.4, 1.7], [0, 0, 1.55], [0, -3.4, 1.7]], 0.6), blob("isthmus", "gland", [0, 0.95, 1.2], [0.8, 0.32, 0.25]), tube("ttube", "graft", [[0, -0.3, 1.6], [0, -0.35, 0.5], [0, -0.6, -0.7]], 0.33, H), tube("innom", "artery", [[-2.4, -2, 1.9], [0, -1.65, 1.6], [2.4, -1.5, 1.8]], 0.2, danger("Innominate artery", 0.25, 45))], mid: [find("Count down to the second and third rings", [0, -0.2]), burn("Divide the thyroid isthmus", [-0.3, 0.95], [0.3, 0.95]), cut("Open the trachea between rings", [-0.38, -0.25], [0.38, -0.25]), put("Insert the tube", "ttube", [0, -0.3]), sew("Secure the flange", [-1, -0.3], [1, -0.3])], noSeal: 1 }],
  ["cric", "Emergency cricothyrotomy", "Emergency", { site: "neck", ang: HI, L: 1.6, W: 0.9, D: 5, mark: "The soft spot below the Adam\u2019s apple", par: 60, organs: [blob("thyroidC", "cartilage", [0, 1.35, 1.3], [0.85, 0.75, 0.5]), tube("cricoid", "cartilage", [[-0.6, -0.8, 1.4], [0, -0.85, 1.1], [0.6, -0.8, 1.4]], 0.26), sheet("membrane", "fascia", [0, 0.1, 1.1], [0.55, 0.5, 0.05]), tube("ttube", "graft", [[0, 0.1, 1.5], [0, 0.05, 0.3], [0, -0.4, -0.8]], 0.28, H)], mid: [find("Feel the membrane", [0, 0.1]), cut("Stab across the membrane", [-0.4, 0.05], [0.4, 0.05]), put("Pass the tube", "ttube", [0, 0.1])], noSeal: 1, noClose: 1 }],
  ["parotidectomy", "Superficial parotidectomy", "Ear, nose and throat", { site: "face", ang: 1.3, L: 3.8, W: 2.2, D: 8, mark: "In front of the ear, curving under the jaw", organs: [blob("gland", "pancreas", [0, 0, 2.2], [1.7, 2, 0.6]), blob("tumor", "tumor", [0.25, 0.5, 1.5], [0.62, 0.6, 0.4]), tube("facialU", "nerve", [[-1.6, -0.9, 1.7], [-0.7, -0.75, 1.55], [0.4, -0.65, 1.55], [1.6, -0.1, 1.7]], 0.06, danger("Facial nerve, upper trunk", 0.16, 1)), tube("facialL", "nerve", [[-0.8, -0.8, 1.6], [0.2, -1.4, 1.6], [1.4, -2, 1.7]], 0.06, danger("Facial nerve, lower trunk", 0.16, 1))], mid: [find("Find the main trunk of the facial nerve", [-0.9, -0.8]), burn("Dissect the tumor, staying off the nerve", [-0.4, 0.9], [0.25, 1.25], [0.95, 0.85]), clip("Clip the gland duct", [1.1, 0.4]), out("Remove the tumor", "tumor")] }],
  // ---- urology
  ["nephrectomy", "Nephrectomy, open", "Urology", { site: "flank", ang: 0.35, L: 5, W: 2.6, D: 26, mark: "Below the twelfth rib", organs: [blob("kidney", "kidney", [0.7, 0.2, 2.8], [1.2, 1.7, 0.8]), blob("mass", "tumor", [1.1, 1, 2.2], [0.6, 0.55, 0.4]), tube("ra", "artery", [[-2.6, 0.5, 3], [-1.4, 0.45, 2.7], [-0.2, 0.4, 2.5]], 0.11), tube("rv", "vein", [[-2.6, -0.1, 3], [-1.4, -0.05, 2.7], [-0.2, 0, 2.5]], 0.16), tube("ureter", "nerve", [[-0.2, -0.6, 2.6], [-0.7, -1.6, 2.8], [-0.9, -3, 3]], 0.09), tube("ivc", "vein", [[-2.75, 3, 3.1], [-2.75, 0, 3], [-2.75, -3, 3.1]], 0.4, danger("Vena cava", 0.25, 40))], mid: [find("Find the renal hilum", [-1, 0.4]), clip("Clip the renal artery first", [-1.6, 0.46], [-1, 0.43]), cut("Divide the artery", [-1.32, 0.72], [-1.28, 0.22]), clip("Then clip the vein", [-1.6, -0.06], [-1, -0.04]), cut("Divide the vein", [-1.3, 0.18], [-1.3, -0.32]), clip("Clip the ureter", [-0.52, -1.25], [-0.72, -1.7]), cut("Divide the ureter", [-0.9, -1.35], [-0.35, -1.6]), out("Remove the kidney", "kidney", { with: ["mass"] })] }],
  ["prostatectomy", "Radical prostatectomy, robotic", "Urology", { site: "pelvis", lap: 1, robot: 1, organs: [blob("bladder", "bowel", [0, 2.1, 2.6], [1.8, 1.2, 1]), blob("prostate", "gland", [0, 0.1, 2.2], [0.95, 0.8, 0.55]), tube("urethra", "bile", [[0, -0.6, 2.2], [0, -1.6, 2.3], [0, -3, 2.5]], 0.2), tube("nvbL", "nerve", [[-1.35, 1.2, 2.3], [-1.3, 0, 2.2], [-1, -1.4, 2.3]], 0.08, danger("Left nerve bundle", 0.16, 2)), tube("nvbR", "nerve", [[1.35, 1.2, 2.3], [1.3, 0, 2.2], [1, -1.4, 2.3]], 0.08, danger("Right nerve bundle", 0.16, 2)), tube("joined", "bile", [[0, 1.2, 2.2], [0, 0, 2.1], [0, -1.6, 2.3]], 0.24, H)], mid: [find("Find the bladder neck", [0, 0.95]), cut("Divide the bladder neck", [-0.6, 0.95], [0.6, 0.95]), clip("Clip the pedicles, sparing the nerves", [-0.85, 0.5], [0.85, 0.5]), cut("Divide the urethra", [-0.35, -0.85], [0.35, -0.85]), out("Bag and remove the prostate", "prostate"), put("Bring the bladder to the urethra", "joined", [0, -0.2]), sew("Sew the join", ...ring(0, -0.7, 0.3, 6))] }],
  ["vasectomy", "Vasectomy", "Urology", { site: "scrotum", ang: HI, L: 0.9, W: 0.7, D: 4, par: 90, mark: "Midline of the scrotum", organs: [tube("vas", "tendon", [[-2, 0.8, 1.1], [0, 0, 0.85], [2, -0.8, 1.1]], 0.13), tube("testart", "artery", [[-2, 0.1, 1.25], [0, -0.62, 1.1], [2, -1.4, 1.25]], 0.06, danger("Testicular artery", 0.12, 6))], mid: [find("Isolate the vas", [0, 0]), clip("Clip both sides", [-0.42, 0.17], [0.42, -0.17]), cut("Remove a segment", [-0.1, -0.28], [0.1, 0.28]), burn("Seal both ends", [-0.2, 0.08], [0.2, -0.08])], noSeal: 1 }],
  // ---- obstetrics and gynecology
  ["cesarean", "Cesarean section", "Obstetrics", { site: "pelvis", ang: 0, L: 5.2, W: 2.6, D: 24, mark: "Two finger-breadths above the pubic bone", organs: [blob("uterus", "uterus", [0, 0.4, 3.3], [3.2, 2.4, 1.4]), blob("baby", "skin", [0, -0.1, 2.3], [1.15, 0.95, 0.7], H), blob("placenta", "spleen", [0.5, 0.9, 2.5], [1.1, 0.7, 0.3], H), blob("bladder", "bowel", [0, -2.2, 2.6], [1.3, 0.5, 0.45], danger("Bladder", 0.1, 3))], mid: [find("Find the lower segment of the uterus", [0, -0.5]), cut("Open the uterus across", [-1.5, -0.4], [1.5, -0.4], { show: ["baby"] }), drain("Suction the fluid", [0, -0.2], [1.6, 1], "clear"), out("Deliver the baby", "baby", { show: ["placenta"], say: "Baby delivered" }), out("Deliver the placenta", "placenta"), sew("Close the uterus", ...row([-1.4, -0.4], [1.4, -0.4], 6))] }],
  ["hysterectomy", "Abdominal hysterectomy", "Gynecology", { site: "pelvis", ang: 0, L: 5, W: 2.7, D: 24, mark: "Low transverse line", organs: [blob("uterus", "uterus", [0, 0.3, 2.7], [1.05, 1.4, 0.8]), tube("tubeL", "uterus", [[-0.7, 1.1, 2.4], [-1.6, 1.3, 2.4], [-2.5, 0.9, 2.6]], 0.11), tube("tubeR", "uterus", [[0.7, 1.1, 2.4], [1.6, 1.3, 2.4], [2.5, 0.9, 2.6]], 0.11), tube("uaL", "artery", [[-2.4, -0.5, 2.8], [-1.5, -0.5, 2.6], [-0.85, -0.4, 2.5]], 0.08), tube("uaR", "artery", [[2.4, -0.5, 2.8], [1.5, -0.5, 2.6], [0.85, -0.4, 2.5]], 0.08), tube("urL", "nerve", [[-1.75, 1.9, 3], [-1.8, -0.5, 2.9], [-1.1, -2.2, 3]], 0.07, danger("Left ureter", 0.16, 2)), tube("urR", "nerve", [[1.75, 1.9, 3], [1.8, -0.5, 2.9], [1.1, -2.2, 3]], 0.07, danger("Right ureter", 0.16, 2))], mid: [find("Trace the ureter before clamping", [-1.8, -0.45]), clip("Clamp the tubes and round ligaments", [-1.05, 1.2], [1.05, 1.2]), cut("Divide the left side", [-1.15, 1.5], [-1.05, 0.8]), cut("Divide the right side", [1.15, 1.5], [1.05, 0.8]), clip("Clip the uterine arteries close to the uterus", [-1.15, -0.45], [1.15, -0.45]), cut("Divide below the cervix", [-0.75, -1], [0.75, -1]), out("Remove the uterus", "uterus"), sew("Close the vaginal cuff", [-0.6, -1], [-0.2, -1], [0.2, -1], [0.6, -1])] }],
  ["ovariancyst", "Ovarian cystectomy, laparoscopic", "Gynecology", { site: "pelvis", lap: 1, organs: [blob("uterus", "uterus", [-1.4, 0, 2.7], [1.1, 1.3, 0.8]), blob("ovary", "graft", [1.2, -0.3, 2.4], [0.8, 0.5, 0.4]), blob("cyst", "cyst", [1.3, 0.35, 1.95], [0.85, 0.75, 0.55]), tube("tubeR", "uterus", [[-0.5, 1, 2.4], [0.8, 1.55, 2.3], [2.3, 1, 2.5]], 0.11, danger("Fallopian tube", 0.15, 4)), ...bowel(2.6)], mid: [find("Find the cyst on the ovary", [1.3, 0.3]), cut("Open the ovary over the cyst", [0.7, -0.1], [1.9, -0.05]), burn("Peel the cyst wall free", [0.75, 0.1], [1.85, 0.1]), out("Bag and remove the cyst", "cyst"), burn("Seal the ovary bed", [1.1, -0.2], [1.4, -0.2])] }],
  ["ectopic", "Ectopic pregnancy, salpingectomy", "Gynecology", { site: "pelvis", lap: 1, par: 130, organs: [blob("uterus", "uterus", [-1.8, 0, 2.7], [1.1, 1.4, 0.8]), tube("tubeR", "inflamed", [[-0.8, 0.9, 2.4], [0.4, 1.1, 2.2], [1.3, 0.8, 2.2], [2.2, 0.3, 2.4]], 0.2), blob("ect", "dark", [1, 0.95, 2.1], [0.55, 0.45, 0.35]), blob("ovary", "graft", [1.2, -0.7, 2.5], [0.7, 0.45, 0.35], danger("Ovary", 0.06, 4))], mid: [drain("Suction the blood", [0.4, -0.2], [2, 1.5], "blood"), find("Find the swollen tube", [1, 0.95]), burn("Seal under the tube", [0.2, 0.75], [1, 0.5], [1.7, 0.25]), cut("Divide the tube at the uterus", [-0.45, 1.3], [-0.35, 0.7]), out("Bag and remove the tube", "tubeR", { with: ["ect"] })] }],
  ["tuballigation", "Tubal ligation, laparoscopic", "Gynecology", { site: "pelvis", lap: 1, par: 100, organs: [blob("uterus", "uterus", [0, -0.2, 2.7], [1.1, 1.3, 0.8]), tube("tubeL", "uterus", [[-0.8, 0.6, 2.4], [-1.8, 1.1, 2.3], [-3, 0.5, 2.5]], 0.13), tube("tubeR", "uterus", [[0.8, 0.6, 2.4], [1.8, 1.1, 2.3], [3, 0.5, 2.5]], 0.13), ...bowel(2.8)], mid: [find("Follow the left tube to its fringed end", [-2.9, 0.55]), clip("Clip the left tube", [-1.7, 1.08]), find("Follow the right tube to its fringed end", [2.9, 0.55]), clip("Clip the right tube", [1.7, 1.08])] }],
  // ---- transplant, plastic
  ["kidneytransplant", "Kidney transplant", "Transplant", { site: "pelvis", ang: 1, L: 5.2, W: 2.8, D: 26, mark: "Curved line above the groin", organs: [tube("iliacA", "artery", [[-1.8, 3, 3], [-1.2, 0, 2.8], [-1.5, -3, 3]], 0.24, { beat: 1 }), tube("iliacV", "vein", [[-0.9, 3, 3.1], [-0.35, 0, 2.9], [-0.6, -3, 3.1]], 0.3), blob("bladder", "bowel", [0.4, -2.4, 3], [1.1, 0.7, 0.6]), blob("graftK", "kidney", [1.2, 0.5, 2.4], [0.95, 1.4, 0.6], H), tube("gv", "vein", [[-0.3, 0.1, 2.6], [0.3, 0.25, 2.3], [0.7, 0.4, 2.2]], 0.14, H), tube("ga", "artery", [[-1.2, 0.8, 2.55], [-0.2, 1, 2.2], [0.7, 0.8, 2.15]], 0.1, H), tube("gu", "nerve", [[0.9, -0.6, 2.3], [0.8, -1.4, 2.35], [0.5, -2, 2.4]], 0.08, H)], mid: [find("Expose the iliac vessels", [-1.2, 0]), clip("Clamp the vein and artery", [-0.42, 1.2], [-0.42, -1.2], [-1.35, 1.7], [-1.25, -0.4]), put("Bring the new kidney in", "graftK", [1.2, 0.5]), put("Line up the renal vein", "gv", [-0.3, 0.1]), sew("Sew the vein", [-0.42, 0.28], [-0.2, 0.28], [-0.2, -0.05], [-0.42, -0.05]), put("Line up the renal artery", "ga", [-1.2, 0.8]), sew("Sew the artery", [-1.35, 0.95], [-1.1, 0.95], [-1.1, 0.65], [-1.35, 0.65]), ["unclip", "Release the clamps; the kidney turns pink", [[-0.42, 1.2], [-0.42, -1.2], [-1.35, 1.7], [-1.25, -0.4]]], put("Join the ureter to the bladder", "gu", [0.6, -1.8]), sew("Sew the ureter", [0.35, -1.95], [0.65, -1.95])] }],
  ["skinlesion", "Skin cancer excision", "Plastic", { site: "face", ang: 0.3, L: 2.4, W: 1, D: 5, par: 100, mark: "Outline with a 5 mm margin", organs: [blob("base", "fat", [0, 0, 1.3], [2, 1.3, 0.6]), blob("spec", "mole", [0, 0, 0.6], [0.9, 0.5, 0.3])], mid: [clip("Tag the 12 o\u2019clock edge", [0, 0.4]), burn("Undercut the specimen", [-0.6, 0], [0, -0.2], [0.6, 0]), out("Lift the specimen off", "spec")] }],
  ["lipoma", "Lipoma excision", "Plastic", { site: "back", ang: 0.2, L: 2.2, W: 1.5, D: 6, par: 100, mark: "Over the lump, along the skin lines", organs: [blob("bed", "muscle", [0, 0, 2.1], [2.4, 1.8, 0.6]), blob("lipoma", "fat", [0, 0, 1.2], [1.1, 0.85, 0.5])], mid: [find("Find the capsule", [0.8, 0.2]), burn("Free it all the way round", ...ring(0, 0, 0.95, 5)), out("Shell the lipoma out", "lipoma")] }]
];
var TOOL = { mark: "probe", incise: "scalpel", seal: "cautery", open: "retractor", port: "forceps", find: "probe", clip: "clip", unclip: "clip", cut: "scalpel", burn: "cautery", out: "forceps", put: "forceps", sew: "needle", drill: "drill", screw: "drill", saw: "saw", drain: "suction", hold: "pack", close: "needle" };
var LIBRARY = RAW.map(([id2, name, spec, o]) => {
  const p = { id: id2, name, spec, ang: 0, L: 4.6, W: 4.2, D: 20, par: 150, vol: 5e3, hr: 74, map: 92, icp: 10, flow: 1, adhere: 0, bone: 1, lib: true, ...o };
  const c2 = Math.cos(p.ang), s = Math.sin(p.ang), at = (a2, b2 = 0) => [a2 * c2 - b2 * s, a2 * s + b2 * c2];
  p.at = at;
  let S = [];
  if (p.lap) S.push(["port", p.robot ? "Place the ports and dock the robot" : "Place three ports", [[0, -0.9], [-3, 1.5], [3, 1.5]]], ["inflate", "Fill the abdomen with gas to 12\u201315 mmHg", [[0, -0.9]]]);
  else {
    S.push(["mark", `Mark the site: ${p.mark[0].toLowerCase() === p.mark[0] || /^(McB|L\d)/.test(p.mark) ? p.mark : p.mark[0].toLowerCase() + p.mark.slice(1)}`, [at(-p.L * 0.9), at(p.L * 0.9)]], ["incise", `Incise along the line to ${p.D} mm`, []]);
    if (!p.noSeal) S.push(["seal", "Seal the bleeding points", []]);
    if (p.sternum) S.push(["saw", "Split the breastbone", [at(-p.L * 0.85), at(p.L * 0.85)], { top: 1 }]);
    S.push(["open", "Drag the wound open", []]);
  }
  S = S.concat(p.mid);
  if (!p.noClose) S.push(p.lap ? ["close", "Close the ports", [[0, -0.9], [-3, 1.5], [3, 1.5]]] : ["close", p.closeText || "Close the wound", Array.from({ length: Math.max(3, Math.round(p.L * 1.6)) }, (_, i, a2) => at(-p.L * 0.82 + 1.64 * p.L * i / (Math.max(3, Math.round(p.L * 1.6)) - 1)))]);
  p.steps = S.map(([k, text, pts2, opt = {}]) => ({ k, text, pts: pts2, tool: k === "inflate" ? "forceps" : TOOL[k], ...opt }));
  p.brief = `${p.steps.length} steps${p.lap ? p.robot ? ", robotic" : ", through ports" : ""}. Watch for: ${[...new Set(p.organs.filter((o2) => o2.danger).map((o2) => o2.name.toLowerCase()))].join(", ") || "bleeding"}.`;
  return p;
});

// build/surgery-3d/cases.js
var CASES = [
  { id: "standard", name: "Standard craniotomy", brief: "Parietotemporal exposure in a healthy adult.", bone: 1, vol: 5e3, hr: 74, map: 92, icp: 10, flow: 1, adhere: 0.15, par: 150, last: "Inspect the dura, seal and clear" },
  { id: "subdural", name: "Subdural hematoma", brief: "Raised pressure and a tense, blue dura. Open it and evacuate the clot.", bone: 1, vol: 5e3, hr: 66, map: 104, icp: 24, flow: 1.1, adhere: 0.1, par: 190, last: "Open the dura and evacuate the clot", lesion: "clot" },
  { id: "meningioma", name: "Meningioma resection", brief: "A vascular tumor fed through the dura. Cut its blood supply before you resect.", bone: 1.15, vol: 5e3, hr: 74, map: 92, icp: 15, flow: 1.7, adhere: 0.7, par: 230, last: "Seal the feeders, open the dura, resect", lesion: "tumor" },
  { id: "pediatric", name: "Pediatric thin skull", brief: "About 20 kg with 1,500 mL of blood. The bone is 2.9 mm, so the drill is through quickly.", bone: 0.45, vol: 1500, hr: 98, map: 72, icp: 8, flow: 0.7, adhere: 0.5, par: 150, last: "Inspect the dura, seal and clear" }
];
var DRILLS = { sinus: "Venous sinus tear", icp: "Brain swelling", nick: "Dura nick", encoder: "Encoder drift", link: "Control link loss" };
var ACTIONS = { flood: "Flood the field", headup: "Raise the head 30\xB0", hypervent: "Hyperventilate", mannitol: "Give mannitol" };
var CRISES = {
  sinus: { name: "Venous sinus tear", win: 30, tell: "Dark blood is welling up and air can be drawn in.", acts: ["flood"], n: 1, pack: true, wrong: ["headup"], hint: "Flood the field and hold a pack on it. Do not raise the head or cauterize." },
  icp: { name: "Brain swelling", win: 30, tell: "Pressure is climbing and the brain is bulging.", acts: ["headup", "hypervent", "mannitol"], n: 2, pack: false, wrong: ["flood"], hint: "Two of the three pressure-lowering steps bring it down." },
  nick: { name: "Dura nick", win: 35, tell: "Clear fluid and blood are leaking from the dura.", acts: [], n: 0, pack: true, wrong: [], hint: "Hold a patch on the hole with the pack." }
};
function parseCode(s) {
  const t = String(s || "").replace(/^#/, "").toLowerCase().split("-").filter(Boolean), c2 = CASES.find((c3) => c3.id === t[0]) || LIBRARY.find((c3) => c3.id === t[0]);
  if (!c2) return null;
  const seed = /^\d{1,9}$/.test(t[1] || "") ? clamp(+t[1], 1, 999999999) : 1989;
  return { caseId: c2.id, seed, drills: Object.keys(DRILLS).filter((d) => t.includes(d) && !(c2.lib && CRISES[d])), tremor: !t.includes("notremor"), clutch: !t.includes("noclutch") };
}
var makeCode = (c2) => [c2.caseId, c2.seed, ...c2.drills, ...c2.clutch ? [] : ["noclutch"], ...c2.tremor ? [] : ["notremor"]].join("-");

// build/surgery-3d/tissue.js
var N = 384;
var SPAN = 14;
var HALF = SPAN / 2;
var CELL = SPAN / N;
var FULL = 8;
var RD = [0, 2, 3.2, 4, 4.6, 5.2, 6];
var RN = [0.35, 1, 1.3, 1.75, 1.9, 2.6, 9];
function resist(d) {
  for (let i = 1; i < RD.length; i++) if (d < RD[i]) return lerp(RN[i - 1], RN[i], (d - RD[i - 1]) / (RD[i] - RD[i - 1]));
  return RN[6];
}
var layerName = (d) => d < 0.15 ? "Surface" : d < 2 ? "Dermis" : d < 3.2 ? "Subcutaneous fat" : d < 4 ? "Galea" : d < 4.6 ? "Areolar plane" : d < 5.6 ? "Pericranium" : "Bone";
var boneHard = (z) => z < 2 ? 1 : z < 4.5 ? 0.35 : 1.2;
var boneName = (z) => z < 2 ? "Outer table" : z < 4.5 ? "Diplo\xEB" : z < 6.5 ? "Inner table" : "Epidural space";
var DROPS = 96;
var Tissue = class {
  constructor(rng) {
    this.rng = rng;
    const n = N * N;
    this.cut = new Float32Array(n);
    this.blood = new Float32Array(n);
    this.char = new Float32Array(n);
    this.bone = new Float32Array(n);
    this.lesion = new Float32Array(n);
    this.dcut = new Float32Array(n);
    this.tex = new Uint8Array(n * 4);
    this.tex2 = new Uint8Array(n * 4);
    this.dirty = true;
    this.drop = new Float32Array(DROPS * 5);
    this.head = 0;
    this.bleeders = [];
  }
  idx(u, v) {
    return clamp((v + HALF) / CELL | 0, 0, N - 1) * N + clamp((u + HALF) / CELL | 0, 0, N - 1);
  }
  at(f2, u, v) {
    const x = clamp((u + HALF) / CELL - 0.5, 0, N - 1.001), y = clamp((v + HALF) / CELL - 0.5, 0, N - 1.001), i = x | 0, j = y | 0, a2 = x - i, b2 = y - j, k = j * N + i;
    return lerp(lerp(f2[k], f2[k + 1], a2), lerp(f2[k + N], f2[k + N + 1], a2), b2);
  }
  stamp(f2, u, v, r, fn) {
    const i0 = clamp((u - r + HALF) / CELL | 0, 0, N - 1), i1 = clamp((u + r + HALF) / CELL | 0, 0, N - 1), j0 = clamp((v - r + HALF) / CELL | 0, 0, N - 1), j1 = clamp((v + r + HALF) / CELL | 0, 0, N - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = Math.hypot((i + 0.5) * CELL - HALF - u, (j + 0.5) * CELL - HALF - v) / r;
      if (q < 1) f2[j * N + i] = fn(f2[j * N + i], q);
    }
    this.dirty = true;
  }
  maxNear(f2, u, v, r) {
    let m = 0;
    const s = r / 3;
    for (let a2 = -3; a2 <= 3; a2++) for (let b2 = -3; b2 <= 3; b2++) if (a2 * a2 + b2 * b2 <= 9) {
      const x = this.at(f2, u + a2 * s, v + b2 * s);
      if (x > m) m = x;
    }
    return m;
  }
  incise(u, v, c2) {
    this.stamp(this.cut, u, v, 0.055 + 0.036 * c2, (o, q) => Math.max(o, c2 * (1 - q * q * q * q)));
  }
  bore(u, v, z) {
    this.stamp(this.bone, u, v, 0.6, (o, q) => q < 0.9 ? Math.max(o, z) : Math.max(o, z * (1 - q) * 10));
  }
  kerf(u, v) {
    this.stamp(this.bone, u, v, 0.125, (o, q) => q < 0.8 ? Math.max(o, 7) : o);
  }
  addBleeder(u, v, flow, deep, kind = "edge") {
    this.bleeders.push({ u, v, flow, deep, kind, on: true, temp: 37, dose: 0, how: "", acc: 0 });
  }
  flow() {
    let q = 0;
    for (const b2 of this.bleeders) if (b2.on) q += b2.flow;
    return q;
  }
  // 60 Hz: emit droplets, run them downhill, stain the field.
  bleed(dt, flapOpen) {
    for (const b2 of this.bleeders) {
      if (!b2.on) continue;
      b2.acc += dt * Math.min(9, 0.5 + b2.flow * 0.16);
      if (b2.acc > 1) {
        b2.acc -= 1;
        const o = this.head * 5;
        this.head = (this.head + 1) % DROPS;
        const D3 = this.drop;
        D3[o] = b2.u;
        D3[o + 1] = b2.v;
        D3[o + 2] = 1.2 + this.rng.next() * 2.2;
        D3[o + 3] = 0.05 + 0.013 * Math.min(14, b2.flow) * this.rng.next();
        D3[o + 4] = this.rng.next() * 6.28;
      }
      this.stamp(this.blood, b2.u, b2.v, 0.16, (x, q) => Math.min(1, x + (1 - q) * 0.1));
    }
    const D2 = this.drop;
    for (let k = 0; k < DROPS; k++) {
      const o = k * 5;
      if (D2[o + 2] <= 0) continue;
      D2[o + 2] -= dt;
      D2[o + 4] += dt * 3;
      D2[o] += dt * (0.12 + 0.3 * Math.sin(D2[o + 4]));
      D2[o + 1] -= dt * 0.75 * Math.min(1, D2[o + 2]);
      if (Math.abs(D2[o]) < HALF - 0.3 && D2[o + 1] > -HALF + 0.3) this.stamp(this.blood, D2[o], D2[o + 1], D2[o + 3], (x, q) => Math.min(1, x + (1 - q) * 0.3));
    }
  }
  wetness() {
    let s = 0, n = 0;
    for (let j = 60; j < 330; j += 3) for (let i = 70; i < 314; i += 3) {
      s += this.blood[j * N + i];
      n++;
    }
    return s / n;
  }
  wetInFlap() {
    let s = 0, n = 0;
    for (let v = -2.4; v < 2.8; v += 0.12) for (let u = -3; u < 3; u += 0.12) if (insideFlap(u, v)) {
      s += this.at(this.blood, u, v) > 0.25 ? 1 : 0;
      n++;
    }
    return s / n;
  }
  pack() {
    const t = this.tex, a2 = this.cut, b2 = this.blood, c2 = this.char, d = this.bone, k = 255 / FULL;
    for (let i = 0, o = 0; i < N * N; i++, o += 4) {
      t[o] = a2[i] * k;
      t[o + 1] = b2[i] * 255;
      t[o + 2] = c2[i] * 255;
      t[o + 3] = d[i] * k;
    }
    const p = this.tex2, l = this.lesion, m = this.dcut;
    for (let i = 0, o = 0; i < N * N; i++, o += 4) {
      p[o] = l[i] * 255;
      p[o + 1] = m[i] * 255;
    }
    this.dirty = false;
  }
};
var f = (s, q, o, c2, a2) => {
  const deficit = clamp((c2.vol - s[0]) / c2.vol, 0, 1);
  const pSet = c2.map * (1 - 2.1 * deficit) + 26 * s[4] - 30 * a2;
  o[0] = -q / 60;
  o[1] = (pSet + 0.12 * (s[2] - c2.hr) - s[1]) / 6;
  o[2] = (c2.hr + 1.7 * (c2.map - s[1]) * (1 - s[4]) - 26 * s[4] - s[2]) / 4;
  o[3] = (98.2 - 11 * a2 - 30 * Math.max(0, deficit - 0.15) - s[3]) / 9;
  o[4] = -s[4] / 25;
};
var Patient = class {
  constructor(c2 = { vol: 5e3, map: 92, hr: 74, icp: 10 }) {
    this.c = c2;
    this.s = new Float64Array([c2.vol, c2.map, c2.hr, 98, 0]);
    this.air = 0;
    this.airT = 0;
    this.icp = c2.icp;
    this.icpT = c2.icp;
    this.k = [0, 1, 2, 3].map(() => new Float64Array(5));
    this.t = new Float64Array(5);
    this.loss = 0;
    this.phase = 0;
    this.time = 0;
  }
  step(q, dt) {
    const { s, k, t, c: c2, air } = this;
    this.air += (this.airT - this.air) * dt / 4;
    this.icp += (this.icpT - this.icp) * dt / 5;
    if (this.icp > 30) s[4] = Math.min(1, s[4] + dt * 0.12);
    f(s, q, k[0], c2, air);
    for (let i = 0; i < 5; i++) t[i] = s[i] + k[0][i] * dt / 2;
    f(t, q, k[1], c2, air);
    for (let i = 0; i < 5; i++) t[i] = s[i] + k[1][i] * dt / 2;
    f(t, q, k[2], c2, air);
    for (let i = 0; i < 5; i++) t[i] = s[i] + k[2][i] * dt;
    f(t, q, k[3], c2, air);
    for (let i = 0; i < 5; i++) s[i] += dt / 6 * (k[0][i] + 2 * k[1][i] + 2 * k[2][i] + k[3][i]);
    s[1] = clamp(s[1], 20, 180);
    s[2] = clamp(s[2], 25, 190);
    this.loss = c2.vol - s[0];
    this.time += dt;
    this.phase += s[2] / 60 * dt;
    if (this.phase >= 1) this.phase -= 1;
  }
  get hr() {
    return this.s[2] + 0.8 * Math.sin(this.time * 0.9);
  }
  get sys() {
    return this.s[1] * 1.326;
  }
  get dia() {
    return this.s[1] * 0.848;
  }
  get spo2() {
    return this.s[3];
  }
  get etco2() {
    return 38 - 15 * this.air - (this.hyper || 0) + (this.s[1] - this.c.map) * 0.09 + 0.5 * Math.sin(this.time * 0.5);
  }
  ecg(p) {
    const g = (c2, w2, a2) => a2 * Math.exp(-((p - c2) ** 2) / (2 * w2 * w2));
    return g(0.16, 0.025, 0.13) + g(0.262, 8e-3, -0.12) + g(0.285, 9e-3, 1.05) + g(0.312, 9e-3, -0.25) + g(0.5, 0.04, 0.26);
  }
};

// build/surgery-3d/sim.js
var TOOLS = [
  { id: "probe", name: "Probe", note: "Landmarks", unit: "N", lo: 0.1, hi: 1, max: 1.5, def: 0.4 },
  { id: "scalpel", name: "Scalpel", note: "No. 10 blade", unit: "N", lo: 0.5, hi: 2, max: 3, def: 1.45 },
  { id: "suction", name: "Suction", note: "Frazier tip", unit: "mmHg", lo: 60, hi: 150, max: 200, def: 120 },
  { id: "cautery", name: "Cautery", note: "60\u201395 \xB0C", unit: "W", lo: 15, hi: 30, max: 45, def: 25 },
  { id: "clip", name: "Clips", note: "Scalp edge", unit: "N", lo: 0.1, hi: 2, max: 3, def: 1 },
  { id: "retractor", name: "Retractor", note: "Drag flap", unit: "N", lo: 0.1, hi: 2.5, max: 4, def: 1.5 },
  { id: "drill", name: "Drill", note: "Burr holes", unit: "N", lo: 5, hi: 13, max: 20, def: 10 },
  { id: "saw", name: "Craniotome", note: "Join holes", unit: "N", lo: 1, hi: 5, max: 8, def: 3 },
  { id: "pack", name: "Pack", note: "Pressure", unit: "N", lo: 0.2, hi: 1.6, max: 3, def: 0.9 },
  { id: "forceps", name: "Forceps", note: "Lift, place", unit: "N", lo: 0.1, hi: 2, max: 4, def: 1 },
  { id: "needle", name: "Needle", note: "Suture", unit: "N", lo: 0.2, hi: 1.8, max: 3, def: 0.8 }
];
var DURAL_KNIFE = { ...TOOLS[1], note: "Dura", lo: 0.2, hi: 0.8, max: 1.5, def: 0.55 };
// The tray above is the cranial room's set. Cardiac rooms use the same tray
// layout and force bands, but four of its labels name skull instruments
// (craniotome, scalp-edge clips, flap retractor, Frazier suction). In a heart
// room those four present as the cardiac instruments the procedure's own
// steps call for, in the steps' own words.
var CARDIAC_TRAY = { suction: ["Suction", "Clear the field"], clip: ["Clips", "Clamp the aorta"], retractor: ["Retractor", "Spread the sternum"], saw: ["Sternal saw", "Split the breastbone"] };
var T = Object.fromEntries(TOOLS.map((t, i) => [t.id, i]));
var PHASES = [
  { name: "Landmarks", goal: "Touch the pterion, then the superior temporal line", tool: T.probe },
  { name: "Skin and galea", goal: "Incise along the dashed line to 4.0 mm", tool: T.scalpel },
  { name: "Scalp bleeders", goal: "Seal every bleeding point on the scalp edge", tool: T.cautery },
  { name: "Scalp flap", goal: "Drag the flap down toward the ear", tool: T.retractor },
  { name: "Burr holes", goal: "Drill four holes and stop at breakthrough", tool: T.drill },
  { name: "Bone flap", goal: "Cut from hole to hole, then lift the bone", tool: T.saw },
  { name: "Dura", goal: "Seal the dural bleeders and clear the field", tool: T.cautery },
  { name: "Debrief", goal: "Operation complete", tool: T.probe }
];
PHASES.forEach((p, i) => {
  p.long = ["Verify pterion and superior temporal line", "Incise skin and galea to 4.0 mm", "Control scalp bleeders", "Raise and hold the scalp flap", "Drill four burr holes", "Cut and lift the bone flap", "Inspect the dura, seal and clear", "Debrief"][i];
});
var MODES = ["STANDBY", "OPERATE", "HOLD", "COMPLETE"];
var M = 0.08;
var KT = 0.9;
var KV = 0.35;
var BV = 0.0106;
var BN = 0.012;
var Sim = class {
  constructor(cfg = {}, opt = {}) {
    if (typeof cfg === "number") cfg = { seed: cfg };
    this.cfg = cfg = { caseId: "standard", seed: 1989, drills: [], tremor: true, clutch: true, ...cfg };
    const seed = cfg.seed, K = this.case = this.findCase(cfg.caseId);
    this.surf = headSurface;
    this.tools = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    this.phases = PHASES.map((p, i) => i === 6 ? { ...p, long: K.last } : p);
    this.last = 7;
    this.rng = new Rng(seed);
    this.tissue = new Tissue(this.rng);
    this.patient = new Patient(K);
    this.enc = new Triplex(new Rng(seed ^ 23505));
    this.att = new Attitude();
    this.lpU = new LowPass2(4.5);
    this.lpV = new LowPass2(4.5);
    this.rec = new Recorder(opt.cap);
    this.log = [];
    this.on = () => {
    };
    this.cmd = { u: 1.5, v: 3.4, engage: false, level: TOOLS[0].def };
    this.inputs = { b: new Float64Array(this.rec.cap * 4), ev: [], n: 0 };
    this.src = null;
    this.q = [];
    this.evi = 0;
    this.tool = 0;
    this.phase = 0;
    this.frame = 0;
    this.mode = 0;
    this.assist = { tremor: cfg.tremor, clutch: cfg.clutch };
    this.pos = new Float64Array([1.5, 3.4]);
    this.vel = new Float64Array(2);
    this.d = -9;
    this.vd = 0;
    this.c = 0;
    this.fn = 0;
    this.fs = 0;
    this.fh = 0;
    this.speed = 0;
    this.grab = null;
    this.lock = null;
    this.engaged = false;
    this.wasEng = false;
    this.z = 0;
    this.through = false;
    this.tan = [1, 0];
    this.qt = new Float64Array([0, 0, 0, 1]);
    this.tip = [0, 0, 0];
    this.nrm = [0, 0, 1];
    this.base = 0;
    this.flap = 0;
    this.flapV = 0;
    this.flapT = 0;
    this.lift = 0;
    this.tension = 0;
    this.duraOpen = 0;
    this.les0 = 0;
    this.swell = 0;
    this.marks = [null, null];
    this.clips = [];
    this.packs = [];
    this.burr = [0, 0, 0, 0];
    this.temp = 37;
    this.linkOut = 0;
    this.wdt = 0;
    this.sites = [0.07, 0.19, 0.32, 0.43, 0.55, 0.66, 0.8, 0.92].map((f2) => Math.round(clamp(f2 + (this.rng.next() - 0.5) * 0.07, 0.02, 0.98) * 159));
    this.opened = /* @__PURE__ */ new Set();
    this.said = {};
    this.shift = (this.rng.next() - 0.5) * 0.16;
    this.sched = cfg.drills.map((k, i) => ({ k, phase: { encoder: 1, link: 4, sinus: 5, icp: 5, nick: 6 }[k], wait: 2 + 5 * this.rng.next() + i * 1.5 }));
    this.crisis = null;
    this.phaseT = 0;
    this.prog = { cut: 0, kerf: 0, burr: 0, dural: 0, lesion: 0 };
    this.auto = false;
    this.autoFrames = 0;
    this.ap = {};
    this.zone = { id: "", name: "", d: 9 };
    this.m = { path: 0, over: 0, contact: 0, dev2: 0, devN: 0, trem: 0, jerk: 0, deep: 0, chars: 0, tears: 0, dura: 0, landmark: [], wrong: 0, peak: 0, tear: 1, econ: 1, zone: 0, breach: 0, spikes: 0, bursts: 0, stray: 0, idle: 0, crises: [], badActs: 0, torn: 0 };
    this.win = { u: 0, v: 0, s: 0, n: 0 };
    this.hp = [0, 0];
    this.pa = [0, 0];
    this.pv = [0, 0];
    this.hot = { f: 0, t: 0, stray: 0, tb: 25 };
    this.init();
    this.surf.point(this.pos[0], this.pos[1], 0, this.tip);
    this.pose();
    this.att.q.set(this.qt);
  }
  init() {
  }
  findCase(id2) {
    return CASES.find((c2) => c2.id === id2) || CASES[0];
  }
  get thin() {
    return this.phase === 6 ? 0.7 : 9;
  }
  get lim() {
    return this.tool === T.scalpel && this.phase === 6 ? DURAL_KNIFE : TOOLS[this.tool];
  }
  // ---- orders: discrete operator actions, applied on a frame boundary and logged
  order(...e) {
    this.q.push(e);
  }
  apply(e) {
    const [k, a2, b2] = e;
    if (k === "pick") this.pick(a2);
    else if (k === "place") {
      this.pos[0] = clamp(finite(a2, 0), -6.6, 6.6);
      this.pos[1] = clamp(finite(b2, 0), -6.6, 6.6);
      this.lpU.reset(this.pos[0]);
      this.lpV.reset(this.pos[1]);
      this.vel.fill(0);
      this.d = Math.max(this.d, -2.5);
    } else if (k === "auto") {
      this.auto = !!a2;
      this.ap = {};
      if (a2) this.cmd.engage = false;
    } else if (k === "assist") this.assist[a2] = !!b2;
    else if (k === "fault") this.fault(a2);
    else if (k === "clear") {
      this.enc.clear();
      this.linkOut = 0;
      this.wdt = 0;
    } else if (k === "crisis") this.sched.push({ k: a2, phase: a2 === "nick" ? 6 : a2 === "icp" ? 5 : 4, wait: 0, now: true });
    else if (k === "act") this.act(a2);
    else if (k === "finish") {
      this.stopAt = this.phase;
      this.finish();
    }
  }
  intake() {
    const c2 = this.cmd, f2 = this.frame, S = this.src, I = this.inputs;
    if (S) {
      while (this.evi < S.ev.length && S.ev[this.evi].f <= f2) this.apply(S.ev[this.evi++].e);
      if (!this.auto && f2 < S.n) {
        const o = f2 * 4;
        c2.u = S.b[o];
        c2.v = S.b[o + 1];
        c2.level = S.b[o + 2];
        c2.engage = !!S.b[o + 3];
      }
      return;
    }
    for (const e of this.q) {
      I.ev.push({ f: f2, e });
      this.apply(e);
    }
    this.q.length = 0;
    if (f2 < this.rec.cap) {
      const o = f2 * 4;
      I.b[o] = c2.u;
      I.b[o + 1] = c2.v;
      I.b[o + 2] = c2.level;
      I.b[o + 3] = +c2.engage;
      I.n = f2 + 1;
    }
  }
  // ---- crises
  startCrisis(k) {
    const C2 = CRISES[k];
    let at = null;
    if (k === "sinus") at = [-2.55, -0.75];
    if (k === "nick") {
      at = [0.95, 0.55];
      this.m.dura++;
    }
    this.crisis = { k, t: this.time, win: C2.win, acts: [], packed: false, at, late: false };
    if (at) this.tissue.addBleeder(at[0], at[1], k === "sinus" ? 70 : 8, true, k);
    if (k === "icp") {
      this.patient.icpT = 42;
    }
    this.say("crisis", `${C2.name}. ${C2.tell}`);
  }
  act(a2) {
    const c2 = this.crisis, P = this.patient;
    if (!ACTIONS[a2]) return;
    if (a2 === "hypervent") P.hyper = 7;
    if (!c2) {
      this.say("info", `${ACTIONS[a2]}: done, though nothing called for it`);
      return;
    }
    const C2 = CRISES[c2.k];
    if (c2.acts.includes(a2)) return;
    c2.acts.push(a2);
    if (C2.wrong.includes(a2)) {
      this.m.badActs++;
      this.say("warn", c2.k === "sinus" ? "Raising the head draws air into the open sinus" : "Flooding the field does not lower brain pressure");
      if (c2.k === "sinus") P.airT = Math.min(1, P.airT + 0.5);
      return;
    }
    if (C2.acts.includes(a2)) {
      this.say("good", ACTIONS[a2] + " started");
      if (c2.k === "icp") P.icpT = Math.max(this.case.icp, P.icpT - 14);
      if (c2.k === "sinus") P.airT = 0;
    }
  }
  crisisStep(dt) {
    const c2 = this.crisis;
    if (!c2) {
      const s = this.sched.findIndex((s2) => this.phase >= s2.phase && this.phase < this.last && (s2.now || this.phase > s2.phase || this.phaseT > s2.wait));
      if (s < 0) return;
      const k = this.sched.splice(s, 1)[0].k;
      if (CRISES[k]) this.startCrisis(k);
      else this.fault(k === "encoder" ? "enc" : "link");
      return;
    }
    const C2 = CRISES[c2.k], el = this.time - c2.t, right = c2.acts.filter((a2) => C2.acts.includes(a2)).length;
    if (C2.pack) c2.packed = !this.tissue.bleeders.some((b2) => b2.kind === c2.k && b2.on);
    if (c2.k === "sinus" && !c2.acts.includes("flood") && el > 12) this.patient.airT = Math.min(1, this.patient.airT + dt * 0.06);
    if (right >= C2.n && (!C2.pack || c2.packed)) {
      this.m.crises.push({ k: c2.k, s: +el.toFixed(1), ok: !c2.late });
      this.say("good", `${C2.name} controlled in ${el.toFixed(0)} s`);
      if (c2.k === "icp") this.patient.icpT = this.case.icp;
      this.patient.airT = 0;
      this.crisis = null;
    } else if (el > c2.win && !c2.late) {
      c2.late = true;
      this.say("warn", `${C2.name}: response window missed`);
      if (c2.k === "sinus") this.patient.airT = 1;
      if (c2.k === "icp") this.patient.icpT = 55;
    }
  }
  // Harm bleeds: over-force, shear and straying open new vessels where the instrument is.
  injure(why, flow, kind = "tear") {
    const [u, v] = this.pos;
    if (this.tissue.bleeders.filter((b2) => b2.on).length > 14) return;
    this.tissue.addBleeder(u, v, flow * this.case.flow, this.flap > 0.5, kind);
    this.m.torn++;
    this.say("warn", why);
  }
  get time() {
    return this.frame * DT;
  }
  say(kind, text) {
    const e = { t: this.time, f: this.frame, kind, text, u: this.pos[0], v: this.pos[1] };
    this.log.push(e);
    if (this.log.length > 400) this.log.shift();
    this.on(e);
  }
  pick(i) {
    if (i === this.tool || !TOOLS[i]) return;
    this.tool = i;
    this.cmd.engage = false;
    this.cmd.level = this.lim.def;
    this.c = 0;
    this.grab = null;
    this.lock = null;
    this.temp = 37;
  }
  go(p) {
    this.phase = p;
    this.phaseT = 0;
    this.ap = {};
    this.on({ kind: "phase", phase: p });
  }
  fault(k) {
    if (k === "link") {
      this.linkOut = 2.5;
      this.say("warn", "Fault injected: control link lost");
    } else {
      this.enc.inject(1);
      this.say("warn", "Fault injected: encoder lane B is drifting");
    }
  }
  step() {
    if (this.mode === 3) return;
    this.intake();
    if (this.mode === 3) return;
    const c2 = this.cmd;
    this.phaseT += DT;
    if (this.auto) {
      this.autopilot();
      this.autoFrames++;
    }
    let u = clamp(finite(c2.u, 0), -6.6, 6.6), v = clamp(finite(c2.v, 0), -6.6, 6.6);
    const lim = this.lim;
    c2.level = clamp(finite(c2.level, lim.def), 0, lim.max);
    const t = this.time, env = 0.011 * (1 + 0.5 * Math.sin(t * 1.7));
    u += env * Math.sin(t * 56.5) + 4e-3 * Math.sin(t * 71);
    v += env * Math.cos(t * 59.7);
    const before = this.enc.isolated, o = this.enc.step(u, v);
    if (this.enc.isolated > before) this.say("info", "Voter isolated a failed encoder lane; control continues on the rest");
    let tu = o[0], tv = o[1];
    const fu = this.lpU.step(tu), fv = this.lpV.step(tv);
    if (this.assist.tremor) {
      tu = fu;
      tv = fv;
    }
    if (this.linkOut > 0) {
      this.linkOut -= DT;
      this.wdt++;
      if (this.linkOut <= 0) {
        this.wdt = 0;
        this.say("info", "Control link restored; press again to resume");
        this.needRelease = true;
      }
    }
    const held = this.wdt > 12;
    if (held && this.mode !== 2) this.say("warn", "Watchdog tripped: instrument retracted to safe hold");
    if (!c2.engage) this.needRelease = false;
    this.engaged = c2.engage && !held && !this.needRelease;
    this.mode = held ? 2 : this.phase || this.engaged || this.marks[0] ? 1 : 0;
    if (this.engaged && !this.wasEng) this.touch();
    const pu = this.pos[0], pv = this.pos[1];
    for (let i = 0; i < SUB; i++) this.dyn(tu, tv, DT / SUB);
    this.effect();
    this.wasEng = this.engaged;
    const du = (this.pos[0] - pu) * 10, dv = (this.pos[1] - pv) * 10, ds = Math.hypot(du, dv);
    const vx = du * HZ, vy2 = dv * HZ, m = this.m, on = this.engaged && this.fn > 0.05;
    if (!on) m.idle += DT;
    for (let k = 0; k < 2; k++) {
      const w2 = k ? vy2 : vx;
      this.hp[k] = lerp(this.hp[k], w2, 0.12);
      const ac2 = (w2 - this.pv[k]) * HZ;
      if (on && (this.tool === T.scalpel || this.tool === T.saw)) m.trem = lerp(m.trem, Math.abs(w2 - this.hp[k]), 4e-3), m.jerk = lerp(m.jerk, Math.abs(ac2 - this.pa[k]) * HZ / 1e3, 4e-3);
      this.pa[k] = ac2;
      this.pv[k] = w2;
    }
    if (on) {
      m.path += ds;
      m.contact += DT;
      const g = this.tool === T.cautery || this.tool === T.suction ? c2.level : this.fn;
      if (g > lim.hi * 1.02) m.over += DT;
      m.peak = Math.max(m.peak, this.tool === T.drill ? 0 : this.fn);
      const hot = this.hot, edge = (k, c3, text) => {
        if (c3 && !hot[k]) {
          hot[k] = 1;
          m[k === "f" ? "spikes" : "bursts"]++;
          this.say("warn", text);
        } else if (!c3 && hot[k]) {
          hot[k] += DT;
          if (hot[k] > 1.5) hot[k] = 0;
        } else if (c3) hot[k] = 1;
      };
      if (this.tool !== T.drill) edge("f", g > lim.hi * 1.08, `${this.tool === T.cautery ? "Power" : this.tool === T.suction ? "Vacuum" : "Force"} spike: ${g.toFixed(this.tool === T.cautery || this.tool === T.suction ? 0 : 2)} ${lim.unit}`);
      if (this.tool === T.scalpel || this.tool === T.saw) edge("t", m.trem > 14, `Tremor burst: ${m.trem.toFixed(0)} mm/s`);
      if (this.tool === T.scalpel) {
        m.tear = clamp(m.tear + (this.fn > lim.hi || this.fs > 0.5 ? Math.max(0, this.fn - lim.hi) * 14 + Math.max(0, this.fs - 0.5) * 60 : -0.4) * DT, 1, 99);
        if (m.tear > hot.tb) {
          hot.tb += 25;
          this.injure("Tissue tore under load and is bleeding", 5);
        }
      }
      const W = this.win;
      if (!W.n) {
        W.u = this.pos[0];
        W.v = this.pos[1];
        W.s = 0;
      }
      W.s += ds;
      if (this.tool !== T.scalpel && this.tool !== T.saw) W.n = -1;
      if (++W.n >= 120) {
        if (W.s > 4) m.econ = lerp(m.econ, clamp(Math.hypot(this.pos[0] - W.u, this.pos[1] - W.v) * 10 / W.s, 0, 1), 0.15);
        W.n = 0;
      }
    } else this.win.n = 0;
    if (this.speed > 3) {
      const r2 = 1 / Math.hypot(this.vel[0], this.vel[1]);
      this.tan[0] = lerp(this.tan[0], this.vel[0] * r2, 0.06);
      this.tan[1] = lerp(this.tan[1], this.vel[1] * r2, 0.06);
    }
    this.pose(DT);
    if (this.frame % 4 === 0) {
      this.patient.step(this.tissue.flow(), 4 * DT);
      this.crisisStep(4 * DT);
      this.swell = lerp(this.swell, clamp((this.patient.icp - 12) / 32, 0, 1), 0.02);
      this.tissue.bleed(4 * DT);
      this.flapDyn(4 * DT);
    }
    if (this.frame % 24 === 0) {
      this.guard();
      this.procedure();
      if (this.mode === 3) return;
    }
    const b2 = this.rec.b, r = this.rec.row(), P = this.patient;
    b2[r] = t;
    b2[r + 1] = this.pos[0] * 10;
    b2[r + 2] = this.pos[1] * 10;
    b2[r + 3] = this.depth;
    b2[r + 4] = this.fn;
    b2[r + 5] = this.fs;
    b2[r + 6] = this.speed;
    b2[r + 7] = this.tool;
    b2[r + 8] = this.phase;
    b2[r + 9] = +this.engaged;
    b2[r + 10] = P.hr;
    b2[r + 11] = P.s[1];
    b2[r + 12] = P.loss;
    b2[r + 13] = this.mode;
    this.frame++;
  }
  get depth() {
    return this.tool === T.drill ? (this.z || 0) * this.case.bone : this.tool === T.scalpel ? this.c : Math.max(0, this.d);
  }
  get layer() {
    return this.tool === T.drill || this.tool === T.saw ? boneName(this.z || 0) : this.tool === T.scalpel ? layerName(this.c) : "";
  }
  dyn(tu, tv, dt) {
    const p = this.pos, w2 = this.vel, sc = this.tool === T.scalpel, dr = this.tool === T.drill;
    if (this.lock) {
      tu = this.lock[0];
      tv = this.lock[1];
    }
    this.speed = Math.hypot(w2[0], w2[1]);
    let ex = (tu - p[0]) * 10, ey = (tv - p[1]) * 10;
    const cap = this.tool === T.saw && this.engaged ? 1.2 : 14, e = Math.hypot(ex, ey);
    if (e > cap) {
      ex *= cap / e;
      ey *= cap / e;
    }
    const fsN = sc ? 0.12 * this.fn + 0.045 * this.c : this.tool === T.saw ? 0.05 * this.fn : 0.04 * this.fn, g = fsN / (this.speed + 2);
    this.fs = fsN * this.speed / (this.speed + 2);
    w2[0] += (KV * ex - (BV + g) * w2[0]) / M * 1e3 * dt;
    w2[1] += (KV * ey - (BV + g) * w2[1]) / M * 1e3 * dt;
    p[0] += w2[0] * dt / 10;
    p[1] += w2[1] * dt / 10;
    const want = this.engaged ? this.tool === T.suction || this.tool === T.cautery ? 0.3 : this.tool === T.probe ? 0.4 : this.cmd.level : 0;
    this.fh = lerp(this.fh, want, dt / 0.06);
    const floor = sc ? this.c : dr ? 0 : 0, k = dr ? 6 : KT;
    this.fn = this.d > floor ? k * (this.d - floor) : 0;
    const lift = this.engaged ? 0 : 0.15 * (-9 - this.d);
    this.vd += (this.fh + lift - this.fn - BN * this.vd * (dr ? 4 : 1)) / M * 1e3 * dt;
    this.d += this.vd * dt;
    if (!sc) return;
    if (this.fn > 0) {
      const old = this.tissue.at(this.tissue.cut, p[0], p[1]);
      const R = resist(this.c) - 0.1 * resist(Math.min(this.c, old));
      this.c = Math.max(0, this.c + 1.6 * this.speed * (this.fn - R) * dt);
      this.c = Math.min(this.c, this.thin);
      if (this.c < old) this.c += (old - this.c) * Math.min(1, 40 * dt);
    } else if (!this.engaged) this.c = 0;
  }
  touch() {
    const [u, v] = this.pos, t = this.tissue;
    if (this.tool === T.probe) this.needMark = true;
    if (this.tool === T.retractor) this.grab = { v: this.cmd.v, f: this.flap, l: this.lift };
    if (this.tool === T.clip) this.needClip = true;
    if (this.tool === T.drill) {
      if (this.flap < 0.8) {
        this.m.wrong++;
        this.say("warn", "Raise the scalp flap before drilling");
        this.cmd.engage = this.engaged = false;
      } else {
        let q = [this.cmd.u, this.cmd.v];
        for (const b2 of BURRS) if (Math.hypot(b2[0] - q[0], b2[1] - q[1]) < 0.5) q = b2;
        this.lock = q;
        this.z = t.at(t.bone, q[0], q[1]);
        this.through = this.z >= BONE_MM;
      }
    }
  }
  effect() {
    const t = this.tissue, [u, v] = this.pos, m = this.m, on = this.engaged && this.fn > 0.02;
    if (!this.engaged) {
      this.lock = null;
      if (this.tool === T.drill) this.z = 0;
    }
    if (this.tool === T.probe && this.needMark && this.fn > 0.2 && this.speed < 60) {
      this.needMark = false;
      if (this.phase > 0) return;
      const i = this.marks[0] ? 1 : 0;
      let e;
      if (!i) e = Math.hypot(u - PTERION[0], v - PTERION[1]) * 10;
      else {
        nearest(TEMPORAL_LINE, u, v);
        e = nearest.d * 10;
      }
      if (e < 9) {
        this.marks[i] = [u, v];
        m.landmark.push(e);
        this.say("good", `${i ? "Superior temporal line" : "Pterion"} verified, ${e.toFixed(1)} mm off`);
      } else {
        m.wrong++;
        this.say("warn", `That point is ${e.toFixed(0)} mm from the ${i ? "superior temporal line" : "pterion"}`);
      }
    }
    if (this.tool === T.scalpel && on && this.flap < 0.02 && this.c > 0.05 && this.speed > 1) {
      t.incise(u, v, this.c);
      nearest(INCISION, u, v);
      m.dev2 += nearest.d ** 2 * 100;
      m.devN++;
      if (this.c > 1.5 && nearest.d > 0.55 && this.phase === 1) {
        this.hot.stray += DT;
        if (this.hot.stray > 0.35) {
          this.hot.stray = -2;
          m.stray++;
          this.injure("Off the planned corridor: an unplanned vessel is cut", 7);
        }
      }
      if (this.c > m.deep) {
        m.deep = this.c;
        if (this.c > 4.8 && !this.deepSaid) {
          this.deepSaid = 1;
          this.say("warn", "Too deep: blade has reached the pericranium");
        }
      }
    }
    if (this.tool === T.scalpel && on && this.phase === 6 && this.speed > 1 && this.fn > 0.2 && insideBone(u, v)) {
      if (this.case.lesion) {
        t.stamp(t.dcut, u, v, 0.075, (x, q) => Math.max(x, 1 - q * q));
        nearest(DURAL, u, v);
        m.dev2 += nearest.d ** 2 * 100;
        m.devN++;
      }
      if (this.fn > 1.05 && !(this.hot.cx > this.time)) {
        this.hot.cx = this.time + 3;
        m.dura++;
        this.injure("Blade went through to the cortex", 5, "deep");
      }
    }
    if (this.tool === T.suction && on && this.les0 && this.duraOpen > 0.5) {
      if (t.bleeders.some((b2) => b2.on && b2.kind === "feeder")) {
        if (!this.said.feed) {
          this.said.feed = 1;
          this.say("warn", "The tumor is still fed: seal its vessels first");
        }
      } else t.stamp(t.lesion, u, v, 0.5, (x, q) => Math.max(0, x - (this.case.lesion === "tumor" ? 0.9 : 1.7) * DT * this.cmd.level / 120 * (1 - q * q)));
    }
    this.press(on);
    this.burn(on);
    if (this.tool === T.clip && this.needClip && on) {
      this.needClip = false;
      const k = nearest(INCISION, u, v);
      if (nearest.d < 0.7 && this.prog.cut > 0.3) {
        const p = INCISION[k];
        this.clips.push({ u: p[0], v: p[1], k });
        let n = 0;
        for (const b2 of t.bleeders) if (b2.on && !b2.deep && b2.kind !== "tear" && Math.hypot(b2.u - p[0], b2.v - p[1]) < 0.7) {
          b2.on = false;
          b2.how = "clipped";
          n++;
        }
        this.say(n ? "good" : "info", n ? `Clip placed, ${t.bleeders.filter((b2) => b2.on).length} bleeders left` : "Clip placed, no bleeder under it");
      } else this.say("info", "Clips grip the cut scalp edge");
    }
    if (this.tool === T.retractor && this.grab && this.engaged) {
      const dv = this.grab.v - this.cmd.v;
      if (this.phase >= 3 && this.flap < 0.97) this.flapT = clamp(this.grab.f + dv / 3.6, 0, 1);
      else if (this.phase === 5 && this.prog.kerf > 0.985) {
        const was = this.lift;
        this.lift = Math.max(this.lift, clamp(this.grab.l + Math.abs(dv) / 2.2, 0, 1));
        this.liftV = lerp(this.liftV || 0, (this.lift - was) * HZ, 0.05);
        if (this.liftV > 2.6 - 1.9 * this.case.adhere && !this.said.adh) {
          this.said.adh = 1;
          m.dura++;
          this.said.duraTear = 1;
          this.say("warn", "The dura was stuck to the bone and tore: lift more slowly");
        }
      } else if (this.phase < 3 && !this.retSaid) {
        this.retSaid = 1;
        this.say("info", "Finish the incision and stop the bleeding before lifting the flap");
      }
    } else this.grab = null;
    if (this.tool === T.drill && this.lock && on) {
      const F = this.fn;
      if (!this.through) {
        this.z += Math.max(0, F - 2) * 0.12 / boneHard(this.z) / this.case.bone * DT;
        if (this.z >= BONE_MM) {
          this.through = true;
          this.say("good", this.assist.clutch ? "Breakthrough: clutch released the bit" : "Breakthrough: ease off now");
        }
      } else if (!this.assist.clutch) {
        this.z += F * 0.35 / this.case.bone * DT;
        if (this.z > 8 && !this.hitDura) {
          this.hitDura = 1;
          m.dura++;
          this.patient.s[4] = 1;
          this.say("warn", "Bit plunged into the dura");
        }
      }
      if (this.frame % 4 === 0) t.bore(this.lock[0], this.lock[1], Math.min(this.z, 7.9));
    }
    if (this.tool === T.saw && on) {
      if (this.phase < 5) {
        if (!this.sawSaid) {
          this.sawSaid = 1;
          this.say("info", "The craniotome footplate needs burr holes first");
        }
      } else {
        this.z = 6.5;
        if (t.maxNear(t.bone, u, v, 0.24) >= BONE_MM - 0.1) {
          t.kerf(u, v);
          nearest(KERF, u, v);
          m.dev2 += nearest.d ** 2 * 100;
          m.devN++;
          this.sawing = this.time;
        } else if (!this.sawHole) {
          this.sawHole = 1;
          this.say("info", "Start inside a burr hole so the footplate can pass under the bone");
        }
      }
    }
  }
  press(on) {
    const t = this.tissue, [u, v] = this.pos;
    if (this.tool === T.pack && on) {
      let best = null, bd = 0.6;
      for (const b2 of t.bleeders) {
        const d = Math.hypot(b2.u - u, b2.v - v);
        if (b2.on && d < bd) {
          bd = d;
          best = b2;
        }
      }
      t.stamp(t.blood, u, v, 0.4, (x, q) => x * (1 - 0.02 * (1 - q)));
      if (best && this.fn > 0.2) {
        best.pack = (best.pack || 0) + DT;
        if (best.pack > (best.deep ? 2.5 : 4)) {
          best.on = false;
          best.how = "packed";
          this.packs.push({ u: best.u, v: best.v, d: this.base });
          this.say("good", "Pack is holding");
        }
      }
    }
  }
  burn(on) {
    const t = this.tissue, [u, v] = this.pos, m = this.m;
    if (this.tool === T.suction && on) t.stamp(t.blood, u, v, 0.55, (x, q) => x * (1 - 0.05 * this.cmd.level / 120 * (1 - q * q)));
    if (this.tool === T.cautery) {
      this.temp += (on ? this.cmd.level * 2.2 * (1 - 0.25 * Math.min(1, t.at(t.blood, u, v))) * DT : 0) - (this.temp - 37) / 0.9 * DT;
      if (on) {
        let best = null, bd = 0.55;
        for (const b2 of t.bleeders) {
          const d = Math.hypot(b2.u - u, b2.v - v);
          if (b2.on && d < bd) {
            bd = d;
            best = b2;
          }
        }
        if (best && best.kind === "sinus") {
          if (this.temp > 60 && !this.said.sin) {
            this.said.sin = 1;
            best.flow += 25;
            m.badActs++;
            this.say("warn", "Heat shrinks the sinus wall and widens the tear: pack it instead");
          }
        } else if (best && this.temp > 60) {
          best.dose += DT;
          if (best.dose > 0.7) {
            best.on = false;
            best.how = "sealed";
            t.stamp(t.char, best.u, best.v, 0.17, (x, q) => Math.max(x, 0.75 * (1 - q)));
            this.sealed = (this.sealed || 0) + 1;
            this.say("good", `Bleeder sealed, ${t.bleeders.filter((b2) => b2.on).length} left`);
          }
        }
        if (this.temp > 98) {
          m.chars += DT;
          t.stamp(t.char, u, v, 0.2, (x, q) => Math.min(1, x + (1 - q) * 0.02));
          if (!this.charSaid) {
            this.charSaid = 1;
            this.say("warn", "Tip above 98 \xB0C: tissue is charring. Lower the power");
          }
        }
      }
    }
  }
  flapDyn(dt) {
    if (this.flap > 0.9 && !this.grab) this.flapT = 1;
    const e = this.flapT - this.flap;
    this.tension = this.grab && this.phase === 3 ? 4.2 * Math.abs(e) + 0.5 : 0;
    this.flapV += (38 * e - 11 * this.flapV) * dt;
    this.flap = clamp(this.flap + this.flapV * dt, 0, 1.03);
    if (this.tension > 3.2) {
      this.m.tears += dt;
      this.m.tear = clamp(this.m.tear + 30 * dt, 1, 99);
      if (!this.tearSaid) {
        this.tearSaid = 1;
        this.say("warn", "Flap tension is high: pull more slowly");
      }
    }
    if (this.lift > 0.55 && !this.grab) this.lift = Math.min(1, this.lift + dt * 1.2);
  }
  guard() {
    const [u, v] = this.pos, m = this.m;
    let best = null, bd = 99;
    for (const z of ZONES) {
      nearest(z.path, z.id.startsWith("mma") ? u - this.shift : u, v);
      if (nearest.d < bd) {
        bd = nearest.d;
        best = z;
      }
    }
    this.zone.id = best.id;
    this.zone.name = best.name;
    this.zone.d = bd;
    this.zone.hot = false;
    if (!this.engaged || this.fn < 0.05) return;
    const boneTool = this.tool === T.drill || this.tool === T.saw && this.time - (this.sawing || -9) < 0.2, heat = this.tool === T.cautery && this.temp > 55, deep = this.flap > 0.5 && (this.lift > 0.5 || boneTool);
    const margin = best.margin * (heat ? this.cmd.level / 25 : 1), active = best.thermal ? heat && this.phase === 6 : boneTool || heat && deep || this.tool === T.scalpel && best.id === "sinus";
    if (!active || bd > margin + (this.tool === T.drill ? 0.1 : 0)) return;
    this.zone.hot = true;
    m.zone += 0.1;
    if (!(this.hot["z" + best.id] > this.time)) {
      this.hot["z" + best.id] = this.time + 6;
      this.say("warn", `${heat ? "Heat" : "Cutting"} within ${(bd * 10).toFixed(1)} mm of the ${best.name[0].toLowerCase() + best.name.slice(1)}`);
    }
    if (boneTool && bd < 0.13 && best.flow && !this.said["b" + best.id] && (this.tool === T.saw || this.z > 4.5)) {
      this.said["b" + best.id] = 1;
      m.breach++;
      this.injure(`${best.name} is cut`, best.flow, best.id === "sinus" ? "sinus" : "tear");
    }
  }
  procedure() {
    const t = this.tissue, p = this.prog;
    if (this.phase <= 2) {
      let n = 0;
      for (let i = 0; i < 160; i++) {
        const c2 = INCISION[i], d = t.maxNear(t.cut, c2[0], c2[1], 0.3);
        if (d > 3.4) n++;
        const s = this.sites.indexOf(i);
        if (s >= 0 && d > 2.4 && !this.opened.has(i)) {
          this.opened.add(i);
          const a2 = flapEdge(i / 159, 0);
          const j = Math.min(158, Math.max(1, i)), q = INCISION[j + 1], r = INCISION[j - 1], l = Math.hypot(q[0] - r[0], q[1] - r[1]);
          t.addBleeder(c2[0] - (q[1] - r[1]) / l * 0.16, c2[1] + (q[0] - r[0]) / l * 0.16, (3 + 6 * this.rng.next()) * this.case.flow, false);
        }
      }
      p.cut = n / 160;
    }
    if (this.phase === 4) {
      let n = 0;
      for (let i = 0; i < 4; i++) {
        this.burr[i] = t.at(t.bone, ...BURRS[i]);
        if (this.burr[i] >= BONE_MM - 0.05) n++;
      }
      p.burr = n / 4;
    }
    if (this.phase === 5) {
      let n = 0;
      for (const c2 of KERF) if (t.maxNear(t.bone, c2[0], c2[1], 0.2) >= 6.4) n++;
      p.kerf = n / 160;
      if (p.kerf > 0.985 && !this.kerfSaid) {
        this.kerfSaid = 1;
        this.say("good", "Bone flap is free: take the retractor and drag it off");
      }
    }
    if (this.phase === 6 && this.case.lesion) {
      if (!this.duraOpen) {
        let n = 0;
        for (const c2 of DURAL) if (t.maxNear(t.dcut, c2[0], c2[1], 0.22) > 0.5) n++;
        p.dural = n / DURAL.length;
        if (p.dural > 0.94) {
          this.duraOpen = 1e-3;
          this.say("good", this.case.lesion === "clot" ? "Dura open: suction the clot" : "Dura open: resect the tumor");
        }
      } else {
        this.duraOpen = Math.min(1, this.duraOpen + 0.08);
        let s = 0;
        for (let i = 0; i < t.lesion.length; i++) s += t.lesion[i];
        p.lesion = 1 - s / this.les0;
        if (this.case.lesion === "clot" && !this.crisis) this.patient.icpT = lerp(24, 11, p.lesion);
        if (p.lesion > 0.93) {
          t.lesion.fill(0);
          t.dirty = true;
          p.lesion = 1;
        }
      }
    }
    const act = t.bleeders.filter((b2) => b2.on).length;
    if (this.phase === 0 && this.marks[1]) this.go(1);
    else if (this.phase === 1 && p.cut > 0.945) {
      this.say("good", "Incision complete through skin and galea");
      this.go(2);
    } else if (this.phase === 2 && !act) this.go(3);
    else if (this.phase === 3 && this.flap > 0.93 && !this.grab && !act) {
      this.say("good", "Flap held by the second arm");
      this.go(4);
    } else if (this.phase === 4 && p.burr === 1 && !this.engaged && !act) this.go(5);
    else if (this.phase === 5 && this.lift >= 1 && !act) this.expose();
    else if (this.phase === 6 && !act && !this.crisis && !this.sched.some((s) => CRISES[s.k]) && (!this.case.lesion || p.lesion >= 1) && t.wetInFlap() < 0.06) this.finish();
  }
  expose() {
    this.go(6);
    const t = this.tissue, F = this.case.flow, L = this.case.lesion, j = () => (this.rng.next() - 0.5) * 0.3;
    if (L) {
      const R = L === "clot" ? [1.45, 1.15] : [1.05, 0.9];
      t.stamp(t.lesion, 0, 0.15, 1.6, (x, q) => x);
      for (let k = 0; k < t.lesion.length; k++) {
        const u = (k % 384 + 0.5) * 14 / 384 - 7, v = ((k / 384 | 0) + 0.5) * 14 / 384 - 7, q = Math.hypot(u / R[0], (v - 0.15) / R[1]);
        if (q < 1) t.lesion[k] = Math.min(1, (1 - q) * 3);
      }
      this.les0 = t.lesion.reduce((a2, x) => a2 + x, 0);
    }
    if (L === "tumor") for (const [u, v] of [[-1, 0.75], [0.95, 0.9], [0.55, -0.85]]) t.addBleeder(u + j() * 0.5, v + j() * 0.5, 4.5, true, "feeder");
    else for (const [u, v, q] of L ? [[1.75, 0.9, 2.5]] : [[-1.05, 0.9, 2.4], [0.5, -0.35, 3], [1.2, 1, 2]]) t.addBleeder(u + j() * 0.5, v + j() * 0.5, q * F, true, "deep");
    if (this.said.duraTear) t.addBleeder(1.5, -0.6, 6, true, "nick");
  }
  finish() {
    if (this.mode === 3) return;
    this.auto = false;
    this.done = this.phase >= this.last - 1 && this.stopAt === void 0;
    this.go(this.last);
    this.mode = 3;
  }
  ground() {
    const inBone = this.flap > 0.5 && insideFlap(this.pos[0], this.pos[1]);
    return inBone ? this.lift > 0.5 && insideBone(this.pos[0], this.pos[1]) ? DURA : BONE_TOP : 0;
  }
  pose() {
    const S = this.surf, base = this.ground();
    this.base = lerp(this.base ?? base, base, 0.08);
    const p = S.point(this.pos[0], this.pos[1], this.base, this.tip);
    S.normal(p, this.nrm);
    const n = this.nrm, z = this.tool === T.drill && this.engaged ? (this.z || 0) * this.case.bone : this.d;
    for (let i = 0; i < 3; i++) p[i] -= n[i] * z / 10;
    const lean = this.tool === T.drill ? 0.12 : this.tool === T.saw ? 0.3 : 0.85, Y = [0, 0, 0], X = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      Y[i] = n[i] + lean * (0.8 * this.surf.U[i] + 0.5 * this.surf.V[i]);
      X[i] = this.tan[0] * this.surf.U[i] + this.tan[1] * this.surf.V[i];
    }
    let l = 1 / Math.hypot(...Y);
    for (let i = 0; i < 3; i++) Y[i] *= l;
    const k = X[0] * Y[0] + X[1] * Y[1] + X[2] * Y[2];
    for (let i = 0; i < 3; i++) X[i] -= k * Y[i];
    l = Math.hypot(...X);
    if (l < 0.05) return this.att.step(this.qt, DT);
    for (let i = 0; i < 3; i++) X[i] /= l;
    quatFromBasis(this.qt, X, Y, [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]);
    this.att.step(this.qt, DT);
  }
  worst() {
    let w2 = null;
    for (const b2 of this.tissue.bleeders) if (b2.on && (!w2 || b2.flow > w2.flow + 1 && b2.flow > 12)) w2 = b2;
    return w2;
  }
  peak() {
    const l = this.tissue.lesion;
    let m = 0.04, k = -1;
    for (let j = 130; j < 260; j += 3) for (let i = 130; i < 260; i += 3) if (l[j * 384 + i] > m) {
      m = l[j * 384 + i] + 0.02;
      k = j * 384 + i;
    }
    return k < 0 ? null : [(k % 384 + 0.5) * 14 / 384 - 7, ((k / 384 | 0) + 0.5) * 14 / 384 - 7];
  }
  // What to do now, and with which tool.
  get next() {
    const b2 = this.worst(), P = this.phases[this.phase], L = this.case.lesion, on = this.phase > 1 && b2;
    if (this.crisis && CRISES[this.crisis.k].pack && !this.crisis.packed) return [T.pack, "Hold a pack on the leak"];
    if (on && b2.kind === "sinus") return [T.pack, "Hold a pack on the sinus"];
    if (on && b2.kind === "feeder") return [T.cautery, "Seal the vessels feeding the tumor"];
    if (on && (this.phase > 2 || b2.kind === "tear")) return [T.cautery, "Stop the bleeding before you go on"];
    if (this.phase === 5 && this.prog.kerf > 0.985) return [T.retractor, "Drag the bone flap off slowly"];
    if (this.phase === 6) {
      if (L && !this.duraOpen) return [T.scalpel, "Open the dura along the line, 0.2 to 0.8 N"];
      if (L && this.prog.lesion < 1) return [T.suction, L === "clot" ? "Suction the clot" : "Resect the tumor with suction"];
      return [T.suction, "Suction the field clear"];
    }
    return [P.tool, P.goal];
  }
  // Where the next action belongs, for the guide ring.
  target_uv() {
    const t = this.tissue, near = (C2, f2, r, z) => {
      const k = nearest(C2, this.pos[0], this.pos[1]), n = C2.length;
      for (let j = 0; j < n; j++) {
        const i = (k + j) % n;
        if (t.maxNear(f2, C2[i][0], C2[i][1], r) < z) return C2[i];
      }
      return null;
    };
    if (this.phase === 0) return this.marks[0] ? TEMPORAL_LINE[26] : PTERION;
    if (this.phase === 1) return near(INCISION, t.cut, 0.3, 3.4);
    const b2 = this.phase > 1 && this.worst();
    if (b2) return [b2.u, b2.v];
    if (this.phase === 2) return null;
    if (this.phase === 6) {
      if (!this.case.lesion) return null;
      if (!this.duraOpen) return near(DURAL, t.dcut, 0.22, 0.5);
      return this.prog.lesion < 1 ? this.peak() : null;
    }
    if (this.phase === 3) return [0, 2.4 - 3.6 * this.flap];
    if (this.phase === 4) {
      const i = this.burr.findIndex((z) => z < BONE_MM - 0.05);
      return i < 0 ? null : BURRS[i];
    }
    if (this.phase === 5) return this.prog.kerf > 0.985 ? [0, 0.3] : near(KERF, t.bone, 0.2, 6.4);
    return null;
  }
  // Autopilot: flies the current step through the same input path as a human hand.
  autopilot() {
    if (this.needRelease) {
      this.cmd.engage = false;
      this.ap = {};
      return;
    }
    const a2 = this.ap, c2 = this.cmd, t = this.tissue, goto = (u, v, s) => {
      const du = u - c2.u, dv = v - c2.v, l = Math.hypot(du, dv), k = Math.min(1, s * DT / (l || 1));
      c2.u += du * k;
      c2.v += dv * k;
      return l < 0.02 && Math.hypot(this.pos[0] - u, this.pos[1] - v) < 0.08;
    };
    const use = (i) => {
      if (this.tool !== i) {
        this.pick(i);
        a2.st = 0;
      }
    };
    a2.st ??= 0;
    a2.w = (a2.w || 0) + 1;
    const hot = this.phase > 1 && this.worst(), C2 = this.crisis;
    if (C2) {
      a2.cr = (a2.cr || 0) + DT;
      const K = CRISES[C2.k];
      if (a2.cr > 2 && C2.acts.length < K.n) {
        this.act(K.acts[C2.acts.length]);
        a2.cr = 1;
      }
    }
    if (hot && this.phase > 1) {
      const tool = hot.kind === "sinus" || hot.kind === "nick" ? T.pack : T.cautery;
      if (this.tool !== tool) {
        this.pick(tool);
        a2.was = 1;
      }
      if (tool === T.cautery) c2.level = this.phase === 6 ? 22 : 25;
      if (goto(hot.u, hot.v, 9)) c2.engage = true;
      else if (Math.hypot(hot.u - c2.u, hot.v - c2.v) > 0.1) c2.engage = false;
      a2.s = 0;
      return;
    }
    if (a2.was) {
      a2.was = 0;
      a2.st = 0;
      a2.w = 0;
      c2.engage = false;
    }
    if (this.phase === 6 && this.case.lesion && this.prog.lesion < 1) {
      if (!this.duraOpen) {
        use(T.scalpel);
        c2.level = 0.55;
        if (!a2.st) {
          a2.i = 0;
          c2.engage = false;
          if (goto(...DURAL[0], 7) && this.speed < 2) {
            a2.st = 1;
            c2.engage = true;
            a2.w = 0;
          }
        } else if (a2.w > 40) {
          const k = DURAL[Math.min(119, a2.i | 0)];
          goto(...k, 2.2);
          if (Math.hypot(c2.u - k[0], c2.v - k[1]) < 0.04) {
            if (a2.i < 119) a2.i++;
            else if (a2.w > 100 && (a2.e = (a2.e || 0) + 1) > 80) {
              a2.e = 0;
              a2.st = 0;
            }
          }
        }
        return;
      }
      use(T.suction);
      c2.engage = true;
      if (!(a2.k > 0)) {
        a2.p = this.peak() || [0, 0.15];
        a2.k = 40;
      }
      a2.k--;
      goto(...a2.p, 5);
      return;
    }
    if (this.phase === 0) {
      use(T.probe);
      const g = this.marks[0] ? TEMPORAL_LINE[26] : PTERION;
      if (this.speed < 1 && goto(...g, 7)) {
        if (a2.w > 110) {
          c2.engage = !c2.engage;
          a2.w = 0;
        }
      } else {
        goto(...g, 7);
        if (Math.hypot(c2.u - g[0], c2.v - g[1]) > 0.1) c2.engage = false;
      }
    } else if (this.phase === 1) {
      use(T.scalpel);
      c2.level = 1.45;
      if (!a2.st) {
        c2.engage = false;
        a2.i = 0;
        if (goto(...INCISION[0], 8) && this.speed < 2) {
          a2.st = 1;
          c2.engage = true;
          a2.w = 0;
        }
      } else if (a2.w > 60) {
        if (goto(...INCISION[a2.i | 0], 2.7) || Math.hypot(c2.u - INCISION[a2.i | 0][0], c2.v - INCISION[a2.i | 0][1]) < 0.05) {
          if (a2.i < 159) a2.i++;
          else if (a2.w > 100) {
            a2.e = (a2.e || 0) + 1;
            if (a2.e > 40) {
              a2.e = 0;
              a2.st = 0;
            }
          }
        }
      }
    } else if (this.phase === 2 || this.phase === 6) {
      const b2 = t.bleeders.find((b3) => b3.on);
      if (b2) {
        use(T.cautery);
        c2.level = 25;
        if (goto(b2.u, b2.v, 9)) c2.engage = true;
        else if (Math.hypot(b2.u - c2.u, b2.v - c2.v) > 0.1) c2.engage = false;
        a2.s = 0;
      } else {
        use(T.suction);
        c2.engage = true;
        a2.s = (a2.s || 0) + DT;
        const w2 = a2.s * 0.16 % 1, r = Math.floor(w2 * 12);
        goto((r & 1 ? 1 : -1) * 2.7, 2.4 - r * 0.4, 9);
      }
    } else if (this.phase === 3) {
      use(T.retractor);
      if (!a2.st) {
        if (goto(0, 2.4, 8)) {
          c2.engage = true;
          a2.st = 1;
          a2.w = 0;
        }
      } else if (a2.w > 50) {
        if (goto(0, -1.6, 1.7) || this.flap > 0.96) c2.engage = false;
      }
    } else if (this.phase === 4) {
      use(T.drill);
      c2.level = 10;
      const i = this.burr.findIndex((z) => z < BONE_MM - 0.05);
      if (i < 0) {
        c2.engage = false;
        return;
      }
      if (c2.engage) {
        if (this.through) {
          c2.engage = false;
          a2.w = 0;
        }
      } else if (a2.w > 40 && goto(...BURRS[i], 7)) c2.engage = true;
    } else if (this.phase === 5) {
      if (this.prog.kerf <= 0.985) {
        use(T.saw);
        if (!a2.st) {
          a2.i = 0;
          c2.engage = false;
          if (goto(...KERF[0], 7)) {
            a2.st = 1;
            c2.engage = true;
            a2.w = 0;
          }
        } else if (a2.w > 60) {
          const k = KERF[(a2.i | 0) % 160];
          goto(...k, 1.9);
          if (Math.hypot(this.pos[0] - k[0], this.pos[1] - k[1]) < 0.2) a2.i++;
        }
      } else {
        use(T.retractor);
        if (!a2.st) {
          if (goto(0, 0.3, 7)) {
            c2.engage = true;
            a2.st = 1;
            a2.w = 0;
          }
        } else if (a2.w > 50 && goto(0, 2.6, 1.4)) c2.engage = false;
      }
    }
  }
  // Five OSATS-style domains, 0 to 5, computed from the recording. Not a validated assessment.
  score() {
    const m = this.m, P = this.patient, f2 = (x) => clamp(x, 0, 5), dev2 = m.devN ? Math.sqrt(m.dev2 / m.devN) : 0, over = m.contact ? m.over / m.contact : 0, loss = P.loss / this.case.vol * 5e3, idle = this.time > 5 ? m.idle / this.time : 0;
    const late = m.crises.filter((c2) => !c2.ok).length + (this.crisis?.late ? 1 : 0), land = m.landmark.reduce((a2, b2) => a2 + b2, 0), clock = `${Math.floor(this.time / 60)} min ${Math.floor(this.time % 60)} s`;
    const rows = [
      ["Respect for tissue", f2(5 - 14 * over - 2 * Math.max(0, m.deep - 4.8) - m.chars - 1.5 * m.tears - 1.2 * m.dura - 0.5 * m.torn - Math.max(0, loss - 25) / 70), `${P.loss.toFixed(0)} mL lost, ${(over * 100).toFixed(0)}% of contact over the limit, ${m.torn} avoidable bleed${m.torn === 1 ? "" : "s"}`],
      ["Time and motion", f2(5.4 - Math.max(0, this.time - this.case.par) / 90 - 4 * Math.max(0, 0.85 - m.econ)), `${clock}, ${(m.econ * 100).toFixed(0)}% path economy`],
      ["Instrument handling", f2(5.4 - 0.2 * m.trem - 0.06 * m.jerk - 0.3 * m.spikes - 0.2 * m.bursts), `Tremor ${m.trem.toFixed(1)} mm/s, ${m.spikes} force spike${m.spikes === 1 ? "" : "s"}`],
      ["Flow of operation", f2(5 - 5 * Math.max(0, idle - 0.55) - 0.25 * m.wrong - 1.5 * late), `${(idle * 100).toFixed(0)}% of the time off tissue${m.crises.length || late ? `, ${m.crises.filter((c2) => c2.ok).length} of ${m.crises.length + (this.crisis ? 1 : 0)} emergencies in time` : ""}`],
      ["Knowledge of procedure", f2(5 - 1.1 * Math.max(0, dev2 - 0.5) - 0.06 * land - 0.5 * m.zone - 1.5 * m.breach - 0.7 * m.badActs - 0.4 * m.stray), `${dev2.toFixed(1)} mm from plan, ${m.zone.toFixed(1)} s inside no-fly zones`]
    ];
    return { rows, pct: rows.reduce((a2, r) => a2 + r[1], 0) * 4 * (this.mode === 3 && !this.done ? (this.stopAt || 0) / this.last : 1) };
  }
  hash() {
    let h = crc32(new Uint8Array(this.rec.b.buffer, 0, Math.min(this.rec.n, this.rec.cap) * this.rec.w * 4));
    return h.toString(16).padStart(8, "0");
  }
};
function selfTest() {
  const R = [], T_ = (n, ok, d) => R.push({ n, ok: !!ok, d });
  T_("CRC-32", crc32(new TextEncoder().encode("123456789")) === 3421780262, "check value cbf43926");
  const at = new Attitude(), g = new Float64Array([0.5, 0.5, 0.5, 0.5]);
  for (let i = 0; i < 480; i++) at.step(g, DT);
  T_("Attitude loop", at.err < 0.01 && Math.abs(Math.hypot(...at.q) - 1) < 1e-9, `${(at.err * 57.3).toFixed(3)}\xB0 error after 2 s`);
  const tr = new Triplex(new Rng(7));
  tr.inject(1);
  let e = 0, k = 0;
  for (; k < 480; k++) {
    tr.step(1, 1);
    e = Math.max(e, Math.abs(tr.out[0] - 1));
  }
  T_("Triplex voter", !tr.ok[1] && tr.ok[0] && tr.ok[2] && e < 0.03, `drifting lane cut off, ${(e * 10).toFixed(2)} mm peak error`);
  const p = new Patient();
  for (let i = 0; i < 3600; i++) p.step(60, 1 / 60);
  T_("RK4 physiology", Math.abs(p.loss - 60) < 1e-3, "60 mL/min for 60 s = 60.000 mL");
  const run = (src) => {
    const s = new Sim(42, { cap: 1400 });
    s.phase = 1;
    if (src) s.src = src;
    else s.order("auto", true);
    for (let i = 0; i < 1400; i++) s.step();
    return s;
  }, a2 = run(), b2 = run(a2.inputs);
  T_("Tissue model", a2.c > 3.3 && a2.c < 4.2, `1.45 N slices to ${a2.c.toFixed(2)} mm`);
  T_("Exact replay", a2.hash() === b2.hash(), `replayed run, same hash ${a2.hash()}`);
  return R;
}

// build/surgery-3d/ops.js
var DWELL = { find: 0.35, mark: 0.25, port: 0.8, inflate: 1.2, clip: 0.15, unclip: 0.35, put: 0.9, sew: 0.7, screw: 1.5, close: 0.6 };
var SHORT = { mark: "Mark", incise: "Incise", seal: "Hemostasis", open: "Exposure", port: "Ports", inflate: "Insufflate", find: "Identify", clip: "Clip", unclip: "Release", cut: "Divide", burn: "Dissect", out: "Remove", put: "Place", sew: "Suture", drill: "Drill", screw: "Fix", saw: "Bone cut", drain: "Evacuate", hold: "Pressure", close: "Closure" };
var FINE = { ...TOOLS[1], note: "Fine cut", lo: 0.2, hi: 1.1, max: 2, def: 0.6 };
var isLibrary = (id2) => LIBRARY.some((p) => p.id === id2);
var segD = (u, v, a2, b2) => {
  const dx = b2[0] - a2[0], dy = b2[1] - a2[1], t = clamp(((u - a2[0]) * dx + (v - a2[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return [Math.hypot(u - a2[0] - dx * t, v - a2[1] - dy * t), t];
};
var OpSim = class extends Sim {
  findCase(id2) {
    return LIBRARY.find((p) => p.id === id2) || LIBRARY[0];
  }
  init() {
    const P = this.case;
    this.surf = fieldSurface(SITES[P.site]);
    this.phases = P.steps.map((s) => ({ name: SHORT[s.k], goal: s.text, long: s.text, tool: T[s.tool] }));
    this.phases.push({ name: "Debrief", goal: "Operation complete", long: "Debrief", tool: 0 });
    this.last = P.steps.length;
    this.tools = [.../* @__PURE__ */ new Set([...P.steps.map((s) => T[s.tool]), T.suction, T.cautery, T.pack])].sort((a2, b2) => a2 - b2);
    this.lap = !!P.lap;
    this.fulcrum = this.lap && !P.robot;
    this.hidden = new Set(P.organs.filter((o) => o.hide).map((o) => o.id));
    this.bits = [];
    this.ptDone = [];
    this.dwell = 0;
    this.held = 0;
    this.moving = null;
    this.ver = 0;
    this.sealed = 0;
    this.stopped = false;
    this.curves = P.organs.map((o) => {
      if (o.k !== "tube") return null;
      const q = [];
      for (let i = 0; i < o.p.length - 1; i++) for (let k = 0; k < 8; k++) q.push(o.p[i].map((x, j) => lerp(x, o.p[i + 1][j], k / 8)));
      q.push(o.p[o.p.length - 1]);
      return q;
    });
    this.line = Array.from({ length: 120 }, (_, i) => P.at(-P.L + 2 * P.L * i / 119));
    this.sites = [0.12, 0.28, 0.42, 0.6, 0.74, 0.9].slice(0, clamp(Math.round(P.L * 1.4), 2, 6));
    this.cutK = P.D / 4;
    this.floor = P.organs.reduce((m, o) => Math.max(m, o.k === "tube" ? Math.max(...o.p.map((q) => q[2])) : o.p[2]), 0) + 0.15;
    if (P.noSeal) this.sites = [];
  }
  get step_() {
    return this.case.steps[this.phase];
  }
  get inside() {
    return this.flap > 0.5;
  }
  get lim() {
    return this.tool === T.scalpel && this.inside ? FINE : TOOLS[this.tool];
  }
  get thin() {
    return this.inside ? 0.8 : 9;
  }
  get depth() {
    const s = this.step_;
    return this.tool === T.drill ? this.z * this.case.bone : this.tool === T.scalpel ? this.inside ? this.c : this.c * this.cutK : Math.max(0, this.d);
  }
  get layer() {
    const f2 = this.c / 4;
    return this.tool !== T.scalpel || this.inside ? "" : f2 < 0.04 ? "Surface" : f2 < 0.3 ? "Skin" : f2 < 0.75 ? "Fat" : f2 < 1.02 ? "Fascia" : "Too deep";
  }
  get goalMM() {
    const s = this.step_;
    return this.tool === T.drill ? s?.mm || 0 : this.case.D;
  }
  // Top of whatever lies under (u, v), in cm below the skin
  topAt(u, v, only) {
    let z = this.floor;
    const P = this.case.organs;
    for (let i = 0; i < P.length; i++) {
      const o = P[i];
      if (this.hidden.has(o.id) || only && o.id !== only) continue;
      if (o.k === "blob") {
        const q = ((u - o.p[0]) / o.r[0]) ** 2 + ((v - o.p[1]) / o.r[1]) ** 2;
        if (q < 1) z = Math.min(z, o.p[2] - o.r[2] * Math.sqrt(1 - q));
      } else if (o.k === "sheet") {
        if (Math.abs(u - o.p[0]) < o.r[0] && Math.abs(v - o.p[1]) < o.r[1]) z = Math.min(z, o.p[2] - o.r[2]);
      } else for (const c2 of this.curves[i]) {
        const d = (u - c2[0]) ** 2 + (v - c2[1]) ** 2, R = o.r * o.r;
        if (d < R) z = Math.min(z, c2[2] - Math.sqrt(R - d));
      }
    }
    return z;
  }
  inWound(u, v) {
    const P = this.case, c2 = Math.cos(P.ang), s = Math.sin(P.ang), a2 = u * c2 + v * s, b2 = -u * s + v * c2;
    return (a2 / P.L) ** 2 + (b2 / P.W) ** 2 < 1;
  }
  ground() {
    return this.inside && this.inWound(this.pos[0], this.pos[1]) ? this.topAt(this.pos[0], this.pos[1]) : 0;
  }
  // Through a port the instrument pivots at the body wall, so the hand and the tip move in opposite directions.
  intake() {
    super.intake();
    if (this.fulcrum && this.fulcrumOn !== false && this.inside && !this.auto) this.mirror = true;
    else this.mirror = false;
  }
  touch() {
    if (this.tool === T.drill) {
      const at = [this.cmd.u, this.cmd.v];
      let q = at, b2 = 0.5;
      for (const p of this.step_?.k === "drill" ? this.step_.pts : []) {
        const d = Math.hypot(p[0] - at[0], p[1] - at[1]);
        if (d < b2) {
          b2 = d;
          q = p;
        }
      }
      this.lock = q;
      this.z = 0;
      this.through = false;
    }
    this.dwell = 0;
    this.fresh = true;
    if (this.tool === T.retractor || this.tool === T.forceps) this.grab = { u: this.pos[0], v: this.pos[1], f: this.flap };
  }
  effect() {
    const t = this.tissue, m = this.m, [u, v] = this.pos, on = this.engaged && this.fn > 0.02, s = this.step_, P = this.case;
    if (!this.engaged) {
      this.lock = null;
      this.grab = null;
      this.z = 0;
      this.moving = null;
      this.held = Math.max(0, this.held - DT * 2);
    }
    if (this.tool === T.scalpel && on && this.speed > 1) {
      if (!this.inside && this.c > 0.05) {
        if (!this.inside && this.flap < 0.02) {
          t.incise(u, v, Math.min(this.c, 7));
          const d = segD(u, v, P.at(-P.L), P.at(P.L))[0];
          m.dev2 += d * d * 100;
          m.devN++;
          if (this.c > 1.5 && d > 0.55 && s?.k === "incise") {
            this.hot.stray += DT;
            if (this.hot.stray > 0.35) {
              this.hot.stray = -2;
              m.stray++;
              this.injure("Off the marked line: an unplanned vessel is cut", 7);
            }
          }
          if (this.c > m.deep) {
            m.deep = this.c;
            if (this.c > 4.9 && !this.said.deep) {
              this.said.deep = 1;
              this.say("warn", "Too deep: the blade is through the body wall");
            }
          }
        }
      } else if (this.inside && this.fn > 0.2) {
        t.stamp(t.dcut, u, v, 0.07, (x, q) => Math.max(x, 1 - q * q));
        if (s?.k === "cut") {
          const d = segD(u, v, s.pts[0], s.pts[1])[0];
          m.dev2 += d * d * 100;
          m.devN++;
        } else if (!this.said["cut" + this.phase]) {
          this.said["cut" + this.phase] = 1;
          m.wrong++;
          this.injure("Cut out of sequence: something is bleeding", 6);
        }
      }
    }
    this.press(on);
    this.burn(on);
    if (this.tool === T.suction && on && this.les0) t.stamp(t.lesion, u, v, 0.55, (x, q) => Math.max(0, x - 1.8 * DT * this.cmd.level / 120 * (1 - q * q)));
    if (!s) return;
    const right = this.tool === T[s.tool], near = (r) => {
      let b2 = -1, bd = r;
      s.pts.forEach((p, i) => {
        if (this.ptDone[i]) return;
        const d = Math.hypot(p[0] - u, p[1] - v);
        if (d < bd) {
          bd = d;
          b2 = i;
        }
      });
      return b2;
    };
    if (s.k in DWELL && right && on) {
      const i = near(this.lap ? 0.5 : 0.42);
      if (i < 0) {
        if (this.fresh && this.dwell === 0 && this.speed < 20) {
          this.miss = (this.miss || 0) + DT;
          if (this.miss > 0.5 && !s.pts.some((p, k) => this.ptDone[k] && Math.hypot(p[0] - u, p[1] - v) < 0.5)) {
            this.miss = 0;
            this.fresh = false;
            m.wrong++;
            this.say("info", "Nothing to do at that spot; follow the ring");
          }
        }
      } else {
        this.miss = 0;
        this.dwell += DT * (s.k === "screw" ? clamp(this.fn / 8, 0.2, 1.4) : 1);
        if (this.dwell > DWELL[s.k]) {
          this.dwell = 0;
          this.hit(s, i);
          if (["sew", "close", "clip", "put", "screw"].includes(s.k)) this.needRelease = true;
        }
      }
    }
    if (s.k === "burn" && right && on && this.temp > 60) {
      const i = near(0.42);
      if (i >= 0) {
        this.held += DT;
        if (this.held > 0.5) {
          this.held = 0;
          t.stamp(t.char, ...s.pts[i], 0.16, (x, q) => Math.max(x, 0.7 * (1 - q)));
          this.hit(s, i);
        }
      }
    }
    if (s.k === "hold" && right && on && this.fn > 0.3 && near(0.6) >= 0) {
      this.held += DT;
      if (this.held > 2.5) this.hit(s, 0);
    }
    if (s.k === "open" && this.tool === T.retractor && this.grab && this.engaged) {
      this.flapT = clamp(this.grab.f + Math.hypot(u - this.grab.u, v - this.grab.v) / 2, 0, 1);
    }
    if (s.k === "out" && right && this.engaged) {
      if (!this.moving && this.fresh) {
        const o = P.organs.find((o2) => o2.id === s.id), top = this.topAt(u, v, s.id);
        if (top < this.floor - 0.01) this.moving = { u, v };
        else if (this.dwell > 0.3) {
          this.fresh = false;
          this.say("info", "Grip the highlighted structure, then pull");
        }
        this.dwell += DT;
      }
      if (this.moving) {
        this.held = Math.hypot(u - this.moving.u, v - this.moving.v);
        this.off = [u - this.moving.u, v - this.moving.v];
        if (this.held > 1.7) {
          this.hidden.add(s.id);
          this.moving = null;
          this.held = 0;
          this.off = null;
          this.needRelease = true;
          this.hit(s, 0);
          if (s.say) this.say("good", s.say);
          this.ooze(1);
        }
      }
    }
    if (this.tool === T.drill && s.k === "drill" && this.lock && on) {
      const k = s.mm / 6.5;
      if (!this.through) {
        this.z += Math.max(0, this.fn - 2) * 0.12 / boneHard(this.z) / Math.max(0.6, k * 0.8) * DT;
        if (this.z >= 6.5) {
          this.through = true;
          const i = s.pts.findIndex((p) => p[0] === this.lock[0] && p[1] === this.lock[1]);
          if (i >= 0 && !this.ptDone[i]) {
            this.hit(s, i);
            this.say("good", this.assist.clutch ? "Through: clutch released the bit" : "Through: ease off now");
          }
        }
      } else if (!this.assist.clutch) {
        this.z += this.fn * 0.35 * DT;
        if (this.z > 9 && !this.said["pl" + this.phase]) {
          this.said["pl" + this.phase] = 1;
          m.breach++;
          this.injure("The bit plunged past the bone", 9);
        }
      }
      if (this.frame % 4 === 0) t.stamp(t.bone, ...this.lock, 0.2, (x, q) => q < 0.85 ? Math.max(x, Math.min(this.z, 7.9)) : x);
    }
    if (this.tool === T.saw && on && s.k === "saw") {
      t.stamp(t.bone, u, v, 0.1, (x, q) => q < 0.85 ? 7 : x);
      const d = segD(u, v, s.pts[0], s.pts[1])[0];
      m.dev2 += d * d * 100;
      m.devN++;
    }
  }
  // One target finished
  hit(s, i) {
    this.ptDone[i] = true;
    const [u, v] = s.pts[i] || this.pos, z = s.k === "mark" || s.k === "port" || s.k === "close" ? 0 : this.topAt(u, v);
    if (["clip", "sew", "screw", "port", "mark"].includes(s.k)) this.bits.push({ k: s.k, u, v, z });
    if (s.k === "close") this.bits.push({ k: "skin", u, v, z: 0 });
    if (s.k === "unclip") this.bits = this.bits.filter((b2) => !(b2.k === "clip" && Math.hypot(b2.u - u, b2.v - v) < 0.1));
    if (/heart/.test(s.text) && s.k === "clip") this.stopped = true;
    if (/heart|clamp/i.test(s.text) && s.k === "unclip") this.stopped = false;
    this.ver++;
  }
  ooze(n) {
    for (let i = 0; i < n; i++) {
      const a2 = this.rng.next() * 6.28, r = 0.3 + 0.4 * this.rng.next();
      let u = this.pos[0] * 0.4 + r * Math.cos(a2), v = this.pos[1] * 0.4 + r * Math.sin(a2);
      if (!this.inWound(u * 1.3, v * 1.3)) {
        u *= 0.4;
        v *= 0.4;
      }
      this.tissue.addBleeder(u, v, 2.5 + 2 * this.rng.next(), true, "deep");
    }
  }
  flapDyn(dt) {
    const e = this.flapT - this.flap;
    this.tension = this.grab && this.step_?.k === "open" ? 3.6 * Math.abs(e) + 0.4 : 0;
    this.flapV += (34 * e - 11 * this.flapV) * dt;
    this.flap = clamp(this.flap + this.flapV * dt, 0, 1.02);
    if (this.tension > 3.3 && !this.said.tear) {
      this.said.tear = 1;
      this.m.tears += 0.4;
      this.m.tear = Math.min(99, this.m.tear + 20);
      this.say("warn", "Retract more slowly: the wound edge is stretching");
    }
  }
  guard() {
    const [u, v] = this.pos, m = this.m;
    let best = null, bd = 99;
    if (this.inside) this.case.organs.forEach((o, i) => {
      if (!o.danger || this.hidden.has(o.id)) return;
      let d;
      if (o.k === "tube") {
        d = 99;
        for (const c2 of this.curves[i]) d = Math.min(d, Math.hypot(c2[0] - u, c2[1] - v));
        d -= o.r * 0.7;
      } else {
        const q = Math.hypot((u - o.p[0]) / o.r[0], (v - o.p[1]) / o.r[1]);
        d = (q - 1) * Math.min(o.r[0], o.r[1]);
      }
      if (d < bd) {
        bd = d;
        best = o;
      }
    });
    this.zone.id = best?.id || "";
    this.zone.name = best?.name || "";
    this.zone.d = Math.max(0, bd);
    this.zone.hot = false;
    if (!best || !this.engaged || this.fn < 0.05) return;
    const heat = this.tool === T.cautery && this.temp > 55, sharp = this.tool === T.scalpel || this.tool === T.saw || this.tool === T.drill && this.z > 0.5 || this.tool === T.clip;
    if (!heat && !sharp) return;
    const lim = best.danger * (heat ? this.cmd.level / 25 : 1);
    if (bd > lim * 0.55) return;
    this.zone.hot = true;
    m.zone += 0.1;
    const n = /^[A-Z][a-z]/.test(best.name) ? best.name[0].toLowerCase() + best.name.slice(1) : best.name;
    if (!(this.hot["z" + best.id] > this.time)) {
      this.hot["z" + best.id] = this.time + 6;
      this.say("warn", `${heat ? "Heat" : "Sharp instrument"} against the ${n}`);
    }
    if (bd <= 0 && (this.speed > 2 || heat)) {
      this.hot["c" + best.id] = (this.hot["c" + best.id] || 0) + 0.1;
      if (this.hot["c" + best.id] > 0.25 && !this.said["b" + best.id]) {
        this.said["b" + best.id] = 1;
        m.breach++;
        this.injure(`${best.name} injured`, best.flow);
      }
    }
  }
  begin() {
    const s = this.step_;
    this.ptDone = s ? s.pts.map(() => false) : [];
    this.dwell = this.held = 0;
    this.les0 = 0;
    this.sealed = 0;
    if (!s) return;
    if (s.k === "drain") {
      const t = this.tissue, [c2, d] = s.pts[0], R = s.r;
      for (let k = 0; k < t.lesion.length; k++) {
        const u = (k % 384 + 0.5) * 14 / 384 - 7, v = ((k / 384 | 0) + 0.5) * 14 / 384 - 7, q = Math.hypot((u - c2) / R[0], (v - d) / R[1]);
        t.lesion[k] = q < 1 ? Math.min(1, (1 - q) * 3.5) : 0;
      }
      this.les0 = t.lesion.reduce((a2, x) => a2 + x, 0);
      t.dirty = true;
    }
    if (s.k === "cut") {
      this.tissue.dcut.fill(0);
      this.tissue.dirty = true;
    }
  }
  advance() {
    const s = this.step_;
    for (const i of s.show || []) this.hidden.delete(i);
    for (const i of [...s.with || [], ...s.drop || []]) this.hidden.add(i);
    if (s.k === "put") this.hidden.delete(s.id);
    this.ver++;
    this.stepText = s.text;
    this.go(this.phase + 1);
    if (this.phase >= this.last) {
      this.phase = this.last - 1;
      this.finish();
    } else this.begin();
  }
  procedure() {
    const t = this.tissue, s = this.step_, act = t.bleeders.filter((b2) => b2.on).length;
    if (!s) return;
    if (this.phase === 0 && !this.ptDone.length) this.begin();
    const frac = this.ptDone.length ? this.ptDone.filter(Boolean).length / this.ptDone.length : 0;
    let p = frac;
    if (s.k === "incise") {
      let n = 0;
      this.line.forEach((c2, i) => {
        const d = t.maxNear(t.cut, c2[0], c2[1], 0.3);
        if (d > 3.4) n++;
        if (d > 2.4) {
          for (const f2 of this.sites) if (Math.round(f2 * 119) === i && !this.opened.has(i)) {
            this.opened.add(i);
            const side = this.rng.next() < 0.5 ? -1 : 1, q = this.case.at(-this.case.L + 2 * this.case.L * f2, side * 0.16);
            t.addBleeder(q[0], q[1], (2.5 + 4 * this.rng.next()) * this.case.flow, false, "deep");
          }
        }
      });
      p = n / 120 / 0.945;
    }
    if (s.k === "cut" || s.k === "saw") {
      let n = 0;
      for (let i = 0; i < 24; i++) {
        const u = lerp(s.pts[0][0], s.pts[1][0], i / 23), v = lerp(s.pts[0][1], s.pts[1][1], i / 23);
        if (t.maxNear(s.k === "cut" ? t.dcut : t.bone, u, v, 0.2) > (s.k === "cut" ? 0.5 : 6)) n++;
      }
      p = n / 24 / 0.95;
    }
    if (s.k === "open") p = this.flap / 0.93;
    if (s.k === "seal") p = act ? 0.3 : 1;
    if (s.k === "drain") {
      let q = 0;
      for (let i = 0; i < t.lesion.length; i++) q += t.lesion[i];
      p = this.les0 ? (1 - q / this.les0) / 0.93 : 0;
      if (p >= 1) {
        t.lesion.fill(0);
        t.dirty = true;
      }
    }
    if (s.k === "open" && this.flap > 0.9 && !this.engaged) this.flapT = 1;
    if (s.k === "inflate" && frac === 1) this.flapT = 1;
    if (s.k === "close") {
      this.flapT = 1 - frac;
      if (this.lap) this.flapT = 1 - frac;
    }
    this.prog.step = clamp(p, 0, 1);
    if (p < 1 || act && s.k !== "incise") return;
    if ((s.k === "open" || s.k === "inflate") && this.flap < 0.93) return;
    if (s.k === "close" && this.flap > 0.06) return;
    this.advance();
  }
  get next() {
    const s = this.step_;
    if (!s) return [0, "Operation complete"];
    const b2 = this.worst();
    if (b2 && s.k !== "incise") return [b2.flow > 20 ? T.pack : T.cautery, b2.flow > 20 ? "Major bleeding: hold a pack on it" : s.k === "seal" ? s.text : "Stop the bleeding before you go on"];
    return [T[s.tool], s.text];
  }
  target_uv() {
    const s = this.step_, t = this.tissue;
    if (!s) return null;
    const b2 = this.worst();
    if (b2 && s.k !== "incise") return [b2.u, b2.v];
    if (s.k === "incise") {
      let k = -1, bd = 99;
      this.line.forEach((c2, i2) => {
        const d = Math.hypot(c2[0] - this.pos[0], c2[1] - this.pos[1]);
        if (d < bd && t.maxNear(t.cut, c2[0], c2[1], 0.3) < 3.4) {
          bd = d;
          k = i2;
        }
      });
      return k < 0 ? null : this.line[k];
    }
    if (s.k === "cut" || s.k === "saw") {
      let r = null, bd = 99;
      for (let i2 = 0; i2 < 24; i2++) {
        const p = [lerp(s.pts[0][0], s.pts[1][0], i2 / 23), lerp(s.pts[0][1], s.pts[1][1], i2 / 23)], d = Math.hypot(p[0] - this.pos[0], p[1] - this.pos[1]);
        if (d < bd && t.maxNear(s.k === "cut" ? t.dcut : t.bone, ...p, 0.2) < (s.k === "cut" ? 0.5 : 6)) {
          bd = d;
          r = p;
        }
      }
      return r;
    }
    if (s.k === "open") return this.case.at(0, 0.35 + 1.8 * this.flap);
    if (s.k === "out") return this.moving ? null : this.grip(s.id);
    if (s.k === "drain") return this.peak();
    const i = this.ptDone.findIndex((x) => !x);
    return i < 0 ? null : s.pts[i];
  }
  grip(id2) {
    const i = this.case.organs.findIndex((o2) => o2.id === id2), o = this.case.organs[i];
    if (o.k !== "tube") return [o.p[0], o.p[1]];
    const c2 = this.curves[i];
    return c2[c2.length >> 1];
  }
  autopilot() {
    if (this.needRelease) {
      this.cmd.engage = false;
      this.ap.w = 0;
      return;
    }
    const a2 = this.ap, c2 = this.cmd, s = this.step_, goto = (u, v, k) => {
      const du = u - c2.u, dv = v - c2.v, l = Math.hypot(du, dv), q = Math.min(1, k * DT / (l || 1));
      c2.u += du * q;
      c2.v += dv * q;
      return l < 0.02 && Math.hypot(this.pos[0] - u, this.pos[1] - v) < 0.1;
    }, far = (p2, r = 0.1) => Math.hypot(c2.u - p2[0], c2.v - p2[1]) > r;
    if (!s) return;
    a2.w = (a2.w || 0) + 1;
    const b2 = this.worst();
    if (b2 && s.k !== "incise") {
      const tool = b2.flow > 20 ? T.pack : T.cautery;
      if (this.tool !== tool) this.pick(tool);
      if (goto(b2.u, b2.v, 9)) c2.engage = true;
      else if (far([b2.u, b2.v])) c2.engage = false;
      a2.st = 0;
      a2.had = 1;
      return;
    }
    if (a2.had) {
      a2.had = 0;
      c2.engage = false;
      a2.w = 0;
    }
    if (this.tool !== T[s.tool]) {
      this.pick(T[s.tool]);
      a2.st = 0;
      a2.w = 0;
    }
    if (s.k === "incise" || s.k === "cut" || s.k === "saw") {
      const L = s.k === "incise" ? this.line : s.pts, n = L.length, at = (q) => {
        const k = Math.min(n - 1.0001, q * (n - 1)), i = k | 0;
        return [lerp(L[i][0], L[i + 1][0], k - i), lerp(L[i][1], L[i + 1][1], k - i)];
      };
      if (!a2.st) {
        c2.engage = false;
        a2.q = 0;
        if (goto(...at(0), 8) && this.speed < 3) {
          a2.st = 1;
          a2.w = 0;
          c2.engage = true;
        }
      } else if (a2.w > 50) {
        const p2 = at(a2.q);
        goto(...p2, 2.4);
        if (!far(p2, 0.04)) {
          if (a2.q < 1) a2.q = Math.min(1, a2.q + (s.k === "incise" ? 8e-3 : 0.06));
          else if ((a2.e = (a2.e || 0) + 1) > 70) {
            a2.e = 0;
            a2.st = 0;
          }
        }
      }
      return;
    }
    if (s.k === "open") {
      if (!a2.st) {
        if (goto(...this.case.at(0, 0.35), 8)) {
          c2.engage = true;
          a2.st = 1;
          a2.w = 0;
        }
      } else if (a2.w > 40 && (goto(...this.case.at(0, 2.7), 1.3) || this.flap > 0.96)) c2.engage = false;
      return;
    }
    if (s.k === "out") {
      const g = this.grip(s.id);
      if (!a2.st) {
        c2.engage = false;
        if (goto(...g, 8)) {
          c2.engage = true;
          a2.st = 1;
          a2.w = 0;
          a2.g = [c2.u, c2.v];
        }
      } else if (a2.w > 60) goto(a2.g[0] + 1.3 * (a2.g[0] > 0 ? -1 : 1), a2.g[1] - 1.7, 3);
      if (a2.w > 1200) {
        a2.st = 0;
        a2.w = 0;
      }
      return;
    }
    if (s.k === "drain") {
      c2.engage = true;
      if (!(a2.k > 0)) {
        a2.p = this.peak() || s.pts[0];
        a2.k = 40;
      }
      a2.k--;
      goto(...a2.p, 6);
      return;
    }
    const p = this.target_uv();
    if (!p) {
      c2.engage = false;
      return;
    }
    if (s.k === "drill" && c2.engage) {
      if (this.through) {
        c2.engage = false;
        a2.w = 0;
      }
      return;
    }
    if (far(p, 0.05)) c2.engage = false;
    if (goto(...p, 8) && a2.w > 25) c2.engage = true;
  }
};
var makeSim = (cfg, opt) => isLibrary(cfg.caseId) ? new OpSim(cfg, opt) : new Sim(cfg, opt);

// build/surgery-3d/scene.js
import THREE3 from "./surgery-three.js";

// build/surgery-3d/field.js
import THREE from "./surgery-three.js";
var uvS = `/${SPAN.toFixed(1)}+.5`;
var PART = `vec2 ax=vec2(cos(uCut.z),sin(uCut.z)),pp=vec2(-ax.y,ax.x);float sA=dot(puv,ax),tA=dot(puv,pp);float w=uCut.y*sqrt(max(0.,1.-sA*sA/(uCut.x*uCut.x)));`;
var FIELD_VERT = {
  fskin: PART + `transformed.xy+=pp*(tA<0.?-1.:1.)*w*uGape*exp(-abs(tA)/2.8);transformed-=normal*(texture2D(uField,puv${uvS}).r*.8+uTip.z*exp(-dot(puv-uTip.xy,puv-uTip.xy)*1.6));`,
  fwall: PART + `transformed.xy+=pp*(tA<0.?-1.:1.)*w*uGape*(1.-.05*layer);`,
  organ: `transformed-=normal*texture2D(uField2,puv${uvS}).g*.07;`
};
var FIELD_KINDS = (SKIN2) => ({
  fskin: `vec4 F=field();vec2 ax=vec2(cos(uCut.z),sin(uCut.z));float sA=dot(vP,ax),tA=dot(vP,vec2(-ax.y,ax.x));if(uGape>.01&&abs(tA)<.1&&abs(sA)<uCut.x)discard;float gw=uCut.y*sqrt(max(0.,1.-sA*sA/(uCut.x*uCut.x)))*uGape*exp(-abs(tA)/2.8);if(pow(abs(sA)/(min(6.1,uCut.x+1.5)+.4),2.86)+pow((abs(tA)+gw)/(min(5.6,uCut.y+2.)+.4),2.86)>1.)discard;
    vec3 q=vRest;float mott=fbm(q*1.1),fine=vn(q*26.);vec3 skin=uTone*(.80+.42*mott)*(.94+.12*fine);skin=mix(skin,skin*vec3(1.16,.84,.80),ss(.45,.75,fbm(q*.7+9.))*.5);
    vec4 mk=texture2D(uMarks,vP${uvS});skin=mix(skin,mk.rgb,mk.a*.86);float mm=F.r*8.;vec3 col=mix(skin,layerCol(mm,q),ss(.12,.45,mm));col*=1.-.5*ss(.05,.5,mm)*ss(1.6,.6,mm);rg=mix(rg,.28,ss(.2,1.,mm));col=mix(col,vec3(.05,.035,.03),F.b*.9);col=bloody(col,F.g+(vn(q*9.)-.5)*.16*step(.05,F.g),rg);`,
  fwall: `if(uGape<.01)discard;vec3 col=layerCol(vL,vRest);rg=.25;vec4 F=field();col=bloody(col,F.g*.6,rg);`,
  bed: `vec4 F=field();vec4 G=texture2D(uField2,vP${uvS});vec3 q=vRest;float n=fbm(q*1.6),m=vn(q*5.);vec3 col=mix(vec3(.50,.17,.16),vec3(.74,.40,.36),n*1.4);col=mix(col,vec3(.84,.62,.32),ss(.45,.85,fbm(q*1.1+7.)*1.25)*.6*(.7+.3*m));col=mix(col,vec3(.45,.08,.09),ss(.016,.0,abs(fbm(q*1.2)-.46))*.45);col*=col;rg=.24;
    col=mix(col,uPool*(.8+.4*m),ss(.08,.4,G.r)*.94);rg=mix(rg,.08,ss(.08,.4,G.r));col=mix(col,vec3(.02,.012,.01),F.b*.8);col=bloody(col,F.g,rg);`,
  organ: `vec4 F=field();vec4 G=texture2D(uField2,vP${uvS});vec3 q=vRest;float n=fbm(q*2.1),m=vn(q*7.);vec3 col=mix(uC*.72,uC*1.16,n+.25*m);col=mix(col,uC2,ss(.026,.0,abs(fbm(q*1.7+3.)-.46))*uK.x*.8);col=mix(col,uC2,ss(.55,.8,vn(q*3.1))*uK.y);rg=uK.z;
    col=mix(col,vec3(.42,.03,.05),ss(.25,.7,G.g)*.92);col=mix(col,uPool*(.8+.4*m),ss(.08,.4,G.r)*.94);col*=1.-.88*ss(.25,.7,F.a);col=mix(col,vec3(.03,.016,.012),F.b*.85);col=bloody(col,F.g*uK.w,rg);`
});
FIELD_KINDS.head = "uniform vec3 uC,uC2;uniform vec4 uK;";
var C = { bowel: ["#d58a7c", "#a8323a", 0.55, 0.12, 0.24, 0.8], inflamed: ["#c2433c", "#7d1420", 0.8, 0.4, 0.2, 0.8], dead: ["#4b2a3a", "#241018", 0.4, 0.5, 0.3, 0.8], liver: ["#7d3328", "#59201b", 0.15, 0.3, 0.24, 0.8], gall: ["#6f8a4a", "#40602c", 0.5, 0.2, 0.18, 0.7], bile: ["#a9a05a", "#6d7a35", 0.3, 0.1, 0.22, 0.7], artery: ["#c9352f", "#f0a08c", 0, 0.15, 0.28, 0.5], vein: ["#4a5f9a", "#2c3870", 0, 0.15, 0.26, 0.5], nerve: ["#efdf94", "#cdb566", 0, 0.3, 0.4, 0.5], fat: ["#e6b64c", "#f3d684", 0.15, 0.5, 0.34, 0.8], muscle: ["#9c3a35", "#c56a5e", 0, 0.35, 0.36, 0.8], tumor: ["#c9a08e", "#8b2c36", 0.8, 0.4, 0.3, 0.8], calcified: ["#e8e0c8", "#b99c62", 0, 0.6, 0.6, 0.5], gland: ["#a8443c", "#7a2128", 0.7, 0.2, 0.24, 0.8], adenoma: ["#c9813c", "#8c4a20", 0.7, 0.2, 0.24, 0.8], pancreas: ["#dcab78", "#b57646", 0.4, 0.5, 0.35, 0.8], spleen: ["#5b2440", "#3b1229", 0.2, 0.3, 0.2, 0.8], kidney: ["#8f3a30", "#5e1f1f", 0.3, 0.1, 0.18, 0.8], lung: ["#d79c96", "#7f5a63", 0.35, 0.35, 0.4, 0.7], heart: ["#a93a31", "#e2b259", 0.55, 0.6, 0.22, 0.7], uterus: ["#cf7d74", "#9a3b42", 0.6, 0.1, 0.22, 0.8], cyst: ["#c9c4d6", "#8a6d9b", 0.8, 0.1, 0.1, 0.6], cartilage: ["#e9e2d6", "#c7b7a5", 0.1, 0.2, 0.28, 0.6], bone: ["#e9dcbf", "#c98f7c", 0, 0.25, 0.5, 0.7], tendon: ["#f1ead8", "#d8cba9", 0, 0.3, 0.3, 0.6], fascia: ["#e9ddd0", "#cfae9e", 0.2, 0.3, 0.28, 0.7], disc: ["#dcd6c4", "#b7a98a", 0, 0.3, 0.35, 0.7], dura: ["#d9c3bb", "#a7525a", 0.7, 0.1, 0.2, 0.8], aneurysm: ["#b84a3e", "#e9c08a", 0.3, 0.5, 0.26, 0.7], dark: ["#2f0f14", "#160508", 0, 0.3, 0.2, 0.8], bluenode: ["#3f6fb8", "#7ea2d2", 0.2, 0.3, 0.25, 0.6], mole: ["#4a2a20", "#221010", 0, 0.7, 0.5, 0.7], skin: ["#c98d74", "#b0604f", 0.1, 0.1, 0.35, 0.4], graft: ["#e8ecee", "#ccd4da", 0, 0.1, 0.45, 0.35], mesh: ["#dfe8ee", "#9fb2c0", 0, 0.1, 0.6, 0.4], gauze: ["#ece4d6", "#d3c6b4", 0, 0.3, 0.95, 0.9], metal: ["#c3ccd4", "#8f9aa4", 0, 0, 0.22, 0.3] };
var POOL = { blood: 4850438, bile: 7039514, pus: 12167258, clot: 2884872, clear: 12165758 };
function buildField(S, sim2) {
  const P = sim2.case, surf = sim2.surf, F = S.field = { organs: {}, bits: new THREE.Group(), ver: -1 }, head = S.head;
  S.U.uCut.value.set(P.L, P.W, P.ang);
  const D2 = clamp(P.D / 10, 0.35, 2.6);
  const sheet2 = (nu, nv, at, flip2) => {
    const Q = [], N3 = [], R = [], U2 = [], L = [], I = [], p = [0, 0, 0], n = [0, 0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [u, v, d, l = 0, pu = u, pv = v] = at(i / nu, j / nv);
      surf.point(u, v, d, p);
      surf.normal(p, n);
      Q.push(...p);
      N3.push(...n);
      R.push(...p);
      U2.push(pu, pv);
      L.push(l);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a2 = j * (nu + 1) + i, b2 = a2 + 1, c2 = a2 + nu + 1, d = c2 + 1;
      I.push(a2, b2, c2, b2, d, c2);
    }
    return S.geo(Q, N3, R, U2, L, I);
  };
  const phys = { roughness: 0.52, sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE.Color(11884092), specularIntensity: 0.5 };
  F.skin = S.add(sheet2(250, 250, (a2, b2) => [lerp(-7, 7, a2), lerp(-7, 7, b2), 0]), "fskin", phys);
  F.skin.frustumCulled = false;
  F.walls = new THREE.Group();
  head.add(F.walls);
  if (!sim2.lap) for (const k of [-1, 1]) {
    const m = S.add(sheet2(150, 14, (a2, b2) => {
      const s = lerp(-P.L, P.L, a2), q = P.at(s, k * 0.1);
      return [q[0], q[1], b2 * D2, b2 * 4.35];
    }), "fwall", { side: THREE.DoubleSide }, F.walls);
    m.frustumCulled = false;
    const n = m.geometry.attributes.normal, d = P.at(0, -k);
    for (let i = 0; i < n.count; i++) n.setXYZ(i, d[0], d[1], 0.15);
  }
  const fl = sim2.floor;
  F.bed = S.add(sheet2(90, 90, (a2, b2) => {
    const u = lerp(-7.4, 7.4, a2), v = lerp(-7.4, 7.4, b2), r = Math.hypot(u, v) / 7;
    return [u, v, fl + 0.1 * Math.sin(u * 1.7) * Math.cos(v * 1.4) + (sim2.lap ? 1.4 * (1 - r * r) - 0.7 : -Math.max(0, r - 0.72) * 1.2)];
  }), "bed", { clearcoat: 0.22, clearcoatRoughness: 0.4 });
  P.organs.forEach((o, i) => {
    const c2 = C[o.c] || C.fat, u = { uC: { value: new THREE.Color(c2[0]) }, uC2: { value: new THREE.Color(c2[1]) }, uK: { value: new THREE.Vector4(c2[2], c2[3], c2[4], c2[5]) } };
    let g;
    if (o.k === "blob") {
      g = new THREE.SphereGeometry(1, 56, 40);
      const a3 = g.attributes.position;
      for (let k = 0; k < a3.count; k++) {
        const x = a3.getX(k), y = a3.getY(k), z2 = a3.getZ(k), f2 = o.c === "metal" || o.c === "cyst" ? 1 : 1 + 0.045 * Math.sin(x * 4 + i) * Math.cos(y * 3.4 + 2 * i) + 0.03 * Math.sin(y * 7 + z2 * 5 + i) - (o.c === "kidney" ? 0.26 * Math.exp(-((x + 1) ** 2) * 5 - y * y * 5) : 0);
        a3.setXYZ(k, x * f2 * o.r[0], y * f2 * o.r[1], z2 * f2 * o.r[2]);
      }
      g.translate(o.p[0], o.p[1], surf.h(o.p[0], o.p[1]) - o.p[2]);
    } else if (o.k === "sheet") {
      g = new THREE.BoxGeometry(o.r[0] * 2, o.r[1] * 2, Math.max(0.05, o.r[2] * 2), 24, 24, 2);
      if (o.c === "gauze") {
        const a3 = g.attributes.position;
        for (let k = 0; k < a3.count; k++) a3.setZ(k, a3.getZ(k) + 0.06 * Math.sin(a3.getX(k) * 6) * Math.cos(a3.getY(k) * 7));
      }
      g.translate(o.p[0], o.p[1], surf.h(o.p[0], o.p[1]) - o.p[2]);
    } else {
      const pts2 = o.p.map((p) => new THREE.Vector3(p[0], p[1], surf.h(clamp(p[0], -3.5, 3.5), clamp(p[1], -4, 4)) - p[2]));
      if (pts2.length === 2) pts2.splice(1, 0, pts2[0].clone().lerp(pts2[1], 0.5));
      const n = 90, rs = 18;
      g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), n, o.r, rs);
      if (["bowel", "dead", "cartilage", "inflamed"].includes(o.c)) {
        const a3 = g.attributes.position, m2 = g.attributes.normal, w2 = o.c === "cartilage" ? 0.09 : 0.1;
        for (let k = 0; k < a3.count; k++) {
          const t = (k / (rs + 1) | 0) / n, f2 = o.r * w2 * Math.sin(t * (o.c === "cartilage" ? 95 : 44));
          a3.setXYZ(k, a3.getX(k) + m2.getX(k) * f2, a3.getY(k) + m2.getY(k) * f2, a3.getZ(k) + m2.getZ(k) * f2);
        }
      }
    }
    g.computeVertexNormals();
    const a2 = g.attributes.position, uv2 = [], z = new Float32Array(a2.count);
    for (let k = 0; k < a2.count; k++) uv2.push(a2.getX(k), a2.getY(k));
    g.setAttribute("rest", new THREE.Float32BufferAttribute(Array.from(a2.array), 3));
    g.setAttribute("puv", new THREE.Float32BufferAttribute(uv2, 2));
    g.setAttribute("layer", new THREE.Float32BufferAttribute(z, 1));
    g.computeBoundingSphere();
    const ce = g.boundingSphere.center.clone();
    g.translate(-ce.x, -ce.y, -ce.z);
    const m = new THREE.Mesh(g, S.mat("organ", { side: THREE.DoubleSide, clearcoat: o.c === "bone" || o.c === "gauze" || o.c === "mesh" ? 0.1 : 0.65, clearcoatRoughness: 0.22, metalness: o.c === "metal" ? 0.85 : 0, transparent: o.c === "mesh", opacity: o.c === "mesh" ? 0.8 : 1 }, u));
    m.position.copy(ce);
    m.userData = { c: ce, o };
    m.castShadow = m.receiveShadow = true;
    head.add(m);
    F.organs[o.id] = m;
  });
  F.frame = new THREE.Group();
  head.add(F.frame);
  F.blades = [];
  const steel2 = F.steel = new THREE.MeshPhysicalMaterial({ color: 13226198, metalness: 1, roughness: 0.27 });
  if (!sim2.lap && P.L > 1.8) for (const k of [-1, 1]) for (const s of P.L > 3.4 ? [-0.38, 0.38] : [0]) {
    const g = new THREE.Group(), a2 = new THREE.Mesh(new THREE.BoxGeometry(P.L * 0.28, 0.07, D2 + 0.5), steel2), b2 = new THREE.Mesh(new THREE.BoxGeometry(P.L * 0.28, 0.55, 0.07), steel2);
    a2.position.z = -D2 / 2 + 0.22;
    b2.position.set(0, k * 0.27, 0.46);
    a2.castShadow = b2.castShadow = true;
    g.add(a2, b2);
    g.userData = { k, s: s * P.L };
    F.frame.add(g);
    F.blades.push(g);
  }
  head.add(F.bits);
  drape(S, sim2);
  S.U.uPool.value.set(POOL.blood);
}
function drape(S, sim2) {
  const P = sim2.case, A = Math.min(6.1, sim2.lap ? 4.6 : P.L + 1.5), B = Math.min(5.6, sim2.lap ? 3.6 : P.W + 2), n = 200, K = 60, Q = [], I = [], c2 = Math.cos(P.ang), s = Math.sin(P.ang);
  for (let k = 0; k <= K; k++) for (let i = 0; i <= n; i++) {
    const th = i / n * 2 * Math.PI, x = Math.sign(Math.cos(th)) * Math.abs(Math.cos(th)) ** 0.7 * A, y = Math.sign(Math.sin(th)) * Math.abs(Math.sin(th)) ** 0.7 * B, t = k / K, out2 = t * t * 26, r = Math.hypot(x, y), f2 = 1 + out2 / r, u = (x * c2 - y * s) * f2, v = (x * s + y * c2) * f2, q = Math.min(1, 9 / Math.hypot(u, v)), fold = Math.sin(th * 9 + 2 * Math.sin(th * 3)) * 0.5 + Math.sin(th * 21) * 0.2;
    Q.push(u, v, Math.max(-9, sim2.surf.h(u * q, v * q)) + 0.1 + 0.25 * Math.min(1, k / 2) + fold * Math.min(1.1, out2 * 0.13) + 0.1 * Math.sin(out2 * 2 + th * 5) - Math.max(0, out2 - 8) * 0.16);
  }
  for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) {
    const a2 = k * (n + 1) + i;
    I.push(a2, a2 + 1, a2 + n + 1, a2 + 1, a2 + n + 2, a2 + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(Q, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = S.field.drape = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 3106710, roughness: 0.86, sheen: 0.6, sheenColor: new THREE.Color(7319782), sheenRoughness: 0.6, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  S.head.add(m);
}
var thread = new THREE.MeshStandardMaterial({ color: 1847142, roughness: 0.5 });
var clipM = new THREE.MeshPhysicalMaterial({ color: 14081507, metalness: 1, roughness: 0.2 });
var portM = new THREE.MeshPhysicalMaterial({ color: 3842264, roughness: 0.3, clearcoat: 0.7, transparent: true, opacity: 0.85 });
function syncField(S, sim2, fresh) {
  const F = S.field, P = sim2.case, U2 = S.U, inside = sim2.lap && sim2.flap > 0.5;
  U2.uGape.value = sim2.lap ? 0 : clamp(sim2.flap, 0, 1);
  F.skin.visible = F.drape.visible = !inside;
  F.walls.visible = !inside;
  F.bits.visible = true;
  S.scene.background = inside ? S.dark ??= new THREE.Color(1705478) : S.bg;
  const st = P.steps[sim2.phase];
  if (st?.k === "drain") U2.uPool.value.set(POOL[st.c] || POOL.blood);
  const beat = sim2.stopped ? 0 : Math.exp(-(((sim2.patient.phase - 0.4) / 0.13) ** 2));
  for (const id2 in F.organs) {
    const m = F.organs[id2], o = m.userData.o, c2 = m.userData.c;
    m.visible = !sim2.hidden.has(id2);
    if (o.beat) m.scale.setScalar(1 + (o.c === "heart" ? -0.07 : 0.05) * beat);
    const mv = sim2.moving && st?.id === id2 && sim2.off;
    if (mv) m.position.set(c2.x + sim2.off[0], c2.y + sim2.off[1], c2.z + Math.min(2.2, sim2.held * 1.3));
    else m.position.copy(c2);
    if (st?.with?.includes(id2) && sim2.moving && sim2.off) m.position.set(c2.x + sim2.off[0], c2.y + sim2.off[1], c2.z + Math.min(2.2, sim2.held * 1.3));
  }
  F.frame.visible = sim2.flap > 0.1 && !sim2.lap;
  for (const g of F.blades) {
    const { k, s } = g.userData, w2 = P.W * Math.sqrt(Math.max(0, 1 - (s / P.L) ** 2)) * sim2.flap, q = P.at(s, k * (w2 - 0.02));
    g.position.set(q[0], q[1], sim2.surf.h(q[0], q[1]));
    g.rotation.z = P.ang;
  }
  if (fresh || F.ver !== sim2.bits.length + sim2.ver * 1e3 + (inside ? 0.5 : 0)) {
    F.ver = sim2.bits.length + sim2.ver * 1e3 + (inside ? 0.5 : 0);
    F.bits.traverse((o) => o.geometry?.dispose());
    F.bits.clear();
    for (const b2 of sim2.bits) {
      if (b2.k === "mark" || (b2.k === "skin" || b2.k === "port") && inside || sim2.lap && !inside && !["skin", "port"].includes(b2.k) || b2.k === "port" && sim2.bits.some((x) => x.k === "skin" && x.u === b2.u && x.v === b2.v)) continue;
      const g = new THREE.Group();
      let m;
      if (b2.k === "clip") {
        for (const k of [-1, 1]) {
          m = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.1), clipM);
          m.position.x = k * 0.05;
          g.add(m);
        }
        g.rotation.z = Math.atan2(b2.v, b2.u) + 0.4;
        g.position.z = 0.06;
      } else if (b2.k === "screw") {
        m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.1, 6).rotateX(Math.PI / 2), F.steel);
        g.add(m);
        m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 2107438 }));
        m.position.z = 0.05;
        g.add(m);
        g.position.z = 0.06;
      } else if (b2.k === "port") {
        m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2, 24, 1, true).rotateX(Math.PI / 2), portM);
        m.position.z = 0.8;
        g.add(m);
        m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.7, 24).rotateX(Math.PI / 2), portM);
        m.position.z = 1.9;
        g.add(m);
      } else {
        const big = b2.k === "skin";
        m = new THREE.Mesh(new THREE.TorusGeometry(big ? 0.3 : 0.16, big ? 0.028 : 0.022, 8, 20, Math.PI).rotateX(Math.PI / 2), thread);
        g.add(m);
        m = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.06 : 0.045, 10, 8), thread);
        m.position.set(big ? 0.2 : 0.1, 0, big ? 0.24 : 0.13);
        g.add(m);
        g.rotation.z = P.ang + Math.PI / 2;
        g.position.z = big ? -0.12 : 0;
      }
      g.position.x = b2.u;
      g.position.y = b2.v;
      g.position.z += sim2.surf.h(b2.u, b2.v) - b2.z;
      g.traverse((o) => {
        o.castShadow = true;
      });
      F.bits.add(g);
    }
  }
}

// build/surgery-3d/rig.js
import THREE2 from "./surgery-three.js";
var steel = new THREE2.MeshPhysicalMaterial({ color: 13226198, metalness: 1, roughness: 0.27, clearcoat: 0.3 });
var satin = new THREE2.MeshStandardMaterial({ color: 10068907, metalness: 0.95, roughness: 0.48 });
var dark = new THREE2.MeshStandardMaterial({ color: 2568764, metalness: 0.5, roughness: 0.5 });
var shell = new THREE2.MeshPhysicalMaterial({ color: 14673642, metalness: 0.05, roughness: 0.35, clearcoat: 0.6 });
var blue = new THREE2.MeshPhysicalMaterial({ color: 2060213, roughness: 0.4, clearcoat: 0.4 });
var glow = new THREE2.MeshStandardMaterial({ color: 731706, emissive: 5622015, emissiveIntensity: 1.4 });
var mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE2.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
};
var cyl = (r0, r1, h, m, y, s = 24) => mesh(new THREE2.CylinderGeometry(r1, r0, h, s), m, 0, y + h / 2, 0);
var tube2 = (pts2, r, m, n = 40) => mesh(new THREE2.TubeGeometry(new THREE2.CatmullRomCurve3(pts2.map((p) => new THREE2.Vector3(...p))), n, r, 12), m);
var joint = (name, parent, x = 0, y = 0, z = 0) => {
  const g = new THREE2.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.userData.joint = true;
  parent.add(g);
  return g;
};
function instrument(id2) {
  const root = new THREE2.Group(), pivot = joint("pivot", root), wrist = joint("wrist", pivot), tip = joint("tip", wrist), J = { pivot, wrist, tip };
  if (id2 === "probe") {
    wrist.add(cyl(0.02, 0.09, 4, steel, 0), cyl(0.2, 0.2, 7, satin, 4), mesh(new THREE2.SphereGeometry(0.05), glow));
    for (const [x, y] of [[-1, 10.5], [1, 10.5], [0, 12]]) wrist.add(mesh(new THREE2.SphereGeometry(0.28, 20, 14), shell, x, y, 0));
    wrist.add(mesh(new THREE2.BoxGeometry(2, 0.1, 0.1), dark, 0, 10.5, 0), cyl(0.05, 0.05, 1.2, dark, 10.8));
  }
  if (id2 === "scalpel") {
    const s = new THREE2.Shape();
    s.moveTo(-0.02, 0);
    s.bezierCurveTo(0.25, 0.12, 0.42, 0.5, 0.42, 1.1);
    s.lineTo(0.36, 2.5);
    s.lineTo(-0.16, 2.7);
    s.lineTo(-0.16, 1.4);
    s.lineTo(-0.02, 0);
    const b2 = new THREE2.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.02, bevelSegments: 2, curveSegments: 24 });
    b2.translate(0, 0, -0.0125);
    tip.add(mesh(b2, steel));
    const h = new THREE2.Shape();
    h.moveTo(-0.12, 1.7);
    h.lineTo(0.24, 1.7);
    h.lineTo(0.42, 3.1);
    h.lineTo(0.46, 12.4);
    h.quadraticCurveTo(0.13, 13, -0.2, 12.4);
    h.lineTo(-0.22, 3.1);
    h.lineTo(-0.12, 1.7);
    const g = new THREE2.ExtrudeGeometry(h, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 });
    g.translate(0, 0, -0.08);
    wrist.add(mesh(g, satin));
    for (let i = 0; i < 11; i++) wrist.add(mesh(new THREE2.BoxGeometry(0.74, 0.1, 0.36), steel, 0.12, 3.6 + i * 0.24, 0));
    wrist.add(mesh(new THREE2.BoxGeometry(0.09, 0.85, 0.29), dark, 0.1, 2.35, 0));
  }
  if (id2 === "suction") wrist.add(tube2([[0, 0, 0], [0, 2.4, 0], [0.15, 4.2, 0], [0.9, 6, 0], [1.6, 8.5, 0]], 0.13, steel, 60), tube2([[1.6, 8.4, 0], [1.9, 9.6, 0], [2.3, 11.5, 0], [2.6, 14, 0.5]], 0.27, shell), mesh(new THREE2.TorusGeometry(0.14, 0.035, 10, 24).rotateX(Math.PI / 2), steel));
  if (id2 === "cautery") {
    for (const k of [-1, 1]) {
      const j = joint(k < 0 ? "tineL" : "tineR", wrist, 0, 9, 0);
      j.add(tube2([[k * 0.02, -9, 0], [k * 0.1, -7.4, 0], [k * 0.42, -5, 0], [k * 0.3, -1, 0], [0, 0, 0]], 0.085, blue), tube2([[k * 0.02, -9, 0], [k * 0.05, -8.4, 0], [k * 0.09, -7.7, 0]], 0.07, steel, 12));
      J[k < 0 ? "l" : "r"] = j;
    }
    wrist.add(cyl(0.28, 0.22, 2.4, blue, 8.8), cyl(0.1, 0.1, 3, dark, 11));
  }
  if (id2 === "clip") {
    for (const k of [-1, 1]) {
      const j = joint(k < 0 ? "jawL" : "jawR", wrist, 0, 4, 0);
      j.add(tube2([[k * 0.05, -4, 0], [k * 0.22, -3, 0], [k * 0.12, -0.6, 0], [0, 0, 0], [-k * 0.3, 1.5, 0], [-k * 0.9, 5.4, 0]], 0.11, steel, 50), mesh(new THREE2.TorusGeometry(0.62, 0.1, 12, 32), steel, -k * 1.25, 6.1, 0));
      J[k < 0 ? "l" : "r"] = j;
    }
    wrist.add(mesh(new THREE2.CylinderGeometry(0.18, 0.18, 0.32, 20).rotateX(Math.PI / 2), satin, 0, 4, 0));
  }
  if (id2 === "retractor") {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.34;
      tip.add(tube2([[x, 0, 0.12], [x, -0.12, -0.12], [x, 0.25, -0.3], [x, 1.1, -0.2], [x * 0.75, 1.8, 0]], 0.055, steel, 24));
    }
    wrist.add(mesh(new THREE2.BoxGeometry(1.1, 0.5, 0.16), steel, 0, 2, 0), tube2([[0, 2.1, 0], [0, 4, 0], [0, 7, 0]], 0.16, satin), mesh(new THREE2.BoxGeometry(0.75, 5.5, 0.22), satin, 0, 9.4, 0));
  }
  if (id2 === "drill") {
    const s = joint("spindle", wrist);
    s.add(cyl(0.12, 0.54, 0.55, steel, 0), cyl(0.54, 0.54, 0.9, satin, 0.55), cyl(0.2, 0.2, 2, steel, 1.45));
    for (let i = 0; i < 4; i++) {
      const f2 = mesh(new THREE2.BoxGeometry(0.06, 0.7, 0.5), dark, 0, 0.75, 0);
      f2.rotation.y = i * Math.PI / 4;
      s.add(f2);
    }
    J.spin = s;
    wrist.add(cyl(0.5, 0.72, 1, dark, 3.2), cyl(0.72, 0.72, 5, shell, 4.2), cyl(0.74, 0.74, 0.25, glow, 5), cyl(0.6, 0.6, 1.8, dark, 9.2));
  }
  if (id2 === "saw") {
    const s = joint("spindle", wrist);
    s.add(cyl(0.1, 0.1, 1.6, steel, 0));
    J.spin = s;
    wrist.add(mesh(new THREE2.BoxGeometry(0.5, 0.08, 0.22), steel, 0.08, -0.1, 0), mesh(new THREE2.BoxGeometry(0.08, 1.6, 0.2), steel, -0.2, 0.7, 0), cyl(0.3, 0.55, 1, dark, 1.5), cyl(0.55, 0.62, 6, shell, 2.5), cyl(0.64, 0.64, 0.25, glow, 3.2));
  }
  if (id2 === "pack" || id2 === "forceps") {
    for (const k of [-1, 1]) {
      const j = joint(k < 0 ? "tineL" : "tineR", wrist, 0, 9.5, 0);
      j.add(tube2([[k * 0.03, -9.5, 0], [k * 0.1, -8.6, 0], [k * 0.32, -6, 0], [k * 0.3, -2, 0], [0, 0, 0]], 0.1, steel), mesh(new THREE2.BoxGeometry(0.2, 3.4, 0.42), satin, k * 0.33, -4.2, 0));
      J[k < 0 ? "l" : "r"] = j;
    }
    wrist.add(cyl(0.2, 0.2, 2.6, satin, 9.3));
    if (id2 === "pack") {
      const g = new THREE2.BoxGeometry(0.8, 0.22, 0.8, 5, 2, 5);
      tip.add(mesh(g, new THREE2.MeshStandardMaterial({ color: 15130064, roughness: 1 }), 0, 0.02, 0));
    }
  }
  if (id2 === "needle") {
    for (const k of [-1, 1]) {
      const j = joint(k < 0 ? "jawL" : "jawR", wrist, 0, 2.6, 0);
      j.add(tube2([[k * 0.03, -2.6, 0], [k * 0.12, -1.4, 0], [0, 0, 0], [-k * 0.22, 2, 0], [-k * 0.75, 7, 0]], 0.13, steel, 40), mesh(new THREE2.TorusGeometry(0.6, 0.1, 12, 32), steel, -k * 1.1, 7.7, 0));
      J[k < 0 ? "l" : "r"] = j;
    }
    const n = mesh(new THREE2.TorusGeometry(0.34, 0.025, 8, 28, Math.PI * 1.15), steel, 0.3, 0.05, 0);
    tip.add(n);
    J.needle = n;
  }
  root.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true;
  });
  return { root, J };
}
var a = new THREE2.Vector3();
var b = new THREE2.Vector3();
var c = new THREE2.Vector3();
var Yv = new THREE2.Vector3(0, 1, 0);
var span = (o, p, q) => {
  o.position.copy(p);
  o.quaternion.setFromUnitVectors(Yv, c.copy(q).sub(p).normalize());
};
var Arm = class {
  constructor(scene, base, pole, L1 = 13, L2 = 13) {
    Object.assign(this, { base: new THREE2.Vector3(...base), pole: new THREE2.Vector3(...pole).normalize(), L1, L2, elbow: new THREE2.Vector3(), wrist: new THREE2.Vector3(...base).add(new THREE2.Vector3(0, -8, 4)), goal: new THREE2.Vector3() });
    const link = (l, r0, r1) => {
      const g = new THREE2.Group();
      g.add(cyl(r0, r1, l, shell, 0), mesh(new THREE2.SphereGeometry(r0 * 1.12, 28, 20), dark), cyl(r0 * 1.03, r0 * 1.03, 0.22, glow, l * 0.16));
      scene.add(g);
      return g;
    };
    this.up = link(L1, 1.25, 0.95);
    this.fore = link(L2, 0.95, 0.6);
    this.cuff = new THREE2.Group();
    this.cuff.add(mesh(new THREE2.SphereGeometry(0.68, 24, 18), dark), mesh(new THREE2.TorusGeometry(0.95, 0.13, 12, 40), satin), mesh(new THREE2.TorusGeometry(0.78, 0.1, 12, 40).rotateY(Math.PI / 2), satin));
    scene.add(this.cuff);
  }
  solve(target, k = 1) {
    this.wrist.lerp(target, k);
    const d0 = a.copy(this.wrist).sub(this.base).length(), d = clamp(d0, Math.abs(this.L1 - this.L2) + 0.1, this.L1 + this.L2 - 0.05);
    a.normalize();
    const x = (d * d + this.L1 * this.L1 - this.L2 * this.L2) / (2 * d), h = Math.sqrt(Math.max(0, this.L1 * this.L1 - x * x));
    b.copy(this.pole).addScaledVector(a, -this.pole.dot(a)).normalize();
    this.elbow.copy(this.base).addScaledVector(a, x).addScaledVector(b, h);
    span(this.up, this.base, this.elbow);
    span(this.fore, this.elbow, this.wrist);
    this.cuff.position.copy(this.wrist);
    this.cuff.quaternion.copy(this.fore.quaternion);
  }
};
var Instruments = class {
  constructor(head) {
    this.set = TOOLS.map((t) => {
      const i = instrument(t.id);
      i.root.visible = false;
      head.add(i.root);
      return i;
    });
    this.close = 0;
  }
  update(sim2, dt) {
    this.set.forEach((s2, i) => {
      s2.root.visible = i === sim2.tool;
    });
    const s = this.set[sim2.tool], J = s.J;
    s.root.position.set(...sim2.tip);
    s.root.quaternion.set(...sim2.att.q);
    this.close = lerp(this.close, sim2.engaged ? 1 : 0, 1 - Math.exp(-dt * 14));
    if (J.l) {
      const o = (1 - this.close) * (sim2.tool === T.clip || sim2.tool === T.needle ? 0.13 : 0.05);
      J.l.rotation.z = -o;
      J.r.rotation.z = o;
    }
    if (J.spin && sim2.engaged) J.spin.rotation.y += dt * 60;
    if (J.needle) J.needle.rotation.z = sim2.engaged ? J.needle.rotation.z - dt * 5 : 0;
    if (sim2.tool === T.scalpel) J.wrist.rotation.z = -sim2.fn * 0.02;
    return s;
  }
};
var FLAP_JOINTS = 7;
var SHARE = [0, 1.25, 0.95, 0.4, 0.12, 0.06, 0];
var AT = [0, 0.05, 0.16, 0.3, 0.47, 0.65, 0.83];
function flapSkeleton() {
  const bones = [], p = [0, 0, 0];
  let prev = null;
  for (let i = 0; i < FLAP_JOINTS; i++) {
    uvPoint(0, FLAP.v0 + FLAP.h * AT[i], 0.2, p);
    const B = new THREE2.Bone();
    B.name = "flap" + i;
    const w2 = new THREE2.Vector3(...p);
    B.position.copy(prev ? w2.clone().sub(prev.userData.w) : w2);
    B.userData.w = w2;
    if (prev) prev.add(B);
    bones.push(B);
    prev = B;
  }
  return bones;
}
var U = new THREE2.Vector3(...U0);
function poseFlap(bones, open2, vel) {
  for (let i = 0; i < bones.length; i++) {
    const f2 = clamp(open2 * 1.35 - i * 0.05, 0, 1);
    bones[i].quaternion.setFromAxisAngle(U, SHARE[i] * f2 + clamp(-vel * 0.05 * i / 6, -0.12, 0.12));
  }
}

// build/surgery-3d/scene.js
var { RoomEnvironment } = THREE3;
var TONES = ["#6b4330", "#8d5b3f", "#b9835f", "#e0ad8a"];
var NOISE = `
float sq(float x){return x*x;}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);} // defined for falling edges too
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*vn(p)+.25*vn(p*2.03)+.125*vn(p*4.1)+.0625*vn(p*8.2);}
vec3 layerCol(float mm,vec3 p){float n=vn(p*7.);
 vec3 c=mix(vec3(.62,.2,.17),vec3(.74,.36,.31),n);
 c=mix(c,mix(vec3(.80,.50,.13),vec3(.93,.72,.30),ss(.25,.75,n)),ss(1.7,2.1,mm));
 c=mix(c,vec3(.78,.55,.52),ss(3.1,3.4,mm)); c=mix(c,mix(vec3(.50,.10,.09),vec3(.66,.24,.21),n),ss(3.9,4.4,mm));return c*c;}
vec3 bloody(vec3 c,float b,inout float r){float k=ss(.18,.62,b);r=mix(r,.13,k);return mix(c,vec3(.115,.002,.005),k*.94);}
varying vec3 vRest;varying vec2 vP;varying float vL;uniform sampler2D uField;uniform vec3 uTone;uniform float uTime;
uniform sampler2D uField2;uniform float uDopen,uCase,uSwell,uGape;uniform vec3 uCut;uniform vec3 uPool;
float inDura(vec2 p){return pow(abs(p.x)/(${BONE.a}*.7),${BONE.n})+pow(abs(p.y-${BONE.v0})/(${BONE.b}*.7),${BONE.n});}
vec4 field(){return texture2D(uField,vP/${SPAN.toFixed(1)}+.5);}
float inFlap(vec2 p,float g){vec2 q=vec2(abs(p.x)/(${FLAP.a}+g),(p.y+${-FLAP.v0})/(${FLAP.h}+g));return p.y>${FLAP.v0.toFixed(2)}?pow(q.x,${FLAP.n})+pow(max(q.y,0.),${FLAP.n}):9.;}
float inBone(vec2 p){return pow(abs(p.x)/${BONE.a},${BONE.n})+pow(abs(p.y-${BONE.v0})/${BONE.b},${BONE.n});}
`;
var SKIN = `
vec3 q=vRest;float mott=fbm(q*1.1),fine=vn(q*26.);
vec3 skin=uTone*(.80+.42*mott)*(.94+.12*fine);
skin=mix(skin,skin*vec3(1.16,.84,.80),ss(.45,.75,fbm(q*.7+9.))*.55);
float Z=abs(q.z);
float hair=ss(-.1,.8,q.y-(.7+max(0.,q.x)*.62+max(0.,-q.x-2.)*-.5))*ss(6.6,5.2,q.x-.05*q.y);
hair*=1.-ss(1.6,.9,length((q.xy-vec2(-1.2,-.6))*vec2(.8,1.)))*.7;
vec3 g=q*9.;vec3 gi=floor(g),gf=fract(g)-.5;vec3 o=vec3(h1(gi),h1(gi+7.),h1(gi+13.))-.5;float dt_=ss(.34,.12,length(gf-o*.6));
float far=clamp(fwidth(g.x)+fwidth(g.y),0.,1.);
skin=mix(skin,skin*vec3(.46,.47,.52),hair*.75);skin=mix(skin,skin*.32,hair*mix(dt_,.22,ss(.35,.9,far))*.85);
float brow=exp(-sq((q.y-1.2-.10*(Z-3.)+.09*sq(Z-3.))/.32))*ss(1.1,1.9,Z)*ss(5.1,4.2,Z)*step(5.,q.x);
skin=mix(skin,vec3(.045,.03,.022),brow*ss(.28,.62,vn(vec3(q.z*9.+q.y*6.,q.y*3.,q.x)))*.92);
float ly=-1.98-.0*Z+.26*sq((Z-3.15)/1.3);float lash=exp(-sq((q.y-ly)/.06))*ss(1.45,.95,abs(Z-3.15))*step(5.5,q.x);
skin=mix(skin,vec3(.03,.018,.015),lash*.9);
skin=mix(skin,skin*vec3(1.05,.72,.68),ss(.8,.2,abs(q.y+6.6))*ss(2.4,1.7,Z)*step(6.5,q.x)*.7);
`;
var Stage = class {
  constructor(canvas2) {
    const r = this.r = new THREE3.WebGLRenderer({ canvas: canvas2, antialias: true, powerPreference: "high-performance" });
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE3.PCFSoftShadowMap;
    r.toneMapping = THREE3.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.02;
    const s = this.scene = new THREE3.Scene();
    this.bg = s.background = new THREE3.Color(793639);
    s.fog = new THREE3.Fog(793639, 42, 90);
    const pm = new THREE3.PMREMGenerator(r);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    s.environmentIntensity = 0.38;
    this.cam = new THREE3.PerspectiveCamera(31, 1, 1, 200);
    this.view = { yaw: 0.1, pitch: 0.03, dist: 31, x: 0.9, y: -1.1 };
    this.eye = { ...this.view };
    const key = this.key = new THREE3.SpotLight(16774114, 2350, 0, 0.42, 0.55, 1.9);
    key.position.set(-9, 27, 28);
    key.castShadow = true;
    const gl=r.getContext(), info=gl.getExtension("WEBGL_debug_renderer_info");
    this.software=!!info && /software|swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    key.shadow.mapSize.setScalar(this.software?512:2048);
    key.shadow.bias = -4e-4;
    key.shadow.normalBias = 0.04;
    key.shadow.camera.near = 15;
    key.shadow.camera.far = 70;
    s.add(key, key.target);
    const fill = new THREE3.DirectionalLight(10275071, 0.55);
    fill.position.set(20, 4, 18);
    s.add(fill);
    const rim = new THREE3.DirectionalLight(8376575, 1.1);
    rim.position.set(-14, 10, -16);
    s.add(rim);
    this.U = { uField: { value: null }, uTone: { value: new THREE3.Color(TONES[1]) }, uTime: { value: 0 }, uOpen: { value: 0 }, uLift: { value: 0 }, uMarks: { value: null }, uPulse: { value: 0 }, uBMarks: { value: null }, uField2: { value: null }, uDopen: { value: 0 }, uCase: { value: 0 }, uSwell: { value: 0 }, uTip: { value: new THREE3.Vector3(0, 0, 0) }, uGape: { value: 0 }, uCut: { value: new THREE3.Vector3(3, 1.5, 0) }, uPool: { value: new THREE3.Color(5244936) } };
    const dt = () => {
      const t = new THREE3.DataTexture(new Uint8Array(N * N * 4), N, N, THREE3.RGBAFormat);
      t.minFilter = t.magFilter = THREE3.LinearFilter;
      return t;
    };
    this.tex2 = dt();
    this.U.uField2.value = this.tex2;
    this.tex = new THREE3.DataTexture(new Uint8Array(N * N * 4), N, N, THREE3.RGBAFormat);
    this.tex.minFilter = this.tex.magFilter = THREE3.LinearFilter;
    this.U.uField.value = this.tex;
    this.buildMarks();
    this.inst = new Instruments(new THREE3.Group());
    this.right = new Arm(s, [19, 13, 1], [0.4, 0.6, -0.6]);
    this.left = new Arm(s, [-20, -3, -2], [-0.4, 0.9, 0.1]);
    this.v = new THREE3.Vector3();
    this.w = new THREE3.Vector3();
    this.ray = new THREE3.Raycaster();
    this.inv = new THREE3.Matrix4();
    this.upTick = 0;
    this.bones = false;
    this.buildSmoke();
    this.head = null;
    this.loaded = "";
    this.site = new THREE3.Vector3();
  }
  // Swap in the anatomy a simulation needs. The head is kept between craniotomies because it is slow to sculpt.
  load(sim2) {
    const lib = !!sim2.case.lib, want = lib ? sim2.case.id : "head";
    if (this.loaded !== want) {
      if (this.head) {
        this.scene.remove(this.head);
        if (this.skel) {
          this.scene.remove(this.skel);
          this.skel = null;
        }
        if (this.loaded === "head") this.keep = { ...this.part, head: this.head };
        else this.head.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose?.();
        });
      }
      this.lib = lib;
      this.loaded = want;
      this.part = {};
      if (!lib && this.keep) {
        this.head = this.keep.head;
        this.part = this.keep;
        this.scene.add(this.head);
        this.skelFor();
      } else {
        this.head = new THREE3.Group();
        this.scene.add(this.head);
        if (lib) {
          this.head.rotation.set(-0.62, 0, 0);
          buildField(this, sim2);
        } else {
          this.head.rotation.set(-0.42, -0.06, -0.2);
          this.buildPatient();
          this.buildDrape();
          Object.assign(this.part, { flap: this.flap, flapBones: this.flapBones, chip: this.chip });
          this.skelFor();
        }
      }
      for (const i of this.inst.set) this.head.add(i.root);
      if (!this.ring) this.buildProps();
      this.head.add(this.ring, this.clips, this.packs);
      this.head.updateMatrixWorld(true);
      const c2 = lib ? [0, 0] : [0.4, -0.2];
      this.site.set(...sim2.surf.point(c2[0], c2[1], 0, [0, 0, 0])).applyMatrix4(this.head.matrixWorld);
      this.key.target.position.copy(this.site);
      if (this.bones) this.setBones(true);
    }
    this.home = lib ? { yaw: 0.04, pitch: 0.16, dist: sim2.lap ? 23 : clamp(12 + sim2.case.L * 2.5, 15.5, 25), x: 0, y: -0.6 } : { yaw: 0.1, pitch: 0.03, dist: 31, x: 0.9, y: -1.1 };
    Object.assign(this.view, this.home);
    this.U.uCase.value = { subdural: 1, meningioma: 2 }[sim2.case.id] || 0;
    this.sync(sim2, true);
  }
  skelFor() {
    this.skel = new THREE3.SkeletonHelper(this.part.flapBones[0]);
    this.skel.material.depthTest = false;
    this.skel.visible = false;
    this.scene.add(this.skel);
  }
  // Bring countable things (clips, packs, stitches, removed organs) in line with a simulation, forwards or backwards in time.
  sync(sim2, fresh) {
    const key = sim2.marks.map((m) => m ? 1 : 0).join() + "|" + this.loaded + "|" + (sim2.bits || []).filter((b2) => b2.k === "mark").length;
    if (fresh || key !== this.mkKey) {
      this.mkKey = key;
      this.drawMarks(sim2);
    }
    if (fresh || this.clips.children.length > sim2.clips.length) this.clips.clear();
    if (fresh || this.packs.children.length > sim2.packs.length) this.packs.clear();
    while (this.clips.children.length < sim2.clips.length) this.addClip(sim2.clips[this.clips.children.length]);
    while (this.packs.children.length < sim2.packs.length) {
      const q = sim2.packs[this.packs.children.length], p = sim2.surf.point(q.u, q.v, q.d - 0.06, [0, 0, 0]), n = sim2.surf.normal(p, [0, 0, 0]), m = new THREE3.Mesh(new THREE3.BoxGeometry(0.85, 0.85, 0.14, 6, 6, 1), new THREE3.MeshStandardMaterial({ color: 14274498, roughness: 1 })), a2 = m.geometry.attributes.position;
      for (let i = 0; i < a2.count; i++) a2.setZ(i, a2.getZ(i) + 0.05 * Math.sin(a2.getX(i) * 9 + 1) * Math.cos(a2.getY(i) * 8));
      m.geometry.computeVertexNormals();
      m.position.set(...p);
      m.quaternion.setFromUnitVectors(new THREE3.Vector3(0, 0, 1), new THREE3.Vector3(...n));
      m.rotateZ(q.u * 3);
      m.castShadow = m.receiveShadow = true;
      this.packs.add(m);
    }
    if (this.lib) syncField(this, sim2, fresh);
  }
  mat(kind, opt = {}, opt_ = {}) {
    const m = new THREE3.MeshPhysicalMaterial({ roughness: 0.55, side: THREE3.FrontSide, ...opt });
    m.userData.kind = kind;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.U, opt_);
      sh.vertexShader = "attribute vec3 rest;attribute vec2 puv;attribute float layer;varying vec3 vRest;varying vec2 vP;varying float vL;uniform sampler2D uField;uniform sampler2D uField2;uniform float uPulse,uSwell,uDopen,uCase,uGape;uniform vec3 uTip,uCut;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vRest=rest;vP=puv;vL=layer;${FIELD_VERT[kind] ? FIELD_VERT[kind] : kind === "patch" ? `transformed-=normal*(texture2D(uField,puv/${SPAN.toFixed(1)}+.5).r*.8+uTip.z*exp(-dot(puv-uTip.xy,puv-uTip.xy)*1.6));` : kind === "bone" ? `transformed-=normal*texture2D(uField,puv/${SPAN.toFixed(1)}+.5).a*.8;` : kind === "dura" ? `float lz=texture2D(uField2,puv/${SPAN.toFixed(1)}+.5).r;transformed+=normal*(uPulse*.045*exp(-dot(puv,puv)*.12)+uSwell*.42*exp(-dot(puv,puv)*.2)+(uCase>1.5?lz*(.34+.10*sin(puv.x*9.)*sin(puv.y*8.+1.)):lz*.10*uDopen));` : ""}`);
      const color = {
        ...FIELD_KINDS(SKIN),
        head: `if(max(abs(vP.x),abs(vP.y-.1))<5.35&&vRest.z>0.)discard;${SKIN} vec3 col=skin;`,
        ear: `${SKIN} vec3 col=skin*mix(vec3(1.),vec3(1.12,.82,.78),.45)*(1.-.45*vL);`,
        patch: `vec4 F=field();float fl=inFlap(vP,.05);if(uOpen>.004&&fl<1.)discard;${SKIN}
          vec4 mk=texture2D(uMarks,vP/${SPAN.toFixed(1)}+.5);skin=mix(skin,mk.rgb,mk.a*.86);float mm=F.r*8.;vec3 col=mix(skin,layerCol(mm,q),ss(.12,.45,mm));
          col*=1.-.5*ss(.05,.5,mm)*ss(1.6,.6,mm);rg=mix(rg,.28,ss(.2,1.,mm));col=mix(col,vec3(.05,.035,.03),F.b*.9);col=bloody(col,F.g+(vn(q*9.)-.5)*.16*step(.05,F.g),rg);`,
        flap: `vec4 F=field();if(inFlap(vP,.0)>1.02)discard;vec3 col;if(vL<.1){${SKIN} vec4 mk=texture2D(uMarks,vP/${SPAN.toFixed(1)}+.5);skin=mix(skin,mk.rgb,mk.a*.86);float mm=F.r*8.;col=mix(skin,layerCol(mm,q),ss(.12,.45,mm));}
          else{col=layerCol(vL,vRest);rg=.26;if(vL>4.){float n=fbm(vRest*2.2);col=mix(vec3(.50,.13,.12),vec3(.74,.42,.38),ss(.3,.62,n));col=mix(col,vec3(.86,.62,.26),ss(.55,.72,vn(vRest*3.1+4.))*.55);float ves=ss(.035,.0,abs(vn(vRest*1.7+2.)-.5));col=mix(col,vec3(.33,.02,.04),ves*.7);col*=col;}}col=mix(col,vec3(.05,.035,.03),F.b*.9);`,
        wall: `vec4 F=field();if(uOpen<.004)discard;vec3 col=layerCol(vL,vRest);rg=.25;col=bloody(col,F.g*.8,rg);`,
        bone: `vec4 F=field();if(F.a>.805)discard;if(uLift>.004&&inBone(vP)<1.)discard;float n=fbm(vRest*2.);vec3 col=mix(vec3(.80,.70,.55),vec3(.93,.86,.74),n);col=mix(col,vec3(.72,.40,.34),ss(.5,.72,fbm(vRest*1.3+3.))*.4);
          float mm=F.a*8.;vec3 dip=mix(vec3(.55,.16,.12),vec3(.86,.66,.50),ss(.35,.6,vn(vRest*14.)));col=mix(col,dip,ss(1.4,2.,mm)*ss(5.2,4.4,mm));vec4 mk=texture2D(uBMarks,vP/${SPAN.toFixed(1)}+.5);col=mix(col,mk.rgb,mk.a*.8);col*=1.-.35*ss(1.,6.,mm);col*=col*.85;rg=.5;col=bloody(col,F.g*.75,rg);`,
        chip: `vec4 F=field();if(F.a>.805&&inBone(vP)>.80)discard;float n=fbm(vRest*2.);vec3 col=mix(vec3(.80,.70,.55),vec3(.93,.86,.74),n);if(vL>.5&&vL<6.)col=mix(col,mix(vec3(.55,.16,.12),vec3(.86,.66,.5),ss(.35,.6,vn(vRest*14.))),ss(1.4,2.,vL)*ss(5.2,4.4,vL));rg=.5;`,
        bwall: `vec4 F=field();if(uLift<.004||F.a>.86&&inBone(vP)>1.35)discard;vec3 col=mix(vec3(.90,.82,.68),mix(vec3(.55,.16,.12),vec3(.86,.66,.5),ss(.35,.6,vn(vRest*14.))),ss(1.4,2.,vL)*ss(5.2,4.4,vL));rg=.4;`,
        dura: `vec4 F=field();vec4 G=texture2D(uField2,vP/${SPAN.toFixed(1)}+.5);vec3 q=vRest;float gy=abs(fbm(q*1.05+vec3(fbm(q*.8)*2.2))-.47)*7.;float sul=ss(.55,.05,gy);
          vec3 brain=mix(vec3(.86,.60,.54),vec3(.58,.24,.24),sul*.85);
          float a1=vn(q*1.25+vec3(1.7,0.,3.)),a2=vn(q*2.6+vec3(5.));float ves=max(ss(.030,.006,abs(a1-.5)),ss(.028,.004,abs(a2-.5))*.65);vec3 vc=mix(vec3(.55,.05,.06),vec3(.23,.08,.20),step(.5,vn(q*.9)));
          float id=inDura(vP),open=uDopen*ss(1.03,.97,id);vec3 col=mix(brain,vec3(.90,.80,.74),.34+.12*vn(q*5.));if(uCase>.5&&uCase<1.5)col=mix(col,vec3(.36,.30,.42),.55*ss(1.5,.6,id)*max(1.-uDopen,0.));
          col=mix(col,brain,open);col=mix(col,vc,ves*.85);col=mix(col,vec3(.93,.86,.80),uDopen*ss(.09,.02,abs(id-1.06)));rg=.17;
          if(uCase>1.5){float lob=vn(q*6.);vec3 tu=mix(vec3(.62,.28,.26),vec3(.86,.62,.52),lob);tu=mix(tu,vec3(.45,.05,.07),ss(.04,.0,abs(vn(q*3.3)-.5))*.8);col=mix(col,tu,ss(.05,.3,G.r)*mix(.55,1.,uDopen));}
          else if(uCase>.5){vec3 cl=mix(vec3(.17,.02,.04),vec3(.36,.05,.06),vn(q*4.)*vn(q*11.));col=mix(col,cl,ss(.06,.25,G.r)*open);}
          col=mix(col,vec3(.30,.03,.04),ss(.25,.7,G.g)*(1.-uDopen));col*=col;col=mix(col,vec3(.02,.012,.01),F.b*.8);col=bloody(col,F.g,rg);`
      }[kind];
      sh.fragmentShader = NOISE + "uniform float uOpen,uLift;uniform sampler2D uMarks,uBMarks;" + (FIELD_KINDS.head || "") + "\n" + sh.fragmentShader.replace("#include <color_fragment>", `float rg=roughness;${color} diffuseColor.rgb=${["chip", "bwall"].includes(kind) ? "col*col" : "col"};`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=rg;").replace("#include <normal_fragment_maps>", kind === "patch" || kind === "bone" ? `#include <normal_fragment_maps>
          {float cutK=ss(.02,.12,F.${kind === "patch" ? "r" : "a"});if(cutK>0.){vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(fN,normal)<0.)fN=-fN;normal=normalize(mix(normal,fN,cutK*.85));}}` : "#include <normal_fragment_maps>");
    };
    m.customProgramCacheKey = () => "bb-" + kind;
    return m;
  }
  sheet(nu, nv, at, flip2) {
    const P = [], NN = [], R = [], Q = [], L = [], I = [], p = [0, 0, 0], n = [0, 0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [u, v, d, l = 0] = at(i / nu, j / nv);
      uvPoint(u, v, d, p);
      normalAt(p, n);
      const f2 = flip2 ? -1 : 1;
      P.push(...p);
      NN.push(n[0] * f2, n[1] * f2, n[2] * f2);
      R.push(...p);
      Q.push(u, v);
      L.push(l);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a2 = j * (nu + 1) + i, b2 = a2 + 1, c2 = a2 + nu + 1, d = c2 + 1;
      flip2 ? I.push(a2, c2, b2, b2, c2, d) : I.push(a2, b2, c2, b2, d, c2);
    }
    return this.geo(P, NN, R, Q, L, I);
  }
  geo(P, NN, R, Q, L, I) {
    const g = new THREE3.BufferGeometry(), f2 = (n, a2, k) => g.setAttribute(n, new THREE3.Float32BufferAttribute(a2, k));
    f2("position", P, 3);
    if (NN) f2("normal", NN, 3);
    f2("rest", R, 3);
    f2("puv", Q, 2);
    f2("layer", L, 1);
    g.setIndex(I);
    if (!NN) g.computeVertexNormals();
    return g;
  }
  add(g, kind, opt, parent = this.head) {
    const m = new THREE3.Mesh(g, this.mat(kind, opt));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  buildMarks() {
    const mk = () => {
      const c2 = document.createElement("canvas");
      c2.width = c2.height = 1024;
      const t = new THREE3.CanvasTexture(c2);
      t.flipY = false;
      t.colorSpace = THREE3.SRGBColorSpace;
      t.anisotropy = 4;
      return { c: c2, t, x: c2.getContext("2d") };
    };
    this.mk = mk();
    this.bk = mk();
    this.U.uMarks.value = this.mk.t;
    this.U.uBMarks.value = this.bk.t;
  }
  drawMarks(sim2) {
    const marks = sim2.marks;
    const px = (p) => [(p[0] / SPAN + 0.5) * 1024, (p[1] / SPAN + 0.5) * 1024], line = (x2, pts2, w2, col, dash, close) => {
      x2.strokeStyle = col;
      x2.lineWidth = w2;
      x2.setLineDash(dash);
      x2.lineCap = "round";
      x2.beginPath();
      pts2.forEach((p, i) => x2[i ? "lineTo" : "moveTo"](...px(p)));
      if (close) x2.closePath();
      x2.stroke();
    };
    const x = this.mk.x;
    x.clearRect(0, 0, 1024, 1024);
    const ink = "#3a2468";
    if (sim2.case.lib) {
      if (!sim2.lap) {
        const P = sim2.case, tick2 = (a2, b2) => line(x, [P.at(a2, -0.28), P.at(a2, 0.28)], 4, ink, []);
        line(x, sim2.line, 6, ink, [24, 14]);
        for (let i = -2; i <= 2; i++) tick2(P.L * i * 0.5);
        for (const b2 of sim2.bits) if (b2.k === "mark") {
          line(x, [[b2.u - 0.2, b2.v - 0.2], [b2.u + 0.2, b2.v + 0.2]], 5, ink, []);
          line(x, [[b2.u + 0.2, b2.v - 0.2], [b2.u - 0.2, b2.v + 0.2]], 5, ink, []);
        }
      }
      this.mk.t.needsUpdate = true;
      return;
    }
    line(x, INCISION, 6, ink, [26, 17]);
    if (marks[1]) line(x, TEMPORAL_LINE, 3.5, "#4d3a86", [3, 12]);
    for (const m of marks) if (m) {
      const [a2, b2] = px(m);
      x.setLineDash([]);
      x.lineWidth = 5;
      x.strokeStyle = ink;
      x.beginPath();
      x.moveTo(a2 - 13, b2 - 13);
      x.lineTo(a2 + 13, b2 + 13);
      x.moveTo(a2 + 13, b2 - 13);
      x.lineTo(a2 - 13, b2 + 13);
      x.stroke();
    }
    this.mk.t.needsUpdate = true;
    const y = this.bk.x;
    y.clearRect(0, 0, 1024, 1024);
    line(y, KERF, 4, "#3a2468", [14, 12], true);
    for (const b2 of BURRS) {
      const [a2, c2] = px(b2);
      y.setLineDash([]);
      y.beginPath();
      y.arc(a2, c2, 38, 0, 7);
      y.stroke();
    }
    if (sim2.case.lesion) line(y, DURAL, 3, "#26406e", [10, 9]);
    this.bk.t.needsUpdate = true;
  }
  buildPatient() {
    const nu = 260, nv = 190, P = [], NN = [], Q = [], I = [], p = [0, 0, 0], n = [0, 0, 0], uv2 = [0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const th = i / nu * 2 * Math.PI, ph = 0.02 + j / nv * 2.55, dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th), t = surfT(dx, dy, dz);
      p[0] = dx * t;
      p[1] = dy * t;
      p[2] = dz * t;
      normalAt(p, n);
      P.push(...p);
      NN.push(...n);
      pointUV(...p, uv2);
      Q.push(...uv2);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a2 = j * (nu + 1) + i;
      I.push(a2, a2 + 1, a2 + nu + 1, a2 + 1, a2 + nu + 2, a2 + nu + 1);
    }
    const phys = { roughness: 0.52, sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE3.Color(11884092), specularIntensity: 0.5 };
    this.phys = phys;
    this.skull = this.add(this.geo(P, NN, P, Q, new Array(P.length / 3).fill(0), I), "head", phys);
    this.patch = this.add(this.sheet(230, 230, (a2, b2) => [lerp(-5.45, 5.45, a2), lerp(-5.35, 5.55, b2), 0]), "patch", phys);
    this.wall = this.add(this.strip(flapEdge, 0.05, 0, 0.46, 0, 4.6, 200, 12, false), "wall", { side: THREE3.DoubleSide });
    this.bone = this.add(this.sheet(200, 190, (a2, b2) => [lerp(-4, 4, a2), lerp(-3.1, 3.5, b2), BONE_TOP]), "bone", { side: THREE3.DoubleSide, clearcoat: 0.25, clearcoatRoughness: 0.4 });
    this.bwall = this.add(this.strip(boneEdge, 0.04, 0.45, 1.12, 0, 6.5, 200, 8, true), "bwall", { side: THREE3.DoubleSide });
    this.dura = this.add(this.sheet(70, 64, (a2, b2) => [lerp(-3.4, 3.4, a2), lerp(-2.6, 3, b2), DURA]), "dura", { clearcoat: 1, clearcoatRoughness: 0.12 });
    const S = 72, H2 = 44, G = { P: [], N: [], R: [], Q: [], L: [], I: [], si: [], sw: [] };
    const put3 = (s, t, d, l, f2) => {
      const a2 = flapEdge(s), u = a2[0], v = FLAP.v0 + (a2[1] - FLAP.v0) * t;
      uvPoint(u, v, d, p);
      normalAt(p, n);
      G.P.push(...p);
      G.N.push(n[0] * f2, n[1] * f2, n[2] * f2);
      G.R.push(...p);
      G.Q.push(u, v);
      G.L.push(l);
      const h = clamp((v - FLAP.v0) / FLAP.h, 0, 0.999);
      let i = 0;
      while (i < 5 && h > AT[i + 1]) i++;
      const k = clamp((h - AT[i]) / (AT[i + 1] - AT[i]), 0, 1);
      G.si.push(i, i + 1, 0, 0);
      G.sw.push(1 - k, k, 0, 0);
    };
    const quad = (o2, w2, h, f2) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w2; i++) {
        const a2 = o2 + j * (w2 + 1) + i, b2 = a2 + 1, c2 = a2 + w2 + 1, d = c2 + 1;
        f2 ? G.I.push(a2, c2, b2, b2, c2, d) : G.I.push(a2, b2, c2, b2, d, c2);
      }
    };
    let o = 0;
    for (let j = 0; j <= H2; j++) for (let i = 0; i <= S; i++) put3(i / S, j / H2, 4e-3, 0, 1);
    quad(o, S, H2, false);
    o = G.L.length;
    for (let j = 0; j <= H2; j++) for (let i = 0; i <= S; i++) put3(i / S, j / H2, 0.4, 4.4, -1);
    quad(o, S, H2, true);
    o = G.L.length;
    for (let j = 0; j <= 8; j++) for (let i = 0; i <= S; i++) {
      put3(i / S, 1, 0.4 * j / 8, 0.2 + 4 * j / 8, 1);
      const e = INCISION[Math.round(i / S * 159)], q = uvPoint(e[0] * 0.9, (e[1] + 0.5) * 0.9 - 0.5, 0, [0, 0, 0]), k = G.P.length - 3, dx = G.P[k] - q[0], dy = G.P[k + 1] - q[1], dz = G.P[k + 2] - q[2], l = Math.hypot(dx, dy, dz) || 1;
      G.N[k] = dx / l;
      G.N[k + 1] = dy / l;
      G.N[k + 2] = dz / l;
    }
    quad(o, S, 8, true);
    const g = this.geo(G.P, G.N, G.R, G.Q, G.L, G.I);
    g.setAttribute("skinIndex", new THREE3.Uint16BufferAttribute(G.si, 4));
    g.setAttribute("skinWeight", new THREE3.Float32BufferAttribute(G.sw, 4));
    this.flap = new THREE3.SkinnedMesh(g, this.mat("flap", { ...phys, side: THREE3.DoubleSide }));
    this.flap.castShadow = this.flap.receiveShadow = true;
    this.flap.frustumCulled = false;
    this.flapBones = flapSkeleton();
    this.flap.add(this.flapBones[0]);
    this.head.add(this.flap);
    this.flap.updateMatrixWorld(true);
    this.flap.bind(new THREE3.Skeleton(this.flapBones));
    this.flap.visible = false;
    this.chip = new THREE3.Group();
    this.head.add(this.chip);
    this.chip.visible = false;
    const disc = (d, l, f2) => this.sheet(80, 26, (a2, b2) => {
      const e = boneEdge(a2, -0.06), k = Math.max(1e-3, b2);
      return [e[0] * k, BONE.v0 + (e[1] - BONE.v0) * k, d, l];
    }, f2);
    this.add(disc(0.45, 0, false), "chip", { side: THREE3.DoubleSide }, this.chip);
    this.add(disc(1.08, 7, true), "chip", { side: THREE3.DoubleSide }, this.chip);
    this.add(this.strip(boneEdge, -0.06, 0.45, 1.08, 0.6, 5.9, 200, 8, true), "chip", { side: THREE3.DoubleSide }, this.chip);
    this.buildEar(phys);
  }
  strip(edge, grow, d0, d1, l0, l1, n, m) {
    return this.sheet(n, m, (a2, b2) => {
      const e = edge(a2, grow + Math.sin(b2 * Math.PI) * -0.05 * (d1 < 0.6 ? 1 : 0));
      return [e[0], e[1], lerp(d0, d1, b2), lerp(l0, l1, b2)];
    });
  }
  buildEar(phys) {
    const P = [], Q = [], L = [], I = [], S = 96, K = 40, bump = (x, c2, w2) => Math.exp(-(((x - c2) / w2) ** 2));
    for (let k = 0; k <= K; k++) for (let i = 0; i <= S; i++) {
      const th = i / S * 2 * Math.PI, r = k / K, c2 = Math.cos(th), s = Math.sin(th), low = clamp(-s, 0, 1);
      const R2 = (1.75 + 0.28 * s - 0.12 * c2) * (1 - 0.32 * low * low), x = R2 * r * c2 - 0.15 * s * r, y = r * s * (s > 0 ? 3 : 3.25);
      const helix = bump(r, 0.93, 0.075) * 0.62 * (1 - 0.75 * low ** 3), anti = bump(r, 0.62, 0.12) * 0.5 * clamp(0.55 - c2 * 0.8, 0, 1) * (1 - 0.5 * low), concha = -bump(r, 0.22, 0.27) * 0.75, tragus = bump(x, 1, 0.3) * bump(y, -0.5, 0.5) * 0.75, back = r > 0.97 ? -0.35 : 0;
      P.push(x, y, 0.35 + helix + anti + concha + tragus + back - 0.28 * x);
      Q.push(99, 99);
      L.push(clamp(-concha * 1.1 + bump(r, 0.79, 0.07) * 0.55 * (1 - low), 0, 1));
    }
    for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) {
      const a2 = k * (S + 1) + i, b2 = a2 + 1, c2 = a2 + S + 1, d = c2 + 1;
      I.push(a2, c2, b2, b2, c2, d);
    }
    const R = P.map((v, i) => i % 3 === 0 ? v - 40 : v), m = this.add(this.geo(P, null, R, Q, L, I), "ear", { ...phys, side: THREE3.DoubleSide }), q = [-1.3, -2.5, 0];
    let z = 12;
    for (let i = 0; i < 60; i++) z -= headSDF(q[0], q[1], z) * 0.9;
    m.position.set(q[0], q[1], z + 0.12);
    m.rotation.set(0, -0.3, 0.16);
    m.scale.setScalar(0.86);
  }
  buildDrape() {
    const S = 240, K = 70, P = [], I = [], p = [0, 0, 0], n = [0, 0, 0], d = [0, 0, 0], inv = this.head.quaternion.clone().invert(), down = new THREE3.Vector3(0, -1, 0).applyQuaternion(inv), back = new THREE3.Vector3(0, 0, -1).applyQuaternion(inv);
    const c0 = uvPoint(0, 0, 0, [0, 0, 0]);
    for (let k = 0; k <= K; k++) for (let i = 0; i <= S; i++) {
      const th = i / S * 2 * Math.PI, c2 = Math.cos(th), s = Math.sin(th), hem = 7.1 + 3.6 * Math.exp(-((((th + 0.38 + Math.PI) % (2 * Math.PI) - Math.PI) / 0.55) ** 2)) + 1.6 * Math.max(0, -s) ** 2 * (c2 < 0.3 ? 1 : 0) + 0.9 * Math.max(0, s) + 0.16 * Math.sin(th * 7 + 1) + 0.1 * Math.sin(th * 13);
      const t = k / K, a2 = hem + t * t * 30, near = Math.min(a2, 15.5), out2 = Math.max(0, a2 - hem);
      uvDir(near * c2, near * s, d);
      const T0 = surfT(d[0], d[1], d[2], 0), fold = Math.sin(th * 11 + 2 * Math.sin(th * 3)) * 0.5 + Math.sin(th * 23 + 1.3 * Math.sin(th * 5)) * 0.25, lift = 0.1 + 0.32 * Math.min(1, k / 2) + fold * Math.min(1.5, out2 * 0.16) + 0.12 * Math.sin(out2 * 2.1 + th * 6);
      const q = Math.min(1, Math.max(0, (a2 - hem - 1.5) / 9)), w2 = q * q * (3 - 2 * q), rr = a2 - 1, B = 5.5 + out2 * 0.55;
      for (let j = 0; j < 3; j++) {
        const on = d[j] * (T0 + lift), flat = c0[j] + (U0[j] * c2 + V0[j] * s) * rr * 1.15 + back.getComponent(j) * (B + fold * 1.1);
        P.push(lerp(on, flat, w2));
      }
    }
    for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) {
      const a2 = k * (S + 1) + i;
      I.push(a2, a2 + S + 1, a2 + 1, a2 + 1, a2 + S + 1, a2 + S + 2);
    }
    const g = new THREE3.BufferGeometry();
    g.setAttribute("position", new THREE3.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = new THREE3.Mesh(g, new THREE3.MeshPhysicalMaterial({ color: 3106710, roughness: 0.86, sheen: 0.6, sheenColor: new THREE3.Color(7319782), sheenRoughness: 0.6, side: THREE3.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    this.head.add(m);
    this.drape = m;
  }
  buildProps() {
    this.ring = new THREE3.Mesh(new THREE3.TorusGeometry(0.42, 0.035, 10, 48), new THREE3.MeshBasicMaterial({ color: 8380671, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false }));
    this.ring.renderOrder = 9;
    this.clipMat = new THREE3.MeshPhysicalMaterial({ color: 3120096, roughness: 0.35, clearcoat: 0.6 });
    this.clips = new THREE3.Group();
    this.packs = new THREE3.Group();
  }
  buildSmoke() {
    const c2 = document.createElement("canvas");
    c2.width = c2.height = 64;
    const x = c2.getContext("2d"), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, "rgba(235,240,245,.55)");
    gr.addColorStop(1, "rgba(235,240,245,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE3.CanvasTexture(c2);
    this.smoke = Array.from({ length: 34 }, () => {
      const s = new THREE3.Sprite(new THREE3.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }));
      s.userData.l = 0;
      this.scene.add(s);
      return s;
    });
    this.smokeN = 0;
    this.smokeT = 0;
  }
  addClip(c2) {
    const g = new THREE3.Group(), s = new THREE3.Shape();
    s.absarc(0, 0, 0.26, -0.5, Math.PI + 0.5);
    s.absarc(0, 0, 0.16, Math.PI + 0.5, -0.5, true);
    const e = new THREE3.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 16 });
    e.translate(0, 0, -0.21);
    const m = new THREE3.Mesh(e, this.clipMat);
    m.castShadow = true;
    g.add(m);
    const i = clamp(c2.k, 1, 158), a2 = INCISION[i - 1], b2 = INCISION[i + 1], tu = b2[0] - a2[0], tv = b2[1] - a2[1], l = Math.hypot(tu, tv), p = uvPoint(c2.u - tv / l * 0.13, c2.v + tu / l * 0.13, 0.1, [0, 0, 0]), n = new THREE3.Vector3(...normalAt(p, [0, 0, 0])), z = new THREE3.Vector3();
    for (let j = 0; j < 3; j++) z.setComponent(j, (tu * U0[j] + tv * V0[j]) / l);
    z.addScaledVector(n, -z.dot(n)).normalize();
    const X = new THREE3.Vector3().crossVectors(n, z);
    g.matrix.makeBasis(X, n, z);
    g.quaternion.setFromRotationMatrix(g.matrix);
    g.position.set(...p);
    this.clips.add(g);
  }
  size(w2, h, dpr2) {
    this.r.setPixelRatio(this.software ? Math.min(.55,dpr2) : dpr2);
    this.r.setSize(w2, h, false);
    this.cam.aspect = w2 / h;
    this.fit = w2 / h < 1.05 ? 1.12 / Math.sqrt(w2 / h) : 1;
    this.cam.updateProjectionMatrix();
  }
  pickUV(nx, ny, sim2, out2) {
    this.ray.setFromCamera({ x: nx, y: ny }, this.cam);
    this.inv.copy(this.head.matrixWorld).invert();
    return sim2.surf.pick(this.ray.ray.origin.applyMatrix4(this.inv), this.ray.ray.direction.transformDirection(this.inv), sim2.base || 0, out2);
  }
  focus(sim2, u, v, dist = 17) {
    this.w.set(...sim2.surf.point(u, v, sim2.base || 0, [0, 0, 0])).applyMatrix4(this.head.matrixWorld).sub(this.site);
    Object.assign(this.view, { x: this.w.x, y: this.w.y, dist });
  }
  toScreen(p, w2, h) {
    this.v.set(...p).applyMatrix4(this.head.matrixWorld).project(this.cam);
    return [(this.v.x + 1) / 2 * w2, (1 - this.v.y) / 2 * h];
  }
  render(sim2, dt) {
    const e = this.eye, v = this.view, k = 1 - Math.exp(-dt * 9), U2 = this.U;
    for (const i in v) e[i] += (v[i] - e[i]) * k;
    const D2 = e.dist * this.fit;
    this.cam.position.set(this.site.x + e.x + D2 * Math.sin(e.yaw) * Math.cos(e.pitch), this.site.y + e.y + D2 * Math.sin(e.pitch), this.site.z + D2 * Math.cos(e.yaw) * Math.cos(e.pitch));
    this.cam.lookAt(this.site.x + e.x, this.site.y + e.y, this.site.z);
    this.upTick += dt;
    if (sim2.tissue.dirty && this.upTick > 0.03) {
      this.upTick = 0;
      sim2.tissue.pack();
      this.tex.image.data = sim2.tissue.tex;
      this.tex.needsUpdate = true;
      this.tex2.image.data = sim2.tissue.tex2;
      this.tex2.needsUpdate = true;
    }
    const P = sim2.patient, ph = P.phase;
    U2.uTime.value += dt;
    U2.uOpen.value = sim2.flap;
    U2.uLift.value = sim2.lift;
    U2.uPulse.value = Math.exp(-(((ph - 0.42) / 0.12) ** 2)) + 0.5 * Math.sin(P.time * 1.5);
    U2.uDopen.value = sim2.duraOpen || 0;
    U2.uSwell.value = sim2.swell || 0;
    const dent = sim2.fn > 0.02 && sim2.tool !== T.drill ? Math.min(0.3, sim2.fn * 0.13) : 0;
    U2.uTip.value.set(sim2.pos[0], sim2.pos[1], lerp(U2.uTip.value.z, sim2.base < 0.1 ? dent : 0, 0.3));
    this.sync(sim2);
    if (!this.lib) {
      this.flap.visible = sim2.flap > 4e-3;
      if (this.flap.visible) poseFlap(this.flapBones, sim2.flap, sim2.flapV);
      const ch = this.chip;
      ch.visible = sim2.lift > 4e-3 && sim2.lift < 1;
      if (ch.visible) {
        const l = sim2.lift;
        ch.position.set(...N0).multiplyScalar(l * 5).addScaledVector(this.w.set(...V0), l * l * 9).addScaledVector(this.w.set(...U0), -l * l * 9);
        ch.rotation.x = -l * 0.5;
      }
    }
    const I = this.inst.update(sim2, dt), J = I.root;
    J.updateMatrixWorld(true);
    this.right.solve(this.v.set(0, sim2.tool === T.drill ? 11.4 : sim2.tool === T.saw ? 8.8 : 12.6, 0).applyMatrix4(J.matrixWorld), 1 - Math.exp(-dt * 30));
    if (!this.lib && sim2.phase >= 4 && sim2.flap > 0.9) {
      this.flapBones[6].getWorldPosition(this.v);
      this.v.add(this.w.set(-1.2, -1.2, 1));
    } else this.v.set(-13, -9, 1);
    if (this.lib) {
      if (sim2.flap > 0.9 && !sim2.lap) this.v.set(-6.6, -3.4, 1.2).applyMatrix4(this.head.matrixWorld);
      else this.v.set(-15, -8, 2);
    }
    this.left.solve(this.v, 1 - Math.exp(-dt * 3));
    const g = sim2.mode === 3 ? null : sim2.target_uv();
    this.ring.visible = !!g && this.hints !== false;
    if (g) {
      const p = sim2.surf.point(g[0], g[1], (sim2.topAt && sim2.inside ? sim2.topAt(g[0], g[1]) : sim2.base || 0) - 0.06, [0, 0, 0]), n = sim2.surf.normal(p, [0, 0, 0]);
      this.ring.position.set(...p);
      this.ring.quaternion.setFromUnitVectors(this.w.set(0, 0, 1), this.v.set(...n));
      this.ring.scale.setScalar(1 + 0.12 * Math.sin(U2.uTime.value * 5));
    }
    this.smokeT -= dt;
    if (sim2.tool === T.cautery && sim2.engaged && sim2.temp > 58 && this.smokeT < 0) {
      this.smokeT = 0.07;
      const s = this.smoke[this.smokeN++ % this.smoke.length];
      s.userData.l = 1;
      s.position.set(...sim2.tip).applyMatrix4(this.head.matrixWorld);
      s.userData.s = Math.random() * 6;
    }
    for (const s of this.smoke) {
      const l = s.userData.l;
      if (l > 0) {
        s.userData.l -= dt * 0.55;
        s.position.y += dt * 3.4;
        s.position.x += dt * Math.sin(s.userData.s + l * 7) * 0.7;
        s.scale.setScalar(0.5 + (1 - l) * 2.6);
        s.material.opacity = Math.max(0, l) * 0.38;
      } else s.material.opacity = 0;
    }
    if (this.skel) this.skel.visible = this.bones && !this.lib && this.flap.visible;
    this.r.render(this.scene, this.cam);
  }
  setBones(on) {
    this.bones = on;
    this.head.traverse((o) => {
      if (o.userData.joint && !o.userData.ax) {
        o.userData.ax = new THREE3.AxesHelper(1.6);
        o.userData.ax.material.depthTest = false;
        o.userData.ax.renderOrder = 10;
        o.add(o.userData.ax);
      }
      if (o.userData.ax) o.userData.ax.visible = on;
    });
    for (const m of [this.right.up, this.right.fore, this.left.up, this.left.fore, this.right.cuff, this.left.cuff]) {
      if (!m.userData.ax) {
        m.userData.ax = new THREE3.AxesHelper(3);
        m.userData.ax.material.depthTest = false;
        m.userData.ax.renderOrder = 10;
        m.add(m.userData.ax);
      }
      m.userData.ax.visible = on;
    }
  }
};

// build/surgery-3d/replay.js
var SKIP = /* @__PURE__ */ new Set(["rec", "inputs", "src", "on", "log", "tex", "tex2", "case", "cfg", "q", "surf", "phases", "curves", "line", "tools"]);
function copy(o) {
  if (o === null || typeof o !== "object") return o;
  if (ArrayBuffer.isView(o)) return o.slice();
  if (Array.isArray(o)) return o.map(copy);
  if (o instanceof Set) return new Set(o);
  const r = {};
  for (const k of Object.keys(o)) if (!SKIP.has(k)) r[k] = copy(o[k]);
  return r;
}
function put2(t, s) {
  for (const k of Object.keys(t)) if (!SKIP.has(k) && !(k in s)) delete t[k];
  for (const k of Object.keys(s)) {
    const a2 = t[k], b2 = s[k];
    if (ArrayBuffer.isView(b2)) {
      if (a2 && a2.length === b2.length) a2.set(b2);
      else t[k] = b2.slice();
    } else if (b2 && typeof b2 === "object" && !Array.isArray(b2) && !(b2 instanceof Set) && a2 && typeof a2 === "object") put2(a2, b2);
    else t[k] = copy(b2);
  }
}
var Replay = class {
  constructor(live2) {
    this.live = live2;
    this.total = Math.min(live2.frame, live2.rec.cap);
    this.sim = makeSim(live2.cfg, { cap: live2.rec.cap });
    this.sim.src = live2.inputs;
    this.keys = [];
    this.ok = null;
  }
  async build(tick2) {
    const s = this.sim, every = Math.max(240, Math.ceil(this.total / 16));
    let last2 = performance.now();
    for (let f2 = 0; f2 < this.total; f2++) {
      if (f2 % every === 0) this.keys.push({ f: f2, s: copy(s) });
      s.step();
      if (f2 % 240 === 0 && performance.now() - last2 > 30) {
        tick2?.(f2 / this.total);
        await new Promise((r) => setTimeout(r));
        last2 = performance.now();
      }
    }
    this.ok = s.hash() === this.live.hash();
    return this;
  }
  seek(f2) {
    f2 = Math.max(0, Math.min(this.total - 1, Math.round(f2)));
    const s = this.sim;
    let k = this.keys[0];
    for (const q of this.keys) if (q.f <= f2) k = q;
    if (s.frame > f2 || s.frame < k.f || s.mode === 3) {
      put2(s, k.s);
      s.rec.n = s.frame;
      s.tissue.dirty = true;
    }
    for (let i = s.frame; i < f2; i++) s.step();
    return s;
  }
};

// build/surgery-3d/worker.js
function body() {
  const T2 = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c2 = n;
    for (let k = 0; k < 8; k++) c2 = c2 & 1 ? 3988292384 ^ c2 >>> 1 : c2 >>> 1;
    T2[n] = c2 >>> 0;
  }
  const enc = new TextEncoder(), crc = (s) => {
    const b2 = enc.encode(s);
    let c2 = 4294967295;
    for (let i = 0; i < b2.length; i++) c2 = T2[(c2 ^ b2[i]) & 255] ^ c2 >>> 8;
    return (~c2 >>> 0).toString(16).padStart(8, "0");
  };
  const view = {}, buf = { ecg: new Float32Array(480), fn: new Float32Array(360), fs: new Float32Array(360) }, at = { ecg: 0, f: 0 };
  function rows(m) {
    const out2 = [], w2 = m.w, b2 = m.b;
    for (let i = 0; i < m.frames; i++) {
      const o = (m.first + i) % m.cap * w2, r = new Array(w2);
      for (let k = 0; k < w2; k++) r[k] = +b2[o + k].toFixed(4);
      out2.push(r);
    }
    return out2;
  }
  function draw(v) {
    const x = v.c.getContext("2d"), r = v.r, w2 = v.w, h = v.h;
    if (!w2) return;
    x.setTransform(r, 0, 0, r, 0, 0);
    x.clearRect(0, 0, w2, h);
    x.strokeStyle = "#20394a";
    x.lineWidth = 1;
    x.beginPath();
    for (let i = 1; i < 8; i++) {
      x.moveTo(w2 * i / 8, 0);
      x.lineTo(w2 * i / 8, h);
    }
    for (let i = 1; i < 4; i++) {
      x.moveTo(0, h * i / 4);
      x.lineTo(w2, h * i / 4);
    }
    x.stroke();
    const line = (b2, head, lo, hi, col) => {
      x.strokeStyle = col;
      x.lineWidth = 1.6;
      x.beginPath();
      for (let i = 0; i < b2.length; i++) {
        const y = h - (b2[(head + i) % b2.length] - lo) / (hi - lo) * h, X = i / (b2.length - 1) * w2;
        i ? x.lineTo(X, y) : x.moveTo(X, y);
      }
      x.stroke();
    };
    if (v.kind === "ecg") line(buf.ecg, at.ecg, -0.45, 1.25, "#58dd8c");
    else {
      line(buf.fn, at.f, -v.top * 0.05, v.top, "#7fd4ff");
      line(buf.fs, at.f, -v.top * 0.05, v.top, "#b9c8d0");
      x.font = "13px sans-serif";
      x.fillStyle = "#7fd4ff";
      x.fillText("Normal", 6, 14);
      x.fillStyle = "#b9c8d0";
      x.fillText("Shear", 56, 14);
      x.fillStyle = "#9db4c1";
      x.fillText(v.top + " N", w2 - 30, 14);
    }
  }
  function handle(m, post) {
    if (m.k === "canvas") {
      view[m.kind] = { c: m.c, kind: m.kind, w: 0, h: 0, r: 1, top: 3 };
    }
    if (m.k === "size") {
      const v = view[m.kind];
      if (v) {
        v.w = m.w;
        v.h = m.h;
        v.r = m.r;
        v.c.width = m.w * m.r;
        v.c.height = m.h * m.r;
      }
    }
    if (m.k === "samples") {
      for (const e of m.ecg) {
        buf.ecg[at.ecg] = e;
        at.ecg = (at.ecg + 1) % buf.ecg.length;
      }
      for (let i = 0; i < m.fn.length; i++) {
        buf.fn[at.f] = m.fn[i];
        buf.fs[at.f] = m.fs[i];
        at.f = (at.f + 1) % buf.fn.length;
      }
      if (view.scope) view.scope.top = m.top;
      for (const k in view) draw(view[k]);
    }
    if (m.k === "export") {
      const h = { ...m.head, frames: m.frames, first_frame: m.first };
      let text;
      if (m.as === "json") text = JSON.stringify({ ...h, rows: rows(m) });
      else {
        const out2 = [JSON.stringify({ ...h, crc: 'crc32 of the "d" array text' })];
        rows(m).forEach((r, i) => {
          const d = JSON.stringify(r);
          out2.push(`{"f":${m.first + i},"d":${d},"crc":"${crc(d)}"}`);
        });
        text = out2.join("\n") + "\n";
      }
      post({ id: m.id, text });
    }
    if (m.k === "import") {
      try {
        let h, R, bad = 0;
        const s = m.text.trim();
        if (s[0] !== "{") throw 0;
        const nl = s.indexOf("\n");
        if (nl > 0 && s.slice(0, nl).endsWith("}") && !s.slice(0, nl).includes('"rows"')) {
          const L = s.split("\n");
          h = JSON.parse(L[0]);
          R = [];
          for (let i = 1; i < L.length; i++) {
            const o = JSON.parse(L[i]);
            if (o.crc && crc(JSON.stringify(o.d)) !== o.crc) bad++;
            R.push(o.d);
          }
        } else {
          h = JSON.parse(s);
          R = h.rows;
          delete h.rows;
        }
        const F = h.fields, k = (n) => F.indexOf(n), t = k("t"), f2 = k("fn_N"), tr = [], step = Math.max(1, Math.floor(R.length / 300));
        if (!R || t < 0 || f2 < 0) throw 0;
        for (let i = 0; i < R.length; i += step) {
          let mx = 0;
          for (let j = i; j < Math.min(R.length, i + step); j++) mx = Math.max(mx, +R[j][f2] || 0);
          tr.push([+R[i][t] || 0, mx]);
        }
        post({ id: m.id, ok: 1, head: h, trace: tr, bad, n: R.length });
      } catch (e) {
        post({ id: m.id, ok: 0 });
      }
    }
  }
  return handle;
}
var w = null;
var local = null;
var id = 0;
var wait = /* @__PURE__ */ new Map();
var got = (d) => {
  wait.get(d.id)?.(d);
  wait.delete(d.id);
};
try {
  w = new Worker(URL.createObjectURL(new Blob([`const h=(${body})();onmessage=e=>h(e.data,postMessage);`], { type: "text/javascript" })));
  w.onmessage = (e) => got(e.data);
  w.onerror = () => {
    w = null;
    local ??= body();
  };
} catch (e) {
  local = body();
}
var offThread = () => !!w;
var send = (m, tr) => w ? w.postMessage(m, tr || []) : (local ??= body())(m, got);
var ask = (m, tr) => new Promise((r) => {
  m.id = ++id;
  wait.set(m.id, r);
  send(m, tr);
});
function canvas(kind, el) {
  let c2 = el;
  if (w && el.transferControlToOffscreen) {
    c2 = el.transferControlToOffscreen();
    send({ k: "canvas", kind, c: c2 }, [c2]);
  } else if (w) {
    w.terminate();
    w = null;
    local = body();
    send({ k: "canvas", kind, c: c2 });
  } else send({ k: "canvas", kind, c: c2 });
}

// build/surgery-3d/audio.js
var ac = null;
var N2 = null;
var osc = (type, f2) => {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.value = f2;
  g.gain.value = 0;
  o.connect(g);
  o.start();
  return { o, g };
};
function audio(on) {
  if (!on) {
    ac?.close();
    ac = N2 = null;
    return;
  }
  ac = new AudioContext();
  const out2 = ac.createGain();
  out2.gain.value = 0.8;
  out2.connect(globalThis.BBAxiom?.output(ac) ?? ac.destination);
  const low = ac.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 1100;
  low.connect(out2);
  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = noise.getChannelData(0);
  let b2 = 0;
  for (let i = 0; i < d.length; i++) {
    b2 = (b2 + 0.04 * (Math.random() * 2 - 1)) / 1.04;
    d[i] = b2 * 9 + (Math.random() * 2 - 1) * 0.25;
  }
  const hiss = (f2, q) => {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    fl.type = "bandpass";
    fl.frequency.value = f2;
    fl.Q.value = q;
    g.gain.value = 0;
    s.connect(fl).connect(g).connect(out2);
    s.start();
    return { f: fl, g };
  };
  N2 = { drill: osc("sawtooth", 300), teeth: osc("square", 90), whine: osc("sine", 2400), buzz: osc("triangle", 180), ultra: osc("sine", 3900), air: hiss(900, 0.7), crackle: hiss(3200, 1.4), chips: hiss(1900, 2), slice: hiss(5200, 1) };
  N2.drill.g.connect(low);
  N2.teeth.g.connect(low);
  N2.whine.g.connect(out2);
  N2.buzz.g.connect(low);
  N2.ultra.g.connect(out2);
}
function beep(f2, d, v) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = f2;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(1e-4, t + d);
  o.connect(g).connect(globalThis.BBAxiom?.output(ac) ?? ac.destination);
  o.start();
  o.stop(t + d);
}
function cue(k) {
  if (k === "good") beep(880, 0.14, 0.07);
  else if (k === "warn") beep(220, 0.22, 0.12);
  else if (k === "crisis") {
    for (let i = 0; i < 3; i++) setTimeout(() => beep(i % 2 ? 620 : 780, 0.16, 0.14), i * 170);
  } else if (k === "step") {
    beep(660, 0.12, 0.08);
    setTimeout(() => beep(990, 0.2, 0.08), 110);
  }
}
function tick(sim2, live2) {
  if (!N2) return;
  const t = ac.currentTime, on = live2 && sim2.engaged && sim2.fn > 0.02, s = (n, v) => n.g.gain.setTargetAtTime(v, t, 0.03), f2 = (n, v) => n.o.frequency.setTargetAtTime(v, t, 0.04);
  const dr = sim2.tool === T.drill && live2 && sim2.engaged, cut2 = dr && on, z = sim2.z || 0, hard = z < 2 ? 1 : z < 4.5 ? 0.35 : 1.2, near = z > 5.4 && z < 6.5 ? (z - 5.4) / 1.1 : 0, rpm = dr ? 1 - (cut2 && !sim2.through ? 0.028 * sim2.fn * hard : 0) - 0.16 * near + (sim2.through ? 0.18 : 0) : 0;
  s(N2.drill, dr ? 0.05 : 0);
  f2(N2.drill, 60 + 300 * rpm);
  s(N2.teeth, cut2 && !sim2.through ? 0.03 * hard : 0);
  f2(N2.teeth, 95 * rpm + 5);
  s(N2.whine, dr ? 8e-3 : 0);
  f2(N2.whine, 2500 * rpm + 40);
  s(N2.chips, cut2 && !sim2.through ? 0.1 * hard : 0);
  const saw2 = sim2.tool === T.saw && on;
  if (saw2) {
    s(N2.drill, 0.035);
    f2(N2.drill, 520 - 22 * sim2.fn - sim2.speed * 1.5);
    s(N2.chips, 0.07);
    s(N2.whine, 0.012);
    f2(N2.whine, 3300 - 60 * sim2.fn);
  }
  const su = sim2.tool === T.suction && live2 && sim2.engaged, wet = su ? sim2.tissue.at(sim2.tissue.blood, sim2.pos[0], sim2.pos[1]) : 0, mass = su && sim2.les0 > 0 && sim2.tissue.at(sim2.tissue.lesion, sim2.pos[0], sim2.pos[1]) > 0.1;
  s(N2.air, su ? 0.1 + 0.1 * wet : 0);
  N2.air.f.frequency.setTargetAtTime(su ? 1300 - 800 * wet + 160 * Math.sin(t * 31) * wet : 900, t, 0.02);
  s(N2.ultra, mass ? 0.012 : 0);
  const ca = sim2.tool === T.cautery && on;
  s(N2.buzz, ca ? 0.035 : 0);
  f2(N2.buzz, 150 + sim2.temp);
  s(N2.crackle, ca && sim2.temp > 58 ? 0.02 + 12e-4 * (sim2.temp - 58) : 0);
  s(N2.slice, sim2.tool === T.scalpel && on ? Math.min(0.03, sim2.speed * 6e-4) : 0);
}

// build/surgery-3d/devices.js
var dev = { name: "", kind: "", force: null, du: 0, dv: 0, hid: null, last: [] };
function pollPad(sim2, dt, h) {
  let p = null;
  try {
    p = [...navigator.getGamepads()].find(Boolean);
  } catch (e) {
    return false;
  }
  if (!p) return dev.kind === "hid_3d";
  const z = (x2) => Math.abs(x2) < 0.14 ? 0 : (Math.abs(x2) - 0.14) / 0.86 * Math.sign(x2), x = z(p.axes[0] || 0), y = z(p.axes[1] || 0), tr = p.buttons[7]?.value || 0, B = (i) => !!p.buttons[i]?.pressed, edge = (i) => B(i) && !dev.last[i];
  if (!x && !y && !tr && !dev.pad && ![4, 5].some(B)) {
    dev.last = p.buttons.map((b2) => b2.pressed);
    return false;
  }
  if (x || y || tr > 0.05) {
    if (!dev.pad) h.took();
    dev.pad = true;
    dev.name = "Gamepad";
    dev.kind = "gamepad";
    dev.idle = 0;
  } else if ((dev.idle = (dev.idle || 0) + dt) > 2) dev.pad = false;
  if (edge(5)) h.tool(1);
  if (edge(4)) h.tool(-1);
  dev.last = p.buttons.map((b2) => b2.pressed);
  if (dev.pad) {
    const k = B(6) ? 1.2 : 4;
    h.move(x * k * dt, -y * k * dt);
    h.press(tr > 0.05 ? tr : 0);
    if (sim2.engaged && (dev.rt = (dev.rt || 0) - dt) < 0) {
      dev.rt = 0.08;
      const hard = clamp(sim2.fn / (sim2.lim.hi * 1.4), 0, 1);
      p.vibrationActuator?.playEffect?.("dual-rumble", { duration: 100, strongMagnitude: hard * 0.7, weakMagnitude: hard > 0.72 ? 1 : hard * 0.4 })?.catch?.(() => {
      });
    }
  }
  return dev.pad;
}
async function connectHID(h) {
  if (!navigator.hid) return "This browser has no WebHID. Use Chrome or Edge on a computer.";
  try {
    const [d] = await navigator.hid.requestDevice({ filters: [{ vendorId: 9583 }, { vendorId: 1133, usagePage: 1, usage: 8 }] });
    if (!d) return "No controller was chosen.";
    if (!d.opened) await d.open();
    dev.hid = d;
    dev.name = d.productName || "3D controller";
    dev.kind = "hid_3d";
    dev.axis = [0, 0, 0];
    h.took();
    d.addEventListener("inputreport", (e) => {
      if (e.reportId === 1 && e.data.byteLength >= 6) for (let i = 0; i < 3; i++) dev.axis[i] = clamp(e.data.getInt16(i * 2, true) / 350, -1, 1);
    });
    return `${dev.name} connected. Slide to steer, press down for force.`;
  } catch (e) {
    return e.name === "SecurityError" || e.name === "NotAllowedError" ? "This page is not allowed to use WebHID here. It works when you host the simulator on your own https site." : "The controller did not open: " + e.message;
  }
}
function pollHID(dt, h) {
  if (!dev.hid?.opened) return;
  const [x, y, z] = dev.axis, q = (v) => Math.abs(v) < 0.08 ? 0 : v;
  if (q(x) || q(y) || q(z)) {
    h.move(q(x) * 4 * dt, -q(y) * 4 * dt);
    h.press(Math.max(0, q(z)));
    dev.on = true;
  } else if (dev.on) {
    h.press(0);
    dev.on = false;
  }
}

// build/surgery-3d/store.js
var mem = [];
var db = null;
var open = () => db ??= new Promise((ok, no) => {
  const r = indexedDB.open("blueback-surgsim", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("runs", { keyPath: "at" });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function saveRun(run) {
  mem.push(run);
  try {
    const d = await open();
    await new Promise((ok, no) => {
      const t = d.transaction("runs", "readwrite");
      t.objectStore("runs").put(run);
      t.oncomplete = ok;
      t.onerror = no;
    });
  } catch (e) {
  }
}
async function runs(caseId) {
  let a2 = mem;
  try {
    const d = await open();
    a2 = await new Promise((ok, no) => {
      const r = d.transaction("runs").objectStore("runs").getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = no;
    });
  } catch (e) {
  }
  return a2.filter((r) => r && r.caseId === caseId && Array.isArray(r.dom)).sort((x, y) => x.at - y.at);
}

// build/surgery-3d/main.js
var $ = (i) => document.getElementById(i);
var txt = (i, s) => {
  const e = $(i);
  if (e.textContent !== s) e.textContent = s;
};
var esc = (s) => String(s).replace(/[&<>"']/g, (c2) => `&#${c2.charCodeAt(0)};`);
var press = (id2, on) => $(id2).setAttribute("aria-pressed", on);
var pressed = (id2) => $(id2).getAttribute("aria-pressed") === "true";
var qs = new URLSearchParams(location.search);
var clean = (k) => (qs.get(k) || "").slice(0, 80) || null;
var HAND = { structure: clean("structure"), landmark: clean("landmark"), from: clean("from") };
var SETUP = { caseId: "standard", seed: 1989, drills: [], tremor: true, clutch: true };
var all = [...CASES, ...LIBRARY];
var kase = (id2) => all.find((c2) => c2.id === id2);
{
  const p = clean("procedure") || clean("proc");
  if (p && kase(p)) SETUP.caseId = p;
  if (/^\d{1,9}$/.test(clean("seed") || "")) SETUP.seed = +clean("seed");
  Object.assign(SETUP, parseCode(location.hash) || {});
}
var sim;
var live;
var exec;
var stage;
var source = "pointer_synthetic";
var dragging = null;
var shown = 0;
var review = null;
var cohort = [];
function toast(e) {
  const t = $("toast");
  t.textContent = e.text;
  t.className = e.kind;
  t.style.opacity = 1;
  shown = e.kind === "crisis" ? 6 : 3.6;
}
function start(cfg = {}) {
  if (review) leaveReview(true);
  Object.assign(SETUP, cfg);
  sim = live = makeSim({ ...SETUP, drills: [...SETUP.drills] });
  exec = new Executive(() => sim.step());
  $("atr").checked = SETUP.tremor;
  $("acl").checked = SETUP.clutch;
  $("afu").checked = true;
  cohort = [];
  sim.on = (e) => {
    if (e.kind === "phase") {
      paintSteps();
      if (e.phase >= sim.last) setTimeout(debrief, 700);
      else if (e.phase) cue("step");
    } else {
      toast(e);
      if (e.kind !== "info") cue(e.kind);
    }
  };
  stage.load(sim);
  press("auto", false);
  press("micro", false);
  const c2 = sim.case;
  txt("title", c2.name);
  const cardiacTray = c2.lib && c2.spec === "Cardiac" ? CARDIAC_TRAY : null;
  $("tools").querySelectorAll("[data-i]").forEach((b2) => {
    b2.hidden = !sim.tools.includes(+b2.dataset.i);
    const t = TOOLS[+b2.dataset.i], v = cardiacTray && cardiacTray[t.id];
    b2.innerHTML = `${v ? v[0] : t.name}<small>${v ? v[1] : t.note}</small>`;
  });
  $("fusl").hidden = !sim.fulcrum;
  document.title = "Blueback University Surgical Simulator";
  nav();
  paintSteps();
  syncTool(true);
  $("app").classList.toggle("lap", false);
}
$("tools").innerHTML = TOOLS.map((t, i) => `<button data-i="${i}">${t.name}<small>${t.note}</small></button>`).join("") + '<button id="fin">Finish and debrief</button>';
$("tools").onclick = (e) => {
  const b2 = e.target.closest("[data-i]");
  if (b2 && !review) {
    stopAuto();
    sim.order("pick", +b2.dataset.i);
  }
};
function paintSteps() {
  $("steps").innerHTML = sim.phases.slice(0, sim.last).map((p, i) => `<li class="${sim.phase > i ? "ok" : sim.phase === i ? "now" : ""}"><span>${esc(p.long)}</span>${sim.phase === i ? '<i><u id="pg" data-skin="10"></u></i>' : ""}</li>`).join("");
  $("crumb").innerHTML = sim.phase >= sim.last ? `<b>${sim.last} steps, debrief</b>` : `Step ${sim.phase + 1} of ${sim.last}: <b>${esc(sim.phases[sim.phase].name)}</b>`;
  const li = $("steps").querySelector(".now");
  if (li) {
    const o = $("steps");
    o.scrollTop = li.offsetTop - o.offsetTop - 40;
  }
}
var lastKey = "";
function syncTool(force) {
  const t = sim.lim, key = sim.tool + t.note + t.max;
  if (key === lastKey && !force) return;
  lastKey = key;
  document.querySelectorAll("#tools [data-i]").forEach((b2) => {
    const on = +b2.dataset.i === sim.tool;
    b2.classList.toggle("on", on);
    b2.setAttribute("aria-pressed", on);
  });
  txt("fl", t.unit === "W" ? "Power" : t.unit === "mmHg" ? "Vacuum" : "Hand force");
  $("band").style.left = t.lo / t.max * 100 + "%";
  $("band").style.width = (t.hi - t.lo) / t.max * 100 + "%";
  level();
}
var fmt = (v, u) => `${v.toFixed(u === "N" ? v < 5 ? 2 : 1 : 0)} ${u}`;
function level() {
  const t = sim.lim;
  $("lv").value = sim.cmd.level / t.max * 100;
  txt("fv", fmt(sim.cmd.level, t.unit));
}
var setLevel = (f2) => {
  sim.cmd.level = clamp(f2, 0, 1) * sim.lim.max;
  level();
};
$("lv").oninput = (e) => {
  stopAuto();
  setLevel(e.target.value / 100);
};
var nudge = (d) => {
  stopAuto();
  setLevel(sim.cmd.level / sim.lim.max + d);
};
var cv = $("stage");
var pts = /* @__PURE__ */ new Map();
var uv = [0, 0];
var orbit = null;
var flip = () => sim.mirror && $("afu").checked;
function aim(e) {
  const r = cv.getBoundingClientRect();
  if (!stage.pickUV((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, sim, uv)) return false;
  const k = flip() ? -1 : 1;
  sim.cmd.u = uv[0] * k;
  sim.cmd.v = uv[1] * k;
  return true;
}
function stopAuto() {
  if (sim.auto && !review) {
    sim.order("auto", false);
    sim.cmd.engage = false;
    press("auto", false);
  }
}
cv.addEventListener("contextmenu", (e) => e.preventDefault());
cv.addEventListener("pointerdown", (e) => {
  cv.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size > 1 || e.button || review) {
    orbit = true;
    if (!review) sim.cmd.engage = false;
    dragging = null;
    return;
  }
  stopAuto();
  if (!aim(e)) {
    orbit = true;
    return;
  }
  dragging = e.pointerId;
  const pen = e.pointerType === "pen" && e.pressure > 0 && e.pressure !== 0.5;
  dev.name = { mouse: "Mouse", touch: "Touch", pen: pen ? "Pen, pressure" : "Pen" }[e.pointerType] || "Pointer";
  dev.kind = source = pen ? "pen_pressure" : "pointer_synthetic";
  if (!flip()) sim.order("place", sim.cmd.u, sim.cmd.v);
  sim.cmd.engage = true;
});
cv.addEventListener("pointermove", (e) => {
  const p = pts.get(e.pointerId);
  if (orbit && p) {
    const dx = e.clientX - p[0], dy = e.clientY - p[1], V = stage.view;
    if (pts.size === 2) {
      const o = [...pts.entries()].find(([k2]) => k2 !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
      if (d0 > 5) V.dist = clamp(V.dist * d0 / d1, 11, 60);
    }
    const k = pts.size === 2 ? 3e-3 : 6e-3;
    V.yaw = clamp(V.yaw - dx * k, -1.2, 1.2);
    V.pitch = clamp(V.pitch + dy * k, -0.7, 1.1);
    p[0] = e.clientX;
    p[1] = e.clientY;
    return;
  }
  if (sim.auto || orbit || review) return;
  if (dragging === null || dragging === e.pointerId) aim(e);
  if (dragging !== null && (e.pointerType === "pen" || e.pointerType === "touch" && e.pressure < 1) && e.pressure > 0 && e.pressure !== 0.5) {
    setLevel(e.pressure);
    if (e.pointerType === "pen") source = "pen_pressure";
  }
});
var up = (e) => {
  pts.delete(e.pointerId);
  if (dragging === e.pointerId) {
    dragging = null;
    sim.cmd.engage = false;
  }
  if (!pts.size) orbit = null;
};
cv.addEventListener("pointerup", up);
cv.addEventListener("pointercancel", up);
cv.addEventListener("wheel", (e) => {
  e.preventDefault();
  if (e.ctrlKey || e.shiftKey || review) stage.view.dist = clamp(stage.view.dist * (1 + (e.deltaY || e.deltaX) * 12e-4), 11, 60);
  else nudge(-Math.sign(e.deltaY) * 0.025);
}, { passive: false });
var cycle = (d) => {
  const L = sim.tools, i = L.indexOf(sim.tool);
  sim.order("pick", L[(i + d + L.length) % L.length]);
};
var hands = { took() {
  stopAuto();
  toast({ kind: "info", text: `${dev.name || "Controller"} has control` });
}, tool: cycle, move(x, y) {
  stopAuto();
  source = dev.kind;
  sim.cmd.u = clamp(sim.cmd.u + x, -6.5, 6.5);
  sim.cmd.v = clamp(sim.cmd.v + y, -6.5, 6.5);
}, press(f2) {
  if (f2 > 0) {
    setLevel(f2);
    if (!sim.cmd.engage) sim.cmd.engage = true;
  } else if (dragging === null) sim.cmd.engage = false;
} };
addEventListener("keydown", (e) => {
  if (e.target.matches("input,select") || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey) return;
  const n = +e.key;
  if (review) {
    if (e.key === " ") {
      e.preventDefault();
      $("rplay").click();
    } else if (e.key === "ArrowLeft") seek(review.f - 240);
    else if (e.key === "ArrowRight") seek(review.f + 240);
    else if (e.key === "Escape") leaveReview();
    return;
  }
  if (n >= 1 && n <= 9) {
    const L = sim.tools;
    if (L[n - 1] !== void 0) {
      stopAuto();
      sim.order("pick", L[n - 1]);
    }
  } else if (e.key === "a") $("auto").click();
  else if (e.key === "m") $("micro").click();
  else if (e.key === "ArrowUp") nudge(0.025);
  else if (e.key === "ArrowDown") nudge(-0.025);
});
var toggle = (id2, f2) => $(id2).onclick = () => {
  const on = !pressed(id2);
  press(id2, on);
  f2(on);
};
toggle("auto", (on) => {
  if (sim.mode === 3) {
    press("auto", false);
    return debrief();
  }
  sim.order("auto", on);
  sim.cmd.engage = false;
});
toggle("micro", (on) => {
  if (on) stage.focus(sim, sim.pos[0] * 0.5, sim.pos[1] * 0.5, 15);
  else Object.assign(stage.view, stage.home);
});
toggle("bones", (on) => stage.setBones(on));
toggle("snd", audio);
toggle("map", (on) => $("navp").hidden = !on);
$("new").onclick = () => start();
$("sys").onclick = () => $("dsys").showModal();
$("pick").onclick = openPicker;
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-x]")) e.target.closest("dialog").close();
});
$("atr").onchange = (e) => sim.order("assist", "tremor", e.target.checked);
$("acl").onchange = (e) => sim.order("assist", "clutch", e.target.checked);
$("ahi").onchange = (e) => stage.hints = e.target.checked;
$("tone").onchange = (e) => stage.U.uTone.value.set(TONES[e.target.value]);
$("hid").onclick = async () => txt("hidm", await connectHID(hands));
$("faults").innerHTML = Object.entries(DRILLS).map(([k, n]) => `<button data-f="${k}">${n}</button>`).join("") + '<button data-f="">Clear faults</button>';
$("faults").onclick = (e) => {
  const b2 = e.target.closest("[data-f]");
  if (!b2) return;
  const k = b2.dataset.f;
  if (!k) sim.order("clear");
  else if (CRISES[k]) {
    sim.order("crisis", k);
    toast({ kind: "info", text: sim.phase >= { sinus: 4, icp: 5, nick: 6 }[k] ? "Emergency started" : "Armed: it will happen once the bone is open" });
  } else sim.order("fault", k === "encoder" ? "enc" : "link");
  if (k !== "encoder") $("dsys").close();
};
$("acts").innerHTML = Object.entries(ACTIONS).map(([k, n]) => `<button data-a="${k}">${n}</button>`).join("");
$("acts").onclick = (e) => {
  const b2 = e.target.closest("[data-a]");
  if (b2) sim.order("act", b2.dataset.a);
};
var draft = {};
function openPicker() {
  Object.assign(draft, SETUP, { drills: [...SETUP.drills] });
  $("q").value = "";
  $("seed").value = draft.seed;
  $("ntr").checked = draft.tremor;
  $("ncl").checked = draft.clutch;
  paintPicker();
  $("dpick").showModal();
  $("q").focus();
  const on = $("list").querySelector(".on");
  if (on) $("list").scrollTop = on.offsetTop - $("list").offsetTop - 60;
}
function paintPicker() {
  const q = $("q").value.trim().toLowerCase(), G = new Map([["Neurosurgery, full anatomy", CASES], ...[...new Set(LIBRARY.map((p) => p.spec))].sort().map((s) => [s, LIBRARY.filter((p) => p.spec === s)])]);
  let n = 0;
  $("list").innerHTML = [...G].map(([s, L]) => {
    const m = L.filter((p) => !q || (p.name + " " + s).toLowerCase().includes(q));
    n += m.length;
    return m.length ? `<h3>${s}</h3><div class="grid">${m.map((p) => `<button data-c="${p.id}" class="${p.id === draft.caseId ? "on" : ""}">${esc(p.name)}</button>`).join("")}</div>` : "";
  }).join("") || '<p class="dim">Nothing matches. New procedures are added as data in js/library.js.</p>';
  const c2 = kase(draft.caseId);
  txt("brief", `${c2.name}. ${c2.brief}`);
  $("dr").innerHTML = Object.entries(DRILLS).filter(([k]) => !c2.lib || !CRISES[k]).map(([k, t]) => `<label><input type="checkbox" data-d="${k}" ${draft.drills.includes(k) ? "checked" : ""}>${t}</label>`).join("");
  code();
}
var code = () => {
  draft.drills = [...$("dr").querySelectorAll("[data-d]")].filter((x) => x.checked).map((x) => x.dataset.d);
  draft.seed = clamp(parseInt($("seed").value, 10) || 1989, 1, 999999999);
  draft.tremor = $("ntr").checked;
  draft.clutch = $("ncl").checked;
  txt("acode", "#" + makeCode(draft));
};
$("q").oninput = paintPicker;
$("list").onclick = (e) => {
  const b2 = e.target.closest("[data-c]");
  if (b2) {
    draft.caseId = b2.dataset.c;
    code();
    paintPicker();
  }
};
$("list").ondblclick = (e) => {
  if (e.target.closest("[data-c]")) $("go").click();
};
$("dpick").addEventListener("input", (e) => {
  if (e.target.id !== "q") code();
});
$("go").onclick = () => {
  code();
  $("dpick").close();
  mine = "#" + makeCode(draft);
  try {
    location.hash = mine;
  } catch (e) {
  }
  start(draft);
};
$("roll").onclick = () => {
  $("seed").value = 1 + Math.floor(Math.random() * 99999);
  code();
};
$("copy").onclick = async () => {
  code();
  try {
    await navigator.clipboard.writeText($("acode").textContent);
    txt("copym", "Copied. Add it to the end of this page\u2019s link.");
  } catch (e) {
    txt("copym", "Select the code and copy it.");
  }
};
var mine = location.hash;
addEventListener("hashchange", () => {
  if (location.hash === mine) return;
  const c2 = parseCode(location.hash);
  if (c2 && stage) {
    mine = location.hash;
    start(c2);
  }
});
var metrics = () => {
  const s = live.score(), m = live.m;
  return { score_pct: +s.pct.toFixed(1), domains: Object.fromEntries(s.rows.map((r) => [r[0], +r[1].toFixed(2)])), tear_risk_pct: +m.tear.toFixed(1), tremor_mm_s: +m.trem.toFixed(3), jerk_m_s3: +m.jerk.toFixed(3), path_cm: +(m.path / 10).toFixed(1), path_economy_pct: +(m.econ * 100).toFixed(1), blood_loss_ml: +live.patient.loss.toFixed(1), peak_force_n: +m.peak.toFixed(2), force_spikes: m.spikes, no_fly_s: +m.zone.toFixed(1), time_s: +live.time.toFixed(1), complete: !!live.done };
};
async function save(as) {
  const R = live.rec, frames = Math.min(R.n, R.cap), b2 = R.b.slice(), head = { schema: "blueback.or.kinematics.v3", hz: HZ, fields: ["t", "u_mm", "v_mm", "depth_mm", "fn_N", "fs_N", "speed_mm_s", "tool", "phase", "engaged", "hr", "map", "loss_mL", "mode"], session: { track: live.case.lib ? live.case.spec.toLowerCase() : "cranial", procedure: live.case.id, assignment: makeCode(live.cfg), ...HAND, assist: live.assist, autopilot_frames: live.autoFrames }, source, hash: live.hash(), exported: (/* @__PURE__ */ new Date()).toISOString(), metrics: metrics(), events: live.log.filter((e) => e.kind !== "info").map((e) => ({ t: +e.t.toFixed(2), kind: e.kind, text: e.text })) };
  const { text } = await ask({ k: "export", as, head, b: b2, w: R.w, cap: R.cap, frames, first: R.n - frames }, [b2.buffer]), type = as === "json" ? "application/json" : "application/x-ndjson", name = `blueback-${live.case.id}-${live.cfg.seed}.${as}`;
  const a2 = document.createElement("a");
  a2.href = URL.createObjectURL(new Blob([text], { type }));
  a2.download = name;
  a2.click();
  setTimeout(() => URL.revokeObjectURL(a2.href), 2e3);
}
$("nd").onclick = () => save("ndjson");
$("js").onclick = () => save("json");
$("imp").onchange = async (e) => {
  for (const f2 of [...e.target.files].slice(0, 12)) {
    const r = await ask({ k: "import", text: await f2.text() });
    cohort.push(r.ok ? { name: f2.name.slice(0, 40), ...r } : { name: f2.name.slice(0, 40), err: 1 });
  }
  e.target.value = "";
  paintCohort();
};
var qe = [];
var qn = [];
var qs2 = [];
var lastPh = 0;
var sizeC = () => {
  for (const [k, i, h] of [["ecg", "ecg", 64], ["scope", "scope", 96]]) {
    const w2 = $(i).clientWidth;
    if (w2) send({ k: "size", kind: k, w: w2, h, r: Math.min(2, devicePixelRatio || 1) });
  }
};
function nav() {
  if (sim.case.lib) {
    const P2 = sim.case, L2 = (c2) => "M" + c2.map((q) => q[0].toFixed(2) + " " + (-q[1]).toFixed(2)).join("L"), a2 = P2.at(-P2.L), b2 = P2.at(P2.L);
    $("nav").setAttribute("viewBox", "-7 -5.4 14 10.8");
    $("nav").innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${P2.organs.map((o, i) => {
      if (o.hide) return "";
      const d = o.danger, st = `stroke="${d ? "#ff7468" : "#7f98a6"}" stroke-width=".07"${d ? ' stroke-dasharray=".22 .14"' : ""} fill="${d ? "#ff7468" : "#7f98a6"}" fill-opacity="${d ? 0.2 : 0.12}"`;
      return o.k === "blob" ? `<ellipse cx="${o.p[0]}" cy="${-o.p[1]}" rx="${o.r[0]}" ry="${o.r[1]}" ${st}/>` : o.k === "sheet" ? `<rect x="${o.p[0] - o.r[0]}" y="${-o.p[1] - o.r[1]}" width="${o.r[0] * 2}" height="${o.r[1] * 2}" ${st}/>` : `<path d="${L2(sim.curves[i])}" stroke="${d ? "#ff7468" : "#7f98a6"}" stroke-opacity="${d ? 0.35 : 0.3}" stroke-width="${o.r * 2 + (d ? 0.25 : 0)}"/><path d="${L2(sim.curves[i])}" stroke="${d ? "#ff7468" : "#a9bdc8"}" stroke-width=".06"/>`;
    }).join("")}${sim.lap ? "" : `<path d="M${a2[0]} ${-a2[1]}L${b2[0]} ${-b2[1]}" stroke="#b9a2ff" stroke-width=".1"/>`}</g><g id="nd1"><circle r=".22" fill="#7fd4ff"/><path d="M-.6 0H.6M0-.6V.6" stroke="#7fd4ff" stroke-width=".06"/></g>`;
    return;
  }
  $("nav").setAttribute("viewBox", "-12 -11.5 26 20");
  const out2 = (d) => {
    let s = "";
    for (let i = 0; i <= 120; i++) {
      const a2 = i / 120 * 2 * Math.PI, t = surfT(Math.cos(a2), Math.sin(a2), 0, d);
      s += (i ? "L" : "M") + (Math.cos(a2) * t).toFixed(2) + " " + (-Math.sin(a2) * t).toFixed(2);
    }
    return s;
  }, P = (u, v) => {
    const p = uvPoint(u, v, 0, [0, 0, 0]);
    return p[0].toFixed(2) + " " + (-p[1]).toFixed(2);
  }, L = (c2) => "M" + c2.map((q) => P(...q)).join("L"), pt2 = P(...PTERION).split(" ");
  $("nav").innerHTML = `<g fill="none" stroke-linecap="round"><path d="${out2(0)}" fill="#13212b" stroke="#48606e" stroke-width=".12"/><path d="${out2(0.5)}" fill="#9fb0ba" fill-opacity=".26" stroke="#dfe9ee" stroke-width=".22"/><path d="${out2(1.15)}" fill="#22313b" stroke="#7d929e" stroke-width=".1"/><path d="${L(INCISION)}" stroke="#b9a2ff" stroke-opacity=".16" stroke-width="1.1"/>
  ${ZONES.map((z) => `<path d="${L(z.path)}" stroke="#ff7468" stroke-opacity=".28" stroke-width="${z.margin * 2}"/><path d="${L(z.path)}" stroke="${z.thermal ? "#ffc861" : "#ff7468"}" stroke-width=".16"/>`).join("")}<path d="${L(TEMPORAL_LINE)}" stroke="#ffc861" stroke-width=".16" stroke-dasharray=".1 .4"/><path d="${L(INCISION)}" stroke="#b9a2ff" stroke-width=".2"/><path d="${L(KERF)}Z" stroke="#b9a2ff" stroke-width=".12" stroke-dasharray=".3 .25"/><circle cx="${pt2[0]}" cy="${pt2[1]}" r=".42" stroke="#ffc861" stroke-width=".2"/></g><g id="nd1"><circle r=".45" fill="#7fd4ff"/><path d="M-1.2 0H1.2M0-1.2V1.2" stroke="#7fd4ff" stroke-width=".12"/></g>`;
}
function hud() {
  const P = sim.patient, m = sim.m, s = Math.floor(sim.time), [w2, g] = sim.phase >= sim.last ? [0, "Operation complete"] : sim.next;
  txt("hr", `${P.hr.toFixed(0)} bpm`);
  txt("bp", `${P.sys.toFixed(0)}/${P.dia.toFixed(0)}`);
  // Red is an alarm, not a default: the sim itself times hypotension as
  // seconds under a MAP of 65, so only a pressure under that line turns red.
  $("bp").style.color = (P.sys + 2 * P.dia) / 3 < 65 ? "var(--rd)" : "";
  txt("sp", `${P.spo2.toFixed(0)}%`);
  txt("bl", `${P.loss.toFixed(0)} mL`);
  txt("et", `${P.etco2.toFixed(0)} mmHg`);
  $("icr").hidden = !!sim.case.lib;
  txt("ic", `${P.icp.toFixed(0)} mmHg`);
  $("ic").style.color = P.icp > 22 ? "var(--rd)" : "";
  $("bl").style.color = P.loss / sim.case.vol > 0.05 ? "var(--rd)" : "";
  txt("src", dev.name || "Mouse");
  txt("nf", `${sim.fn.toFixed(2)} N`);
  txt("sf", `${sim.fs.toFixed(2)} N`);
  txt("tr", `${m.tear.toFixed(0)}%`);
  $("tr").style.color = m.tear > 25 ? "var(--rd)" : "";
  txt("ti", `${m.trem.toFixed(2)} mm/s`);
  txt("pe", `${(m.econ * 100).toFixed(1)}%`);
  txt("mj", `${m.jerk.toFixed(2)} m/s\xB3`);
  txt("fr", sim.rec.n.toLocaleString("en-US"));
  txt("clk", `${String(s / 60 | 0).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`);
  txt("sp1", sim.phase ? sim.score().pct.toFixed(1) + "%" : "--");
  txt("goal", (review ? "Replay: " : sim.auto ? "Autopilot: " : "") + g);
  const L = sim.lim, v = sim.tool === T.cautery || sim.tool === T.suction ? sim.cmd.level : sim.engaged && sim.fn > 0.5 * sim.cmd.level ? sim.fn : sim.cmd.level, st = m.tear > 60 ? ["Tear risk", "var(--rd)"] : v > L.hi * 1.02 ? ["Too high", "var(--rd)"] : v < L.lo ? ["Too light", "var(--am)"] : ["In band", "var(--gr)"];
  txt("state", st[0]);
  $("state").style.color = st[1];
  document.querySelectorAll("#tools [data-i]").forEach((b2) => b2.classList.toggle("next", +b2.dataset.i === w2 && sim.phase < sim.last));
  const on = sim.tissue.bleeders.filter((b2) => b2.on).length, pg = $("pg");
  if (pg) pg.style.width = 100 * (sim.case.lib ? sim.prog.step || 0 : [sim.marks.filter(Boolean).length / 2, sim.prog.cut / 0.945, 1 - on / 8, sim.flap, sim.prog.burr, Math.min(sim.prog.kerf, 0.9) + sim.lift * 0.1, sim.case.lesion ? sim.prog.dural * 0.4 + sim.prog.lesion * 0.5 : 1 - on / 3][sim.phase] || 0) + "%";
  const q = sim.case.lib ? sim.pos : uvPoint(sim.pos[0], sim.pos[1], 0, [0, 0, 0]);
  $("nd1")?.setAttribute("transform", `translate(${q[0].toFixed(2)} ${(-q[1]).toFixed(2)})`);
  const z = sim.zone;
  txt("near", z.name && z.d < 20 ? `${z.name}: ${(z.d * 10).toFixed(0)} mm` : "No hazard mapped here");
  $("navp").classList.toggle("hot", !!z.hot);
  const c2 = sim.crisis;
  $("crisis").hidden = !c2 || !!review;
  if (c2) {
    const C2 = CRISES[c2.k], left = c2.win - (sim.time - c2.t);
    txt("cn", C2.name);
    txt("ct", left > 0 ? `${Math.ceil(left)} s` : "Late");
    txt("ch", C2.tell + (C2.pack ? " The pack tool is ready." : ""));
    $("acts").querySelectorAll("[data-a]").forEach((b2) => b2.disabled = c2.acts.includes(b2.dataset.a));
  }
  if ($("dsys").open) $("lanes").innerHTML = [["Mode", MODES[sim.mode]], ["Frame", sim.frame], ["Step rate", HZ + " Hz, physics \xD74"], ["CPU load", (exec.load * 100).toFixed(0) + "%"], ["Overruns", exec.overruns], ["Telemetry", offThread() ? "Worker thread" : "Main thread"], ["Pointing error", (sim.att.err * 57.3).toFixed(1) + "\xB0"], ...["A", "B", "C"].map((n, i) => ["Encoder " + n, sim.enc.ok[i] ? '<b class="ok">Voting</b>' : '<b class="bad">Isolated</b>'])].map((r) => `<div><span class="dim">${r[0]}</span><span>${r[1]}</span></div>`).join("");
  $("app").classList.toggle("lap", !!sim.lap && sim.flap > 0.5);
  syncTool();
  if (sim.auto || review) level();
  if (!review && pressed("auto") !== !!sim.auto) press("auto", !!sim.auto);
}
function callouts(w2, h) {
  const show = sim.d > -8.6 && (sim.mode !== 3 || review), f2 = $("tf"), d = $("td");
  f2.style.display = d.style.display = show ? "" : "none";
  $("lp").setAttribute("d", "");
  if (!show) return;
  const t = sim.lim, [x, y] = stage.toScreen(sim.tip, w2, h), ci = sim.tool === T.cautery, val = ci ? sim.temp : sim.fn, safe = ci ? sim.temp < 95 : sim.fn <= t.hi * 1.02;
  f2.firstChild.data = ci ? "Tip temperature" : "Force";
  f2.lastChild.textContent = ci ? `${val.toFixed(0)} \xB0C  ${sim.temp > 98 ? "charring" : sim.temp > 60 ? "sealing" : "heating"}` : `${val.toFixed(2)} N  ${safe ? "safe" : "too high"}`;
  f2.lastChild.style.color = safe ? "var(--gr)" : "var(--rd)";
  const goal = sim.case.lib ? sim.goalMM : sim.tool === T.drill ? 6.5 * sim.case.bone : 4, dp = sim.tool === T.scalpel && !(sim.case.lib ? sim.inside : sim.phase === 6) || sim.tool === T.drill && goal > 0;
  d.style.display = dp ? "" : "none";
  d.lastChild.textContent = `${sim.depth.toFixed(1)} / ${goal.toFixed(1)} mm  ${sim.layer}`;
  const WD = 150, left = x + 70 + WD > w2, X = left ? x - 60 - WD : x + 60, Y = clamp(y - 20, 60, h - 110);
  f2.style.transform = `translate(${X}px,${Y}px)`;
  d.style.transform = `translate(${X}px,${Y + 54}px)`;
  const E = left ? X + WD : X;
  $("lp").setAttribute("d", `M${x} ${y}L${E} ${Y + 20}${dp ? `M${x} ${y}L${E} ${Y + 74}` : ""}`);
}
function radar(sets) {
  const N3 = ["Tissue", "Time and motion", "Handling", "Flow", "Knowledge"], P = (i, r) => {
    const a2 = -Math.PI / 2 + i * 2 * Math.PI / 5;
    return `${(r * 82 * Math.cos(a2)).toFixed(1)},${(r * 82 * Math.sin(a2)).toFixed(1)}`;
  }, all5 = (r) => [0, 1, 2, 3, 4].map((i) => P(i, r)).join(" ");
  return `<svg viewBox="-178 -108 356 214" role="img" aria-label="Skill radar">${[0.2, 0.4, 0.6, 0.8, 1].map((r) => `<polygon points="${all5(r)}" fill="none" stroke="#2b4759"/>`).join("")}${sets.map((s) => `<polygon points="${s.dom.map((d, i) => P(i, clamp(d / 5, 0.02, 1))).join(" ")}" fill="${s.col}" fill-opacity="${s.fill ?? 0.22}" stroke="${s.col}" stroke-width="2"${s.dash ? ' stroke-dasharray="4 4"' : ""}/>`).join("")}${N3.map((n, i) => {
    const [x, y] = P(i, 1.14).split(",").map(Number);
    return `<text x="${x}" y="${y + (i === 0 ? -1 : 5)}" fill="#9db4c1" font-size="13" text-anchor="${Math.abs(x) < 8 ? "middle" : x > 0 ? "start" : "end"}">${n}</text>`;
  }).join("")}</svg>`;
}
var saved = null;
async function debrief() {
  if (review) return;
  const s = live.score(), m = metrics(), dom = s.rows.map((r) => +r[1].toFixed(2)), auto = live.frame ? live.autoFrames / live.frame : 0;
  if (saved !== live) {
    saved = live;
    if (auto < 0.5) await saveRun({ at: Date.now(), caseId: live.case.id, seed: live.cfg.seed, pct: m.score_pct, dom, done: !!live.done, time: m.time_s });
  }
  const past = (await runs(live.case.id)).slice(-13), prev = past.filter((r, i) => i < past.length - (auto < 0.5 ? 1 : 0)), best = prev.length ? prev.reduce((a2, r) => r.pct > a2.pct ? r : a2) : null, bad = live.log.filter((e) => e.kind === "warn" || e.kind === "crisis");
  $("deb").innerHTML = `<div class="two"><div><div id="pct">${s.pct.toFixed(0)}%</div><p>${live.done ? `All ${live.last} steps complete.` : `Stopped at step ${Math.min(live.last, (live.stopAt || 0) + 1)} of ${live.last}, so the total is scaled to the steps finished.`} ${auto > 0.05 ? `Autopilot flew ${(auto * 100).toFixed(0)}% of it${auto >= 0.5 ? ", so it is not kept in your history" : ""}.` : "Flown by hand."}</p>${past.length > 1 ? `<div class="hist" aria-label="Your scores">${past.map((r) => `<u data-height="${Math.round(Math.max(4, r.pct))}" title="${new Date(r.at).toLocaleDateString()}: ${(+r.pct).toFixed(0)}%"></u>`).join("")}</div><small class="dim">Your last ${past.length} runs of this procedure${best ? `, best before this ${(+best.pct).toFixed(0)}%` : ""}</small>` : '<small class="dim">Runs flown by hand are kept in this browser so you can see progress.</small>'}</div>${radar([...best ? [{ dom: best.dom, col: "#9db4c1", dash: 1, fill: 0.05 }] : [], { dom, col: "#7fd4ff" }])}</div>
  ${s.rows.map((r) => `<div class="sc"><b>${r[0]}</b><span>${r[1].toFixed(1)} / 5</span><i><u data-width="${Math.round(r[1] * 20)}"></u></i><small>${r[2]}</small></div>`).join("")}
  <div class="btns"><button id="rev" class="pri">Replay the operation</button><button id="d1">Save NDJSON</button><button id="d2">Save JSON</button><button id="d3">Operate again</button><button data-x>Close</button></div>
  <h3>${bad.length ? "Moments to review" : "No mistakes flagged"}</h3><div class="btns" id="jump">${bad.slice(0, 14).map((e, i) => `<button data-j="${e.f}" data-u="${e.u}" data-v="${e.v}">${mmss(e.t)} ${esc(e.text.split(":")[0])}</button>`).join("")}</div>
  <h3>Compare a class</h3><p class="dim">Add exported .ndjson or .json logs. They are read in this browser and sent nowhere.</p><button id="addl">Add logs</button><div id="coh"></div>
  <p class="dim" data-skin="6">Assignment ${esc(makeCode(live.cfg))}, run hash ${live.hash()}. ${HAND.landmark ? "Opened from landmark: " + esc(HAND.landmark) + ". " : ""}Practice score only: the five domains follow OSATS but have not been validated, and tissue values are tuned for teaching.</p>`;
  $("d1").onclick = () => save("ndjson");
  $("d2").onclick = () => save("json");
  $("d3").onclick = () => {
    $("ddeb").close();
    start();
  };
  $("rev").onclick = () => enterReview(0);
  $("addl").onclick = () => $("imp").click();
  $("jump").onclick = (e) => {
    const b2 = e.target.closest("[data-j]");
    if (b2) enterReview(+b2.dataset.j, +b2.dataset.u, +b2.dataset.v);
  };
  paintCohort();
  if (!$("ddeb").open) {
    $("ddeb").showModal();
    $("ddeb").scrollTop = 0;
  }
}
var mmss = (t) => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
function paintCohort() {
  const el = $("coh");
  if (!el || !cohort.length) return;
  const mt = metrics(), num = (x) => Number.isFinite(+x) ? +x : null, me = { name: "This run", pct: mt.score_pct, dom: Object.values(mt.domains), time: mt.time_s, loss: mt.blood_loss_ml, asg: makeCode(live.cfg), tr: (() => {
    const o = [], R = live.rec, n = Math.min(R.n, R.cap), st = Math.max(1, Math.floor(n / 300));
    for (let i = 0; i < n; i += st) {
      let mx = 0;
      for (let j = i; j < Math.min(n, i + st); j++) mx = Math.max(mx, R.b[j * R.w + 4]);
      o.push([R.b[i * R.w], mx]);
    }
    return o;
  })() };
  const L = [me, ...cohort.map((c2) => c2.err ? { name: c2.name, err: 1 } : { name: c2.name, pct: num(c2.head.metrics?.score_pct), dom: Object.values(c2.head.metrics?.domains || {}).map(Number), time: num(c2.head.metrics?.time_s), loss: num(c2.head.metrics?.blood_loss_ml), asg: String(c2.head.session?.assignment || ""), tr: c2.trace, bad: c2.bad })], good = L.filter((r) => r.tr), tm = Math.max(1, ...good.map((r) => r.tr[r.tr.length - 1]?.[0] || 1)), col = ["#7fd4ff", "#ffc861", "#b9a2ff", "#58dd8c", "#ff9f8f"];
  el.innerHTML = `${radar(good.filter((r) => r.dom.length === 5 && r.dom.every(Number.isFinite)).slice(0, 5).map((r, i) => ({ dom: r.dom, col: col[i], fill: i ? 0.04 : 0.18 })))}<div class="scroll"><table><tr><th class="name">Log</th><th>Score</th><th>Time</th><th>Blood</th><th>Force over time</th><th>Check</th></tr>${L.map((r, i) => r.err ? `<tr><td class="name">${esc(r.name)}</td><td colspan="5">Not a simulator log</td></tr>` : `<tr><td class="name"><b data-series="${i%5}">${esc(r.name)}</b></td><td>${r.pct ?? "\u2013"}%</td><td>${r.time === null ? "\u2013" : mmss(r.time)}</td><td>${r.loss ?? "\u2013"} mL</td><td><svg viewBox="0 0 160 30" width="160" height="30"><polyline fill="none" stroke="${col[i % 5]}" stroke-width="1.3" points="${r.tr.map((p) => `${(p[0] / tm * 160).toFixed(1)},${(29 - Math.min(1, p[1] / 3) * 28).toFixed(1)}`).join(" ")}"/></svg></td><td>${!i ? "" : r.asg !== me.asg ? "Different assignment" : r.bad ? `${+r.bad} damaged rows` : "Same assignment"}</td></tr>`).join("")}</table></div>`;
}
async function enterReview(f2, u, v) {
  $("ddeb").close();
  if (!live.frame) return;
  if (live.rp?.live !== live) {
    $("busy").hidden = false;
    const r = new Replay(live);
    await r.build((p2) => txt("busyt", `Re-running the operation ${(p2 * 100).toFixed(0)}%`));
    $("busy").hidden = true;
    if (live !== sim) return;
    live.rp = r;
  }
  if (live !== sim && !review) return;
  const R = live.rp;
  review = { R, f: 0, play: false, rate: 1 };
  sim = R.sim;
  $("app").classList.add("review");
  $("rbar").hidden = false;
  $("rs").max = R.total - 1;
  txt("rok", R.ok ? "Matches the recording" : "Approximate");
  $("rok").className = R.ok ? "ok" : "bad";
  const rec = live.rec, n = Math.min(rec.n, rec.cap), top = 3;
  let p = "";
  for (let i = 0; i < 400; i++) {
    let mx = 0;
    for (let j = Math.floor(i * n / 400); j < (i + 1) * n / 400; j++) if (rec.b[j * rec.w + 7] !== T.drill) mx = Math.max(mx, rec.b[j * rec.w + 4]);
    p += `${i ? "L" : "M"}${i * 2.5} ${(38 - Math.min(1, mx / top) * 34).toFixed(1)}`;
  }
  const E = live.log.filter((e) => e.kind !== "info" && e.f < R.total);
  $("rtl").innerHTML = `<path d="${p}" fill="none" stroke="#7fd4ff" stroke-width="1.4" vector-effect="non-scaling-stroke"/>${E.map((e) => `<line x1="${e.f / R.total * 1e3}" x2="${e.f / R.total * 1e3}" y1="0" y2="40" stroke="${e.kind === "good" ? "#2f7d57" : "#ff7468"}" stroke-width="${e.kind === "good" ? 1 : 2.5}" vector-effect="non-scaling-stroke"/>`).join("")}`;
  review.E = E.filter((e) => e.kind !== "good");
  stage.load(sim);
  seek(Math.max(0, f2 - (f2 ? 120 : 0)), true);
  if (u !== void 0) stage.focus(sim, u, v, 17);
  paintSteps();
  syncTool(true);
  if (f2) setPlay(true, 0.5);
}
var setPlay = (on, rate) => {
  review.play = on;
  if (rate) review.rate = rate;
  txt("rplay", on ? "Pause" : "Play");
  $("rrate").value = review.rate;
};
function seek(f2, quiet) {
  const ph = sim.phase;
  review.f = clamp(f2, 0, review.R.total - 1);
  review.R.seek(review.f);
  $("rs").value = review.f;
  txt("rt", `${mmss(review.f / HZ)} / ${mmss(review.R.total / HZ)}`);
  if (ph !== sim.phase || quiet) paintSteps();
  const e = review.E?.filter((e2) => e2.f <= review.f && review.f - e2.f < 480).pop();
  txt("rev1", e ? e.text : "");
}
$("rs").oninput = (e) => {
  setPlay(false);
  seek(+e.target.value);
};
$("rplay").onclick = () => {
  if (review.f >= review.R.total - 2) seek(0);
  setPlay(!review.play);
};
$("rrate").onchange = (e) => review.rate = +e.target.value;
var hop = (d) => {
  const E = review.E, e = d > 0 ? E.find((e2) => e2.f > review.f + 130) : [...E].reverse().find((e2) => e2.f < review.f - 10);
  if (!e) return toast({ kind: "info", text: "No more flagged moments that way" });
  seek(e.f - 120);
  stage.focus(sim, e.u, e.v, 17);
  setPlay(true, 0.5);
};
$("rprev").onclick = () => hop(-1);
$("rnext").onclick = () => hop(1);
$("rx").onclick = () => leaveReview();
function leaveReview(silent) {
  review = null;
  sim = live;
  $("rbar").hidden = true;
  $("app").classList.remove("review");
  if (!silent) {
    stage.load(sim);
    paintSteps();
    syncTool(true);
    debrief();
  }
}
$("fin").onclick = () => {
  if (review) return leaveReview();
  if (sim.mode === 3) return debrief();
  sim.order("finish");
};
var last = 0;
var ht = 0;
var pt = 0;
var slow = 0;
var dpr = Math.min(2, devicePixelRatio || 1);
function resize() {
  const r = $("view").getBoundingClientRect();
  if (r.width) stage.size(r.width, r.height, dpr);
  sizeC();
}
function frame(now) {
  const dt = clamp((now - last) / 1e3, 1e-3, 0.25);
  last = now;
  const paused = document.querySelector("dialog[open]") && !$("dsys").open;
  let n = 0;
  if (review) {
    if (review.play && !paused) {
      n = Math.round(dt * HZ * review.rate);
      seek(review.f + n);
      if (review.f >= review.R.total - 1) setPlay(false);
    }
  } else if (!paused) {
    if (!sim.auto) pollPad(sim, dt, hands) || pollHID(dt, hands);
    n = exec.advance(dt);
  }
  for (let i = 0; i < Math.min(n, 60) >> 1; i++) {
    qe.push(sim.patient.ecg((sim.patient.phase + i * 4e-3) % 1));
    qn.push(sim.fn);
    qs2.push(sim.fs);
  }
  if (sim.patient.phase < lastPh && n) beep(520 + (sim.patient.spo2 - 90) * 22, 0.07, 0.05);
  lastPh = sim.patient.phase;
  tick(sim, n > 0 && !paused);
  stage.render(sim, dt);
  const v = $("view");
  callouts(v.clientWidth, v.clientHeight);
  if ((ht += dt) > 0.1) {
    ht = 0;
    hud();
  }
  if ((pt += dt) > 0.05 && qe.length) {
    pt = 0;
    send({ k: "samples", ecg: qe, fn: qn, fs: qs2, top: sim.tool === T.drill ? 20 : 3 });
    qe = [];
    qn = [];
    qs2 = [];
  }
  if (shown > 0 && (shown -= dt) <= 0) $("toast").style.opacity = 0;
  slow = slow * 0.95 + dt * 0.05;
  if (slow > 0.034 && dpr > 0.75) {
    dpr = Math.max(0.75, dpr * 0.8);
    slow = 0.016;
    resize();
  }
  requestAnimationFrame(frame);
}
function boot() {
  try {
    stage = new Stage(cv);
  } catch (e) {
    $("load").textContent = "This simulator needs WebGL, which this browser has turned off.";
    console.error(e);
    return;
  }
  $("bit").innerHTML = selfTest().map((r) => `<div><span>${r.n} <span class="dim">${r.d}</span></span><b class="${r.ok ? "ok" : "bad"}">${r.ok ? "Pass" : "Fail"}</b></div>`).join("");
  canvas("ecg", $("ecg"));
  canvas("scope", $("scope"));
  start();
  txt("count", `${all.length} procedures`);
  const ro = new ResizeObserver(resize);
  ro.observe($("view"));
  resize();
  $("load").remove();
  last = performance.now();
  requestAnimationFrame(frame);
  toast({ kind: "info", text: "Press and hold to work. Right-drag or two fingers to orbit. Scroll sets hand force." });
  shown = 7;
  window.__bb = { get sim() {
    return sim;
  }, get review() {
    return review;
  }, stage, start, seek };
}
requestAnimationFrame(() => setTimeout(boot, 30));
var reader = document.createElement("button");
reader.id = "guideVoice";
reader.textContent = "Narrator off";
reader.setAttribute("aria-pressed", "false");
$("sys").insertAdjacentElement("afterend", reader);
var speaking = false;
var spokenStep = "";
function readStep() {
  const next = $("crumb").textContent.trim();
  if (!speaking || !next || spokenStep === next || !sim) return;
  spokenStep = next;
  speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(sim.case.name + ". " + next + ". " + ($("goal")?.textContent || ""));
  words.lang = "en-US";
  words.rate = 0.96;
  speechSynthesis.speak(words);
}
reader.onclick = () => {
  if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) {
    reader.textContent = "Use step text";
    return;
  }
  speaking = !speaking;
  reader.setAttribute("aria-pressed", String(speaking));
  reader.textContent = speaking ? "Narrator on" : "Narrator off";
  spokenStep = "";
  if (speaking) readStep();
  else speechSynthesis.cancel();
};
new MutationObserver(readStep).observe($("crumb"), { childList: true, subtree: true });
addEventListener("pagehide", () => {
  if (speaking) speechSynthesis.cancel();
});
