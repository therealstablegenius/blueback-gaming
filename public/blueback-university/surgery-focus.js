// build/surgery-focus/fsw.js
var FSW = (() => {
  const HZ2 = 240, DT = 1 / HZ2, SUB = 4;
  const clamp3 = (x, a, b) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const finite = (x, safe) => Number.isFinite(x) ? x : safe;
  class Rng {
    constructor(seed2) {
      this.s = seed2 | 0 || 1;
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
  }
  const CRC_T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    CRC_T[n] = c >>> 0;
  }
  function crc32(bytes, crc = 0) {
    let c = ~crc >>> 0;
    for (let i = 0; i < bytes.length; i++) c = CRC_T[(c ^ bytes[i]) & 255] ^ c >>> 8;
    return ~c >>> 0;
  }
  function quatNorm(q) {
    const n = 1 / (Math.hypot(q[0], q[1], q[2], q[3]) || 1);
    q[0] *= n;
    q[1] *= n;
    q[2] *= n;
    q[3] *= n;
    return q;
  }
  function quatFromBasis(out, X, Y, Z) {
    const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2], t = m00 + m11 + m22;
    let s;
    if (t > 0) {
      s = 0.5 / Math.sqrt(t + 1);
      out[3] = 0.25 / s;
      out[0] = (m21 - m12) * s;
      out[1] = (m02 - m20) * s;
      out[2] = (m10 - m01) * s;
    } else if (m00 > m11 && m00 > m22) {
      s = 2 * Math.sqrt(1 + m00 - m11 - m22);
      out[3] = (m21 - m12) / s;
      out[0] = 0.25 * s;
      out[1] = (m01 + m10) / s;
      out[2] = (m02 + m20) / s;
    } else if (m11 > m22) {
      s = 2 * Math.sqrt(1 + m11 - m00 - m22);
      out[3] = (m02 - m20) / s;
      out[0] = (m01 + m10) / s;
      out[1] = 0.25 * s;
      out[2] = (m12 + m21) / s;
    } else {
      s = 2 * Math.sqrt(1 + m22 - m00 - m11);
      out[3] = (m10 - m01) / s;
      out[0] = (m02 + m20) / s;
      out[1] = (m12 + m21) / s;
      out[2] = 0.25 * s;
    }
    return quatNorm(out);
  }
  class Attitude {
    constructor() {
      this.q = new Float64Array([0, 0, 0, 1]);
      this.w = new Float64Array(3);
      this.err = 0;
    }
    step(t, dt, kp = 260, kd = 32) {
      const q = this.q, w = this.w, ax = -q[0], ay = -q[1], az = -q[2], aw = q[3];
      let ex = t[3] * ax + t[0] * aw + t[1] * az - t[2] * ay, ey = t[3] * ay - t[0] * az + t[1] * aw + t[2] * ax, ez = t[3] * az + t[0] * ay - t[1] * ax + t[2] * aw, ew = t[3] * aw - t[0] * ax - t[1] * ay - t[2] * az;
      if (ew < 0) {
        ex = -ex;
        ey = -ey;
        ez = -ez;
        ew = -ew;
      }
      this.err = 2 * Math.acos(clamp3(ew, -1, 1));
      w[0] += (kp * 2 * ex - kd * w[0]) * dt;
      w[1] += (kp * 2 * ey - kd * w[1]) * dt;
      w[2] += (kp * 2 * ez - kd * w[2]) * dt;
      const h = 0.5 * dt, x = q[0], y = q[1], z = q[2], s = q[3];
      q[0] += h * (w[0] * s + w[1] * z - w[2] * y);
      q[1] += h * (w[1] * s + w[2] * x - w[0] * z);
      q[2] += h * (w[2] * s + w[0] * y - w[1] * x);
      q[3] += h * (-w[0] * x - w[1] * y - w[2] * z);
      quatNorm(q);
    }
  }
  class LowPass2 {
    constructor(fc) {
      const k = Math.tan(Math.PI * fc / HZ2), n = 1 / (1 + Math.SQRT2 * k + k * k);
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
  }
  class Triplex {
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
      const a = this.v[k], b = this.v[2 + k], c = this.v[4 + k], o = this.ok, n = o[0] + o[1] + o[2];
      if (n === 3) return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
      if (n === 0) return b;
      return ((o[0] ? a : 0) + (o[1] ? b : 0) + (o[2] ? c : 0)) / n;
    }
  }
  class Executive2 {
    constructor(step) {
      this.stepFn = step;
      this.acc = 0;
      this.frame = 0;
      this.overruns = 0;
      this.load = 0;
    }
    advance(wall, maxSteps = 24) {
      this.acc += clamp3(finite(wall, 0), 0, 1);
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
  }
  const FIELDS = ["t", "u_mm", "v_mm", "depth_mm", "fn_N", "fs_N", "speed_mm_s", "tool", "phase", "engaged", "hr", "map", "loss_mL", "mode"];
  class Recorder {
    constructor(cap = HZ2 * 60 * 12) {
      this.cap = cap;
      this.w = FIELDS.length;
      this.b = new Float32Array(cap * this.w);
      this.n = 0;
    }
    row() {
      return this.n++ % this.cap * this.w;
    }
    head(meta2) {
      const m = Math.min(this.n, this.cap);
      return { schema: "blueback.or.kinematics.v2", hz: HZ2, fields: FIELDS, frames: m, first_frame: this.n - m, ...meta2 };
    }
    json(meta2, metrics2) {
      const h = this.head(meta2), rows = [];
      for (let i = 0; i < h.frames; i++) {
        const o = (h.first_frame + i) % this.cap * this.w;
        rows.push(Array.from(this.b.subarray(o, o + this.w), (x) => +x.toFixed(4)));
      }
      return JSON.stringify({ ...h, metrics: metrics2, rows });
    }
    ndjson(meta2) {
      const enc = new TextEncoder(), out = [], m = Math.min(this.n, this.cap), first = this.n - m;
      out.push(JSON.stringify({ ...this.head(meta2), crc: 'crc32 of the "d" array text' }));
      for (let i = 0; i < m; i++) {
        const o = (first + i) % this.cap * this.w, d = JSON.stringify(Array.from(this.b.subarray(o, o + this.w), (x) => +x.toFixed(4)));
        out.push(`{"f":${first + i},"d":${d},"crc":"${crc32(enc.encode(d)).toString(16).padStart(8, "0")}"}`);
      }
      return out.join("\n") + "\n";
    }
  }
  return { HZ: HZ2, clamp: clamp3, lerp, finite, Rng, crc32, quatNorm, quatFromBasis, Attitude, LowPass2, Triplex, Executive: Executive2, FIELDS, Recorder, DT, SUB };
})();

// build/surgery-focus/anatomy.js
var A = (() => {
  const { clamp: clamp3 } = FSW;
  const ell = (x, y, z, a, b, c, r, s, t) => {
    x -= a;
    y -= b;
    z -= c;
    const X = x / r, Y = y / s, Z = z / t, k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.sqrt(X * X / (r * r) + Y * Y / (s * s) + Z * Z / (t * t));
    return k1 < 1e-9 ? -Math.min(r, s, t) : k0 * (k0 - 1) / k1;
  };
  const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  const smax = (a, b, k) => -smin(-a, -b, k);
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
  function normalAt(p, out) {
    const e = 0.03, [x, y, z] = p;
    const a = headSDF(x + e, y, z) - headSDF(x - e, y, z), b = headSDF(x, y + e, z) - headSDF(x, y - e, z), c = headSDF(x, y, z + e) - headSDF(x, y, z - e), n = 1 / (Math.hypot(a, b, c) || 1);
    out[0] = a * n;
    out[1] = b * n;
    out[2] = c * n;
    return out;
  }
  const nz = Math.hypot(0.04, 0.53, 0.85);
  const N0 = [-0.04 / nz, 0.53 / nz, 0.85 / nz];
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
  function uvPoint(u, v, depth, out) {
    uvDir(u, v, D);
    const t = surfT(D[0], D[1], D[2], depth);
    out[0] = D[0] * t;
    out[1] = D[1] * t;
    out[2] = D[2] * t;
    return out;
  }
  function pointUV(x, y, z, out) {
    const l = 1 / Math.hypot(x, y, z), n = (x * N0[0] + y * N0[1] + z * N0[2]) * l, a = Math.acos(clamp3(n, -1, 1));
    const pu = (x * U0[0] + y * U0[1] + z * U0[2]) * l, pv = (x * V0[0] + y * V0[1] + z * V0[2]) * l, s = Math.hypot(pu, pv) || 1;
    out[0] = pu / s * a * RAD;
    out[1] = pv / s * a * RAD;
    return out;
  }
  const FLAP = { a: 3.6, h: 5.6, v0: -2.6, n: 2.4 };
  const BONE = { a: 2.35, b: 1.95, v0: 0.15, n: 2.4 };
  const SKIN_MM = 4, BONE_TOP = 0.45, BONE_MM = 6.5, DURA = 1.13;
  const insideFlap = (u, v) => v > FLAP.v0 && Math.abs(u / FLAP.a) ** FLAP.n + ((v - FLAP.v0) / FLAP.h) ** FLAP.n < 1;
  const insideBone = (u, v) => Math.abs(u / BONE.a) ** BONE.n + Math.abs((v - BONE.v0) / BONE.b) ** BONE.n < 1;
  const sp = (x, p) => Math.sign(x) * Math.abs(x) ** p;
  function resample(f, n, closed) {
    const M = 2e3, P = [], L = [0];
    for (let i = 0; i <= M; i++) {
      P.push(f(i / M));
      if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    }
    const out = [], tot = L[M];
    let k = 0;
    for (let i = 0; i < n; i++) {
      const s = tot * i / (closed ? n : n - 1);
      while (k < M - 1 && L[k + 1] < s) k++;
      const q = (s - L[k]) / (L[k + 1] - L[k] || 1);
      out.push([P[k][0] + (P[k + 1][0] - P[k][0]) * q, P[k][1] + (P[k + 1][1] - P[k][1]) * q]);
    }
    out.length_cm = tot;
    return out;
  }
  const flapEdge = (f, g = 0) => {
    const p = Math.PI * f;
    return [-sp(Math.cos(p), 2 / FLAP.n) * (FLAP.a + g), FLAP.v0 + Math.abs(Math.sin(p)) ** (2 / FLAP.n) * (FLAP.h + g)];
  };
  const boneEdge = (f, g = 0) => {
    const p = 2 * Math.PI * (f + 0.125);
    return [sp(Math.cos(p), 2 / BONE.n) * (BONE.a + g), BONE.v0 + sp(Math.sin(p), 2 / BONE.n) * (BONE.b + g)];
  };
  const INCISION = resample((f) => flapEdge(f), 160, false);
  const KERF = resample((f) => boneEdge(f), 160, true);
  const BURRS = [0, 0.25, 0.5, 0.75].map((f) => boneEdge(f));
  const p2uv = (x, y) => {
    let z = 9;
    for (let i = 0; i < 60; i++) {
      const d = headSDF(x, y, z);
      if (d < 1e-3) break;
      z -= d;
    }
    return pointUV(x, y, z, [0, 0]);
  };
  const PTERION = p2uv(3.9, 1.2);
  const TEMPORAL_LINE = resample((t) => {
    const a = [[6.4, 1.4], [4.4, 4.9], [-0.6, 6.1], [-5.2, 5.2], [-7.4, 2.4]], k = Math.min(3.999, t * 4), i = Math.floor(k), f = k - i, g = (j) => a[clamp3(j, 0, 4)];
    const c = (n) => {
      const [p, q, r, s] = [g(i - 1)[n], g(i)[n], g(i + 1)[n], g(i + 2)[n]];
      return 0.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f * f * f);
    };
    return p2uv(c(0), c(1));
  }, 60, false);
  function nearest(curve, u, v, from = 0, to = curve.length) {
    let b = 1e9, k = from;
    for (let i = from; i < to; i++) {
      const d = (curve[i][0] - u) ** 2 + (curve[i][1] - v) ** 2;
      if (d < b) {
        b = d;
        k = i;
      }
    }
    nearest.d = Math.sqrt(b);
    return k;
  }
  const MMA = [PTERION, [PTERION[0] + 0.7, PTERION[1] + 0.5], [PTERION[0] + 1.5, PTERION[1] + 0.8], [PTERION[0] + 2.3, PTERION[1] + 0.9], [PTERION[0] + 3.1, PTERION[1] + 0.8]];
  const MMA_BRANCH = [[PTERION[0] + 1.5, PTERION[1] + 0.8], [PTERION[0] + 1.9, PTERION[1] + 1.6], [PTERION[0] + 2.1, PTERION[1] + 2.4]];
  const SINUS = [[-4.6, -3.4], [-3.4, -2.5], [-2.2, -1.9], [-1.2, -1.7], [-0.4, -1.9]];
  const ELOQUENT = [[-2.35, 1.9], [-1.2, 2.05], [0, 2.1], [1.2, 2.05], [2.35, 1.9]];
  return { headSDF, surfT, normalAt, N0, V0, U0, RAD, uvDir, uvPoint, pointUV, FLAP, BONE, SKIN_MM, insideFlap, insideBone, flapEdge, boneEdge, INCISION, KERF, BURRS, PTERION, TEMPORAL_LINE, nearest, BONE_TOP, BONE_MM, DURA, MMA, MMA_BRANCH, SINUS, ELOQUENT };
})();

// build/surgery-focus/tissue.js
var TIS = (() => {
  const { clamp: clamp3, lerp } = FSW;
  const { FLAP, insideFlap } = A;
  const N = 384, SPAN = 14, HALF = SPAN / 2, CELL = SPAN / N, FULL = 8;
  const RD = [0, 2, 3.2, 4, 4.6, 5.2, 6], RN = [0.35, 1, 1.3, 1.75, 1.9, 2.6, 9];
  function resist(d) {
    for (let i = 1; i < RD.length; i++) if (d < RD[i]) return lerp(RN[i - 1], RN[i], (d - RD[i - 1]) / (RD[i] - RD[i - 1]));
    return RN[6];
  }
  const layerName = (d) => d < 0.15 ? "Surface" : d < 2 ? "Dermis" : d < 3.2 ? "Subcutaneous fat" : d < 4 ? "Galea" : d < 4.6 ? "Areolar plane" : d < 5.6 ? "Pericranium" : "Bone";
  const boneHard = (z) => z < 2 ? 1 : z < 4.5 ? 0.35 : 1.2;
  const boneName = (z) => z < 2 ? "Outer table" : z < 4.5 ? "Diplo\xEB" : z < 6.5 ? "Inner table" : "Epidural space";
  const DROPS = 96;
  class Tissue {
    constructor(rng) {
      this.rng = rng;
      const n = N * N;
      this.cut = new Float32Array(n);
      this.blood = new Float32Array(n);
      this.char = new Float32Array(n);
      this.bone = new Float32Array(n);
      this.tex = new Uint8Array(n * 4);
      this.dirty = true;
      this.drop = new Float32Array(DROPS * 5);
      this.head = 0;
      this.bleeders = [];
    }
    idx(u, v) {
      return clamp3((v + HALF) / CELL | 0, 0, N - 1) * N + clamp3((u + HALF) / CELL | 0, 0, N - 1);
    }
    at(f2, u, v) {
      const x = clamp3((u + HALF) / CELL - 0.5, 0, N - 1.001), y = clamp3((v + HALF) / CELL - 0.5, 0, N - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * N + i;
      return lerp(lerp(f2[k], f2[k + 1], a), lerp(f2[k + N], f2[k + N + 1], a), b);
    }
    stamp(f2, u, v, r, fn) {
      const i0 = clamp3((u - r + HALF) / CELL | 0, 0, N - 1), i1 = clamp3((u + r + HALF) / CELL | 0, 0, N - 1), j0 = clamp3((v - r + HALF) / CELL | 0, 0, N - 1), j1 = clamp3((v + r + HALF) / CELL | 0, 0, N - 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const q = Math.hypot((i + 0.5) * CELL - HALF - u, (j + 0.5) * CELL - HALF - v) / r;
        if (q < 1) f2[j * N + i] = fn(f2[j * N + i], q);
      }
      this.dirty = true;
    }
    maxNear(f2, u, v, r) {
      let m = 0;
      const s = r / 3;
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= 9) {
        const x = this.at(f2, u + a * s, v + b * s);
        if (x > m) m = x;
      }
      return m;
    }
    incise(u, v, c) {
      this.stamp(this.cut, u, v, 0.055 + 0.036 * c, (o, q) => Math.max(o, c * (1 - q * q * q * q)));
    }
    bore(u, v, z) {
      this.stamp(this.bone, u, v, 0.6, (o, q) => q < 0.9 ? Math.max(o, z) : Math.max(o, z * (1 - q) * 10));
    }
    kerf(u, v) {
      this.stamp(this.bone, u, v, 0.125, (o, q) => q < 0.8 ? Math.max(o, 7) : o);
    }
    addBleeder(u, v, flow, deep) {
      this.bleeders.push({ u, v, flow, deep, on: true, temp: 37, dose: 0, how: "", acc: 0 });
    }
    flow() {
      let q = 0;
      for (const b of this.bleeders) if (b.on) q += b.flow;
      return q;
    }
    // 60 Hz: emit droplets, run them downhill, stain the field.
    bleed(dt, flapOpen) {
      for (const b of this.bleeders) {
        if (!b.on) continue;
        b.acc += dt * (0.5 + b.flow * 0.16);
        if (b.acc > 1) {
          b.acc -= 1;
          const o = this.head * 5;
          this.head = (this.head + 1) % DROPS;
          const D2 = this.drop;
          D2[o] = b.u;
          D2[o + 1] = b.v;
          D2[o + 2] = 1.2 + this.rng.next() * 2.2;
          D2[o + 3] = 0.05 + 0.013 * b.flow * this.rng.next();
          D2[o + 4] = this.rng.next() * 6.28;
        }
        this.stamp(this.blood, b.u, b.v, 0.16, (x, q) => Math.min(1, x + (1 - q) * 0.1));
      }
      const D = this.drop;
      for (let k = 0; k < DROPS; k++) {
        const o = k * 5;
        if (D[o + 2] <= 0) continue;
        D[o + 2] -= dt;
        D[o + 4] += dt * 3;
        D[o] += dt * (0.12 + 0.3 * Math.sin(D[o + 4]));
        D[o + 1] -= dt * 0.75 * Math.min(1, D[o + 2]);
        if (Math.abs(D[o]) < HALF - 0.3 && D[o + 1] > -HALF + 0.3) this.stamp(this.blood, D[o], D[o + 1], D[o + 3], (x, q) => Math.min(1, x + (1 - q) * 0.3));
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
      const t = this.tex, a = this.cut, b = this.blood, c = this.char, d = this.bone, k = 255 / FULL;
      for (let i = 0, o = 0; i < N * N; i++, o += 4) {
        t[o] = a[i] * k;
        t[o + 1] = b[i] * 255;
        t[o + 2] = c[i] * 255;
        t[o + 3] = d[i] * k;
      }
      this.dirty = false;
    }
  }
  const MGT = { fluids: 0, pressor: 0, depth: 1, volume: 5e3, swelling: 0 };
  const f = (s, q, o) => {
    const effVol = s[0] + MGT.fluids * 0.35;
    const deficit = clamp3((MGT.volume - effVol) / MGT.volume, 0, 1);
    const pSet = 92 * (1 - 2.1 * deficit) + 26 * s[4] + 20 * MGT.pressor - 26 * (MGT.depth - 1);
    const reflex = 1.25 - 0.55 * (MGT.depth - 0.8) / 0.4 * 0.55;
    o[0] = -q / 60;
    o[1] = (pSet + 0.12 * (s[2] - 74) - s[1]) / 6;
    o[2] = (74 + 1.7 * (92 - s[1]) * (1 - s[4]) * clamp3(reflex, 0.55, 1.25) - 26 * s[4] - 8 * (MGT.depth - 1) - s[2]) / 4;
    o[3] = (98.2 - 30 * Math.max(0, deficit - 0.15) - 14 * Math.max(0, (58 - s[1]) / 58) - s[3]) / 9;
    o[4] = -s[4] / 25 + MGT.swelling * 0.03 * (1 - s[4]);
  };
  class Patient {
    constructor() {
      this.s = new Float64Array([5e3, 92, 74, 98, 0]);
      this.k = [0, 1, 2, 3].map(() => new Float64Array(5));
      this.t = new Float64Array(5);
      this.loss = 0;
      this.phase = 0;
      this.time = 0;
      this.volume = 5e3;
      this.fluidsGiven = 0;
      this.fluidsActive = 0;
      this.pressor = 0;
      this.pressorDoses = 0;
      this.depth = 1;
      this.swelling = 0;
      this.hypoTime = 0;
      this.minMAP = 92;
      this.lastActionAt = -1e9;
    }
    giveFluids(ml, now) {
      this.fluidsGiven += ml;
      this.fluidsActive += ml;
      this.lastActionAt = now;
    }
    givePressor(now) {
      this.pressor = Math.min(1, this.pressor + 0.7);
      this.pressorDoses++;
      this.lastActionAt = now;
    }
    setDepth(d) {
      this.depth = clamp3(d, 0.8, 1.2);
    }
    step(q, dt) {
      MGT.fluids = this.fluidsActive;
      MGT.pressor = this.pressor;
      MGT.depth = this.depth;
      MGT.volume = this.volume;
      MGT.swelling = this.swelling;
      this.pressor = Math.max(0, this.pressor - dt / 75);
      this.swelling = Math.max(0, this.swelling - dt / 120);
      if (this.s[1] < 65) this.hypoTime += dt;
      if (this.s[1] < this.minMAP) this.minMAP = this.s[1];
      const { s, k, t } = this;
      f(s, q, k[0]);
      for (let i = 0; i < 5; i++) t[i] = s[i] + k[0][i] * dt / 2;
      f(t, q, k[1]);
      for (let i = 0; i < 5; i++) t[i] = s[i] + k[1][i] * dt / 2;
      f(t, q, k[2]);
      for (let i = 0; i < 5; i++) t[i] = s[i] + k[2][i] * dt;
      f(t, q, k[3]);
      for (let i = 0; i < 5; i++) s[i] += dt / 6 * (k[0][i] + 2 * k[1][i] + 2 * k[2][i] + k[3][i]);
      s[1] = clamp3(s[1], 20, 180);
      s[2] = clamp3(s[2], 25, 190);
      this.loss = this.volume - s[0];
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
    get map() {
      return this.s[1];
    }
    // [V2] ETCO2 now tracks cardiac output: when MAP falls, less CO2 reaches the lungs and the number sags before SpO2 does.
    get etco2() {
      return 38 - Math.max(0, 72 - this.s[1]) * 0.28 + Math.min(0, this.s[1] - 92) * 0.04 + 0.5 * Math.sin(this.time * 0.5);
    }
    ecg(p) {
      const g = (c, w, a) => a * Math.exp(-((p - c) ** 2) / (2 * w * w));
      return g(0.16, 0.025, 0.13) + g(0.262, 8e-3, -0.12) + g(0.285, 9e-3, 1.05) + g(0.312, 9e-3, -0.25) + g(0.5, 0.04, 0.26);
    }
  }
  return { N, resist, layerName, boneHard, boneName, Tissue, Patient, SPAN, HALF, CELL, FULL };
})();

// build/surgery-focus/sim.js
var SIM = (() => {
  const { HZ: HZ2, DT, SUB, clamp: clamp3, lerp, finite, Rng, Attitude, LowPass2, Triplex, Recorder, quatFromBasis, crc32, Executive: Executive2 } = FSW;
  const { Tissue, Patient, resist, boneHard, layerName, boneName } = TIS;
  const TOOLS3 = [
    { id: "probe", name: "Probe", note: "Landmarks", unit: "N", lo: 0.1, hi: 1, max: 1.5, def: 0.4 },
    { id: "scalpel", name: "Scalpel", note: "No. 10 blade", unit: "N", lo: 0.5, hi: 2, max: 3, def: 1.45 },
    { id: "suction", name: "Suction", note: "Frazier tip", unit: "mmHg", lo: 60, hi: 150, max: 200, def: 120 },
    { id: "cautery", name: "Cautery", note: "60\u201395 \xB0C", unit: "W", lo: 15, hi: 30, max: 45, def: 25 },
    { id: "clip", name: "Clips", note: "Scalp edge", unit: "N", lo: 0.1, hi: 2, max: 3, def: 1 },
    { id: "retractor", name: "Retractor", note: "Drag flap", unit: "N", lo: 0.1, hi: 2.5, max: 4, def: 1.5 },
    { id: "drill", name: "Drill", note: "Burr holes", unit: "N", lo: 5, hi: 13, max: 20, def: 10 },
    { id: "saw", name: "Craniotome", note: "Join holes", unit: "N", lo: 1, hi: 5, max: 8, def: 3 }
  ];
  const T3 = Object.fromEntries(TOOLS3.map((t, i) => [t.id, i]));
  const PHASES2 = [
    { name: "Landmarks", goal: "Touch the pterion, then the superior temporal line", tool: T3.probe },
    { name: "Skin and galea", goal: "Incise along the dashed line to 4.0 mm", tool: T3.scalpel },
    { name: "Scalp bleeders", goal: "Seal every bleeding point on the scalp edge", tool: T3.cautery },
    { name: "Scalp flap", goal: "Drag the flap down toward the ear", tool: T3.retractor },
    { name: "Burr holes", goal: "Drill four holes and stop at breakthrough", tool: T3.drill },
    { name: "Bone flap", goal: "Cut from hole to hole, then lift the bone", tool: T3.saw },
    { name: "Dura", goal: "Seal the dural bleeders and clear the field", tool: T3.cautery },
    { name: "Debrief", goal: "Operation complete", tool: T3.probe }
  ];
  const MODES2 = ["STANDBY", "OPERATE", "HOLD", "COMPLETE"];
  const CASES = {
    standard: { label: "Standard parietotemporal craniotomy", boneMM: 6.5, bleedScale: 1, duraAdh: 0, volume: 5e3, clot: 0, duralBleeders: 3 },
    sdh: { label: "Subdural hematoma evacuation", boneMM: 6.5, bleedScale: 1.3, duraAdh: 0.15, volume: 5e3, clot: 1, duralBleeders: 3 },
    meningioma: { label: "Meningioma resection", boneMM: 6.5, bleedScale: 1.55, duraAdh: 0.65, volume: 5e3, clot: 0, duralBleeders: 4 },
    pediatric: { label: "Pediatric thin-skull variant", boneMM: 3.2, bleedScale: 0.8, duraAdh: 0.1, volume: 2600, clot: 0, duralBleeders: 3 }
  };
  const CASE_LIST = Object.keys(CASES);
  const M = 0.08, KT = 0.9, KV = 0.35, BV = 0.0106, BN = 0.012;
  class Sim2 {
    constructor(seed2 = 1989, opt = {}) {
      this.rng = new Rng(seed2);
      this.tissue = new Tissue(this.rng);
      this.patient = new Patient();
      this.caseId = CASES[opt.caseId] ? opt.caseId : "standard";
      this.caseDef = CASES[this.caseId];
      this.boneMM = this.caseDef.boneMM;
      this.patient.volume = this.caseDef.volume;
      this.patient.s[0] = this.caseDef.volume;
      this.brace = false;
      this.crisis = null;
      this.events = [];
      this.phaseTimes = [];
      this.phaseStart = 0;
      this.nickAt = null;
      this.pendingNick = false;
      this.clot = 0;
      this.mmaHit = false;
      this.enc = new Triplex(new Rng(seed2 ^ 23505));
      this.att = new Attitude();
      this.lpU = new LowPass2(4.5);
      this.lpV = new LowPass2(4.5);
      this.rec = new Recorder(opt.cap);
      this.cmd = { u: 1.5, v: 3.4, engage: false, level: TOOLS3[0].def };
      this.tool = 0;
      this.phase = 0;
      this.frame = 0;
      this.mode = 0;
      this.assist = { tremor: true, clutch: true };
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
      this.tan = [1, 0];
      this.qt = new Float64Array([0, 0, 0, 1]);
      this.tip = [0, 0, 0];
      this.nrm = [0, 0, 1];
      this.flap = 0;
      this.flapV = 0;
      this.flapT = 0;
      this.lift = 0;
      this.tension = 0;
      this.marks = [null, null];
      this.clips = [];
      this.burr = [0, 0, 0, 0];
      this.temp = 37;
      this.linkOut = 0;
      this.wdt = 0;
      this.sites = [0.07, 0.19, 0.32, 0.43, 0.55, 0.66, 0.8, 0.92].map((f) => Math.round(f * 159));
      this.opened = /* @__PURE__ */ new Set();
      this.prog = { cut: 0, kerf: 0, burr: 0 };
      this.log = [];
      this.auto = false;
      this.autoFrames = 0;
      this.ap = {};
      this.on = () => {
      };
      this.m = { path: 0, ideal: 0, over: 0, contact: 0, dev2: 0, devN: 0, trem: 0, jerk: 0, deep: 0, chars: 0, tears: 0, dura: 0, landmark: [], wrong: 0, peak: 0, tear: 1, econ: 1, wrongTool: 0, nofly: 0, crisisHit: 0, crisisMiss: 0 };
      this.win = { u: 0, v: 0, s: 0, n: 0 };
      this.hp = [0, 0];
      this.pa = [0, 0];
      this.pv = [0, 0];
      A.uvPoint(this.pos[0], this.pos[1], 0, this.tip);
      this.pose(0);
      this.att.q.set(this.qt);
    }
    get time() {
      return this.frame * DT;
    }
    say(kind, text) {
      const e = { t: this.time, kind, text };
      this.log.push(e);
      if (this.log.length > 200) this.log.shift();
      this.on(e);
    }
    pick(i) {
      if (i === this.tool || !TOOLS3[i]) return;
      this.tool = i;
      this.cmd.engage = false;
      this.cmd.level = TOOLS3[i].def;
      this.c = 0;
      this.grab = null;
      this.lock = null;
      this.temp = 37;
    }
    go(p) {
      this.phaseTimes[this.phase] = this.time - this.phaseStart;
      this.phaseStart = this.time;
      this.phase = p;
      this.ap = {};
      this.on({ kind: "phase", phase: p });
    }
    fault(k) {
      if (k === "link") {
        this.linkOut = 2.5;
        this.say("warn", "Fault injected: control link lost");
      } else if (k === "enc") {
        this.enc.inject(1);
        this.say("warn", "Fault injected: encoder lane B is drifting");
      } else if (k === "sinus" || k === "icp" || k === "dura") this.injectCrisis(k);
      else {
        this.enc.inject(1);
        this.say("warn", "Fault injected: encoder lane B is drifting");
      }
    }
    // [V2] Timed clinical crises (spec item 2): a situation to manage inside a
    // response window, not a fail screen. Resolution is checked in procedure().
    injectCrisis(kind) {
      if (this.crisis) {
        this.say("info", "A crisis is already running");
        return;
      }
      if (kind === "sinus") {
        const pt2 = A.SINUS[2];
        this.tissue.addBleeder(pt2[0], pt2[1], 15, true);
        const b = this.tissue.bleeders[this.tissue.bleeders.length - 1];
        this.crisis = { kind, tLeft: 45, bleeder: b };
        this.say("warn", "CRISIS: venous sinus tear \u2014 brisk bleeding at the posteroinferior margin. Suction, then seal it");
      } else if (kind === "icp") {
        this.patient.swelling = 1;
        this.crisis = { kind, tLeft: 30, actedAt: this.patient.lastActionAt };
        this.say("warn", "CRISIS: brain swelling \u2014 ICP rising, the dura is tense. Anesthesia: pressor or fluids, now");
      } else if (kind === "dura") {
        if (this.phase >= 6) {
          this.nickAt = [0.6, 0.4];
          this.crisis = { kind, tLeft: 60, sealed: 0 };
          this.say("warn", "CRISIS: dura nicked \u2014 clear fluid leaking. Seal it with low-power bipolar");
        } else {
          this.pendingNick = true;
          this.say("warn", "CRISIS armed: a dural nick will declare itself when the dura is exposed");
        }
      }
    }
    step() {
      if (this.mode === 3) return;
      const c = this.cmd;
      if (this.auto) {
        this.autopilot();
        this.autoFrames++;
      }
      let u = clamp3(finite(c.u, 0), -6.6, 6.6), v = clamp3(finite(c.v, 0), -6.6, 6.6);
      const lim = TOOLS3[this.tool];
      c.level = clamp3(finite(c.level, lim.def), 0, lim.max);
      const t = this.time, env = 0.011 * (1 + 0.5 * Math.sin(t * 1.7)) * (this.brace ? 0.35 : 1);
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
      if (!c.engage) this.needRelease = false;
      this.engaged = c.engage && !held && !this.needRelease;
      this.mode = held ? 2 : this.phase || this.engaged || this.marks[0] ? 1 : 0;
      if (this.engaged && !this.wasEng) this.touch();
      const pu = this.pos[0], pv = this.pos[1];
      for (let i = 0; i < SUB; i++) this.dyn(tu, tv, DT / SUB);
      this.effect();
      this.wasEng = this.engaged;
      const du = (this.pos[0] - pu) * 10, dv = (this.pos[1] - pv) * 10, ds = Math.hypot(du, dv);
      const vx = du * HZ2, vy = dv * HZ2, m = this.m, on = this.engaged && this.fn > 0.05;
      for (let k = 0; k < 2; k++) {
        const w = k ? vy : vx;
        this.hp[k] = lerp(this.hp[k], w, 0.12);
        const ac2 = (w - this.pv[k]) * HZ2;
        if (on && (this.tool === T3.scalpel || this.tool === T3.saw)) m.trem = lerp(m.trem, Math.abs(w - this.hp[k]), 4e-3), m.jerk = lerp(m.jerk, Math.abs(ac2 - this.pa[k]) * HZ2 / 1e3, 4e-3);
        this.pa[k] = ac2;
        this.pv[k] = w;
      }
      if (on) {
        m.path += ds;
        m.contact += DT;
        const g = this.tool === T3.cautery || this.tool === T3.suction ? c.level : this.fn;
        if (g > lim.hi * 1.02) m.over += DT;
        if (this.fn > lim.hi * 1.35 && !this.spikeLatch) {
          this.spikeLatch = 1;
          if (this.events.length < 400) this.events.push({ t, kind: "force", text: `${TOOLS3[this.tool].name} force spike ${this.fn.toFixed(1)} N` });
        }
        if (this.fn < lim.hi) this.spikeLatch = 0;
        const allowed = this.tool === PHASES2[this.phase].tool || this.tool === T3.suction || (this.phase === 2 || this.phase === 6 ? this.tool === T3.cautery : false) || this.tool === T3.clip;
        if (!allowed) m.wrongTool += DT;
        m.peak = Math.max(m.peak, this.tool === T3.drill ? 0 : this.fn);
        if (this.tool === T3.scalpel) m.tear = clamp3(m.tear + (this.fn > 2 ? (this.fn - 2) * 14 : -0.4) * DT, 1, 99);
        const W = this.win;
        if (!W.n) {
          W.u = this.pos[0];
          W.v = this.pos[1];
          W.s = 0;
        }
        W.s += ds;
        if (++W.n >= 120) {
          if (W.s > 4) m.econ = lerp(m.econ, clamp3(Math.hypot(this.pos[0] - W.u, this.pos[1] - W.v) * 10 / W.s, 0, 1), 0.15);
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
        this.tissue.bleed(4 * DT);
        this.flapDyn(4 * DT);
      }
      if (this.frame % 24 === 0) this.procedure();
      const b = this.rec.b, r = this.rec.row(), P = this.patient;
      b[r] = t;
      b[r + 1] = this.pos[0] * 10;
      b[r + 2] = this.pos[1] * 10;
      b[r + 3] = this.depth;
      b[r + 4] = this.fn;
      b[r + 5] = this.fs;
      b[r + 6] = this.speed;
      b[r + 7] = this.tool;
      b[r + 8] = this.phase;
      b[r + 9] = +this.engaged;
      b[r + 10] = P.hr;
      b[r + 11] = P.s[1];
      b[r + 12] = P.loss;
      b[r + 13] = this.mode;
      this.frame++;
    }
    get depth() {
      return this.tool === T3.drill ? this.z || 0 : this.tool === T3.scalpel ? this.c : Math.max(0, this.d);
    }
    get layer() {
      return this.tool === T3.drill || this.tool === T3.saw ? boneName(this.z || 0) : this.tool === T3.scalpel ? layerName(this.c) : "";
    }
    dyn(tu, tv, dt) {
      const p = this.pos, w = this.vel, sc = this.tool === T3.scalpel, dr = this.tool === T3.drill;
      if (this.lock) {
        tu = this.lock[0];
        tv = this.lock[1];
      }
      this.speed = Math.hypot(w[0], w[1]);
      let ex = (tu - p[0]) * 10, ey = (tv - p[1]) * 10;
      const cap = this.tool === T3.saw && this.engaged ? 1.2 : 14, e = Math.hypot(ex, ey);
      if (e > cap) {
        ex *= cap / e;
        ey *= cap / e;
      }
      const fsN = sc ? 0.12 * this.fn + 0.045 * this.c : this.tool === T3.saw ? 0.05 * this.fn : 0.04 * this.fn, g = fsN / (this.speed + 2);
      this.fs = fsN * this.speed / (this.speed + 2);
      w[0] += (KV * ex - (BV + g) * w[0]) / M * 1e3 * dt;
      w[1] += (KV * ey - (BV + g) * w[1]) / M * 1e3 * dt;
      p[0] += w[0] * dt / 10;
      p[1] += w[1] * dt / 10;
      const want = this.engaged ? this.tool === T3.suction || this.tool === T3.cautery ? 0.3 : this.tool === T3.probe ? 0.4 : this.cmd.level : 0;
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
        if (this.c < old) this.c += (old - this.c) * Math.min(1, 40 * dt);
      } else if (!this.engaged) this.c = 0;
    }
    touch() {
      const [u, v] = this.pos, t = this.tissue;
      if (this.tool === T3.probe) this.needMark = true;
      if (this.tool === T3.retractor) this.grab = { v: this.cmd.v, f: this.flap, l: this.lift };
      if (this.tool === T3.clip) this.needClip = true;
      if (this.tool === T3.drill) {
        if (this.flap < 0.8) {
          this.m.wrong++;
          this.say("warn", "Raise the scalp flap before drilling");
          this.cmd.engage = this.engaged = false;
        } else {
          let q = [this.cmd.u, this.cmd.v];
          for (const b of A.BURRS) if (Math.hypot(b[0] - q[0], b[1] - q[1]) < 0.5) q = b;
          this.lock = q;
          this.z = t.at(t.bone, q[0], q[1]);
          this.through = this.z >= this.boneMM;
        }
      }
    }
    effect() {
      const t = this.tissue, [u, v] = this.pos, m = this.m, on = this.engaged && this.fn > 0.02;
      if (!this.engaged) {
        this.lock = null;
        if (this.tool === T3.drill) this.z = 0;
      }
      if (this.tool === T3.probe && this.needMark && this.fn > 0.2 && this.speed < 60) {
        this.needMark = false;
        if (this.phase > 0) return;
        const i = this.marks[0] ? 1 : 0;
        let e;
        if (!i) e = Math.hypot(u - A.PTERION[0], v - A.PTERION[1]) * 10;
        else {
          A.nearest(A.TEMPORAL_LINE, u, v);
          e = A.nearest.d * 10;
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
      if (this.tool === T3.scalpel && on && this.fs > 0.95 && this.speed > 1) {
        t.stamp(t.blood, u, v, 0.3, (x, q) => Math.min(1, x + (1 - q) * 0.05));
        if (m.tear > 55 && this.time - (this.shearBledAt || -9) > 5) {
          this.shearBledAt = this.time;
          t.addBleeder(u, v, 3.5, false);
          this.say("warn", "Shear tore the scalp edge: a new bleeder. Suction and bipolar before you go on");
        }
      }
      if (this.tool === T3.scalpel && on && this.flap < 0.02 && this.c > 0.05 && this.speed > 1) {
        t.incise(u, v, this.c);
        A.nearest(A.INCISION, u, v);
        m.dev2 += A.nearest.d ** 2 * 100;
        m.devN++;
        if (this.c > m.deep) {
          m.deep = this.c;
          if (this.c > 4.8 && !this.deepSaid) {
            this.deepSaid = 1;
            this.say("warn", "Too deep: blade has reached the pericranium");
          }
        }
      }
      if (this.tool === T3.suction && on) t.stamp(t.blood, u, v, 0.55, (x, q) => x * (1 - 0.05 * this.cmd.level / 120 * (1 - q * q)));
      if (this.tool === T3.cautery) {
        this.temp += (on ? this.cmd.level * 2.2 * DT : 0) - (this.temp - 37) / 0.9 * DT;
        if (on) {
          let best = null, bd = 0.55;
          for (const b of t.bleeders) {
            const d = Math.hypot(b.u - u, b.v - v);
            if (b.on && d < bd) {
              bd = d;
              best = b;
            }
          }
          this.target = best;
          if (best && this.temp > 60) {
            best.dose += DT;
            if (best.dose > 0.7) {
              best.on = false;
              best.how = "sealed";
              t.stamp(t.char, best.u, best.v, 0.17, (x, q) => Math.max(x, 0.75 * (1 - q)));
              this.say("good", `Bleeder sealed, ${t.bleeders.filter((b) => b.on).length} left`);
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
      if (this.tool === T3.clip && this.needClip && on) {
        this.needClip = false;
        const k = A.nearest(A.INCISION, u, v);
        if (A.nearest.d < 0.7 && this.prog.cut > 0.3) {
          const p = A.INCISION[k];
          this.clips.push({ u: p[0], v: p[1], k });
          let n = 0;
          for (const b of t.bleeders) if (b.on && !b.deep && Math.hypot(b.u - p[0], b.v - p[1]) < 0.7) {
            b.on = false;
            b.how = "clipped";
            n++;
          }
          this.say(n ? "good" : "info", n ? `Clip placed, ${t.bleeders.filter((b) => b.on).length} bleeders left` : "Clip placed, no bleeder under it");
        } else this.say("info", "Clips grip the cut scalp edge");
      }
      if (this.tool === T3.retractor && this.grab && this.engaged) {
        const dv = this.grab.v - this.cmd.v;
        if (this.phase >= 3 && this.flap < 0.97) this.flapT = clamp3(this.grab.f + dv / 3.6, 0, 1);
        else if (this.phase === 5 && this.prog.kerf > 0.985) this.lift = Math.max(this.lift, clamp3(this.grab.l + Math.abs(dv) / 2.2, 0, 1));
        else if (this.phase < 3 && !this.retSaid) {
          this.retSaid = 1;
          this.say("info", "Finish the incision and stop the bleeding before lifting the flap");
        }
      } else this.grab = null;
      if ((this.tool === T3.drill || this.tool === T3.saw || this.tool === T3.cautery) && on) {
        const hot = this.tool === T3.cautery ? this.temp > 60 : true;
        if (hot) {
          A.nearest(A.MMA, u, v);
          const dM = A.nearest.d;
          A.nearest(A.SINUS, u, v);
          const dS = A.nearest.d;
          const d = Math.min(dM, dS), which = dM < dS ? "middle meningeal artery" : "sigmoid sinus";
          if (d < 0.38) {
            m.nofly += DT;
            if (!this.noflySaid || this.time - this.noflySaid > 6) {
              this.noflySaid = this.time;
              this.say("warn", `Close to the ${which}: ${Math.round(d * 10)} mm. The radar corridor exists for this`);
            }
          }
          if (this.tool === T3.drill && dM < 0.16 && !this.mmaHit) {
            this.mmaHit = true;
            t.addBleeder(u, v, 9, true);
            this.say("warn", "The bit found the middle meningeal artery. That bleeding is on you \u2014 control it");
            if (this.events.length < 400) this.events.push({ t: this.time, kind: "nofly", text: "MMA struck by drill" });
          }
        }
      }
      if (this.tool === T3.drill && this.lock && on) {
        const F = this.fn;
        if (!this.through) {
          this.z += Math.max(0, F - 2) * 0.12 / boneHard(this.z) * DT;
          if (this.z >= this.boneMM) {
            this.through = true;
            this.say("good", this.assist.clutch ? "Breakthrough: clutch released the bit" : "Breakthrough: ease off now");
          }
        } else if (!this.assist.clutch) {
          this.z += F * 0.35 * DT;
          if (this.z > 8 && !this.hitDura) {
            this.hitDura = 1;
            m.dura++;
            this.patient.s[4] = 1;
            this.say("warn", "Bit plunged into the dura");
          }
        }
        if (this.frame % 4 === 0) t.bore(this.lock[0], this.lock[1], Math.min(this.z, 7.9));
      }
      if (this.tool === T3.saw && on) {
        if (this.phase < 5) {
          if (!this.sawSaid) {
            this.sawSaid = 1;
            this.say("info", "The craniotome footplate needs burr holes first");
          }
        } else {
          this.z = 6.5;
          if (t.maxNear(t.bone, u, v, 0.24) >= this.boneMM - 0.1) {
            t.kerf(u, v);
            A.nearest(A.KERF, u, v);
            m.dev2 += A.nearest.d ** 2 * 100;
            m.devN++;
          } else if (!this.sawHole) {
            this.sawHole = 1;
            this.say("info", "Start inside a burr hole so the footplate can pass under the bone");
          }
        }
      }
    }
    flapDyn(dt) {
      if (this.lift > 0 && this.lift < 1 && this.caseDef.duraAdh > 0) this.lift = Math.max(0, this.lift - dt * 0.12 * this.caseDef.duraAdh * (this.grab ? 0 : 1));
      if (this.flap > 0.9 && !this.grab) this.flapT = 1;
      const e = this.flapT - this.flap;
      this.tension = this.grab && this.phase === 3 ? 4.2 * Math.abs(e) + 0.5 : 0;
      this.flapV += (38 * e - 11 * this.flapV) * dt;
      this.flap = clamp3(this.flap + this.flapV * dt, 0, 1.03);
      if (this.tension > 3.2) {
        this.m.tears += dt;
        this.m.tear = clamp3(this.m.tear + 30 * dt, 1, 99);
        if (!this.tearSaid) {
          this.tearSaid = 1;
          this.say("warn", "Flap tension is high: pull more slowly");
        }
      }
      if (this.lift > 0.55 && !this.grab) this.lift = Math.min(1, this.lift + dt * 1.2);
    }
    procedure() {
      const t = this.tissue, p = this.prog;
      if (this.crisis) {
        const cr = this.crisis;
        cr.tLeft -= 0.1;
        let done = false;
        if (cr.kind === "sinus") done = !cr.bleeder.on;
        else if (cr.kind === "icp") done = this.patient.lastActionAt > cr.actedAt && this.patient.map > 62;
        else if (cr.kind === "dura") {
          if (this.nickAt && this.tool === T3.cautery && this.engaged && this.cmd.level <= 22 && Math.hypot(this.pos[0] - this.nickAt[0], this.pos[1] - this.nickAt[1]) < 0.6) cr.sealed += 0.1;
          done = cr.sealed >= 1.2;
        }
        if (done) {
          this.m.crisisHit++;
          this.say("good", `Crisis managed: ${cr.kind === "sinus" ? "sinus sealed" : cr.kind === "icp" ? "pressure restored" : "dura sealed"} with ${Math.max(0, cr.tLeft).toFixed(0)} s to spare`);
          if (this.events.length < 400) this.events.push({ t: this.time, kind: "crisis", text: "Crisis managed: " + cr.kind });
          this.crisis = null;
          if (cr.kind === "dura") this.nickAt = null;
        } else if (cr.tLeft <= 0) {
          this.m.crisisMiss++;
          this.say("warn", `Crisis window missed: ${cr.kind}. The patient carries that`);
          if (this.events.length < 400) this.events.push({ t: this.time, kind: "crisis", text: "Crisis window missed: " + cr.kind });
          if (cr.kind === "icp") this.patient.swelling = 1;
          this.crisis = null;
        }
      }
      if (this.clot && this.phase === 6 && t.wetInFlap() < 0.35) this.clot = 0;
      if (this.phase <= 2) {
        let n = 0;
        for (let i = 0; i < 160; i++) {
          const c = A.INCISION[i], d = t.maxNear(t.cut, c[0], c[1], 0.3);
          if (d > 3.4) n++;
          const s = this.sites.indexOf(i);
          if (s >= 0 && d > 2.4 && !this.opened.has(i)) {
            this.opened.add(i);
            const a = A.flapEdge(i / 159, 0);
            const j = Math.min(158, Math.max(1, i)), q = A.INCISION[j + 1], r = A.INCISION[j - 1], l = Math.hypot(q[0] - r[0], q[1] - r[1]);
            t.addBleeder(c[0] - (q[1] - r[1]) / l * 0.16, c[1] + (q[0] - r[0]) / l * 0.16, 3 + 6 * this.rng.next(), false);
          }
        }
        p.cut = n / 160;
      }
      if (this.phase === 4) {
        let n = 0;
        for (let i = 0; i < 4; i++) {
          this.burr[i] = t.at(t.bone, ...A.BURRS[i]);
          if (this.burr[i] >= this.boneMM - 0.05) n++;
        }
        p.burr = n / 4;
      }
      if (this.phase === 5) {
        let n = 0;
        for (const c of A.KERF) if (t.maxNear(t.bone, c[0], c[1], 0.2) >= 6.4) n++;
        p.kerf = n / 160;
        if (p.kerf > 0.985 && !this.kerfSaid) {
          this.kerfSaid = 1;
          this.say("good", "Bone flap is free: take the retractor and drag it off");
        }
      }
      const act = t.bleeders.filter((b) => b.on).length;
      if (this.phase === 0 && this.marks[1]) this.go(1);
      else if (this.phase === 1 && p.cut > 0.945) {
        this.say("good", "Incision complete through skin and galea");
        this.go(2);
      } else if (this.phase === 2 && !act) this.go(3);
      else if (this.phase === 3 && this.flap > 0.93 && !this.grab) {
        this.say("good", "Flap held by the second arm");
        this.go(4);
      } else if (this.phase === 4 && p.burr === 1 && !this.engaged) this.go(5);
      else if (this.phase === 5 && this.lift >= 1) {
        this.go(6);
        const bf = this.caseDef.bleedScale;
        t.addBleeder(-1.1, 0.9, 2.4 * bf, true);
        t.addBleeder(0.5, -0.35, 3 * bf, true);
        t.addBleeder(1.2, 1, 2 * bf, true);
        if (this.caseDef.duralBleeders > 3) t.addBleeder(-0.3, 1.6, 2.6 * bf, true);
        if (this.caseDef.clot) {
          this.clot = 1;
          for (let i = 0; i < 260; i++) {
            const a = this.rng.next() * 6.283, r = this.rng.next() * 1.9;
            t.stamp(t.blood, Math.cos(a) * r, 0.15 + Math.sin(a) * r * 0.8, 0.3, (x, q) => Math.min(1, x + (1 - q) * 0.5));
          }
          this.say("info", "A dark clot covers the dura. Suction it clear, gently");
        }
        if (this.pendingNick && !this.crisis) {
          this.pendingNick = false;
          this.nickAt = [0.6, 0.4];
          this.crisis = { kind: "dura", tLeft: 60, sealed: 0 };
          this.say("warn", "CRISIS: the dura is nicked \u2014 clear fluid leaking. Seal it with low-power bipolar");
        }
      } else if (this.phase === 6 && !act && t.wetInFlap() < 0.06) this.finish();
    }
    finish() {
      if (this.mode === 3) return;
      this.auto = false;
      this.done = this.phase >= 6;
      this.go(7);
      this.mode = 3;
    }
    pose() {
      const inBone = this.flap > 0.5 && A.insideFlap(this.pos[0], this.pos[1]), base = inBone ? this.lift > 0.5 && A.insideBone(this.pos[0], this.pos[1]) ? A.DURA : A.BONE_TOP : 0;
      this.base = lerp(this.base ?? base, base, 0.08);
      const p = A.uvPoint(this.pos[0], this.pos[1], this.base, this.tip);
      A.normalAt(p, this.nrm);
      const n = this.nrm, z = this.tool === T3.drill && this.engaged ? this.z || 0 : this.d;
      for (let i = 0; i < 3; i++) p[i] -= n[i] * z / 10;
      const lean = this.tool === T3.drill ? 0.12 : this.tool === T3.saw ? 0.3 : 0.85, Y = [0, 0, 0], X = [0, 0, 0];
      for (let i = 0; i < 3; i++) {
        Y[i] = n[i] + lean * (0.8 * A.U0[i] + 0.5 * A.V0[i]);
        X[i] = this.tan[0] * A.U0[i] + this.tan[1] * A.V0[i];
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
    // Where the next action belongs, for the guide ring.
    target_uv() {
      const t = this.tissue, near = (C, f, r, z) => {
        const k = A.nearest(C, this.pos[0], this.pos[1]), n = C.length;
        for (let j = 0; j < n; j++) {
          const i = (k + j) % n;
          if (t.maxNear(f, C[i][0], C[i][1], r) < z) return C[i];
        }
        return null;
      };
      if (this.phase === 0) return this.marks[0] ? A.TEMPORAL_LINE[26] : A.PTERION;
      if (this.phase === 1) return near(A.INCISION, t.cut, 0.3, 3.4);
      if (this.phase === 2 || this.phase === 6) {
        const b = t.bleeders.find((b2) => b2.on);
        return b ? [b.u, b.v] : null;
      }
      if (this.phase === 3) return [0, 2.4 - 3.6 * this.flap];
      if (this.phase === 4) {
        const i = this.burr.findIndex((z) => z < this.boneMM - 0.05);
        return i < 0 ? null : A.BURRS[i];
      }
      if (this.phase === 5) return this.prog.kerf > 0.985 ? [0, 0.3] : near(A.KERF, t.bone, 0.2, 6.4);
      return null;
    }
    // Autopilot: flies the current step through the same input path as a human hand.
    autopilot() {
      const a = this.ap, c = this.cmd, t = this.tissue, goto = (u, v, s) => {
        const du = u - c.u, dv = v - c.v, l = Math.hypot(du, dv), k = Math.min(1, s * DT / (l || 1));
        c.u += du * k;
        c.v += dv * k;
        return l < 0.02 && Math.hypot(this.pos[0] - u, this.pos[1] - v) < 0.08;
      };
      const use = (i) => {
        if (this.tool !== i) {
          this.pick(i);
          a.st = 0;
        }
      };
      a.st ??= 0;
      a.w = (a.w || 0) + 1;
      if (this.phase === 0) {
        use(T3.probe);
        const g = this.marks[0] ? A.TEMPORAL_LINE[26] : A.PTERION;
        if (this.speed < 1 && goto(...g, 7)) {
          if (a.w > 110) {
            c.engage = !c.engage;
            a.w = 0;
          }
        } else {
          goto(...g, 7);
          if (Math.hypot(c.u - g[0], c.v - g[1]) > 0.1) c.engage = false;
        }
      } else if (this.phase === 1) {
        use(T3.scalpel);
        c.level = 1.45;
        if (!a.st) {
          c.engage = false;
          a.i = 0;
          if (goto(...A.INCISION[0], 8) && this.speed < 2) {
            a.st = 1;
            c.engage = true;
            a.w = 0;
          }
        } else if (a.w > 60) {
          if (goto(...A.INCISION[a.i | 0], 2.7) || Math.hypot(c.u - A.INCISION[a.i | 0][0], c.v - A.INCISION[a.i | 0][1]) < 0.05) {
            if (a.i < 159) a.i++;
            else if (a.w > 100) {
              a.e = (a.e || 0) + 1;
              if (a.e > 40) {
                a.e = 0;
                a.st = 0;
              }
            }
          }
        }
      } else if (this.phase === 2 || this.phase === 6) {
        const b = t.bleeders.find((b2) => b2.on);
        if (b) {
          use(T3.cautery);
          c.level = 25;
          if (goto(b.u, b.v, 9)) c.engage = true;
          else if (Math.hypot(b.u - c.u, b.v - c.v) > 0.1) c.engage = false;
          a.s = 0;
        } else {
          use(T3.suction);
          c.engage = true;
          a.s = (a.s || 0) + DT;
          const w = a.s * 0.16 % 1, r = Math.floor(w * 12);
          goto((r & 1 ? 1 : -1) * 2.7, 2.4 - r * 0.4, 9);
        }
      } else if (this.phase === 3) {
        use(T3.retractor);
        if (!a.st) {
          if (goto(0, 2.4, 8)) {
            c.engage = true;
            a.st = 1;
            a.w = 0;
          }
        } else if (a.w > 50) {
          if (goto(0, -1.6, 1.7) || this.flap > 0.96) c.engage = false;
        }
      } else if (this.phase === 4) {
        use(T3.drill);
        c.level = 10;
        const i = this.burr.findIndex((z) => z < this.boneMM - 0.05);
        if (i < 0) {
          c.engage = false;
          return;
        }
        if (c.engage) {
          if (this.through) {
            c.engage = false;
            a.w = 0;
          }
        } else if (a.w > 40 && goto(...A.BURRS[i], 7)) c.engage = true;
      } else if (this.phase === 5) {
        if (this.prog.kerf <= 0.985) {
          use(T3.saw);
          if (!a.st) {
            a.i = 0;
            c.engage = false;
            if (goto(...A.KERF[0], 7)) {
              a.st = 1;
              c.engage = true;
              a.w = 0;
            }
          } else if (a.w > 60) {
            const k = A.KERF[(a.i | 0) % 160];
            goto(...k, 1.9);
            if (Math.hypot(this.pos[0] - k[0], this.pos[1] - k[1]) < 0.2) a.i++;
          }
        } else {
          use(T3.retractor);
          if (!a.st) {
            if (goto(0, 0.3, 7)) {
              c.engage = true;
              a.st = 1;
              a.w = 0;
            }
          } else if (a.w > 50 && goto(0, 2.6, 2)) c.engage = false;
        }
      }
    }
    // Technique score: the five OSATS domains (Howard's spec, item 3), computed from
    // the recording. Modelled on OSATS scales; not a validated assessment.
    score() {
      const m = this.m, P = this.patient, f = (x) => clamp3(x, 0, 5), dev = m.devN ? Math.sqrt(m.dev2 / m.devN) : 0, over = m.contact ? m.over / m.contact : 0;
      const wrongToolPct = m.contact ? m.wrongTool / m.contact : 0;
      const s = [
        ["Respect for Tissue", f(5 - 14 * over - 2 * Math.max(0, m.deep - 4.8) - m.chars - 1.5 * m.tears - 3 * m.dura - 0.8 * m.nofly), `${(over * 100).toFixed(0)}% of contact over the force limit, deepest cut ${m.deep.toFixed(1)} mm, ${m.nofly.toFixed(0)} s inside a no-fly margin`],
        ["Time and Motion", f(5.6 - Math.max(0, this.time - 120) / 110 - 3 * Math.max(0, 0.85 - m.econ)), `${(m.econ * 100).toFixed(0)}% path economy, ${Math.floor(this.time / 60)} min ${Math.floor(this.time % 60)} s on the clock`],
        ["Instrument Handling", f(5.4 - 0.2 * m.trem - 0.06 * m.jerk - 22 * wrongToolPct), `Tremor index ${m.trem.toFixed(2)} mm/s, jerk ${m.jerk.toFixed(2)} m/s\xB3, wrong instrument in hand ${(wrongToolPct * 100).toFixed(0)}% of contact`],
        ["Flow of Operation", f(5 - 0.3 * m.wrong - 1.2 * m.crisisMiss + 0.4 * m.crisisHit - Math.max(0, P.hypoTime - 20) / 25), `${m.wrong} wrong moves, crises ${m.crisisHit} managed / ${m.crisisMiss} missed, ${P.hypoTime.toFixed(0)} s under a MAP of 65`],
        ["Knowledge of Procedure", f(5 - 0.25 * m.wrong - 0.06 * m.landmark.reduce((a, b) => a + b, 0) - 2 * m.dura - (this.mmaHit ? 1.5 : 0)), `${dev.toFixed(1)} mm RMS from the planned line, landmarks ${m.landmark.map((x) => x.toFixed(1)).join(" / ") || "\u2014"} mm${this.mmaHit ? ", MMA struck" : ""}`],
        ["Bleeding Control (house scale)", f(5.3 - P.loss / (this.caseDef.volume / 5e3 * 45)), `${P.loss.toFixed(0)} mL lost of a ${(this.caseDef.volume / 1e3).toFixed(1)} L blood volume`]
      ];
      const core = s.slice(0, 5);
      return { rows: s, pct: core.reduce((a, r) => a + r[1], 0) * 4 * (this.mode === 3 && !this.done ? (this.stopAt || 0) / 7 : 1) };
    }
    hash() {
      let h = crc32(new Uint8Array(this.rec.b.buffer, 0, Math.min(this.rec.n, this.rec.cap) * this.rec.w * 4));
      return h.toString(16).padStart(8, "0");
    }
  }
  function selfTest2() {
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
    const run = () => {
      const s = new Sim2(42, { cap: 1400 });
      s.phase = 1;
      s.auto = true;
      for (let i = 0; i < 1400; i++) s.step();
      return s;
    }, a = run(), b = run();
    T_("Tissue model", a.c > 3.3 && a.c < 4.2, `1.45 N slices to ${a.c.toFixed(2)} mm`);
    T_("Determinism", a.hash() === b.hash(), `two runs, same hash ${a.hash()}`);
    return R;
  }
  return { TOOLS: TOOLS3, T: T3, PHASES: PHASES2, MODES: MODES2, Sim: Sim2, selfTest: selfTest2, CASES, CASE_LIST };
})();

// build/surgery-focus/scene.js
import THREE2 from "./surgery-three.js";

// build/surgery-focus/rig.js
import THREE from "./surgery-three.js";
var RIG = (() => {
  const { clamp: clamp3, lerp } = FSW;
  const { TOOLS: TOOLS3, T: T3 } = SIM;
  const steel = new THREE.MeshPhysicalMaterial({ color: 13226198, metalness: 1, roughness: 0.27, clearcoat: 0.3 });
  const satin = new THREE.MeshStandardMaterial({ color: 10068907, metalness: 0.95, roughness: 0.48 });
  const dark = new THREE.MeshStandardMaterial({ color: 2568764, metalness: 0.5, roughness: 0.5 });
  const shell = new THREE.MeshPhysicalMaterial({ color: 14673642, metalness: 0.05, roughness: 0.35, clearcoat: 0.6 });
  const blue = new THREE.MeshPhysicalMaterial({ color: 2060213, roughness: 0.4, clearcoat: 0.4 });
  const glow = new THREE.MeshStandardMaterial({ color: 731706, emissive: 5622015, emissiveIntensity: 1.4 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    return o;
  };
  const cyl = (r0, r1, h, m, y, s = 24) => mesh(new THREE.CylinderGeometry(r1, r0, h, s), m, 0, y + h / 2, 0);
  const tube = (pts2, r, m, n = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2.map((p) => new THREE.Vector3(...p))), n, r, 12), m);
  const joint = (name, parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    g.userData.joint = true;
    parent.add(g);
    return g;
  };
  function instrument(id) {
    const root = new THREE.Group(), pivot = joint("pivot", root), wrist = joint("wrist", pivot), tip = joint("tip", wrist), J = { pivot, wrist, tip };
    if (id === "probe") {
      wrist.add(cyl(0.02, 0.09, 4, steel, 0), cyl(0.2, 0.2, 7, satin, 4), mesh(new THREE.SphereGeometry(0.05), glow));
      for (const [x, y] of [[-1, 10.5], [1, 10.5], [0, 12]]) wrist.add(mesh(new THREE.SphereGeometry(0.28, 20, 14), shell, x, y, 0));
      wrist.add(mesh(new THREE.BoxGeometry(2, 0.1, 0.1), dark, 0, 10.5, 0), cyl(0.05, 0.05, 1.2, dark, 10.8));
    }
    if (id === "scalpel") {
      const s = new THREE.Shape();
      s.moveTo(-0.02, 0);
      s.bezierCurveTo(0.25, 0.12, 0.42, 0.5, 0.42, 1.1);
      s.lineTo(0.36, 2.5);
      s.lineTo(-0.16, 2.7);
      s.lineTo(-0.16, 1.4);
      s.lineTo(-0.02, 0);
      const b2 = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.02, bevelSegments: 2, curveSegments: 24 });
      b2.translate(0, 0, -0.0125);
      tip.add(mesh(b2, steel));
      const h = new THREE.Shape();
      h.moveTo(-0.12, 1.7);
      h.lineTo(0.24, 1.7);
      h.lineTo(0.42, 3.1);
      h.lineTo(0.46, 12.4);
      h.quadraticCurveTo(0.13, 13, -0.2, 12.4);
      h.lineTo(-0.22, 3.1);
      h.lineTo(-0.12, 1.7);
      const g = new THREE.ExtrudeGeometry(h, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 });
      g.translate(0, 0, -0.08);
      wrist.add(mesh(g, satin));
      for (let i = 0; i < 11; i++) wrist.add(mesh(new THREE.BoxGeometry(0.74, 0.1, 0.36), steel, 0.12, 3.6 + i * 0.24, 0));
      wrist.add(mesh(new THREE.BoxGeometry(0.09, 0.85, 0.29), dark, 0.1, 2.35, 0));
    }
    if (id === "suction") wrist.add(tube([[0, 0, 0], [0, 2.4, 0], [0.15, 4.2, 0], [0.9, 6, 0], [1.6, 8.5, 0]], 0.13, steel, 60), tube([[1.6, 8.4, 0], [1.9, 9.6, 0], [2.3, 11.5, 0], [2.6, 14, 0.5]], 0.27, shell), mesh(new THREE.TorusGeometry(0.14, 0.035, 10, 24).rotateX(Math.PI / 2), steel));
    if (id === "cautery") {
      for (const k of [-1, 1]) {
        const j = joint(k < 0 ? "tineL" : "tineR", wrist, 0, 9, 0);
        j.add(tube([[k * 0.02, -9, 0], [k * 0.1, -7.4, 0], [k * 0.42, -5, 0], [k * 0.3, -1, 0], [0, 0, 0]], 0.085, blue), tube([[k * 0.02, -9, 0], [k * 0.05, -8.4, 0], [k * 0.09, -7.7, 0]], 0.07, steel, 12));
        J[k < 0 ? "l" : "r"] = j;
      }
      wrist.add(cyl(0.28, 0.22, 2.4, blue, 8.8), cyl(0.1, 0.1, 3, dark, 11));
    }
    if (id === "clip") {
      for (const k of [-1, 1]) {
        const j = joint(k < 0 ? "jawL" : "jawR", wrist, 0, 4, 0);
        j.add(tube([[k * 0.05, -4, 0], [k * 0.22, -3, 0], [k * 0.12, -0.6, 0], [0, 0, 0], [-k * 0.3, 1.5, 0], [-k * 0.9, 5.4, 0]], 0.11, steel, 50), mesh(new THREE.TorusGeometry(0.62, 0.1, 12, 32), steel, -k * 1.25, 6.1, 0));
        J[k < 0 ? "l" : "r"] = j;
      }
      wrist.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 20).rotateX(Math.PI / 2), satin, 0, 4, 0));
    }
    if (id === "retractor") {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.34;
        tip.add(tube([[x, 0, 0.12], [x, -0.12, -0.12], [x, 0.25, -0.3], [x, 1.1, -0.2], [x * 0.75, 1.8, 0]], 0.055, steel, 24));
      }
      wrist.add(mesh(new THREE.BoxGeometry(1.1, 0.5, 0.16), steel, 0, 2, 0), tube([[0, 2.1, 0], [0, 4, 0], [0, 7, 0]], 0.16, satin), mesh(new THREE.BoxGeometry(0.75, 5.5, 0.22), satin, 0, 9.4, 0));
    }
    if (id === "drill") {
      const s = joint("spindle", wrist);
      s.add(cyl(0.12, 0.54, 0.55, steel, 0), cyl(0.54, 0.54, 0.9, satin, 0.55), cyl(0.2, 0.2, 2, steel, 1.45));
      for (let i = 0; i < 4; i++) {
        const f = mesh(new THREE.BoxGeometry(0.06, 0.7, 0.5), dark, 0, 0.75, 0);
        f.rotation.y = i * Math.PI / 4;
        s.add(f);
      }
      J.spin = s;
      wrist.add(cyl(0.5, 0.72, 1, dark, 3.2), cyl(0.72, 0.72, 5, shell, 4.2), cyl(0.74, 0.74, 0.25, glow, 5), cyl(0.6, 0.6, 1.8, dark, 9.2));
    }
    if (id === "saw") {
      const s = joint("spindle", wrist);
      s.add(cyl(0.1, 0.1, 1.6, steel, 0));
      J.spin = s;
      wrist.add(mesh(new THREE.BoxGeometry(0.5, 0.08, 0.22), steel, 0.08, -0.1, 0), mesh(new THREE.BoxGeometry(0.08, 1.6, 0.2), steel, -0.2, 0.7, 0), cyl(0.3, 0.55, 1, dark, 1.5), cyl(0.55, 0.62, 6, shell, 2.5), cyl(0.64, 0.64, 0.25, glow, 3.2));
    }
    root.traverse((o) => {
      if (o.isMesh) o.receiveShadow = true;
    });
    return { root, J };
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), Yv = new THREE.Vector3(0, 1, 0);
  const span = (o, p, q) => {
    o.position.copy(p);
    o.quaternion.setFromUnitVectors(Yv, c.copy(q).sub(p).normalize());
  };
  class Arm {
    constructor(scene, base, pole, L1 = 13, L2 = 13) {
      Object.assign(this, { base: new THREE.Vector3(...base), pole: new THREE.Vector3(...pole).normalize(), L1, L2, elbow: new THREE.Vector3(), wrist: new THREE.Vector3(...base).add(new THREE.Vector3(0, -8, 4)), goal: new THREE.Vector3() });
      const link = (l, r0, r1) => {
        const g = new THREE.Group();
        g.add(cyl(r0, r1, l, shell, 0), mesh(new THREE.SphereGeometry(r0 * 1.12, 28, 20), dark), cyl(r0 * 1.03, r0 * 1.03, 0.22, glow, l * 0.16));
        scene.add(g);
        return g;
      };
      this.up = link(L1, 1.25, 0.95);
      this.fore = link(L2, 0.95, 0.6);
      this.cuff = new THREE.Group();
      this.cuff.add(mesh(new THREE.SphereGeometry(0.68, 24, 18), dark), mesh(new THREE.TorusGeometry(0.95, 0.13, 12, 40), satin), mesh(new THREE.TorusGeometry(0.78, 0.1, 12, 40).rotateY(Math.PI / 2), satin));
      scene.add(this.cuff);
    }
    solve(target, k = 1) {
      this.wrist.lerp(target, k);
      const d0 = a.copy(this.wrist).sub(this.base).length(), d = clamp3(d0, Math.abs(this.L1 - this.L2) + 0.1, this.L1 + this.L2 - 0.05);
      a.normalize();
      const x = (d * d + this.L1 * this.L1 - this.L2 * this.L2) / (2 * d), h = Math.sqrt(Math.max(0, this.L1 * this.L1 - x * x));
      b.copy(this.pole).addScaledVector(a, -this.pole.dot(a)).normalize();
      this.elbow.copy(this.base).addScaledVector(a, x).addScaledVector(b, h);
      span(this.up, this.base, this.elbow);
      span(this.fore, this.elbow, this.wrist);
      this.cuff.position.copy(this.wrist);
      this.cuff.quaternion.copy(this.fore.quaternion);
    }
  }
  class Instruments {
    constructor(head) {
      this.set = TOOLS3.map((t) => {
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
        const o = (1 - this.close) * (sim2.tool === T3.clip ? 0.13 : 0.05);
        J.l.rotation.z = -o;
        J.r.rotation.z = o;
      }
      if (J.spin && sim2.engaged) J.spin.rotation.y += dt * 60;
      if (sim2.tool === T3.scalpel) J.wrist.rotation.z = -sim2.fn * 0.02;
      return s;
    }
  }
  const FLAP_JOINTS = 7, SHARE = [0, 1.25, 0.95, 0.4, 0.12, 0.06, 0], AT = [0, 0.05, 0.16, 0.3, 0.47, 0.65, 0.83];
  function flapSkeleton() {
    const bones = [], p = [0, 0, 0];
    let prev = null;
    for (let i = 0; i < FLAP_JOINTS; i++) {
      A.uvPoint(0, A.FLAP.v0 + A.FLAP.h * AT[i], 0.2, p);
      const B = new THREE.Bone();
      B.name = "flap" + i;
      const w = new THREE.Vector3(...p);
      B.position.copy(prev ? w.clone().sub(prev.userData.w) : w);
      B.userData.w = w;
      if (prev) prev.add(B);
      bones.push(B);
      prev = B;
    }
    return bones;
  }
  const U = new THREE.Vector3(...A.U0);
  function poseFlap(bones, open, vel) {
    for (let i = 0; i < bones.length; i++) {
      const f = clamp3(open * 1.35 - i * 0.05, 0, 1);
      bones[i].quaternion.setFromAxisAngle(U, SHARE[i] * f + clamp3(-vel * 0.05 * i / 6, -0.12, 0.12));
    }
  }
  return { Arm, Instruments, FLAP_JOINTS, flapSkeleton, poseFlap, SHARE, AT };
})();

// build/surgery-focus/scene.js
var SCN = (() => {
  const { RoomEnvironment } = THREE2;
  const { N, SPAN, HALF } = TIS;
  const { T: T3 } = SIM;
  const { Arm, Instruments, flapSkeleton, poseFlap, AT } = RIG;
  const { clamp: clamp3, lerp } = FSW;
  const TONES2 = ["#6b4330", "#8d5b3f", "#b9835f", "#e0ad8a"];
  const NOISE = `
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
vec4 field(){return texture2D(uField,vP/${SPAN.toFixed(1)}+.5);}
float inFlap(vec2 p,float g){vec2 q=vec2(abs(p.x)/(${A.FLAP.a}+g),(p.y+${-A.FLAP.v0})/(${A.FLAP.h}+g));return p.y>${A.FLAP.v0.toFixed(2)}?pow(q.x,${A.FLAP.n})+pow(max(q.y,0.),${A.FLAP.n}):9.;}
float inBone(vec2 p){return pow(abs(p.x)/${A.BONE.a},${A.BONE.n})+pow(abs(p.y-${A.BONE.v0})/${A.BONE.b},${A.BONE.n});}
`;
  const SKIN = `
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
  class Stage2 {
    constructor(canvas) {
      const r = this.r = new THREE2.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE2.PCFSoftShadowMap;
      r.toneMapping = THREE2.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.02;
      const s = this.scene = new THREE2.Scene();
      s.background = new THREE2.Color(793639);
      s.fog = new THREE2.Fog(793639, 42, 90);
      const pm = new THREE2.PMREMGenerator(r);
      s.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
      s.environmentIntensity = 0.38;
      this.cam = new THREE2.PerspectiveCamera(31, 1, 1, 200);
      this.view = { yaw: 0.1, pitch: 0.03, dist: 31, x: 0.9, y: -1.1 };
      this.eye = { ...this.view };
      const key = this.key = new THREE2.SpotLight(16774114, 2350, 0, 0.42, 0.55, 1.9);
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
      const fill = new THREE2.DirectionalLight(10275071, 0.55);
      fill.position.set(20, 4, 18);
      s.add(fill);
      const rim = new THREE2.DirectionalLight(8376575, 1.1);
      rim.position.set(-14, 10, -16);
      s.add(rim);
      const head = this.head = new THREE2.Group();
      head.rotation.set(-0.42, -0.06, -0.2);
      s.add(head);
      this.U = { uField: { value: null }, uTone: { value: new THREE2.Color(TONES2[1]) }, uTime: { value: 0 }, uOpen: { value: 0 }, uLift: { value: 0 }, uMarks: { value: null }, uPulse: { value: 0 }, uBMarks: { value: null } };
      this.tex = new THREE2.DataTexture(new Uint8Array(N * N * 4), N, N, THREE2.RGBAFormat);
      this.tex.minFilter = this.tex.magFilter = THREE2.LinearFilter;
      this.U.uField.value = this.tex;
      this.buildMarks();
      this.buildPatient();
      this.buildDrape();
      this.buildProps();
      this.inst = new Instruments(head);
      this.right = new Arm(s, [19, 13, 1], [0.4, 0.6, -0.6]);
      this.left = new Arm(s, [-20, -3, -2], [-0.4, 0.9, 0.1]);
      this.rake = null;
      this.v = new THREE2.Vector3();
      this.w = new THREE2.Vector3();
      this.ray = new THREE2.Raycaster();
      this.inv = new THREE2.Matrix4();
      this.upTick = 0;
      this.bones = false;
      head.updateMatrixWorld(true);
      this.site = new THREE2.Vector3(...A.uvPoint(0.4, -0.2, 0, [0, 0, 0])).applyMatrix4(head.matrixWorld);
      key.target.position.copy(this.site);
      this.anchorL = A.uvPoint(0.3, -4.7, -1.4, [0, 0, 0]);
    }
    mat(kind, opt = {}) {
      const m = new THREE2.MeshPhysicalMaterial({ roughness: 0.55, side: THREE2.FrontSide, ...opt });
      m.userData.kind = kind;
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, this.U);
        sh.vertexShader = "attribute vec3 rest;attribute vec2 puv;attribute float layer;varying vec3 vRest;varying vec2 vP;varying float vL;uniform sampler2D uField;uniform float uPulse;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vRest=rest;vP=puv;vL=layer;${kind === "patch" ? `transformed-=normal*texture2D(uField,puv/${SPAN.toFixed(1)}+.5).r*.8;` : kind === "bone" ? `transformed-=normal*texture2D(uField,puv/${SPAN.toFixed(1)}+.5).a*.8;` : kind === "dura" ? "transformed+=normal*uPulse*.045*exp(-dot(puv,puv)*.12);" : ""}`);
        const color = {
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
          dura: `vec4 F=field();vec3 q=vRest;float gy=abs(fbm(q*1.05+vec3(fbm(q*.8)*2.2))-.47)*7.;float sul=ss(.55,.05,gy);
          vec3 col=mix(vec3(.84,.62,.55),vec3(.62,.30,.29),sul*.75);col=mix(col,vec3(.90,.80,.74),.30+.12*vn(q*5.));
          float a1=vn(q*1.25+vec3(1.7,0.,3.)),a2=vn(q*2.6+vec3(5.));float ves=max(ss(.030,.006,abs(a1-.5)),ss(.028,.004,abs(a2-.5))*.65);col=mix(col,mix(vec3(.55,.05,.06),vec3(.23,.08,.20),step(.5,vn(q*.9))),ves*.85);rg=.17;col*=col;col=mix(col,vec3(.02,.012,.01),F.b*.8);col=bloody(col,F.g,rg);`
        }[kind];
        sh.fragmentShader = NOISE + "uniform float uOpen,uLift;uniform sampler2D uMarks,uBMarks;\n" + sh.fragmentShader.replace("#include <color_fragment>", `float rg=roughness;${color} diffuseColor.rgb=${["chip", "bwall"].includes(kind) ? "col*col" : "col"};`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=rg;").replace("#include <normal_fragment_maps>", kind === "patch" || kind === "bone" ? `#include <normal_fragment_maps>
          {float cutK=ss(.02,.12,F.${kind === "patch" ? "r" : "a"});if(cutK>0.){vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(fN,normal)<0.)fN=-fN;normal=normalize(mix(normal,fN,cutK*.85));}}` : "#include <normal_fragment_maps>");
      };
      m.customProgramCacheKey = () => "bb-" + kind;
      return m;
    }
    sheet(nu, nv, at, flip) {
      const P = [], NN = [], R = [], Q = [], L = [], I = [], p = [0, 0, 0], n = [0, 0, 0];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const [u, v, d, l = 0] = at(i / nu, j / nv);
        A.uvPoint(u, v, d, p);
        A.normalAt(p, n);
        const f = flip ? -1 : 1;
        P.push(...p);
        NN.push(n[0] * f, n[1] * f, n[2] * f);
        R.push(...p);
        Q.push(u, v);
        L.push(l);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
      }
      return this.geo(P, NN, R, Q, L, I);
    }
    geo(P, NN, R, Q, L, I) {
      const g = new THREE2.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE2.Float32BufferAttribute(a, k));
      f("position", P, 3);
      if (NN) f("normal", NN, 3);
      f("rest", R, 3);
      f("puv", Q, 2);
      f("layer", L, 1);
      g.setIndex(I);
      if (!NN) g.computeVertexNormals();
      return g;
    }
    add(g, kind, opt, parent = this.head) {
      const m = new THREE2.Mesh(g, this.mat(kind, opt));
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    buildMarks() {
      const mk = () => {
        const c = document.createElement("canvas");
        c.width = c.height = 1024;
        const t = new THREE2.CanvasTexture(c);
        t.flipY = false;
        t.colorSpace = THREE2.SRGBColorSpace;
        t.anisotropy = 4;
        return { c, t, x: c.getContext("2d") };
      };
      this.mk = mk();
      this.bk = mk();
      this.U.uMarks.value = this.mk.t;
      this.U.uBMarks.value = this.bk.t;
      this.drawMarks([null, null]);
    }
    drawMarks(marks) {
      const px = (p) => [(p[0] / SPAN + 0.5) * 1024, (p[1] / SPAN + 0.5) * 1024], line = (x2, pts2, w, col, dash, close) => {
        x2.strokeStyle = col;
        x2.lineWidth = w;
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
      line(x, A.INCISION, 6, ink, [26, 17]);
      if (marks[1]) line(x, A.TEMPORAL_LINE, 3.5, "#4d3a86", [3, 12]);
      for (const m of marks) if (m) {
        const [a, b] = px(m);
        x.setLineDash([]);
        x.lineWidth = 5;
        x.strokeStyle = ink;
        x.beginPath();
        x.moveTo(a - 13, b - 13);
        x.lineTo(a + 13, b + 13);
        x.moveTo(a + 13, b - 13);
        x.lineTo(a - 13, b + 13);
        x.stroke();
      }
      this.mk.t.needsUpdate = true;
      const y = this.bk.x;
      y.clearRect(0, 0, 1024, 1024);
      line(y, A.KERF, 4, "#3a2468", [14, 12], true);
      for (const b of A.BURRS) {
        const [a, c] = px(b);
        y.setLineDash([]);
        y.beginPath();
        y.arc(a, c, 38, 0, 7);
        y.stroke();
      }
      this.bk.t.needsUpdate = true;
    }
    buildPatient() {
      const nu = 260, nv = 190, P = [], NN = [], Q = [], I = [], p = [0, 0, 0], n = [0, 0, 0], uv2 = [0, 0];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const th = i / nu * 2 * Math.PI, ph = 0.02 + j / nv * 2.55, dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th), t = A.surfT(dx, dy, dz);
        p[0] = dx * t;
        p[1] = dy * t;
        p[2] = dz * t;
        A.normalAt(p, n);
        P.push(...p);
        NN.push(...n);
        A.pointUV(...p, uv2);
        Q.push(...uv2);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
      const phys = { roughness: 0.52, sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE2.Color(11884092), specularIntensity: 0.5 };
      this.phys = phys;
      this.skull = this.add(this.geo(P, NN, P, Q, new Array(P.length / 3).fill(0), I), "head", phys);
      this.patch = this.add(this.sheet(230, 230, (a, b) => [lerp(-5.45, 5.45, a), lerp(-5.35, 5.55, b), 0]), "patch", phys);
      this.wall = this.add(this.strip(A.flapEdge, 0.05, 0, 0.46, 0, 4.6, 200, 12, false), "wall", { side: THREE2.DoubleSide });
      this.bone = this.add(this.sheet(200, 190, (a, b) => [lerp(-4, 4, a), lerp(-3.1, 3.5, b), A.BONE_TOP]), "bone", { side: THREE2.DoubleSide, clearcoat: 0.25, clearcoatRoughness: 0.4 });
      this.bwall = this.add(this.strip(A.boneEdge, 0.04, 0.45, 1.12, 0, 6.5, 200, 8, true), "bwall", { side: THREE2.DoubleSide });
      this.dura = this.add(this.sheet(70, 64, (a, b) => [lerp(-3.4, 3.4, a), lerp(-2.6, 3, b), A.DURA]), "dura", { clearcoat: 1, clearcoatRoughness: 0.12 });
      const S = 72, H = 44, G = { P: [], N: [], R: [], Q: [], L: [], I: [], si: [], sw: [] };
      const put = (s, t, d, l, f) => {
        const a = A.flapEdge(s), u = a[0], v = A.FLAP.v0 + (a[1] - A.FLAP.v0) * t;
        A.uvPoint(u, v, d, p);
        A.normalAt(p, n);
        G.P.push(...p);
        G.N.push(n[0] * f, n[1] * f, n[2] * f);
        G.R.push(...p);
        G.Q.push(u, v);
        G.L.push(l);
        const h = clamp3((v - A.FLAP.v0) / A.FLAP.h, 0, 0.999);
        let i = 0;
        while (i < 5 && h > AT[i + 1]) i++;
        const k = clamp3((h - AT[i]) / (AT[i + 1] - AT[i]), 0, 1);
        G.si.push(i, i + 1, 0, 0);
        G.sw.push(1 - k, k, 0, 0);
      };
      const quad = (o2, w, h, f) => {
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const a = o2 + j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1;
          f ? G.I.push(a, c, b, b, c, d) : G.I.push(a, b, c, b, d, c);
        }
      };
      let o = 0;
      for (let j = 0; j <= H; j++) for (let i = 0; i <= S; i++) put(i / S, j / H, 4e-3, 0, 1);
      quad(o, S, H, false);
      o = G.L.length;
      for (let j = 0; j <= H; j++) for (let i = 0; i <= S; i++) put(i / S, j / H, 0.4, 4.4, -1);
      quad(o, S, H, true);
      o = G.L.length;
      for (let j = 0; j <= 8; j++) for (let i = 0; i <= S; i++) {
        put(i / S, 1, 0.4 * j / 8, 0.2 + 4 * j / 8, 1);
        const e = A.INCISION[Math.round(i / S * 159)], q = A.uvPoint(e[0] * 0.9, (e[1] + 0.5) * 0.9 - 0.5, 0, [0, 0, 0]), k = G.P.length - 3, dx = G.P[k] - q[0], dy = G.P[k + 1] - q[1], dz = G.P[k + 2] - q[2], l = Math.hypot(dx, dy, dz) || 1;
        G.N[k] = dx / l;
        G.N[k + 1] = dy / l;
        G.N[k + 2] = dz / l;
      }
      quad(o, S, 8, true);
      const g = this.geo(G.P, G.N, G.R, G.Q, G.L, G.I);
      g.setAttribute("skinIndex", new THREE2.Uint16BufferAttribute(G.si, 4));
      g.setAttribute("skinWeight", new THREE2.Float32BufferAttribute(G.sw, 4));
      this.flap = new THREE2.SkinnedMesh(g, this.mat("flap", { ...phys, side: THREE2.DoubleSide }));
      this.flap.castShadow = this.flap.receiveShadow = true;
      this.flap.frustumCulled = false;
      this.flapBones = flapSkeleton();
      this.flap.add(this.flapBones[0]);
      this.head.add(this.flap);
      this.flap.updateMatrixWorld(true);
      this.flap.bind(new THREE2.Skeleton(this.flapBones));
      this.flap.visible = false;
      this.skel = new THREE2.SkeletonHelper(this.flapBones[0]);
      this.skel.material.depthTest = false;
      this.skel.visible = false;
      this.scene.add(this.skel);
      this.chip = new THREE2.Group();
      this.head.add(this.chip);
      this.chip.visible = false;
      const disc = (d, l, f) => this.sheet(80, 26, (a, b) => {
        const e = A.boneEdge(a, -0.06), k = Math.max(1e-3, b);
        return [e[0] * k, A.BONE.v0 + (e[1] - A.BONE.v0) * k, d, l];
      }, f);
      this.add(disc(0.45, 0, false), "chip", { side: THREE2.DoubleSide }, this.chip);
      this.add(disc(1.08, 7, true), "chip", { side: THREE2.DoubleSide }, this.chip);
      this.add(this.strip(A.boneEdge, -0.06, 0.45, 1.08, 0.6, 5.9, 200, 8, true), "chip", { side: THREE2.DoubleSide }, this.chip);
      this.buildEar(phys);
    }
    strip(edge, grow, d0, d1, l0, l1, n, m) {
      return this.sheet(n, m, (a, b) => {
        const e = edge(a, grow + Math.sin(b * Math.PI) * -0.05 * (d1 < 0.6 ? 1 : 0));
        return [e[0], e[1], lerp(d0, d1, b), lerp(l0, l1, b)];
      });
    }
    buildEar(phys) {
      const P = [], Q = [], L = [], I = [], S = 96, K = 40, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
      for (let k = 0; k <= K; k++) for (let i = 0; i <= S; i++) {
        const th = i / S * 2 * Math.PI, r = k / K, c = Math.cos(th), s = Math.sin(th), low = clamp3(-s, 0, 1);
        const R2 = (1.75 + 0.28 * s - 0.12 * c) * (1 - 0.32 * low * low), x = R2 * r * c - 0.15 * s * r, y = r * s * (s > 0 ? 3 : 3.25);
        const helix = bump(r, 0.93, 0.075) * 0.62 * (1 - 0.75 * low ** 3), anti = bump(r, 0.62, 0.12) * 0.5 * clamp3(0.55 - c * 0.8, 0, 1) * (1 - 0.5 * low), concha = -bump(r, 0.22, 0.27) * 0.75, tragus = bump(x, 1, 0.3) * bump(y, -0.5, 0.5) * 0.75, back = r > 0.97 ? -0.35 : 0;
        P.push(x, y, 0.35 + helix + anti + concha + tragus + back - 0.28 * x);
        Q.push(99, 99);
        L.push(clamp3(-concha * 1.1 + bump(r, 0.79, 0.07) * 0.55 * (1 - low), 0, 1));
      }
      for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) {
        const a = k * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1;
        I.push(a, c, b, b, c, d);
      }
      const R = P.map((v, i) => i % 3 === 0 ? v - 40 : v), m = this.add(this.geo(P, null, R, Q, L, I), "ear", { ...phys, side: THREE2.DoubleSide }), q = [-1.3, -2.5, 0];
      let z = 12;
      for (let i = 0; i < 60; i++) z -= A.headSDF(q[0], q[1], z) * 0.9;
      m.position.set(q[0], q[1], z + 0.12);
      m.rotation.set(0, -0.3, 0.16);
      m.scale.setScalar(0.86);
    }
    buildDrape() {
      const S = 240, K = 70, P = [], I = [], p = [0, 0, 0], n = [0, 0, 0], d = [0, 0, 0], inv = this.head.quaternion.clone().invert(), down = new THREE2.Vector3(0, -1, 0).applyQuaternion(inv), back = new THREE2.Vector3(0, 0, -1).applyQuaternion(inv);
      const c0 = A.uvPoint(0, 0, 0, [0, 0, 0]);
      for (let k = 0; k <= K; k++) for (let i = 0; i <= S; i++) {
        const th = i / S * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), hem = 7.1 + 3.6 * Math.exp(-((((th + 0.38 + Math.PI) % (2 * Math.PI) - Math.PI) / 0.55) ** 2)) + 1.6 * Math.max(0, -s) ** 2 * (c < 0.3 ? 1 : 0) + 0.9 * Math.max(0, s) + 0.16 * Math.sin(th * 7 + 1) + 0.1 * Math.sin(th * 13);
        const t = k / K, a = hem + t * t * 30, near = Math.min(a, 15.5), out = Math.max(0, a - hem);
        A.uvDir(near * c, near * s, d);
        const T0 = A.surfT(d[0], d[1], d[2], 0), fold = Math.sin(th * 11 + 2 * Math.sin(th * 3)) * 0.5 + Math.sin(th * 23 + 1.3 * Math.sin(th * 5)) * 0.25, lift = 0.1 + 0.32 * Math.min(1, k / 2) + fold * Math.min(1.5, out * 0.16) + 0.12 * Math.sin(out * 2.1 + th * 6);
        const q = Math.min(1, Math.max(0, (a - hem - 1.5) / 9)), w = q * q * (3 - 2 * q), rr = a - 1, B = 5.5 + out * 0.55;
        for (let j = 0; j < 3; j++) {
          const on = d[j] * (T0 + lift), flat = c0[j] + (A.U0[j] * c + A.V0[j] * s) * rr * 1.15 + back.getComponent(j) * (B + fold * 1.1);
          P.push(lerp(on, flat, w));
        }
      }
      for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) {
        const a = k * (S + 1) + i;
        I.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2);
      }
      const g = new THREE2.BufferGeometry();
      g.setAttribute("position", new THREE2.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      const m = new THREE2.Mesh(g, new THREE2.MeshPhysicalMaterial({ color: 3106710, roughness: 0.86, sheen: 0.6, sheenColor: new THREE2.Color(7319782), sheenRoughness: 0.6, side: THREE2.DoubleSide }));
      m.castShadow = m.receiveShadow = true;
      this.head.add(m);
      this.drape = m;
    }
    buildProps() {
      this.ring = new THREE2.Mesh(new THREE2.TorusGeometry(0.42, 0.035, 10, 48), new THREE2.MeshBasicMaterial({ color: 8380671, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false }));
      this.ring.renderOrder = 9;
      this.head.add(this.ring);
      this.clipMat = new THREE2.MeshPhysicalMaterial({ color: 3120096, roughness: 0.35, clearcoat: 0.6 });
      this.clips = new THREE2.Group();
      this.head.add(this.clips);
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
      gr.addColorStop(0, "rgba(235,240,245,.55)");
      gr.addColorStop(1, "rgba(235,240,245,0)");
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      const t = new THREE2.CanvasTexture(c);
      this.smoke = Array.from({ length: 34 }, () => {
        const s = new THREE2.Sprite(new THREE2.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }));
        s.userData.l = 0;
        this.scene.add(s);
        return s;
      });
      this.smokeN = 0;
      this.smokeT = 0;
      this.hold = new THREE2.Group();
      this.hold.visible = false;
      this.head.add(this.hold);
    }
    addClip(c) {
      const g = new THREE2.Group(), s = new THREE2.Shape();
      s.absarc(0, 0, 0.26, -0.5, Math.PI + 0.5);
      s.absarc(0, 0, 0.16, Math.PI + 0.5, -0.5, true);
      const e = new THREE2.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 16 });
      e.translate(0, 0, -0.21);
      const m = new THREE2.Mesh(e, this.clipMat);
      m.castShadow = true;
      g.add(m);
      const i = clamp3(c.k, 1, 158), a = A.INCISION[i - 1], b = A.INCISION[i + 1], tu = b[0] - a[0], tv = b[1] - a[1], l = Math.hypot(tu, tv), p = A.uvPoint(c.u - tv / l * 0.13, c.v + tu / l * 0.13, 0.1, [0, 0, 0]), n = new THREE2.Vector3(...A.normalAt(p, [0, 0, 0])), z = new THREE2.Vector3();
      for (let j = 0; j < 3; j++) z.setComponent(j, (tu * A.U0[j] + tv * A.V0[j]) / l);
      z.addScaledVector(n, -z.dot(n)).normalize();
      const X = new THREE2.Vector3().crossVectors(n, z);
      g.matrix.makeBasis(X, n, z);
      g.quaternion.setFromRotationMatrix(g.matrix);
      g.position.set(...p);
      this.clips.add(g);
    }
    clear() {
      this.clips.clear();
      this.drawMarks([null, null]);
    }
    size(w, h, dpr2) {
      this.r.setPixelRatio(this.software ? Math.min(.55,dpr2) : dpr2);
      this.r.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.fit = w / h < 1.05 ? 1.12 / Math.sqrt(w / h) : 1;
      this.cam.updateProjectionMatrix();
    }
    pickUV(nx, ny, depth, out) {
      this.ray.setFromCamera({ x: nx, y: ny }, this.cam);
      this.inv.copy(this.head.matrixWorld).invert();
      const o = this.ray.ray.origin.applyMatrix4(this.inv), d = this.ray.ray.direction.transformDirection(this.inv);
      let t = 8;
      for (let i = 0; i < 80; i++) {
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, s = A.headSDF(x, y, z) + depth;
        if (s < 4e-3) {
          A.pointUV(x, y, z, out);
          return Math.hypot(out[0], out[1]) < 9;
        }
        t += s * 0.93;
        if (t > 90) return false;
      }
      return false;
    }
    toScreen(p, w, h) {
      this.v.set(...p).applyMatrix4(this.head.matrixWorld).project(this.cam);
      return [(this.v.x + 1) / 2 * w, (1 - this.v.y) / 2 * h];
    }
    render(sim2, dt) {
      const e = this.eye, v = this.view, k = 1 - Math.exp(-dt * 9), U = this.U;
      for (const i in v) e[i] += (v[i] - e[i]) * k;
      const D = e.dist * this.fit;
      this.cam.position.set(this.site.x + e.x + D * Math.sin(e.yaw) * Math.cos(e.pitch), this.site.y + e.y + D * Math.sin(e.pitch), this.site.z + D * Math.cos(e.yaw) * Math.cos(e.pitch));
      this.cam.lookAt(this.site.x + e.x, this.site.y + e.y, this.site.z);
      this.upTick += dt;
      if (sim2.tissue.dirty && this.upTick > 0.03) {
        this.upTick = 0;
        sim2.tissue.pack();
        this.tex.image.data = sim2.tissue.tex;
        this.tex.needsUpdate = true;
      }
      const P = sim2.patient, ph = P.phase;
      U.uTime.value += dt;
      U.uOpen.value = sim2.flap;
      U.uLift.value = sim2.lift;
      U.uPulse.value = (Math.exp(-(((ph - 0.42) / 0.12) ** 2)) + 0.5 * Math.sin(P.time * 1.5)) * (1 + (P.swelling || 0) * 1.3);
      this.flap.visible = sim2.flap > 4e-3;
      if (this.flap.visible) poseFlap(this.flapBones, sim2.flap, sim2.flapV);
      const ch = this.chip;
      ch.visible = sim2.lift > 4e-3 && sim2.lift < 1;
      if (ch.visible) {
        const l = sim2.lift;
        ch.position.set(...A.N0).multiplyScalar(l * 5).addScaledVector(this.w.set(...A.V0), l * l * 9).addScaledVector(this.w.set(...A.U0), -l * l * 9);
        ch.rotation.x = -l * 0.5;
      }
      while (this.clips.children.length < sim2.clips.length) this.addClip(sim2.clips[this.clips.children.length]);
      const I = this.inst.update(sim2, dt), J = I.root;
      J.updateMatrixWorld(true);
      this.right.solve(this.v.set(0, sim2.tool === T3.drill ? 11.4 : sim2.tool === T3.saw ? 8.8 : 12.6, 0).applyMatrix4(J.matrixWorld), 1 - Math.exp(-dt * 30));
      if (sim2.phase >= 4 && sim2.flap > 0.9) {
        this.flapBones[6].getWorldPosition(this.v);
        this.v.add(this.w.set(-1.2, -1.2, 1));
      } else this.v.set(-13, -9, 1);
      this.left.solve(this.v, 1 - Math.exp(-dt * 3));
      const g = sim2.mode === 3 ? null : sim2.target_uv();
      this.ring.visible = !!g && this.hints !== false;
      if (g) {
        const p = A.uvPoint(g[0], g[1], (sim2.base || 0) - 0.06, [0, 0, 0]), n = A.normalAt(p, [0, 0, 0]);
        this.ring.position.set(...p);
        this.ring.quaternion.setFromUnitVectors(this.w.set(0, 0, 1), this.v.set(...n));
        this.ring.scale.setScalar(1 + 0.12 * Math.sin(U.uTime.value * 5));
      }
      this.smokeT -= dt;
      if (sim2.tool === T3.cautery && sim2.engaged && sim2.temp > 58 && this.smokeT < 0) {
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
      this.skel.visible = this.bones && this.flap.visible;
      this.r.render(this.scene, this.cam);
    }
    setBones(on) {
      this.bones = on;
      this.head.traverse((o) => {
        if (o.userData.joint && !o.userData.ax) {
          o.userData.ax = new THREE2.AxesHelper(1.6);
          o.userData.ax.material.depthTest = false;
          o.userData.ax.renderOrder = 10;
          o.add(o.userData.ax);
        }
        if (o.userData.ax) o.userData.ax.visible = on;
      });
      for (const m of [this.right.up, this.right.fore, this.left.up, this.left.fore, this.right.cuff, this.left.cuff]) {
        if (!m.userData.ax) {
          m.userData.ax = new THREE2.AxesHelper(3);
          m.userData.ax.material.depthTest = false;
          m.userData.ax.renderOrder = 10;
          m.add(m.userData.ax);
        }
        m.userData.ax.visible = on;
      }
    }
  }
  return { TONES: TONES2, Stage: Stage2 };
})();

// build/surgery-focus/extras.js
var { TOOLS, T } = SIM;
var clamp = FSW.clamp;
var extras = (() => {
  const CLIPS = {
    intro: "intro",
    phase1: "phase1-scalp",
    phase2: "phase2-bleeders",
    phase3: "phase3-flap",
    phase4: "phase4-burr",
    phase5: "phase5-bone",
    phase6: "phase6-dura",
    phase7: "complete",
    crisis: "crisis",
    dura: "warn-dura"
  };
  let narrOn = false, narrAudio = null, lastCrisisAt = -99;
  function narrate(key, sim2) {
    if (!narrOn || !CLIPS[key]) return;
    if (key === "crisis" && sim2 && sim2.time - lastCrisisAt < 20) return;
    if (key === "crisis" && sim2) lastCrisisAt = sim2.time;
    try {
      if (!narrAudio) { narrAudio = new Audio(); globalThis.BBAxiom?.bind(narrAudio); }
      narrAudio.src = { "complete": "data:audio/mpeg;base64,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", "crisis": "data:audio/mpeg;base64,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IymBwyj9zeFxVQlFQWAIc///4CRVTuSstMSykCFaYDKnCj2mUBggSI4khwcODWEkCqCmMkT4Xk3HsE8C4E0jADE6Q4gJ8P/zQsQxIJt+iAGYaAG5EgOcOojI5UR7PugX3RLpdWXR6+5fKaa03Wp0dav6aazc+gt2o3fq/63NLoM1mekkpJLV1o//6abrTdroLdC6OvXdXUkl//5cNGMEG//9Iy5Kb1WwlEvWpst5zf/zQMQKFuqilAGPaABvhOD0hbuwNUpnjcHMF5EcXUZTRHGLIE7BJEh2jxRU0likal1170M4bmx439e/my1Kdl///rZN1qV/97dDatXXXvNf/7/9BvOpN9Ad/6nf1hFFm4xMF17lWrTq//NCxAkVGSqEAZiAAGDDqXLaxlmIA3KEJh6WbAXBBMcwvOQ02MlCDgbsHAKFC+pg7ZgX1Gzf6BfMS8e1o+n3PH5pn+LnD3/9r0j539P8UNUCqBzf+j/h4koC6pvMAMhgYPNJZ/8xNksQ//NAxBAWuZ6IX8xAAMD4BzszSKD8zXk8zPriAAQSlvJ+9O7vdaPf8InxCJX6CgoKIlbppFRLuifLT2MrudP4xofJp9MoCDkHzmCBcu9QR/7f98TxO8iJ0SFEyBLZLrUx5pLImhMmqOn/80LEEBR5Wq5eSYZWCqJGDkydVtd5kiDEkt/JZNqHAQEStW+hxlX4zBgwUYqbSeS+3/wMwFBUl7hp1HtoK6w0CobNg0OCod///7sqGjwuX5QctlwwcHhIWNMYSYGmTBUzJSjBjvJRxon/80DEGhPBVqW+MkbijWz2VEym5AkL/YzOLl3///KKIoYSTvX96oCcBEFSYsj/6GRcsPS1xYC///+3jMXInhVAlYsL3XLmEtmYSjoPw6I7Pu4QTxWwIQVBKYFoYnMRJH0RUzJzRbsVb//zQsQmE+FeaFxgRyS+7dYnlM2BcTy+RkuoawCZmMSKwFtLhiKSORW8Ub7Hddn///2Pm9BIsboxjc6TTwyHsuTSGrMVvmzVzlq5ypWoa0Jh+HSdcWauiP/9FX7X/TulyqJYiGFVclvqqv/zQMQyEhGqXDxhhOCqbg0KcTYZDAHsesW0oL31f/1bftp6qgDRhiVRIRDUa1F6USrZz0xJygEsiAQDZGfSSt/Vv+ab0f//1hhh4iCgUDuVHuVw6GlBoGhK7EvKlh413///LVnRNI6a//NAxEQQ4UYoSHmEOKo0AmBRtWalRMZlIMZMFEhiZjCkHaPuUeDrpUl1BUJPkiKiR5FYwBbA20SiKIpKxp5C2xKWCg4edho99VYwOnYaERJSywFMhNwSDoKo00xBTUUzLjEwMFVVVVX/80LEWxN4hbgAMMYoVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "intro": "data:audio/mpeg;base64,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", "phase1-scalp": "data:audio/mpeg;base64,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", "phase2-bleeders": "data:audio/mpeg;base64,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", "phase3-flap": "data:audio/mpeg;base64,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", "phase4-burr": "data:audio/mpeg;base64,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", "phase5-bone": "data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAERAABwJAAEBwoLDhEUFhgbHiAjJScqLTAyNDc6PD9BQ0ZJTE5QU1ZYW11gYmVoaWxvcnR3eXx+gYSFiIuOkJKVmJqdoKGkp6qsrrG0trm7vsDDxsjKzdDS1dfa3N/i5Obp7O7x8/b4+/4AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJAKrAAAAAAAAcCRY59zwAAAAAAAAAAAAAAAAAP/zQMQADyoBJAwYRP08gEfXBKKGECxD7ggo4sQ6P6XBKP///kqGRv/SYDIIk2nppsDkA9g+mwD/+xwQkQLIwVl0ZGkYqjI///6yDAI32S5CE/1OhOQmRT0J5zqd2O6ySEIRT1I3I1Bb//NCxB4SKlG0sABEScgghM7z/1O//+nO8noTac7kapyEACD4AGWAACOAO8fn/+AdD3j8AD/+OH0XgNamFwTrShlU5FV8fbBEfxk+50ywAkmydpmIPuOQh//4yIiT9z9o/h02z3exh6bJ//NAxDEdU1oEIHmG2LSTTbD0xYWxO/XroAFX9BCgZ7wk/4hf/xLgY4AX+j+lc00rv04hpQMXN3JET65uc9Cc3lMIMHePwv/r4RNBFACc3AxaFXQbMASEoPjNn46ScP9YN0iAxheypEL/80LEFherTiwA3oopQpo4l47znWS6UrZ7fpqoxj9rPR/b1PT0Zd9Df77k06vz1P/r75p6Ub+byNf7q9vr30Z0OHxc8UASiMMZ1c6kIQlFFzkZRfAgwlhiqKzHaNNFi0yPBjTCePkoNIT/80DEExc7SjwA5oQtjjDDKgC/ydaa7eNZcu/5FFudN///ISrsxmpT/pgxQ7VIMzaU+jf26f7Lf/6////S3/b/RdYZSiSoioYcoRkdka013Y4VBalElEUA5pO3bWhcAwIrMnFgcYnEg//zQsQRF/mGabjYXsiaungEEeVk8uLvrnWWu176uqaQU10mhgc/k5ArDT7ndwLqDfEDNB5E+49PT7pmPq7A0Kcg6Fj4TRoKVaT75wpJjPp6U1djg3t5bPAcg/ggIDd22/++rvuIRpcUj//zQMQNFsmOrllYeAMK9s6COUzSZyiwg+VxJ0/luqtBL6l/Hra1rWzn+0ZEsx3I5xHoBrAdA0xaJ3tI2tU+MRIc7CoYyhW3IYSPKt7f/P/+//nNdfNaeCwskYVVAADjgjAgkkgBEghD//NCxAwXacKqX484AAAgQ4uA7ULeOS3vFnGPn0+9+jDcRyf7DQh575MwsDy37xgHYKgBiX/U9yBjOODoOxapMt/8889uPlgeK557kP9HyiYDn//GGXv8Dmwx///+fLr9f3j8f/+WJkmB//NAxAoWKSLmXYlAAGEEI0RQkUAjaz4J7z/sRbfxVyv16Vsxf5EuLBrmorp0V+XHGTEflqEjoBMULbmCvpcFESgWD4fu9X64gnHn7li4WcJDtCnrqO7i7/6P/11RVbqYeCSlGolL2TT/80LEDBRYqtcZ2HgAVvIzgxCrm6CBBaknkbVogLGUADiMXlLYFivMmgjhEUJgSM8gEgDIRCPK05gchbEdDV8WdrRUsAw+KGBf1MgRxABWmK7TioQQYeKbgAgrGNURl1c2XvSAxlE8Keb/80DEFhPJTto+ewZ2TM9jvC4nN+x9cuXR559W22+UZtvX/6a9Q39Pp9MGwcCMOOoUwzA8ByJcsODpFN////////oeG0PK1Y4ykXK25v/x/HqLfz2wshcdigWfb90rGMR62AwIaY9SWf/zQsQhFHGW7l7BhKo0q7gKN4C5HYhW/0ec1HoRNqAtx9vr0yoqs8MLBBpKvp/9f+xFrwLds/U0IFFnbwu90VCeS6LBuIowckajEOuPDJiY93hK73O1R3+XDEJDkY3HgtRVG7QqaZhXVf/zQMQrFCGm0ZZ4zRYWI//y/KRDIkdEVPXJDk//71/O9ra0PY896//v//+o4G7//x+u9YA/uoOkX5ybXY99eSqUFiRSBBxaXSUim55zpKZZOQlMFX0IKVKzBHIKMUTtn2/3dntOU0A1//NCxDUSwZLAwMMMcBCJZqi2hFIxkZt/bNlve/bc/oBQEOggBRyFAGJANQ8DmMgpzYyEKcpgiVUVQUPIiMvVEt0bUVSU1iEftj95r6LVnY5zSd5pO9P6KpqLNsup9ypI40GQ8MZLN/////NAxEYUArbeVlAF4M8hPOdCZCEOLelRVxYyyrD6gawYh/a5gaEjI0BU/Qi38Fsyoh2aqAlalL5kijS1eXsbV/5f3KayP///VtBS7//+///r7VZLszhWS4VjBmMFKJVwgeS3o3dKAgL/80LEUROqouZ2akQ8uhECMcrqAoThutuMCV10a8rTlkWrFRGZgorMSAIv0I1+mzhRu4nk6HS50ylscSViG52ggW4dW/f//1NYSsXlxn//8t/1P/oeAxxQapNkp2S22WQSQf6O8eW+uEv/80DEXhO5mqGU0sSU323kmtkzkSqdIsY0LfT6p2eDhItbyYqDdgHRyMfwtCKizjDI1fISCHgifyv6zwJh0FHLQKE///5T//52Rg9e+tiKjWouAZh5YLoWFVN4+yno8Q+BZ5TENXz3fv/zQsRqE3ke4l55iurPEbFY4ObJbW+dNv//+iooccwx3yaN/ayznCBw54g8qBYl///7BZo0UcNYUAaH//9FBLAB8/CARDJ1qVj6BtiGGnRqaZyuYSg4Kb6UomNSupjhBHR5B5nvxc67a//zQMR4EymmwAB4jTAY5SllK3//lQwZwoCDAX88DQ8FRoVcGp6e///1SvZCR0JX/9u5gAQuJJthjGmrBmZx41cxXZE1QiDUqWlFJVitgilapKZrtUakkrUPQ+///KjCRhdyCg82D4fB//NCxIYT8Sa0VMMEkNDAW0RO1xs2bF/6QfDHVT+7UZaC8/flNKpBEwD4AWlGLRSdjpfE9H6ZtpNazMP6apuZx3I67LZ2nvbv//+d1CnIlPT6yzCGIUvs62k+n//tBJcOS4fTNOMyXYiT//NAxJITiSa5nMJEVj6HBmvVMoDBrfbVAbAKmCDpj+qogqFJEgWImkMf2CmW0RcBoaOtnbZ2vf/1EBL5tnQx79klbr/1WInEwccG62qyTQ6yjPEYsv6blB4GhGluZ+sXipxN3/+/3gD/80LEnhNKErI+eYQ0oFu4ANCQfmyAO7IbhbuEvGrAwaojqL2XozlCqSpyLFgIvYUBacyh7KYBiBIIEORpiZx2FuhM7wN//+0gsZTt5/QjTup39RbHOx3VXRXQ///TTtt///1ed4cxagj/80DErBO5Kq28wwo0VOI/+b0zZSoIORFKrP1NNANBHNR8xoRkDqDTOgpmJtgMJ2GAISUSobXilfoZpcWqajurmPdkT+3TR0CZ3XPRni3RTNSREpOX7hoV4UAAa//EhRxwhvJquIDAbP/zQsS4GRK6sb7BhOD4Prez/8ZYgXHBdKJkEKf8Nuy4fmuDIdLXfSMKY+Xq/rU/K6tKsZUMDKglgZlM9FWh5v/8sG8ku9EmcxTlIUY60FwxE3///6pI6lh1cY439iVwAge17Ero/sGT4f/zQMSvF7GqzHx5TPayRUvV0QABOroGwCYCkycIBAw1PhQ0KAVm4h0IkWWYI3ATiNJK0pSKbxQhBxEoAaSVHiJAlkQKGPxoXSVZLN0GV/sapsqkul/RLhQQL9ReNRGSRO63QWo3MzEv//NCxKsUyjb1v0YQApfIw8EHRJEyLxer6tt6TL105ikgZt1IoGpxJaSS9VzjlxN0GdqzxopSDLfp63l4nJnl1srXstE7XA/DWxYARxtyIAIGRpIALYQqi6gkRVsQAl/GttYSUSkIFLEa//NAxLMk+valv5hoAepGBs1cBsZWPB8hDToE0ji2M2boFs8akOK6JvvtSW22y20vVQNDhACIEXqKRiLNGZfWZEVLyiDl8skDImMwVEFGI5pYJ4vWeXiZIaRQi6R5Kh6CFM/m3ZbSoW3/80LEeiSLApR/mIAAl/12X+n1pFwnD+tX7pGaK023V+yBeZz11WAW5KHBcpPI5G2AG4M2a+3JkLarCkgGMMiaUKyacxAWDQoEUqBMimkFIfRIAQC+OarKi3IaWjL39Tpf600zRFEsVVH/80DEQySC+pkfmIABeWkmcLg7CDnziBFhGYYTAwC4MLgibMCZKBsoizzUi47yYKhUTdQYpC3AhQMqG0CCJHLP/qt/9L/0EEv/ZM1N01qdT/pKrOpr1N9R01EnEaglLh63dJRKTFqs6f/zQsQMF7LKvb/MEAIIK11iFJWdw6LxSdfPUNY6rXcIKYErp9f9asbon03qpWaAkBsbCkl1RzHRyorGiVEAxi3//FI6MWGQ9VpL////2Wxxai6qYMzhoopaPwuGEgEqTbgk9wLJfphMEP/zQMQJFJqyyb5gBSYcmQzZqfMQLNdxW3h6VIoHHcvKw0ah2y/Z6f39z3tY6jnFiz9V/c5znc/Oc539f/PVzXfVyT9mf//7pW2COxo6CAxX/m7BpZBlCgFIgVLesD2bNIcfKXT6WHMS//NCxBET2aKcnnsEbAYhMVLnvhWHQdKzxxq/kIlrnDpRm3TX//b2Uq5VZVKv9bXVVYrFihY7A8EwsB1sIllhwHLzKkbv/tFlDwVCVQgCqaOQ4gFwfRKByYczbcswsLHNDXP/+v/z/k1Q//NAxB0TowqgVEALDYcQFDkU4wCAcxKMhRdXqd6h8ON0IJi8n529PQhG986KLv3tnO2f5zoICkcYZf/iRz81QJLUIf///8c/8//yxn72YciT82hf6O3Zji8kh5AhgPD+dM093Pif+mT/80LEKRMbYqSqCBCdq7/7Gj1ZERuXZYfvvntXJsvTd/8XjLujN8XaRugeQQQNz0IqDdsbblaA5/cLBhIOXCVq9dZqXmhiManykLoJR9UYzORk3id9/1IyM35xEyrbnkSi3GBKN6A2uJT/80DEOBQxOrZYKgR+91gN+tz+KOkDqQEFE1hSwsKm6ILKimosahvt7HrMgOWa4ikTCxa5ikBrbXQuQYqFfM0palC3Wbfz/ZdOyekv/mKy3McdgCGq97+4d/vHe/v//7Y/2q/mO9sgNv/zQsRCFImWrlgoxJXmrruqy3r1cDrGH3ylmA7S1RbdrJZYypY6AcuYQgogcI+LWJ62xhWcU+lSy7VIzCrs//mZq1IzuIOQlkb/wRJMzuqufRy+t3vtBsJGEIFn/+Sd/21fUZCDbSRJEv/zQMRLEnICzlwIxF7ZZJJUgWYl9bECZC61CzgJ8Uj31F71PWp5nRkYcl1d2sszJf/lbNYrMGMy6/3agYO2kwVcSV53nV+/MqYl6wCJjqytCPrpmOKBRgaslXdLNbdo03HB/mENwhBe//NCxFwTgYK+XAGEHgtjjCDCSrpZydZEl9hsmzpEJa5KxH1G5QYwEfDKjIb+GrHPhstM5UBB0ssRA0DQldwk+7PT38s9AiPBol/+Nd+88IlQDNXjIHwE2MqCBdltwA86xYBgBkYID2dP//NAxGoUMMLKXnpGVjrzWxILKhGeiEmSxV6WQ5nN/9NO/+tjmQSUMDUY6WUTldAa22XHh5hRkFSQDeGvbv7dnigwEzZt6hCBbpJ/qBIkAjAuBAjUTqEdu23AnmGzpOsywA140i/karv/80LEdBRZLmz2wwRwHfov90sjs6h5O7WOjbK//kb/pT+YqEuSR7BgVZC0/zRD2N8ThQ4SD7rqAqqpYmAgADB8XYmrZ+Ug/bedE4vFMtkl42UD0cu/eg4Zt///f//xXFRSPYoQKGhIAoD/80DEfhLiGo0eCkQYKAHPZw4HeDcPWF7kXOACCg/RELubdBCv+Rf/98lTnMLMqnRtCEIz39X18/o6NU53ZqEa8j8nhwM+qhxbSDyBmvthWlbEYlRm8CrdESZzOB/qUdi7iJx8iEPTCf/zQsSNHINCjFRiBRXzhQumLqjPb5l5mZ69kMMMHxw8C4AhD5EkcIBcSsKObFaJKFqAIHnDYmB0ijDMqaKMZznCEb8KhCGXtf3K9yNQ6jDABFxlgvMV7k1IvXyCBi3VO5aj3+k5zJ/OUv/zQMR3JINmjAB6kwyr33OvZh7199MTSc9e6XUT1ucPGak3sMSjXV0QAOUAP6gjGays2f1AOyeG2yoS1rvC2zyVFoOq4UcbA12xBcPQ5L3EEbW0K19at9gZrYcka//HwzggKYmCZIpc//NCxEAhMmKZGMDS8VRFJPY+FLSlKSZI9EqdWQlgb1BvbRXLfUMizsM/3+X+1412dqlWVkXIkRl7s2KGKMFdk93zXMJ/ykKTQeTrb9/P+5vPUlaSVbUivo/3hUsu0CDkDShXY8AxMx5w//NAxBcY4aLFvMpEzjdMcgtGt+WQAQZdt947LEHsVwuYxYXEuQI2NLrdArIIUxGc7//eQWFCgRBCkZyOi/Vlck6MqvYWUPizjXR6HXBRJgOxf9t//6KNdCqKwAAv/ZLEaGq7sIk2Lhb/80LEDhc5lrG+ykTI/n6AqqtvaBm4QPjWQQSF6AELKr4zlqnmyqTMYR1C7rPWKZVdHMhspa/9WRSwgMku/11NjtehRRUKgsTO////VYtyO1JmIRSqZsZpKnRLJ9EAVLmiq3B8l+Al3cr/80DEDRZZlsG+eUTGOUvcUGaFdzNCSIRod4VieYp/KH6BIUrgSnSRWFqHYlg6DiBcrp/+3Dla07n9X3ST8I4mh3zzAGHrt8n//ah7gOJAyHA0Ou+W2nhK46qAA7YAHB4f82qB78IBIf/zQsQOFEGWsR7AyswDUJkEdT7ct6Ei3EXKCIgI7B60qGTHyCpaRxChLFrGS59///9JBwqbdKvmZ1A5xc6WIcTEyTX76nf//9smPseRd//vlFSduZJkgGQdzlqCD1PqjCGpFXhWhwqthf/zQMQZEwDO0b4LxhoLD8YIkjPv8K8z7RD+iSCz0d8KwCpf9lBsGTaAOIxckD4MidLRCJ/5v///1CcHxggFyW2FAJSbYEvWgf0TEfyidikbRYJZzoCMKyAthxXDcHEibDyuKc5MhGp1//NAxCgUArrmXnpKUn7///o/XuylIkzkWiw8PAgfEBIrvZW/tdHb/9f6/t1RbnZ0Q5EMw+vQlN7atO20TMILHz0Jie/i4/PdZdyunKnTmLPVS/qkJt11YPA6oGDzixuVaWVLl2jHtVL/80LEMxRpntG/TBgCVjmpVYXVLXbomAURLd9FKv+pfbiUAi0VJDXK/T/XTZHdf/fB8NR7/P58BgGJVykSFjXlRIUlBW7y8JebJUc5xInPy8eNyiSpR8uDgPBy5wyQ+E7PjCIkgsllJGT/80DEPSOS2sJfjGgA/2GYZDjzLhJk9bInVIp/fk5ElRgy4kO8tMKqzz2O+zfyseZcKAw42EwlFOgdJNlqVLtalMv//5TSNEDRNMuHjd0GNzBAsdJwcNqF//KX/84B1btf3I9wmsg+Vf/zQsQJE1CWwl3aYABOh1OfXLTOc3Vd5iBSlrpMDCoUWHvy37sRukzmGuUuqzuAmN3SAOlOxtyLIEYx4NW/5QESL3P+sgxGe/qeorDXZ//1+9UAOUlNugf9Rn6aE/UlBcxXuMvTLEndHv/zQMQXFAkqvH7DBJQAIr6E/Lis7My8VSoSCwO46vlQ5qWGbc5X+pnXPY59q/9e4hDoU/tebb7lsDRFBdP///WwE3BsVtSqlAAutuSyjJ4OMcrTAOZ65Qm1UEogXlaLhCDVQia0GmxV//NCxCEU+N7dnmpQKuUjXdrihYrKDThGIhUOicWBMNg02dvvU8r1uFZuZSxrQ6EP//PMP0hVQ0eFHHluX/Z7l4mgADLZbYIBRF4BcefQjUfI4VT2B8yB2oJmBKJxwpH4lAwXOiSkXVS9//NAxCkTcYLaXoPGKkp+X9JVpcDOv5HOEex8dDY+hcNRLdDS1hsOcOzwjklO//9bnGkGAAOwNS4MSjQAE8kMIMhXJmjaDR7TBlZaTUqkzOSz6AY6PqyGdEKSe5fdK//uhAh8MGAM0AP/80LENhMxHqm8ewRsHpNguH3bQhP3Leny1ICKdTXo/+lbE6GmyJqXaWa20bYDTLXeRKNiolVdjOLhXF9t7B4xVaSOA8Nati5c6VXvfR/ZnEjBRQ4QYgo7xKlSrdKBgcknrGEyR1A3+gX/80DERRQxbuJeeMTODZi2pB0DHv/Z/r5BAEAAClAAwDGaYScmSd6gIiccEQTOKkEisptbF5aDQtalYMIEUuOgmJRYUgdz0/0+2b7Jvd7EZZtnRvz61A4OIGEIYcULiAwBAG8mfd/uFP/zQsRPFCkeolzBiuhUqhs/N4EabPRoPKA0nXFjpjzsEgpBuRPGgoTBO6wxp7uymexrXef3n/7zNkkixiE3c+1c+4eWwiC5YbGllK4kaA7H////+1EyNIroCe2ZVDoH7bBS6etxrdhSVP/zQMRaEoGatArIEQjPiQEq3FVu8LldvPsaGA0IPj6itTULvr9NPq1UMxZABeZyNq9Xe1YKCiYH3PGxhJI8K20j///9OmwSPPApqhUu+iUE2HyfCrwkSk0vFgyiC866d+wgutrmoBZm//NCxGsTOaLAfsFM2D0WQgvpmXMcC0UUxzNbXX668RQ1Sf75KhWYmWh3BlP////0+5ZkGxcEl1f+hoXWHAoQ6mVu/jcFuHIPB3QK3T8pancLXbKHeoop+1R9kzcKKebDZvhNp9HcRsUr//NAxHoUAZrlvnrEyhr7M5H/1qjmdStTXXRSOOBoPCwlAqv///+gGJwOg6IJxP/xvLToZYQFJbmk67Rhkm+uDFoUecHeGVvTrtgVlWxDXDl0niMF9P/xGR5suVoZ1xKKemdD38RBI2L/80LEhRQxbum+W8o6UJVmH/r///tLX4NCwLGdW3raJEi9Y0iKqoAnJUQYkxkOC84XgMFQSVX1iXaF3IIgXUBFCb0ehd+ozXHxjvJ3Cu+fWvXeHSs8MR5a4Q3L/nFxOWOfwacH+f//l2j/80DEkBMIytG+U8Qe8HBAFwiJ//ruTehr6oBRNv626JBpDFi6NYvRiwikypA2hXDGfRvBYSbJx1chGzsBt/G3zwIOBKRnq0rSyG/2Wb/er/qlUminXUSAKuq4ItMmMwcDaP/8Aqv7v//zQsSeE9CusR6GFlL0IcnAQPXatOJwViviaxFMVkReEpExWNY3jdFVOlvRUxRKL/8Y0Xg9B9KCI5o6z/b/f/0cimU3/YhXd2ykKckVfoWAHKADsXT//rPEARMEwe/+uyfNIHWAUTXfNP/zQMSqFEGexb6DBHaidFYkImsRDErE1hHioofCbwKaWngzwiNPMpE151ObUunL4n+Nw4nEmuXYKJd0Su8zFV/mnLJdv9YGKCs0gwFO1qN9sBj8PB6tLnf/cXQGQA4dZ/qrsU0TIcCT//NCxLQU6a69vpMKxj7/MqOUdrUp94KinPlLZEHDw8KCe5VlbuHGmM57HRcFrHrLSE9d+Rm1i6hOZ42Jaqd3ebre1GlFt6vRsn/nMxG2cce//+dKFd/6/////erOEcSCJNHf/67FqsBg//NAxLwXceq9vovEdubfMqOYeRQG3ownHZ2xskhPqiuZMl5CG0uhc11lRX2agd/kuqi4qyvS6f+zlK3R6lKGAgE/8soKEgWezzxT//+okMmSp49//qJCIKjSFQHthIpYBjaRkG0rizz/80LEuRbKssm+egUmmRkb5H0zMK+8SaVhCzFbOumazXmlnKEf0Y10Jr3////3KchZrlr19SOpmKjoKL+SFhxNY1nUbJj230c81BW5g9LvQm5qBLrcBuoVSiluLigZQjUaoEVDg8mNugD/80DEuRPZRsW+egSysMTYiaZFZKB/QZVXMM1lPAi//+AFbgu46LPPCMTrAqWknvIOHDTjU6dTnYgaW2ugNYTFFgn7+5kdpyASRyAeAmA5lIYaEvZEHIA8Hqs4pM4ictFGjm62eSKPvP/zQsTEE+mujH7LxFDGW8zvb///58gfHEuLfMiLVnrI6BRLyBcd/+BqlCykuI6WuyKHvJ2XU1hZqg6cSkaAgk9LkBJgPQJwX0rmloMxwsjvatet+MQlbFd+JEirNYGFNvl5Ncn4fNYkD//zQMTQFDiehH7KVkiuOIQX6DS9pfwBAXIpWQz1lIOf5eh5fm9Qo7K9EFVD2OOqr6HyLeNhB3WqDuRKOIDbGaIXqVOZCtxVyxRxUSgDJrprGoAYY4HxFnZHqylI1XZQ54gQiMp72fIR//NCxNoTwZqVHnmEXiJoaAo8TYUZSLXdndzOqPQwgw25Sls2u32KmKmHwWTSZIBpTQJoVmfVKuRVCbcbktsmtoE61NFbjU1DzL3YwThlozyx//cITkP9liSUqeXPLZj69WAS4R/P4W1L//NAxOcWih5oXnhHDJGNvF5l8M/IqpLP+ch3xMKO9ZD/5fKrm6mdIjVUl0K5estQPAvCt+e9DwCUfnWwuCwfFLfxa4qJQvHCUtgNIBG4ebp9QuIIBi6UgiACj0g7KR3J3d3d551xyOn/80LE5xbKFmheeYpUl+XZ8hfhPQGLPoQQgd4hHck/4X503KFEQizep//kZ8iHmSXPREO/ucQeTiN5k53Qy3Vo4PnAkRhOcLmvCc47KKz4rzvYQhTpzKj75F1S5Pt4AcnRrEiwrRJJrMr/80DE5xaC0p5eAYYTRiCoKLAwujIzjkZqK2tSxGjECEin6OgnsruGMZUT6k974I5ttFDyP0FNEBoECcw0GC747OrjLP+0IPr93TXB+3v/jPlw+yfpRAzKProZuPj72veZAQ9odccgVP/zQsToGfLWYFBKRjFj5j2mZPhua/XULvw6Tkb1BIoeXLIKu7LSnbdSYlOWgvzSrOP2H1LCqCq5ct0VIca9Ou6rsPUjpRn24cLSM79fY7v61C3OZSzlDku/tlqklVimFyLL72e915bTMv/zQMTcJStiePpJk+lyT+hhLNcKInRL7DtetjPCzavtNt1vntt+b/fu97JP1VBCFevX6VfezyYUnpxlj8kjuvJmJpNDYjbafEnNNguAQBxXHQoChlZ2VQd4iPdrrdoQAg6jMoMI1ECt//NCxKIkC26BcmGTsEM3NQw63AfimCDsRHupuQRkd0HHi7JKCqUi5wNEiwTjBKFIlKiEeC4ImVJaLyu8XUeqa//1u9Gr+qNMnalSJJUb/7W7bbaxsVkExyCDw9ozPxX+udO2lEhOm2xZ//NAxG0UENau/gDGAFOh4APEr/JNKcu7wAeICjxN7/1L0+mnlQ5YACBYkbObQ2J1ESL7fpZFKn/nTr00/bhJkapyzyOS1yT1Msb4MQNpYyhjgaBAYY+WrLxp9mYsmaDVUx3nqPlQCgD/80LEdxPZotpeAYYGQpmwkHi8fLks3MEOT+K1NX+eE+6cfReOkj2sQkPHFSVBT/4mix9eEDs4iHg0VziHp2MgwUGlwQqC/UuSPT4xrCYMxQSbRUE0JWfqyU9FWAyBDQHYxnu3+7VlS6L/80DEgyCxvsZcyxC2N2eGtBLahFjpbZtK8YkbmLAYQpjXgY6VGeAxqO+cWwGLNpqXUfgQMxMBHjOhxK5axhI2NEQEDwsbA05MrB4FgN++2KfoQs7tpW8imtrrv++XTETgthBRG0W0uP/zQsRbIkmasvrYnwjMwV+Il+8hay5qCQ3z+MQKstxaG8VKFJpSQ2+78gGygHH///+H4WLyf/8hb9z2VQAh4lj/mUTZ+q7JM3J2hi0PwzLS9rQ6KA2h35S6GMqd5TmzlcRTjVJHAgfIRf/zQMQtHZsquWzCCxUs/pK4r3/vnnq1gQRYkVFhU0pPV+ebutrZiy0CYNhI6oPxYOg73Sqf///1daekhz3JU1hgm48XOdTMyK7f/768mrvOJWAyyrdkCuCAEAYy1YUBar5POVWaGrEM//NCxBEUUaLKXnoEtA1Tt+wIc7xKH0tHZJs2SHICo4sAtob+cOOdMp4c3WKmmmUuUraGV0VtKN/y6GfmMFE1//63f/sWMBksHSTgneVqTf9UArRCrhKkgIHWjSJzgSB9nhTVkk9yIgJc//NAxBsUKKqEHk4MEJRJ0RT1QkJbRVmGXlosBTESiLIoSEwzRaSCoSHPJFvJAzeSCoFATZ3/c5bvK/ywVGmBELP/TYNR0Ao8whkzxY19o/8AuSBGghwMBEJKoFzLLVzJoaJJNOd46Tj/80LEJRIArjwA1lgsHSohPwGRTEEm0BIx7vzHlA0/uEpUNFga/+j///9H/+r/92kd21I1n8WIlYHkgY6XxchpCNLl7gHdDp65HGU6dVX+p/T4dX/8fsRpf9//o/4/0vcpAgkAjLc7i3D/80DEOQwwOkA1TwAAFQUESzb6qHH+DzOitmW44B4E+qzoi0E/HmvWldMTMfByB4fb2hdx5hcx6Fm7Iu21VIgF+QzBEodep0LruigzkwchUIwUBGxMzcef7/91trU+TCwOYTz4VcfB4P/zQsRjI+PWVKuPaAAVQ6UxgzD+307f92fSY0JQzJdiePMZY7DQjDDuSZsXNrf//uh//8mEYe5NEzWfzd6cBPsAWhXqOZULDU8vtOMb2jNFMFw8RyzQ/BuLmMJGHC4cHuJzTRwelIPu1P/zQMQvHUpKnMuPQAFwjndPPe5/+JQDimhsDQNGvf2TtWz0Dcykc62ik+YreRvNpyvDMpsw1913U/U+y+mhdQ/uqtCHAjdme8//m5J+j6bd+kBhqq/Gk7ik6cUgPGDpoUMto3uYRy8p//NCxBQUMa6pvckQAAmYcc9rouBFDmVjFqxikHMGW0rlCDt//L1cjodH//rMrGVyuRlIOeJgKqKcyIiJFYgeS+2nQK+yLIR/Z7abWyM25tuOUan2lnnrmmDGHHGPsnTQmSEF6AJYflBa//NAxB8W6TLaXtZEUtC6J64qMwTA6JjXXHTTbfF34IdSd+c5hZNGOtKEO9Xyf/pOgQosVlPVYfJFA2kQDX//EzE//dhcVZf//03/0lDjih/Lvm0c29joVesNfgOOTm3fjMO0jEEroi//80LEHhqSrrgAwgUYOpo4cSYY7geAoDyEr/3///n+P/SrxpxIdhQTh4Hj1I+q/LakSCxdIDwPHBoAuHBMkShElvE8af////2o2r0ZyK7HoMcwwG6i5kVeilXiD0kxXSTYfzaM4FQTwaX/80DEDxahusQAkxCQAyFFsr3JgLNHjs97CcX1RdSMiQt9CDE8v/9+e/vfHwSAQTkBMOmbrKp/qFuxo1BCDXdrAlEy43QndVR//Flb4NmmiJJkEBA8/YthBdY3Y7JWk6IBmQjIcGWoWf/zQsQPE8EfBl54mK4jaO++T2Vdrot7KJxOQaDEtNlUsyMj4/El5IPqDEBii1dTHZmfmenmJldEppWn064EBViXVNzS2f0//1kj1ymJlDRJl1ZIm4gHsTAkurgTtkAkO0LgasRRdT1znP/zQMQcE/Gi5xZ6yjRUwvl1bFtMj0FUQaKsA4pAQ2+mfOKsUe93mSv6rRLHeZpRNxOunWUGf5z//BQYpTJxCyeloDmsMQfpJB7U6Mf3AvO9WcuorChymIT8C1sLevy3r7f1eP8yYBs///NCxCcUor7FpHoEnbcivmnyEplQLLu1W+Z6czoV5gIx201/t///un3//XK7KRzHWFTLklB3IsvVRJ3d5UAbyDLAbzEEBNFdFyQ4XVCFFQ1X+vDnzBi4fXq9MBEwCdS6TN/D2bUKJBCl//NAxDAUWaqidU8YAIx6ltsBOJBgMwozfqvfjZfV/VdihrAon//4a/65JR4NrcoEIFxjiqGshRC9BhyoqVgsyC1lwhGoGr9kUPX2H3FaePxESD+qFzBBF1K30ThOBdWo+ouI1l86wfz/80DEOSCC8mARmpAACxQLDxA5F1FhN7WZFk3Nw/cOXMRLRBMP0AZu6C/q634uccaKmEFBwIof///6CBuX0xzyfTKiFBD/////QTzRMCOcXP///8H1mn50ttKaDYFhVyffsM7cwaQ3BP/zQsQSGQsahAGPUAAmkCoxcuYaPTdJ/IhdnHNIXC+HrDIWlfUxeIEKACsE0PgFiMwoeazWOojyUiNNY02c3//35Ebq1P////6t9n/vn7a/QkJmNHxYlIiQsXbI///01UC/9gL9Tx7l/f/zQMQJFHGeuZHPaADfT9c4N9Ii+AYCcIttY08XBQp5CHqFkoVArA2hax+DkDAjmJcTNBaakEVJpNSZB0HQXVqqbQTM3Qf9WnU1SFDUiXzfl8l3EFRB/MNL7LMj400Wq7jMxLEOdu1F//NCxBITGabAAHlTEDl87axTSqfCJPI7TQaAoWEEEmoRFza/fXZkOWCiADgwuqGUz6qY1UnCMYUnSphulka41i02o/////IqAyALAwJBi6N7j0FOREcwQfwBCSwF+EeaFZ2p0wJtYDQk//NAxCET0aLNlmpGWIMwhPTE9Q6SLPNF/PmcOsMgCOABXOQjvOHcuXpTboZQVE4Jf////pnl//+LKeVqASygXJRB+mUHUokvGhKuiuky9KWL+5GYOD6+GFOFEsGEtsY2abKW2Uvvm1b/80LELBO5atF+eYSmQMAsbM8vqVoZ0sPDYaIoS55SdJX/8cmoq2s72f/+Inzq3S0FCzAqzRCjmEgTIQKHDZs94iAlKra+F/9pGU1MrVqyuk9IGX2zeJbibqYgEdS/VtJS1Sn0MdWCsdv/80DEORMxxoy02kTEfbohsMZ/T2re+YUAQa///1f//7UH4A/xi1W18DSoPUJ1Ebmn0i2iovQTdU5ZilKM27vu+wsosWOfhwkUgLH+Gy+liQDQGgiHmrOm7u/u7u8RCCIVPc8/cWyY4P/zQsRHE+FekBTLBnwBMPv0whCF+TVD+f6bateC8h69tqhEfNoy4MtAHm1AKFAigTUfNf8q8Rh2CYkg2cXBxh0ZLPSw1hytV+5XNXzbHrLNXDpykzE4ZLyKoJqcTFf6v/r/+v+hOz8aZv/zQMRTE7E2rCrA2Iw2i7g1o4kBuZNhrtIGaF83La4tzm8fZMRSLnq1Z51qt5+Wtn4vl3n3KGShBWbKmVZtDWekzf6hplZ/o+9MnlAwIMQF//6f9UMCZgkcpqoAJswCPDNzNkYECrms//NCxF8USZq4CnnWjFmOGqmZvCn9v8b9v8mUSz0ETOIiqMlC2///5jDzGdf/5eyh1DAMOHhIGHOOcro61/////1RbsZKPR2iylUYMC0uVgAALdapXq3btttLm2ACoaZPRAGaajcQ69Ch//NAxGkTspLFlU8oAd8e0lYSY2zxRtLp+Fby1YbmVgmGY+gllQJahmkNpOLiBAeG4EqpxIaV7aHHTMf91Xwndc5Jer82Yno6On6NFFU96BiT7Q3OphBnLccWODvI5kSy0h0zs//9dx3/80LEdSW69pZfmVgAy+v523O11JNYrZmUnoNp2w2HTUO//97+W7//zjKOFh9iE8boUAnnKTCMWq4AAQKCglKpCiGJ2R7tZ0MjwlEgz3L2Hg/C7AXIhLFIsHnmMYfP1///MVT3H8WzT0r/80DEOhhqiqQB2FABWVjJ56TJGhAFwNRAAgC2QDIlMLF2Paf////9Kt+lFos2hdiEcSRd0gAkXhQYdg+DOkgD9ergk0p/klZYVh/UlMMXpoKOFwgsscqf8wzKzqVHdq5v9blKpkeu9P/zQsQzFDGayZ56CpZ29pdaPSJAYGg6jrd/+v99ZpodIg0DSxv/PZK4kIoEIS+nsAGpkt3CSWCR7clYlVQ6AUCSN1HGtVZyiZpYoTYhIWZWJq+2FAVX8qpKv//bxmZwFBV4f827+fG6Rv/zQMQ+E0maoZbCRlakazFVP/JfoZETIa+VkgrVMmQIAvNEh0MMAUMVr8NIR2MNwEMPgFCwXmBAhkQMkgQkwCLFty2dfS24MdwYuzwu+yMLAEF9RonEElpV/////+td32VZaFaSJ5Sd//NCxEsT4YJQCV2AAyc6a6M1EGkMWxPNk1tER9m6RgGMwpHBJpmOQjg4FzDsSzC8DjF0MxoZgcAzhIC2SAgBpQIKCOgUAdoBeDkiLDcIxWarKCaYUpJmG19z6Ehv++aKN1m/v63481l8//NAxFcg+bpQC51oAKbJo9Tqrvqb88kgUHNDiHDXUb2yMECiIbHOvR7tU9kziBOXD5QTu/6rH/x60GBgIBgMD//54uh/PoAyAB4XRBLEwDTAuK40C6IWcDIXiIDdSozHB0zJZ2BMOyb/80LELh7ZosZfj2AAiyZDzpEE/jdVrFixzqBQYMH6+mbanfRy/9TMT49V/7r36Tejaxy//St8WNu51Zlff6TM40YO0lTQDy/rn/nAy4BihN9pqp34v5j///0VkAAN3um//H4h6Q724+X/80DEDhbRouG/yUgAQwDWht2y2HveURF1IMbOUGMhd7kPefar7tXV//38lNZooTiwbDCrT0EL1tteXw+uWMIxpGCmubnrRcsxA/Jf/2dTdS3nBPar/+kYDAZVblRKLkSKsbGJNGoI0P/zQsQNE5me7l5qRHKcMGESsyCejIvyH27lumY0DOSPeoJp64urRqbV3/7OCHUDdXr5PJO6NDNJvE/5nXenaRrUaDa+LFFOZ//VPk13MQqO1lEy5NXWQfk97cbUg37DISKhjGH9phpbRv/zQMQaFDme+l56SkrUGca1p2msdXkoyC8zISV//mjBYoSYjzVZGnoKxKhZ2VxYBiHizvvDpFH9/42gTEU//7EL7pIrDQAFvYEEsGIKQBBCRs3wvxoJ2ZiqxTfGTfBLFc8iCiKRw6ps//NCxCQUKZrNvlJGVJsSpGJnq//5cJUhOozN5VW3qj5rYzlT8BCT3f///5MpcQF0P/4qgaeEpYdrUiYCABP6BvLBiSxoDLCfmlvoDDawdgNSwzZWgPJIBRomrRNHhoR5atXbr/5/FU3p//NAxC8TGZrOXmpEULSudGVpatTGcRd/6Vf/1x7Bp0Nm2f7EjmmFzhBd1SIwAFt0DRZRhyo1CQMwkFDVtD/hUVMHsr4k5tYFXaEi2XHcFlYI6Fq01WrZ//tfCqbKpSBBUSc4lEFhCAL/80LEPRQZbspeawRQHv//9L2pXcztIlV/+9qoZKixgcpdEBSVFOyMfBo6T5HIoW3TBZfHtFVDT/HnX8NbVQStRRjUeLRmRiurWo//2YqOOIWu0zICgi17BEXEh5//+06HREl6+PW4w1z/80DESBPxWtG+ekpuqgcl//qnW6qv4qX6ObXYTJO0LzXxl5ecII6aKaBs0aaBXQNhOjx0u6gC4xlE9+m//ztGUWqeNw4owEV9OFzrYYD7f/9zPf74mKliR9Pf9zmDxYXCBmpuRMp7aP/zQsRTE1GW7b5hRp7l92H5Nag9atZOKH+qXgI5FuFueRzAc8B+4yo6Bu+Pm8JKh3TvRkwBu/XRQSUUNTWZ3Ky/xO7//2gmvr9osrYGQQNPfV+FRUWUW6Yclxtj/Sjl449HMdgpdCWEcv/zQMRhE/GC7l56BHqM8JWJXKsWZU0PkZAHUehxvagmM0qo9jQ8oakytVYy/bqQKIioKu7Bi4iLHlh13//2agLK1FDx2JUz1//JERU6uglUPSS1og/SzM2ElZaiWduSNn0CdY7Fdq15//NCxGwUYRqsNsMGOrg3Y7cESxNvDMg1KN+ub2+iqUSrb/9rbW3oKBFMHVphyxoAHDN3WQ7Wi4284CyjLr///mhIOgOaS31A+uPjzybAfU9bqdSMb6A5bqSjQQlBOQQkTMCi9faNQJoy//NAxHYT8c61nsIEdqzXEmVjX9V0ZtnfmciAynUJAN40HBUaqeIDRxusLCEPu/8i+rMen//0VQbpJywAamR+EWFYC0mFtB8BLEjfrEqYKvPKJyTUlXL80eyEHp742MJ5Okd4NeunmyH/80LEgRPJIpReyYSQCKNjhdDSoiMFmNfh07Q8WSeepJCQ60Ib/3PACgBKxshTB8McFhhkSZgQCrmqy8lWB8qkyQ2c1vk6Jd/TVa1aVoktmKQDwZoi+781xJ5ZqZJ5lq2XRz/layJxwCX/80DEjRMZMpjewYZexUX4mhWrDXfEm/HxvGwKLQgweahiDDRgCJsqgZuf4t8s5fMGKrC/IMvpcU6on/Z1TXWYXgva139fEr162CTCZM7jTNHvRK3vrqW4UuwZylmdm7lL0enmRLGkXf/zQsSbE+k2YBjTDF1OyULNUiBqxxRSFA66oSxdqJ0XZ62vHNPD2Jfctq2WlErVl6PRpYIUXBUkQBlgrTDW9eh0TgG7cZXOC+UyEHhcH0nr17B45tq0qZnkR2CcZAAYJoVnCI7J+OP+sv/zQMSnGxH2MAjTxFzvsWTTfmj2W0UJMe6TQnuWm/9LJ0h0G/SOFT45jNf/ytrA64G7RRVOojKbBxjaiJCNCma23y9zB2FCgMOrv7sPp7iy0xMJjCQCjIAnAo0lZ+ni7L8pNTH0n2xm//NCxJUgOuIoANMGfVc3MyYUhlGaXs6E0nh6FGh7OZDO3EoUtlAhrncOIdgcYio8xzqNKhhyRGFnqDHPfmKmFPEIHCROaRAcABC3kiyDRUOk5efm67yGTbFx8GVTwg16d4SO5Y+KqDK9//NAxHAiyoY4CMPQXO5qv55rdoh7vn7KGY4vGyMsE1nqWWkyKjplVtXs9YBuTERXelz2RyzMztenc964xGa0PiK1THIhTxLsq7U0VzaV23TxnBC1XezUwGKPxyqaLEchSJAeBsacFIz/80LEPx+6IlQ0w9iYjjnx0Yp9/pjhSEQciqCg+NeVG2qYmvri6+zjeq29zl9GJY5famdO2m783nKy/H1sKjMrzPO47C7Ff5f/uWn/0ASfjYGGFoo6rVrOEwdjnyT2KJFCyqNFNOriiHX/80DEHBXiGnC2QM1sG8WGGAWBWAEGiLwS7uR8rwlNXcumUD1ziub/q6VEcN7K65DSNPP/yzrZvg87c0nsDkxECDvf/0W4SlKqCzzAY+XR7W9XsIU2vtRJlElKK5nyth6ZQMrzOJPPk//zQsQfE+G6bApKRpaYSDxQPQ1m/9BWSpmxqVIxPXeKf9XJ6ops+koSX2UcQau0meBjK/ZzKjXhu9xBK1F6AqGAB3IBpZl085pxLWPuzeTmko8UxUXJVhux0D5vuGVwqDoMEQMDQ7Eozf/zQMQrFQIWdZZAxUD8iEWNaOx00mynKY+s1ndzsOzOunp3zEqV2Awyjb408zu9Qgh4uLMD6CRHjDlApp/NTQiZnES+z8tKi06yPzsjzLN/C8JTogqjdUjAgaCnEqWd588+MMLt+RKZ//NCxDIVWgpwtDPHIBXycvy0STu4h/Vi/pcK/9qmgAHIjAXeO//8XCYqVApJirlyNQnI1IgXHZqB+wwICiNQ4tSREaODZKAQQKCiQR6DXQt6p8ABYRWGQvJepzpJ8ARj53OSeYU6Db2M//NAxDgTeT6GXhjMnBOsmWOPVcT8VBoFxVykvmtMkxVn7NAFqQDGgDzOIWVcmxGSp8Q1qHRopE449aECc1DWuQZJkPFzQk4ws0yVi2AhZ5xBBZcsgBg8kTaWnDBQUeHRlR+CFOuIpgP/80LERRQA2nV2SNKsCTb5t1ItFR41bpQVbgFKMD3glTQrXk4Kwx72NpSGManSN/UZZrBpFNsjpq0YoZ60yw82YTyQTBU2BhVx0FofICQ2BRUJHgdMIQdbp4UJzY8TVKQkUjL6642r7l3/80DEURQoznV2SNkADjkikDrm+wH8GapA59mDz15rN6HrQuEYSKyqgF6SfUDQIOMQMUKTHqdT4apApusSXQK3uj61vzXObIcKRu2nYiOHAEwXGjVuud162fFF0IU+eCzJLAP0FTq9uf/zQsRbE+Hyil4wxNTtWq3v53I1P58pG20/xMGs6qICwnUSpY+d3MEbAKbiFES2A9p6iopGRNHSHPRiyNp1a3VZbEysUQ53SPHePVYPApaW33jFZxrvA3DgMvkJKLd1WikQNNEhhhrkW//zQMRnFCIqdP4wRWj0rNq5jC9/wMjSyAWMoEGN/91Xr/1qt4BNhZCb0N/zJSqkcnkgglO3/mlNCr5jh6n/i9aRH3r//RM0rRrEHQ5dMudwzf9YzE9RJsflmDI/t9a4u3oeOnkpNE4t//NCxHETwgZkVEJHBWcvheaOm46Oz/w5v3vC2gMhyJ+2H2l/c3PsVVUBYGhWMS1mdAJ0S+Gwk/JsiJU7hzgBsa5ZjPsB22nUgbBDaSLzRq1VI1fPP/IqSC03O5ODIsax3icexDHf2C4b//NAxH4T0bZICGBHYCphLiZcgb/RWOHB1XUNbPbx0Z29n9b2OUWlQZIKU3DwPsd4YaeWGyZbMRoYeTBzABmPmbEe432PZ6qpR5nSYMDFXl1uFq0f5ARxcThs0MSmH2DPLtOu+5C2NG7/80LEiRFwykQKeZAstL2VxX/2E0HVKZRt3gqDhcSMSRTp2cxBWMcFTIRcwwPM1CzHB4cA1vxyBFdrsYolXKIz3gSzOcDPo1tKEKtTEkJ2kIO37yBeBW8e2t/+l6f4kgz1P88xNDpUaxD/80DEnxLg2kgUeYpwk5qWMyP6Z3n/RXZURDkKIB0YUKHrLIqMHDuZ6yfV5J592sgFg08vPrd00IcJ0FUClSWa63WsVY4BCDEFPVkVHMEVUdI6Swbl33flFjDO9+G8s88KStYwpN07t//zQMSuIHHaSBDbyrwqhySrBo/xcLmqQOQUggheRyQXPfBi5+aNGmFydioJEhAxf2UG/CH89ha74YxhR1BBAQAOcDOx10T+hJKf/r9Opz6ix4IAOULqDDwf5eoQKOLPmNjVBL+GGu+R//NCxIcgInZ9vspFMIw6FTQkBRxMBAnWassbtEIfdWxG5NbqTv8tY2b/0qMKIjSBbh8YwWQiErM5CWMJjb7yMrRzHLHFu6ntb1VLM01CiIPgYTgRmIIPGDB8EYfuB9PppYE0IcIFCoPi//NAxGIbMZaJn1ooACIC4k9yBilqFDhhAAx++0688M5km2UsLQEp/iILUYYb1SxOlZkEUkJlYmyTd2JBsKAAAHhb1JLaaj+QwjFCTmDrG+ieCWbA2Cezfdn3ve8aycVmL4Ysz8bJNRL/80LEUCXK+rGVmFgANeaDsG0QAgWvJn9VX6ByGFkoHHoHSgoKQqHYiPH///+gcf/f/ygdZEP98z/3/////XDKfff3+aUmaEs+wPnCgoTX/l//HAmqQD/DI/8nhPrI17JTyyMSVhibYor/80DEFBlKnt2VzDgAsdViKbOnEDnHEptkB4bgmo3c4qXOMRz1rt5k1CIsALCUSSaseqGur2zPOMMdo2EgcBePlxaeVEsmcty0qtG6Kn//6/67VMzWKss8Hl3Vf6vI1bfnJK3HG7bR+//zQsQJFdmnEl7BULposjybwoHSAwkt2mrzbvX6lFGPGMom0PLE9qaFhMxxrxB1H6Pen0qdhIAQ0gzdvuJv///bRZMlXHQcaRZzLbWu//sEu0cQABMCf/ajRSKKc4VDqSQY7BmMXhN0Ef/zQMQNF1K23tZ6xJRjInAFeoRx4NkiKFUQYXkus5633xWp6foWwnWoNB4LJvttBmUcaBtbffb/pg8OcoZ4mjV00wZVBOuTX////rrmxncQgLAQncnei9NwbKvDhCpL2KrMAakHwekb//NCxAoUgaLeNnoKmCTNGtonmms8uYZS4TVj/FLh+K6venG0W3BsBJzfKMQtwqXr6o5wKdXqX0e2/8xztUScPgueT4nDKHHWf//tBIUJpu/+u8GyqmawB0WBSAehKnVhubYAubEMukVz//NAxBQUEarSNnrUVJjUnODupFp1nrblS83GMXCrV5Vp+bTR6aSEaEoOjqlKku1W9Nd6vOaRTSIbZ4BcfR/5X8WWhYaEwBIC2moMRsJEWbE6K3bA3LAoN5Q5sWFWhxcEdDeW4kqXT5D/80LEHhQxqs2WYMqQ4ecYBiHZBEqFsaj0erVVA6OCx6o/vtVq/85yoIlOKjQqKJhwSlXO///2oU9n/+qLFUhKQhlBTkSiwuHuJqtShalkkQZdlxd0XO6BFIrff6vQzvv/783kgYiiyRT/80DEKRNBHr5eeYSUk6GUtXqT9ciihQNI9WmsYBRKAh4zTIlgKxv///6P/z0fIkmNAsKWHBuaJJRqADtGWU6tTQqLFwTLgvyJ5JvH+EyF0L55daN4900nXDv9MZw0jNoCEgQIFw4lBv/zQsQ3FFEepFbCxFyC6AogagKAAW6qihs6Uc7////ymla3Y+PPheqGMpaCi6LLjnVEIIU0D1FbjayQ/y2ue03M7Eqc0mQygWMlJpZ2eMVLXf/idpVTjUHxhh13AFH+b6DjK1WML5k9vf/zQMRBFAnmlATTzjS/rTTL5H////9U92VxEWXVPIbktSuD9rA50o8idaLLqEUtkhdplqVBX53mTxWcym9Z0LwAcSDxS5JfT7Qp1TerWDhBV3xo0Zcd/PFx4hcVeACf/+8OGn/6q7kL//NCxEsT0SK5FsLEXrpeMPpVBmDcHB9YUE54ootG/hYO6sQUFnQQJsRqvJqXxcsTIirTSsc8z0mAERI5v/Vip71ZxI5xX8kqxhVr/qaNOGSxm2r///+dIjVHXVQ4aQPDLEEVLLbpvuAB//NAxFcTwSKYVsJKcOhtxE8JZUG4gosOBJH0rrokmx3KJzrGh6ow7mv4WHQHg/NaI+YvlI/qug0VMERgFVv8j5UWhkq0r8vtUYLMAxyMgsGjVRqNBQU9mTMr0w0sM3KDXmkIHAEBCor/80LEYxNB4rZeegrPCQ1HVUkkqa3Vf1xAFRNAQQ6LMj/9SDDoDTy1965IkIgdLCZvpR+3syADfX/9n///z3wVShWAPMCAoALEyTQAhTHBIIEpWu6QS6WyrG3LRClDwVCMUZfUWA6TbLP/80DEchKQrkgIzsYQIkDUAt5d1HI92L9PH33ii2/2Hnbl/ylq9FbWKSkMCjk/BSn0U7Tv9Yu1tyvS2cv0M6tZSUn01qJcwLFezGCzIZAnGgg1V3LRkC0JMvX37GruYObHhliuXCsYNP/zQsSCEbBCOENbEAD3t2NDCtR4lDg0DAHimOQSgY5uS//Qbsy0SpA8s4i8xKaRFIYw5QHGOMnGB0nW1pv+nrWdW6CJgyaZ1S3WQCUSMi8YFBEuGqJjMkm///68+///lBBrl9VpxOJySf/zQMSXJFPaXAGPaAAkbkcRYGEME2UDQW0CxBNFOx179nt2cNWSfk+sXtUpZWcmj0TQL3bhX7iSO4lmrHhY9HI77uGWoBIXgngiK8jrKGc8oGddF6xBmcoqEwN/7fLlH/KCaiyT5Pkg//NCxGAlkybSXYlYApiED2eJ7qWN3vvhVr2Vd+pc9zTfvfTKJkvJjX0/Ycr7qm3tfUP2bOr2w2Prms3P4Df/ItO/41WZrvjDTVQ7n4xuQXmSYc3i0yWNf2zH+b/f8QznTc9xo9WRsMKm//NAxCUcgpqoAZhYAB4+tNGSCKuWnDrzAEUnpfDlC8k1drtPHopc9IfwDQPLpDtlvth1v/dP+sUmyhKjpJdut39///Xff//8X1LKu5ZdavU9lf+aF0f1u/4fbGUEgkSJHy3i3aNM1Sb/80LEDhbZUrgBmGAAlwXjuyFFvIas/Rb/2IolCJTTuvd5+P77ejji0t8+8TEByfkG8Ns8BA5IB6pmfnpma1vPyWy2jPHIr/97gGH3f/oMm////FxIEBf/8uLqay4NagX0STh+lBXjdhn/80DEDhUxuswBj1gANoz62rbImf98z//EO9zm/OiAqCQHwoNQSScXjtdwNxHHem/jeRx+JzWthInG0tnmUEIT6uImUVDZ1fzya0k07wV/E3+r/6IBGWXOwMAQ4GVPz/gagADTCAmaNP/zQsQUGZnKsn+PWAAVoPNRMI3y9BwD+LcqjxnW3aRuCT7v4d//09ACXj/9sIk0Hm7kBQ2wgSjAPRtcW05M/6yU3X2lKMSgebt5OtSn/3f7kkTekJ//3nwsXMCiA7X9VU8CT0h1CvBu5v/zQMQJFVLqgAGPEADuLU0wrPaRpv9/Q7KpCbIRToQzTEd0I1rY9vXa3v//oX+r+/z587reva1U2VstqTnec4jQjP0YLMRxzI3VClBpBtRVo4+Xb/LtUd/mlUEZIAACQKI0oihG6xxV//NCxA4WOypsFY84AJa48dWzUv+5zfo4761NRvrcodf/16slP2951R00dIyvzv9uxzIcPC4KjZzUKf//s/84kac47srFGbt+lJxqJT9nZ+ahK/+Vf/0IIAi2mkpJSA+wCbsmF9wy3vGk//NAxBEW6jqkyZE4AEQ+zmEe9hIme6MPjgjg/Ev77REImDifzz3GhhCHA/cmn//Y8/aYjljiD///uOGHn+Yg6eDQ4Kmf8oA29AYg4Kn0AWV/8pD/+SFw7fcU+CUQ2WIQZfcQrBVmGKv/80LEEBSZqrABz0gBisLuaNi0OjZBiyLKGEZGgobmJQbEoUOyE17htGWUjvdUJ2tGM2VWc6zVyvcqfl/uzqV1uUlsZRdNktG2VrWeTG/fSgAutuT60foOChNousDiJ473BrJXDRRmjDT/80DEGRQRms1+SYaqHJET1UGNRT+4njbH0womExqTN/w/qlbn/qKtU842z+duJIMDR2j5hir9aX//frOgqJni8NK/+urAlF9q7/AMmAIbo4upGaUxYBwpUb/W8HQXjLjFIB2J7C90y//zQsQjFFmmwZ56RpYP2HK4vHv2oDcGAkxztikXS1+lXL/Vd/vqTu2UUwjiDDsIDyPCIf//+sTmZQ79FZDgb3rv+AuDYPXKVIxecEhdWtTpq1TFt6xTG9hcNyQYgzqBiwgjRJ3nIfydGP/zQMQtE6Gm4Z46ROrvpkXyEUjP0ZiCAMDCEF/z///8mXAgy95w+wXHDRzWkEkFgLaCDSjyyZLdp9Md8BvJJ3fl8rvu9SYP383u9h7SisZkdD4cjlkdzhShAQWJK3+ClGIRCPe89p53//NCxDkUEarEXnsEtJ6sHIrov/qwcJHIDQNvb///+vjuz/9qFQCvgdbdFo/IuASPki4KEja7KrCqWpYCzMzf3jMx/TjG0NilmMqa6RrGldg+kSY1tRjH/1JaLjxbdxKVcWW7o////kCq//NAxEQTaUrRnjDSlkBCQBNEq9fu6FoIA5IoaMMAzkBZt8LmUIzVXep2JJEHRc36kih6m+t2U3su2tNXbawhxsulIAy9yOcxdzSqq2lenvZ7XNY5Tm5bBhLjfq/ypvxck3v/KLqCSWT/80LEUROA9mBZWGABMeAmmyC+jO4NfrUm/no5bse49O/QwxDixP8xicoSAoCnOFQR/74tmGOXESMgbBeNBp/zGRvnnnNU9P///++qUVlm///u1vv+h8fpzCQ8////5ar//rRyq6oSzCT/80DEXxVTCoQBj1AAKuHGKMUQFBQ4oLi5T1OJi5EOKH3bXeU5311/9XRl6Mpzt9TuQUJ8QdBRquRjkDhQ+H6EdXDjSAOHxQkki3YDsGCxkfx1/n1VC+6+3Ml05dE4P/ghwGYCSTJhCP/zQsRkFAq2vAHAKAFokmQQBCFGlGaQeSYcsHrHhBiEOVBOCFkAACCWa5GUpo5liFZa2KXe81e7Xyglzb+/kFr/pi01gqzq7ldFaotNdYQN0CUCkaIUEqOlELbQVNIbSZ8JGkmioY2y4f/zQMRvFBnC8x4wRUz0ychtc1RSKUphKIkBOnd4qp4EcGknmkskEp5O7pW2pLMi5SPyXlnBI0gKholV//9V2/uusTtlwoH5SkcZOtJCSxUYfP0se7CLRUQENG8A26tpnxhG9qOLQR8X//NCxHkTqNLKVBJMDNkMsLQCsiFAGAmV1glBNCDuBKEo7TCEcABguH+zskEJRb5ccCBzDHIe1////g+8DiofJPtVIdM4BSTdpj/ybqxS9aeEoeNFnZYgckzTSkKWRr/KX4SOV7e1AC4Z//NAxIYXkML+XsvGyjajzB5fysjPLeYM7g7LFubQc78FLLabX6ryH+1HbjdP5Xf+0NMlr53Of/rX3JnH+zvw+UphFJx2Tw0J54zEuX+cGydfTPc//6cnRIlHQodtMrn9UOEf/uRr5GX/80LEgiUSusI+0wdsUAVhihKlRo2FAU/+yWiJagqIlaH0BSANlBbR9XofWvIHOcD4sxgwfzBPvOrF4WLncBVVe3HDP11X9hSadLKLpxVbgEK4p+oEVlhRuzOaTpaWf+3UQgYIFMKFxDL/80DESRcZltZeewboLf//00yQXQFqYbeiy367ogsWoaqSeFNuOROyMfFTODV2+AMgnbOkgUDLpKb2u4Af9aB63cKjSZfF3+yCPVlfFupe7duD902va/6m//DLVhCx849f+jWv7CogRP/zQsRHFFmW8l57BHpUXqiSpxh9qPv91WZ5ZJ7bdpfgBkpwX0eJoCOGE2pIbEbOFyqN6yiEf4Ar81BMHPHRotAU4pP40bflGmCl85NSFX7YiQFzpQcTDt3Z/1faNaFLzbUzSTFSFJ1PRv/zQMRREjDzGv4LzhoGS5DQraAJU6YZUoVTOS7njurccLzCQHjHtEdxC32d/XhWBTSa02LdputFGidaBqA0hou4u9RKLde9YLKRKwK7S5n//5HsV6kCSVApJg2M3x1nWnpgFJ72atdu//NCxGMT8PLa/gvWGLSSinFx98pWqXQ3MZYUBaUpamNhjOGdW+UppjG6fSVPKJ5lAWevT9cEGOyAg5h+uxP/+KO6LPIkCFtEslUiOWXVu7bC0VCkVaLEHESqLdRIKsvC0WoBEpanDMlb//NAxG8T0f7VngsEGsgvIdPqAR1eHVUCNW5eHkwxfIKPGBQ9Ht3g65YKjNGWPdlH//+HYMiVzZ6eBU89BuyHRKoIJAr8DsCCKYUk3DiP1ELCHN7QnpYuN2zFxuLJaC4kM4kMYkETUSz/80LEehSZPsZeEYYa5M7KgqoBH/3b2/2P6YUmNZ9IM6sdisf1WdteoKEqGDH6kCJOR/x7seWGVdA0TuBXh9mUsRZn1SXzNUOKj39qLTAukT6mmBcbUrzczNw29dWzXcUGOMXIMwaa0aL/80DEgxRJqnT1TxgA1SKkXitBQBLCUyXHAHzvXrSooKTfagGKxxl0VuNMPkGYHYOBVbbdvs1Bvlw0Jsn0yqOWRMghokbmS6Vklb6qtX7u19jQcZAz5cplwqLTNHZ01stFaH//62b//v/zQsSMI6vKXAGPgAHnnSJwyGRyKSSKIslgQlkoqpGHbMo6qRlJDjjQfDi/878o67emFRm4lMHWdWcPxakpgUACUSeA8sOxOLBURkQEFqrJ6LEO2Dt4OGB6fN33JHvYlYXHiCLsFENF0v/zQMRZI+qazl+YQALQzHxXZ0VH/aAvY8VQxjEbT3emi+7pLnn4v/er9KFxd7myDEEIEZUtRhjpFScH0E/8Gxb/CiRlACSiEP0lIXFaawsm8qVzTK8VAwcElT6iCwDTZ6GJ21SXr8vh//NAxCQc4Z6phdh4APpG1FtinfqhcKAkaEHQoRPiSExCDLLSnS4KUt6tOdbRNmNuc4dGaBWFX7r8X81d7g21mtdM1MSffje2N3nprerw7AcUu0uDH///7TB8T06FjpA26HB4PXiO7ID/80LECxYx6tT2WYp6J0imCPQ1sRozOLp9q7zmdnyCBIChK0yRBEyHv9WdvNcv1/KUQWzoIMhc5RoiY4BiomGsz9yLijiAoOCpn///l3FgOulf9TiYneHxOKBh+BhQB9L21HwJ0qJxwpf/80DEDheKts2+ekR4yOOeASWKgRzmup6hvXymfSsZotECFgQPSYaSFUZgRrfySS2oqM6PRtkZvvQqIpCSmBuCDq1f+U7qc3/////2p2myY4uRJDzxL88mPa4VafYq2plCWFONjejHdf/zQsQKFHmq2Z56BpqCZWbx0cZBT2NhA4gXv4/k7jkrmMuaI8ZbiyxUnAtU5YnSkhofWKszrz0n6t//Z01Xh0G6iT/YEv//4i0TLg8GQBR/ph8wm9MALB1AvcHyWeZB86ajxsMhVSk/i//zQMQUFDjGxX54kqgBj8eR4SrQ4mDxIM6MAzEVkqgpiQClmZ1ukUVc1d4rcGT+QAIHFErOBn+DIK///xYseZFCJb/0DW2EgCsy2a+Q2J62D2E0uQNWLDrA/HKAEfmeg+S/YPsp1o8n//NCxB4TyrbhnnrKHqMw0Ujox3CW3/Rq61an3+0v81RSmhEDqGf/9ikeu3/////2lo7q0PidjCn/uIrnwUVVWSZBSFORj8uVFyLRMO5UYKuq4RugSrT5e9cOlzK6u34tHD+YlRAjiYxB//NAxCoUEXrRnnmEltC/ZdX6P1NXfb/U4lZYEgXDomFeLZFv//+WQgNiRYQe//54mgeG1Ul+gWhV0g/Tvws1Odwhq7BURdo/UQUQg6SKaG7FPnxkHdo4LQyf3EkUt5Ax3evdeyP/0s//80LENBPR5t2eeMSy5EZ//8Gx8oo5//YTU0sJsyDw7PiBf3HLKxOAFVU/wUjcsY/FUyMyX20MVF01hOPmdXT863XIJlKPEtmWYXZHooiBBIXKWrcrJ/b6+r+jlbYzs/dSoaVhUqfRkFr/80DEQBPB5tmfSSgC7///w0IiwFceM//QqRQWQxAjaUABKkcijiTADcQyMEJFwHH22L2skfx3GABBHnR7ZOoZIg6D2Lw7yMYgGgTAkC6ZDuJpsXEB6FxY5TQyLAu5kRxzjSOglYwxNf/zQsRMJQsKob+YaAFPHgblF2Ih4Ss3NHVSUtSWt2QHOX1FMkymi6KVF1o06V3VppkoyZcaPRFlo/9Nv/kow5C4aIIU07r/2//+lvXrdCsuIJlxDAQqXI+Ww8I5rGSxKNDEspifoFhwPv/zQMQTGIH6sAGPWACL0q1qRyn26HOZRvG+BcO8eizIckY9AJGROsqJ0kw4kaFlGzTvDnTw0+xlwy7qP5rltbW7KuGPhhvX1zTWtbt///P2Jw9yp3/hr6wJ/FgaJH4PP4bTYajEP8Zy//NCxAwXmbq0y49AAFkUq04Ux+E/UiwlT+WyhYaH4ohZdspjIjuxoSBODXEA4R5PEECZFiw1CzzJxGoeIRXH/KJT+9JSUqfzHEq/vafVSnKWLA4Dwt4Yf9KP5UV/Kf1VXz90TJEF7o9h//NAxAkU0b7EAY9AALMjGBDU8qULNNHvsIywJxR547qYlVDopSA7D00WBYFjnZixR2UgRBdyJbX6ypSmmRFD9Dld59cbTXVsNIFpiElWFBYcXP93///mVRoAzS7ACwmZeybploLexI3/80LEEBiRtrgBj2AAFjMsnpfwkKnK69gsInaIJajYpzjG1ssOT8mLy2BodKg6ORfcXutqzBh9+GstsrfM19f25wxE/feMjLqdXMpLiFLGTv0WQVrM5bqnMEYV//i/+pU1pqr0kE8RdC3/80DECRZ5ntD3zEACuX3n0OIrus88hPa7MWVXS9S1Nf66yAqIQsLMsQ1tcf3tDbNiwscsiqt3881//X8euvSqK0EiwFcwiyDSh3q578iyCwUeVDVZ13+SJwVCbqBKAJW9uSYUDMIm7//zQsQKE9niuZ55hoqAnDiSdqo60yOY4vH8/CkZJMZQS1umCXQ6oCpTIv/2hYexVXcST0VH/hO6PE9vY2iG8QoW//+dkJ3rjkGf//+v8y9hJKl1Aqe4HBqSty4GKfJn9+5CNvsodgZlGv/zQMQWFBnWrFbAhn4RolR4R7cMxGIVAjyk/rOzN3/9kUWEBbJUWITt1NijuVk0y0/y75suCHH3f///9lCluOsRQOccQYYhKkDkU423LrR9ETkV27bP5u9uwvwdQNA9WURD1azDXZGM//NCxCAUGSbFvniGmiYC4Zv86PL1M9iDJRmv1KVQxh4eAkprWlLBYPk//6AAlIRcM/2sQVWAg2TCbnva0jUCUWjcGL1LviQhkrN1Tzsw/7WscPIZjOBrwNols2c98lmK1NA2//tC7ftO//NAxCsTWSagVsmEdsoo73WJlr3BUMqKwOKHSSRwMp//61/TVeQFUqQ57KVD2DUqArZYHR+w4KXhW1ZheRC5/G2xXLGHgnjEeRgAByiJMBc69nSWEYfvBAZATp+joYk9qdMhwZ7ddv//80LEOBQZ5pRWyYSQf+ipOzPkWzuS+IOab////fsQn6gGgLBFNUD23drbdrRwM+CiQCjXagoiTGlm7fkjE6dOZSXrZ3ecDHgqPb9tuItVjP6GMgiAI8uXmtvM/35f1ekxUBgEK6AmMB3/80DEQxQB2r2+MUdOM//+xXXmKqVtVUetkkDZdvuABQQyyVnhpER6NK1swCiMt904zhhSXK0Z5crVKSxS3hhjO4ZhYgWpSLT//0QuySTyQikxI8oUU7xNyzJ/Gf/D+0LCu/5rv9z4pf/zQsROFCkqeH9YGAFXaTIDCaxZAANBqCCfWO3c1VZAJSFxhQxiG0UjAh0YJFF6w7E3QHxGJA+A8RQIBguidjyx+////6zLW0/+tzLHnr6VrqilhuQHv///BABh/62/Lk4BpECpCoQBGf/zQMRZFDHCiZuYOAAMejHCBmj4jKGaoGKBBC8zYMyBAUADgtKxh6fKwaLTOxMRgzQBEHkw8kxSkXICbpn3f/b//+63bWtlptspzdCgkxfH8YMeg36boByw5Y7yhoGhoJ+xKEMejN3Z//NCxGMf0rKIVZpoAEt8rdn1LRT3G4+196LJuyll9aTf903NS/DPwCRqksaIAAA9b/UABokLjArFMBxHZYCUGCSmPSGcBGQLm7CmVCJnAEAX5T0VtLaAfBhkEgIWUmxPDmk8yT3/V/////NAxD8kKrKFFZqYAP6TlMnSGtqKJUIN667pKOlkUEFoQt5uyloj6FmivE2Uqa6JelwmTxqi9TamN0zZbuikhn3UZMkyTpOaJ1qZJiRHJHOKCT/5mTR8ckmoSVxR4M0uaZ9sCBxp0I7/80LECRYCtpABmlAALApFFlg8RKowMTmTWg5o3zBFgKVR9GoaEzAgD+F4Lbfu3////6Ia7884kfmqf7mIVPs5xkRBGLZrtICIXC63//vp/e+9f///nkJP+GBIFyE4BEIcjGolRhOKxSL/80DEDRQJtqABmTgABpiAdAa054HlicihcMgHuwOGYIgGDT7DQg3+6GE//P/5voieeXdNDChdX0PckMC0i7MeNzweCwNprXl//B/d/s/UCaoCCMWEDJ0SnQ1mQcJ5moP4vBYo9kHGFf/zQsQXFDG20MuPOABu5hYqxFSBESCCCMPucLhf5N7Dxn///uZ1Ncx5xEJEUyefmuyTzx4Ln9UHBGCQoFf/6+z/4KM+BxIigCETThlgAjXEFsfG1z2FhilUQixsgnmbZxW9f237V8Xmi//zQMQiHPq2zv/PWADI+FyqLpsfXmgGCZRbZLI+bmeme2T75ef2HLYtLG3J9bTqZrZf3yv01ig+3Szzwe605mfj//7Z/xdz//Nc1z8Xw/i9tU2NqEvV0Udqu5RTFf/TgYG1ZNRBAoHw//NCxAkUcabWXnmE0HYgediXbDcRsMu5W6hvG862lgenUxcYXvhJvvee28wXjFbZm2rdS713u01w0wCYSzlKip335sMYppgrBnLN/////RCxEi8whyHs2BTiVVsJXUzSkxpYwktimqyq//NAxBMUMZqgAMIGlBYrEh0UdLKwtesObxjeWURAiFpIWqCrrV4f+/UD1gozAIoKjLMp/qVvG4ZBmWjMSWMIqnq////2L1W0pDg15VqA1R02fQXWwpFRJXaxidnLNu3FO+GvRSNfY7X/80LEHRQDVpQgeMRQfolUY6MwQbQvt/XphXutCkJ///30bZv2+vk3cyOy6MymMQqOhFO3Bsuy9tnTbVyMsISTV4eG+/utttkHtYiku5YRqJeWRyIA2SUgZU/HmCy6HFPA2RbxG8wYo8D/80DEKRM40ur+SYZy412s+RhUGQaNf1g09UewH3/UWNnR0Yv6UrIMYYLV/6f9rqwOFWaGtcUbKkCMwilamZSgECkCn6u+idGLbbX+pZqbadoq2GFmBYs3dKgqCoNJO5r4dVgyHQVQ3f/zQsQ3E+jSpvwJkAis0CFKxW5AWb+KofNJ21rJmQTZxXzIYUl1BSa95NQ2HKyiShgJ6r566w1QCFKaxv26THD1ihhYDDhhXWcbwwKiIKgkLgLV/iIBA6DZ0Q/4cPXhUkeY77VAyAq0///zQMRDE8D+cZp4hgwsJAKK+KD3QksyGp4jSkKwuCYYmwuf8UuPJfqiC7CBzbQH6gQyhMgp4g7a8o7o3bJP1rznW/U5b1WBBxJbxAYieKF24YE7z68YCaTbbQzAghNgG/QKwgYNr0XG//NCxE8POCJEM0wQAFCKe5AQa/IQ4mQd4JOccHSjviDiYOK9hx5gSA4j1NZU1pAmf/yorU1ku7/0AyCwlFQ8Bg2sYoPvq/+kyj/tIwuf+CQmUqgbhLiDl2Ug6zuBPgnCwIy8NQw2dQKx//NAxG4UONqgy5EoALXcdgG4qBwBAWioBZc0T7Ir2pvt/6nzCDRLJkCZ7sy9dvWlz3QaEjxIUiTMJMWo//+nTbuURRClMTjDE6SlwpLNrQrrrTE9yFbxAL8p1YzGAiTyyida5sao5Mz/80LEeBR5sqzJzzgA3//lGY4goVQqwVQbO9wdEoCBUFg6Cv4jSVOjC7f+mVOiuj//4uH6CyVaZsAsKik89Chjg6lZgTHxX+owJKw0Suc92V+nERQOcnb6L3fKoCCgWFnfU+TfWtbrNTz/80DEghMhRsUeYIamGAIGHCwkCMR+oPdFRCLioWOmyZyjG2CEDjk2Q+JKLxuNYFNDi0y6qSBzu0wtlSHHpuTILpO2RLFha08gicKhhNDOI0ZX+y8YoY0zb4Ymh641ZHUdnJn5KnRT/v/zQsSQFKEymZRIylzSWXuHk7vjkmXQyS91DbzKr+pXFVHlSPtpsR2c/VzWktNn7jS2ueUs0TmUKWtG1FBWVYUmzDrNPOMqFjqFVd24rb0DONc8biYE2N8+dwNjaM82myDVFpgSHfAAOv/zQMSZJFtedKBhkjVq4VeAoUTs5jz7MNTOCEmgGc+12vMZP7F8wJ4SPhBS9Yhk2t2K6EGV0nMWJHHMqUmnCBPPiIkIbcMQShicgOsh/lGKJxwrwlphgjAmc0YjOr5uDZ4GpuO5goYU//NCxGIhg2J5cDDTrYH81fdxTqWFUabJHhPCKLBOuSLIMpPxjalErozK8uuzRQlaBgom9tUYP+6hhgRGO5A1ZlrBSCA5jc3OYWRURKxGJRdvfgq9dZiY0y8l3sg+mPRZ07Vk0SRSbmGs//NAxDgbu1KOODCHqYR//SeeYsc+YEdn/S/dLIWPZ8FeTPT7PDzLZiOD0qdK7nSsY9Rkx7QtcdFMvYKJUtxwmTEFjFB3VxJyWtuAPxSPMzBTKiow9VOZPWlUQEaAYhn3l21TvPLVA4b/80LEJBOwir5c3kZOnbYnJ6SIkQHKJTEKD6xiErFgbARYGzlIaNk2lz56d/YgGwaECUO/5EWZoo7I3FKLI+aFAzb6FYqgFeeBFwZsJoFXHwjyJFvtBDfuotpbiw5bNK98G0AE6fCqfuH/80DEMROBlt5YwMrr2QkQv/U6EJIx0KYhwAAUDi6Zz//PQkPmAcD8dfP/bt1jDy1mGy2VuLLR0Q0KRhyFrtSfNTBxmyPG3sVUk2rIGst+yyPz4Dg5QJItXnQkjJt/bdTzoCsXF0HRXf/zQsQ+GgpyuADBUQ1pze+99acTdWJQ+kG7uPy4Sv//////4l4SkqElLq00W0QaLI0ZwGAhAYzV4gAu2jBrGHgFdJBt88v9HAMiITy9O8UiHpbRdS4xiaFQWkrdA1O/taJmBrV849NY1v/zQMQxFGki6b9GeAB/+tfGvHzPqEDph3/rALv/r5MsraaAq7zxFP//66p9KVIMgfr98aBpOhwIZDsYpTwplwQyueA1NwtG4DPEzFwQIRAOoSsNkxC9iVFRwLqOItEOMAO8eZYTB8RS//NCxDoiwt7Ay4xoAAvxuOUvF83WmpRqmtE2RUkkbpomadMzJpKn00VqSdJLenZMwQTX1M3+vQQ/0zS3/SdL/3XTQZaF0NvpJvdJJ3Sb5kAnlm8kHw+c/wXJf1BUGh5FA8AmVgQK7SGn//NAxAsVgT64AYx4ADlkRSsdDocwB/COivHkSAUAn5RpcnyfLg+QxIK9XnUnEPVDihiozEPDDkrI1c0j53ndIGr+u5o/1+/1TeP2/JNv/4u//9X/7P/Vm8u4QAca/8APzxWD9S8QBxL/80DEEBh5PsmVjHgAqXDu5uaiUApEjMx3TqKOo4kAzpWr9riyRmV8qIrGLiXGsdam3ZWPNUrBtZ9XHvSJ6atdqhb1vzXr//Ep2kVHv////KpnlHnO7Ni+z//pDH+qKQOQANf7/PPPAP/zQsQJFjEqvZWMYABefF0RUgfoxwPBBHyjYmjiPDMgSEYyBidI6zxsDYLkx8v33R9SHThshqb/Wcy1PXO9xymnMn2Zn5ma2jx/7uFWf7frEb/+69r3CmsQkSIsPQSc0sjARQJ48yUhOP/zQMQMFpFKbF/PGAAJoINPqRDlEnrl9Ok5VS+Q5RQmJXMUfsZYUBQCFBgJmYCZrD/b/yzUKFAQJjY/Y/omGtE5USqBrWCrgEKxL53hoSyoKgt/3h3kp76n1upVFNYINQkotphFIjLF//NCxAwP4FJALVkIAHLOYpUysymORbK7S7svQROuoo0su/yBflP8ThdG5PrP1LMbAHDEoT6hSXD9d3fdfS3/wfWkShg7wprfI8I+/MCf0jyYVIOo0dN6JJF/6FjIvlASX7tQiZGJcMyz//NAxCgdS9KMAYtoAfsmzoMgO0kB5jmLqJI/9N3QZk3TYhD2RRJpoZEl//VQubqQNFumqYrNSouEsTSaeSl7//2QWm//ysvk0vF522WYF92f//////9SZ4xhqnNpAFADhD45rc1aFU7/80LEDRMBJp11xhgAjFaUvVXr5JMuxuFPjuZIchzZFKUMRcettluTUUBUKMMyrVFU13FwG5xhK3bzb2Exhr/QxH1X3DX7PbnEoEAASHiJ12lkmsaFgStU8utKE9BkjiWrmgKAitGBqHX/80DEHRLxKrr+CYYQDSuqn9Kg3laqF/NdXXu+cwdgCp8cDaVAVAIptfb0YfVoR82rSynpII8X2ZVjNjY2a+SRtSTgMjFiWPQ4rQ0UqQUSQJkZQgm2m9fVTBc7ANMSuIjk7ZpSRRDHMP/zQsQsFCFCplwYRyh0fB4TjkhxYbDi2kgi4T+pZS8DAB5ujq4aQaMO9VzyVH9BPQIKN3ep+n2kurSH+aozJZpjTzaIZT3WGcNcN9xkEJz/962eC4K1Aga0Qqc/KR6xCtahE1bWyM2nSf/zQMQ3E7G+tv4wh0yfHiDSn0MSsPQh/3+7uhhXuayLjIAsMjIHeGbR+SS2oAYBHrLtIgHBQyyUoGNg9a1zPdhIUcHfzxQ4MAQgyHP7T6d7EFZ45GuRV+RB31CZMGVMQw4RWjoc1Bkl//NCxEMTwV62/gGGCLP7W2x36/6kC6wZljtpq1EXJagB2gatJYmZK27ticFl34Ls3YMnLSIa/MjPRMaewVb59ebrZw7yjEInHKEBPi6xrEqDJ2T+1qgmCLgcu1emKavVr9u0jHRItDp3//NAxFATsSqqXhmGPEs5ptyQADCkS0O1oDPBAIOA2FkJkQYjAl62YMtR/mr2+Z29WP1EKTjgYs3c3cqn8jNkRBUFLXoTHbYwY680ljDC2OfCrFfXcikM1dEIAAQNFbLpdQPgC8ZtYQv/80LEXBLI1r4/WhgCzJVxQLIYYEYAh1HzSc2vGyM/CIsBQshQnQOQGYGaGaApEQmHPAwABuAWAaQhCDY6LMC2wdcYwOMLAxx4Y8xLShRnRWYJMyk+pB+dLqK1pKl5SMyR/UlZ3dOi1M3/80DEbCTrAqG9mJgAS4tlIpsibFQ1MkUf//////9bLenrr+ySV02VpekiovGKTCYS///4qggKBJAHI5AkCFFCqt3k9mFloUxxkZbEsKLqoupX1JVK1cykdwuQWgtDkCFjYmg/ULhAsv/zQsQzINsWqF+YgAABgB/wRhQD8gumHwiNy4mwjg0SQFyl1f6Ddf/ZX//ss+ybrqSqdzF0qknpJKT//f/2QS/6NfoLTNKbf1KSNj6RtunWmj99S0VGKLP/G/9YwlWFApZKfGl0yLwfJv/zQMQLE/DauP3MYAJaVYQvsVoG5rZrafadmn1lpdesS54+tFoMx6ERKfp19BEqvfxx8P5Qn8QCQPhh/673NYad///9z1ih8+Yze9xhjzLXP70ghSVkvXfuMctZw/S7FjU9RQsRSekH//NCxBYXAVbGXjJQghI0h7cq1741teVixVFHDw/CFGvi/MF2PF4eqVm5vmou6Wls4HQWee6SoSRWZCLiflFZUU//pEoCGHiQop4ltDoBPDw7744AauA05QSO2ubqGttSGrsjaThLD2MM//NAxBYZEiqhnnjQlh6HEAzTbIgZpX3pwn/kKDsQe/QpT4UBuMEQXCAsWBYawKBzln5Z8Z9sQYNKFKhHt73eJqyKhE8tlDsP2oXsX6e+/+3u9JmCHf/+un/7OpVIu7f+uXb60dzNAmr/80LEDBXh4tJeMMUOY0ESOBAEUAhTAssfJsm2cdu10Amquv1YR0vpAgEShA9TUN6NCceIZLN0R9WVaPyf+ubMY8okkCo3s//KFC7wMf1B0s5H6kjbWnEiJSAJdsKCrvYRLJbHshDiS3D/80DEEBLJJpJeYEaUKSUrqoddGsYhC0EP//iRh/1sfBgwtIRIc6VECxP6yjgWvNyjNAAcCu07WDbzXX/rRF0KsyDGUu/l1PSqJTkkArTloaHshIToWA1i5FhCeRPDCJzv///ixE/DGf/zQsQfErk2ql5IUJqlCx44t3S1YgIldimTlvr3BKoKDiSykOkYg7f//8MgkXAyocTYcmCg44KkVQH4wAwbdSBqH1QAqcSIwiDnst90c1uf/+Q+KsMzBBBgMemyhwMOg1Pn+tgi9ZPvzP/zQMQwE7n+fb5ABuiRJkTSfvfs3OwnEJD4PxRn+VtVF/UKWYrxyOAWERY8F/tAEBd0jH2m0JKyhQiwZQurfVpKIp1OFf50r80oVSBDHMCsDOlFfRGJZmezTnbEuHyaujO94gSjhwIE//NCxDwT4g6FvkgE6A2DuGAYDO//Ic9Y8yoK8f9ftFLaBa/CBXk6BgjC4/JC1TDS896iRAJS71oHXw2H/giXef6KlFsHAGZBAQe4nlsdRRKtI6kUavhyYSkmLw+GJ/1qSREDW6+tSb3f//NAxEgTGVp1lEgLBK5UaqK1BaOHBrw5E0IkYjDiGOrwYbkzqJVN+MQmicXl/+s4m6Mlf1yV5YgHBQRgwhhYonGsNTN5K86ljnUB9CA0/wPNNKrpmMJmKFFyBk3uYDC/w6MFwpECaGH/80LEVhLBNnGUSEbs3MXPbUjo7oajZIO7b3Zi3ekxyzOJ0jQkrCVyq1kUqGQzNdb6O23X6uUlowxUR1Q1H/1tstF/vT8ymWj00MLCJVadqgGh216viwh+i9T7BbG/GrfwcvYMTOm5yt//80DEZxNa3mRUWAroG//GbpFdo6qUZ0FHhSJSIOp38ikCcXRoZEZCUAUQfFyA2GriIwRPEpc4kNf3s/6gk93/Ymo3WDU6KmZimeaYZoWEAswmH8uL5/0XrZn+SISRI48nEiRLf5n/5//zQsR0E1GqSBJ4BwRqJEgVdgy4KA1IlTsQuBoGpYGnrGz2j5Kv/W8l9biQlprAs1ISHDwESBkloCgeCoCKkgrAQTARUiEjP4FLFgdIwoaZAREJBUBBMBdYCJBUa7WSCoSH+MT7AkBSJ//zQMSCEaFqKCBITH6digFIgoDJJngUsVJemkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NCxJYSIAHIoAjGuKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq", "phase6-dura": "data:audio/mpeg;base64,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", "warn-dura": "data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAEQAABvuwAEBwoLDhEUFhkbHSAjJicqLS8yNTc5PD9CREZJS05RU1VYW11gYmVnam1vcXR3eXx+gYOGiYuNkJOVmJqcn6Klp6msrrG0t7i7vsHDxsjKzdDT1Nfa3N/i5Obp7O7x8/b4+/4AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJAQWAAAAAAAAb7sXvlxWAAAAAAAAAAAAAAAAAP/zQMQADlJ5NNYQRxwEjcqMDJ1f/Djn8nkaT///495s/6QwGQWhjB9Nr///9Jr///kpjkaOliqZC0PoMje/QZCIhNGwjQaVKQAMCOSJY3JQYMbBmD8gDgApAXIBjGMAMBjkNx4x+b8H//NCxCERAnm9VAhHHOYwf83//uX+NyABckPiOfX/4mHe8TjwIcIiBsMA/E/5MgTpEmZJVeTABYKwt6eJw0KyZ/H3TUPbHHgaw8reh0DNKeHGeFTQs0EcUDYRCeIHHSpu59c3NM0Jzcwg//NAxDkei0YMLU8YAIDi4Tk8QuvoTgbuLiIXogQv0KxKeEEFCcIIlFwQ8Qir9dz9CDjhCfgRPrv5oIJACgZOBgY6bmmeiFXrmhP1xBYPqkABNAwtOsVS/7AU3LeGNtXlv971/nseYfH/80LEGRkBsjArmBgAeXLC8/hGtiERbeZX9ul/dDKE/t8lCUzKecyLcIxRSPkDHEOGx66xjSIHWAXrAzFC9LHAwcNyRew0H5xolDxksKCqpVn9R82z+gPJAIFAI1hgQgEfnmBlvyU+Z2T/80DEERizznl1mlABf7DGSAoKW1/6frnX/7///9/757iuNxb6NpdzZqkY3H4/Hgr/9boePz3Qfk4vADjYEMnc/////OPMX0/////Nue/z3QnPup0////z31f//yhCgge5Qsuk0DYNI//zQsQJFdmepMvSSABAXIE9AYcPOXycLJgX0mX672+v//////72snNdJggPBggAIIUQCCxGGwMMzcK5MtQkrOthW+Ea881YxaEsYPCoSECzTu1////70FCf/10VpDUstarRtjOxRlUil//zQMQNFqma0lbDBH73bIWbuZOUp/88sl6MSGa0O3rQHcdqsVhellk+m75XHdxoKNbTMvVjdSxASgQxGVDPl2//0RCAxJCGZon/3/Qog0j/id97qfs/94w0AVIAda3ZhxfWIVqBIAus//NCxA0XkZbGXopEeDUxPAocVQuQ2/rCmvSv67TepkyN+oUBABgQoEwUaqKuYzI3VtStKAslrXvm6rRV0zVKFZ1bEuYD4Otf1tuwQYGBqkf2xSFV1zh0+dD7yEhf++pgAzyWopqnzAAz//NAxAoSYI7CPHjETBxbiwUNeAQr5IpSGf+WIZj0rhFZNREz0KKEAGB3EyHVYTTw+KiOrdp35ZK/+1FLdK3onBwcgRjrrAeA4sJjgfquf+GNF1stRAdpMSdGEjh5up5XalsXjNlZjeb/80LEGxNZqsp+MEVoUezVXlZsXBzmmRN5zvlmpOKRMdHrNtl305utLjFgU7rYPGkSBp47Z/b79WpdtOeUl/0VJIhohmZGY7wHqwsSC0VHvYn1WzYZSRaBqlkSVsUiTBK1Olx49Co6E3//80DEKRPhKrMcQE1ELxDzOjBG6dJ9a5lhsQHTAffI/SF2oVb5HF4vhtt/c1/1TilKnBi1VGamV4hKpPmAOjq7KxXQKJHty67LbBwiFGcjEZHXidY8Miz0L/uk87KPkZ5l/+lTERrsQf/zQsQ0FGoWwx4ZRWwyGu4TGNSqT3XDo73Y4scJBog7k2Oqjy7//47vV3IlZoiHZzlKoIEKIoMfKhzzMSGo6Cht+6gVOaxm2MAtA6GAcCVJ3djV6kjp8g6PUigG4IYJoAnhho5CIe3lNf/zQMQ+FAi6zxAWHgw5wHAQY4oUOCM13f+Jx4eUcdVVtu2t2kkk/hiXeR0d2XXYANRgdZr5j6cXQ4IgIUzzttfq7m43epIHb2VtLdaKKkZaVjXNHoXIRBdEZlT9jO5A0hGPfsv/9c7u//NCxEgTyZ8SWH4EPkOZwggqCGSq0BAYIlbNFoEwBaHlUh5+H8UnYxSj2DLjgktdOMLJOzNiB15DH9EViI+pf9V7OxAYYhRBCN/+ms0UogSLEgNFce7//5m0jYZvJMUZTYSgSUpUgg4B//NAxFQS6Z7mXmCNFISczzjNCBCmF0LAfLMHoo2lV0iMbD1m2A0TWYMdS6kdSNcSrlLMn/5VUZAyuZaat/vvCPDgQqed//+wteGAGMDw1IQAgjCIRUoAuREAbP0jpSIbBfTR3i4RoaT/80LEYxQZmvJeakQeq9xHjhCT73tDFvahQFVWqSMcDKw6UiU6MVyb/5ZyooiQrOqbf9MWUJOPEjAILf///+u4Nicsp//gRm/kKpQQlbrCq2xLYVHR/rLp9zR0fPb7S6NVAVWGx/4kgxf/80DEbhORmtB8eMruyqzVrrAcclyFH+f7HlxQokMzVYsb/8pUKJKWKu/WV9/b9aaodEpZYbEoi/00f5YLpTXbW2sMdU8RBpcMysMs0uIkT4xIkV4hYbZoTKUpf0MY03DCjPXf/bKUrP/zQsR6E4Ga0b5gxL5ShQEv+Hs0VfhqTFZQEEhL8qCoaV0MbJf/q//9Q557IyshBCfQGNMgQ8GzDChgsHMELMgTBoIWFKBAg6EOVNqN/Z36aZf2dlVuz9qGBFqhQ3SsTUqjow0hSJyxx//zQMSIEvmiub5IhvZ6dga2WIXbwVOBph1HLMlbCSVaVCVwwCjB7us6DUSg24rDoKoBhCQIKSGAgRcZUXmMsUwW4u1JccJ+NX7V6rXN+kRjuZuVsLmjWikq7sIxAQRKRE6VmoOzoFz7//NCxJcX6G40M1oQAN5d7u67PkcMMGWHgLISPpKtsd2i1R+9YohhlVcfA4fXzzp8ob7vefaEDiz4ldGT3ubq4+ODpUatw97/aSXA4yxQd3T91ceLtP////9tCW/////7ai8DqgIMMINP//NAxJMjU9pATZhAAP7T6ADfW7mNai5ZyxA6caux01LKIpMP4NrSBQuEyIRFu4oFWQHmtQ25EshN4T1XpRztFwY9XlWNzh7o+j73mLGxdnpV+dD1RtHyhz5i3aeDlwh/cfE8CJSmqfX/80LEYCXaep2VmHgAr7vb0zvFdxG5YOCWP//AZHOmdXjb+f2uua/+tqU1SmMf//FO8rHmD8zYWKDPiMOhrz4AOf//qTUTQL4SWIeV0Pa3FDYrnLRSv1axx1YLmbVJPg4H6yS5o72HA+r/80DEJBx59sTLj1gASJJE7Dd4D4nrnwEUD0MfbY+/dcOkqD6AeasfcY7Ts9ueTDVjudzbH4B4QYx/9ZQnOi4cqkUjwsuc/+v/PM+DZ5vpCADV//iwCb3///8iENlQuOCaM0PkO6/3Y//zQsQNFsEisF/MMABfqs9oCoQFwiHlkvx+/EY96/xIoQUUaWmtAyHe733dv//j/w0UkkGEk++x6BgaKKFj4UEws+oCj8KhkNtqR+3ePvYGUBUMpb/2MS0TpUhpQFKqV3X28MWJA0JSp//zQMQOF7myvl4z0KAILT9FHHCR9KDVVEtVA0UD0zF2g6As0WYKv4qStRBxy1LQzfDNdqtISKrXbNH8f/xf+s3KqtFC1pPQVdKklIsClEb/9jxdyzDU/1oIEjuRCleVAqUjtgErli89//NCxAoT4iaxfmBHUJjrBZuDZdemMO3HH1EdWcsyudtFeI7Q33buXzcyZCJb/T5Zwuoj8/6/9DAZIYARL8qeZGmByxQROwgLGlquTbkOZcLXJtUO8t5mrGysT2IzX1R9V5K4uRbR+wM2//NAxBYUGrKcNU8oALvYFsMJOg8RY4KBRYUEjscsx2RZys2nL8u6lFZdk6f/N/qX5fqVqP1mNSpf2b1//X/RRI8Glqb/8NXKAma32AGSI+ZpOGpXsqrLk1bumRCRbh3uZngUULuiSI//80LEIByiFojLj2gAUuoqmxUcNCRIBkYE4TBRadEZHcWk5aqNBBk0kcwby6dMDNTSRMB7mynS2R/ay0k/ZZwz/X3UpFM0SU5xBNdSK1mRdMUjwi5HXUo+X0iVo0OiGSoIbRd4CJtkvKb/80DECRaZ/pDLmFAA2VLIaq8Y/jhalgEI2Ng9ITKgqiIE/YmKoIoVQoMZERzKBcLLj4WW/kqXLff8VROBoJC7GqPTP/6KrOTEJcWv5q/3+ODc4FgZBp1f//2f//+pdSbaywWPpmr1dP/zQsQJEqEmRAnYUACb59Y1BrKR1Rz8A7LnQVg6Ky7spjNFayvoc5isgrATAURZYiJn5v//mnc1jTR6TMIlUL/63Up+5vX//d//+rUTYPULy1FCEXAIgeGRInFJWeaKCm5lvNk/po+9SP/zQMQaDLg+SFxSTACklTUi1ehl6n3E/aytJ7u/9v3dlRb/3AccwGAmeDrpCwK1gIZYsGAsKaOojDoHV+0yQhCFRYqHHN2jxonAD6thsgOPoGJX/alW9jfz+YKdn6Kf9yktf+wULQ4W//NCxEIRAII4AMpGRDwaEjIsw0jfCaBGkMSi0h9ZVky7IkwcnyinzYNMjqjWac/X4SH9eF2LBqAyRYmZV++ggtg1KMyKCO10/86tSVXZ/9K33VfVFqFFYciyrRw5fQrG2QkhMFIgGBk3//NAxFoRONZACnmEVCHW+r/iSaF5uZ5n6EVkQac0Plr/7u717uZmRbgYAgRS7ZBJM+begMM/XT9n+2j/xOTVWVgGDhwVxk6ZeZzun+xGaUwpz//9iek5olzZSNmZsPBTUiUkUvjMZ/z/80LEcBGRwkwSeEZcz/b7f4JEywdEwdiU6VBUYBnpCkSh2ATCwVOg08DEV/0/jv9iAl+ps5ECBhY1rNhs/xY2liE1f/6q/+3++tDnsuyxvxF1al8z/mv/O9xZJl+9f/vwpQBoNWpGMcT/80DEhRMpulQUMEa0A4OABaG7ZM+aqU0a5tP/rrt2RvR1+zIUIGF3P1zhsKH6QB/yf//xnduYbMEhf+6auSUrSjBgCHCmbDkJyVhg8MGDTHiTDAAMAb1rbX49FMLBAAAEOcwhYcDMQf/zQsSTDClSVFQwRFBhABRBaEZM62Lv170VX9jpVm3Qhz90+DFjgrDKbGf///d///pVLQECiEUmESUa4O5jTmj76OSpkxkFDJAqNqUyDRINW0yhC6kZeOhsUnzcrl0xLOZSGIP/KXjWu//zQMS+DfEuUZYwRFBbeV7b3du3Ld7eqGarbFpzn5y0cyGn/1ZEJtChr8smsv60+EKvRf//ZoUqtWUljFkeDEEGAk4lSzb5AQlugiSW4BxVAwGWCgNZJHKR0nRVtDFBSjBaHICJ4u63//NCxOETkYJECOaELOZMalfrZe+xCmBAQR6uxwskdU8mkcMPGDHY4W+rs//7qfp/9L9CQP//8+Cy0yAREw86L+KCQJKKWxhKIxSVKS1GJZYqUlj/u2/fHKLDAnv5LBhEE4HzxYcHiczf//NAxO4YIaJIDOZEWNX1O1c7fFmrO+kJLJ8bYgA0RL/692D/5bfYc6fxY5fJbXxfSmv4s6E7P7Oa/As+k3mb3uxSfY66+30pC/fKUf6+MLFhgeL/ymLHKb1169e/lKXfxhZRhY5lKdn/80LE6BWpMlAS4wSQMzMzO3zsmaUpSlNu4ws7V5mfvx4AgBwttARuRxGQSKMIKbfiC35UfXi3sSYKmkuVDsxCkDkNRVtiYezdNhWSgSBuD0OwoXTIMbTpCgUDwOxSxKnJwcEKdNLmK2T/80DE7SkzYoxVWGABJvayuHPJBbL5pRwJ42dsTRA4iZN5o0NJOdPLFjZpqfc1eKUSpCOOb/77+r/+Imf4//7ve9zVlrfR97r/+YduKkFxQ/pHmyZv2f//1rE1BDgHAoCxmCHy51CpZ//zQsSjJWq6wl+YWABgAsxhIhoktClL0hRAS9PV97Iy6oleUOkuJuBchURH0DrU1tXk+1itQd0HcffPCp5wfJH0kOz3XxbmXqQifcfSNiYT04NXB8MA+gTtOHaZMsZVzx7//2U/4tyL6f/zQMRpIstStZfPWAELt39f/+345X3/XaCjzqye6nW6dnfH///9VM9Q9rbWYPKKKoRRzJdDQqoNFPt2RL8kMhFEkIWhTLpX69rUERrp91RptQ4ZnqqP8QsdT6+X7jqk9Js3jYxX43i+//NCxDghSs6oDMPO3L68SaJEnfo9SrtddP0rq3j11jcaakXd2HB2uSWOJWuJSMIjiQEQjDcsP0dVZL+dRf7J1ocuZ/u71anNu5pYweoUNRzis7O/dXvMCMXIVbDyLXUVB2NFBus4ioYj//NAxA4WuZ7AVmnKlAWDadhiOnRehUg14+0lEIdCmDmULyjSUamm1N2OZxoo4csItNWhfV6GUEcwqhRxA+cPNR45yv2Iyqn64c3hoRrOh1anOn9CmNSu44QQhSrft7IxiCJ/Xpfcqbn/80LEDhexqtGWekaWTTmwbWpGepK2MXZ5fTpiY2nyrNE+KIlyJ65Lkio/G3Uj0jvUARIsKMHjs1Zi1YV/76+RhU2IMKIML/SeT/+tze65qxKbDZo5FHIRcf9l6VB2hIFDA+CljFWc1i3/80DECxQ5erA2ewaQiDgi82HwMXaft2V7uLZhelDq2xixGmFB8xfDlUrlBjrOu8hHh2AANHJ0jllP/s4RB8FRgoNjxEbb/WlgY///+5KlB1gRG0CqS6raUeDp4vawfkyKtj2cSPOR0//zQsQVE9nuyZZYxN47myiox1SYyAhv2ZVLLyMVQtqG5IKpkza8vSh/7S8NwQqHxjUrHK3//mcKJMrOnuS9v/d4KiGLB399CgBtTTQ4HA+qUcqg+g1JYJznJbeZfZYBp4JSWRqjkn/OSP/zQMQhE+majZ7BhnDiVgKCtvCgKktVV6pMqk3AJwGk1jfsbMa6rlVXpMXxv6YpSoa+dd////7ZVMq7RRDsN9R0BGSyeIgcZDihh4BL0CYREapLmwwmlbxXZBPIxTLGrZUEAm4JWIX1//NAxCwTCZ5kUOYQKJ1tDrtpc9t0epWjcqRqP6/n13sa2jFw10lrf/ZbUrZ1qmGaUSDpjdAYEVnB24LaTASwwwRTVMpDmvo7r/dBfKAg1EbghRh56rNqrJGgewr245fq7NNUjlMGMsv/80LEOhKxalQQ2kSQ7Uv+3mUrGFKJgqWDusxWY6oBkm5LKI0QBZkUuPF5q2WYUcmfJHDENgLIrtd0dYA1NZc2qVjnhIGX+1zv0++LmbMSnee//4/3bbyv//0e6ieqMAATKW002gPNXDP/80DESw/QSlxe3pIkF/PidDWRILDpEKioAoG7KYLZoevHDkZRKA1qU0qKWvz8oMIyvQpl1pgq5ZgmeBoUNX/0vqv6e3e5//9v/qqEuKGO/JcFkhlWhGdKEOhob2t7IKqyLPNL60kO5v/zQsRmEiDCNADZhIQ9rkUa/TyfTp8Z29zv+mLtZq07f/OKXRpby7mBLNzyWJYwRabEr2JNvc6p5cXoijL6q3wO+gEIrRrB8L5Sn7tr4Pher3d7X65wYA6af4gDHY6PAITCodAjls1ttv/zQMR5DOgySHzGWACLA2AV2TEqAzK6gGQEps4iZAumqBzC0Ff5WSxKdnpycJuDvDmadS+sYQ8ThhDHodrJoIGgcsZYwgshgQKOFxutX2Z3baJ0FUEcIgL2McZiMLT/+z1KQRTqQZYj//NCxKAOwCJAS08QAGZF4lC+P4jZeIQwiJIkP////ZflwyLpLlZeHISRYS5NNiUJAkSn//////+mgZl03PIBlqqV1Qt1KAlKWIgU9WxYxA0cjCuX0UDrSp8ZHXppZy7D96tDbjaO8rK0//NAxMEla9qWX5NoANMH5FrCLwjjNQQpAlRWksV5Ax1x0gk2+GTur4zxS2gYAMdD3M51MoCcIYqIbM6u3qSI8SaLfuz8iRbMjA+cMPy+KA0DDONDFyq8VZ779Hlb+kN/Hyf/7i5dQDT/80LEhiWx2rGR2XgA7Z9DgXB4YNHssNBc0QZCyKakgmeMSxqNL5GiWLZbFzo0xgTLOXVLv9sGW8Xy/+f9BZwuwjed7+1+Y4znNxXLFO0iDKNwv/i3flNvtW19ZrP1nYZv2AEO7ZlBVdP/80DESyQyosImwweNiZa02q/D5S7Z77EZ1aO5jo1DyclQPLTOVtFtuz1ncJcf3o9dt+dyZ6836uHq1YVst/vad/VTLF5DiBaHYwpwu0I4rrfvZoQhWHaVCt0YgkYLv8D2fRioPHWx0//zQsQVGbHq4wZ6yrFaEuQDBCCMKrzmCeSBLVOiFa4v4+R9YYGYnry6CyHEjIHHk1fJk1er5MqTA6GEhRE69rkjRz9////1etA1rd9r4fe49gDqNX+n1e0ZOE9tKzT2pEEzu1EYdhaID//zQMQKFOEq5vRixHyBq+gTWKhU7dMO+jWfO2V169y69OuTsvj79irUydUK1zXTV3cSMw7OGEgjMz35UAjQZAIdbfiYKNR+8rb9HMqBdZ8VuAKmCW5I6owBPcwF0MA7EUQc+nBAAtUL//NCxBEUKqrWVjIEVB2c3KmlXRQ+FyUtdC1LWaAwQE9/ppRHQCYxQEK7IpbV+rf1L6gImZ2UpehnmVqf///3/+X1agoXOiLLGoancO0ALdCE7bQLQFUbxIUYkThNtNKtwHQw2gLNdjbc//NAxBwTwR6JnnjMdCuqzUz+eNmgpkKvdv9+3+82uWRRfCQuZSd/6jqVLWGg6IiUc//Ue02lXNrcocbBoqMeHABmoiXfxsB6RkSIUxFYlG1YIPsIThP547THxYnMrTQpZK8E1whRhUP/80LEKBPC2o2+SEc9f/8RoEZJ6+X/nvQcgNl/////8ZU4R5kFqScFPHRKxdOjiUfkFeZ6HqxyWnBfdVeX8WQTQXiLYFmjqfbIyZeRY9YCnqrtYIUfTcnL///jKUaGUYKzi6HDuyV+o67/80DENRPBVoz9TxgC5kl3DlC4eP0mgYDQnAilpEEb//674VIBdmiAAMlEBI8zd2EIWafSFUBNz5gzJHhgDepig2dMDm0EoQVIwmOjwcAmMmRMUF9enGqz1P4OMapF2iyq7OiTNrJ/8f/zQsRBIbm6aDObeABf585jQs//Fcf4vqtqbbY99Wskm9yjOcVWsSHs2nOjRn//5/Vze91uNFttzORunVEV3Mdf/+v+7+7sC35URj0f5QHHf5U2RCJqWk/u3/31+wAoAAoh0BXyLs8Fhf/zQMQWGcmm6l+PeAJkZ8nw5y8OL9mdHQm1YswKhfC8vM5ULytTOEf7+959KOc14sX57Hf4hxN0xpzUqqmg2hvWel86zl1933qeFFcY0SaPr7eSQd7/8CJIEW////TVPQWUqQnL1ck1//NCxAkWqUqwK9h4ABnegpkttVF3p9JeD6aL2cG9h19G4tqvJuMPBhsSoOtDznW6ePiu3mvSl4/vv3+afGu88BQXfueYce7+9FYwUcMXrmaLkc0T////////+mwDtNoMBYlCXsq6CrgI//NAxAoUUW68MHsQnI9GGM8Fcdtlqh+a6f0gr9X3VNnkxOVlxJGpMwrCQAAiNmj1FBmZsUZhOzIwcNmxqU2YVr4GKlXZhAFjR5qy7xG0Uegujk/6qgmwGAPAMfoROuxatmxNhTYMAWn/80LEExQJIsmWeJiskmnkE1FTZaZatBiZXSQWzQFT2hZytrvTNpa/jl3yak57n910BhNwiU95VQbMsqAAA/1kD2n/////3oRclNUKlMCGYLaP0FsqUefhouKfVryHFbgKEWBMqy6rGb//80DEHhQRosGeeMqMlIHkDwBC1ZjctStzTOgeM+UytUsxv/UpeY04qMFxgFf///2PGZYC7FjD39lYFcJRFsrVDAiM6yjUEqgegzQDJBQirqRik9BE/HLkPhQ4yoNDIlaXUs+tGUCsR//zQsQoFEnmmF7BioxCsjobpTVFGuVW5HsrfKT6P/KXmvrs7fuIhW9P+JY5///q0IQkVDDE9CoukbXqIN1lmFRydAV4tVVJK59Yq9M7BM7c7W5Vs7s5fl1Sqlm9RUkbaL/57fGjQMDI0f/zQMQyE+D6jF9YGAC5JKcRB1PnaS1pERCIsuRTL3U1falSlTP//zrm3tohAyW2zW263f/bi92AFRgaxgpHRfTI2TSCcLhFqzbiNxYV3ZStmPIRE1OPJ0ITDbWIHIUOOTb3ZnKnKcea//NCxD0j29KeX49QAVT0JyNixRWIQVCONBVQa/pNeZPU095OUIXIJhv///apseIWI0FlyAiNFcoIT6fTyBx4pCTiwPh4qGnsP3lSBjCEoxpMhhjiKFH///6///JVOKTVJiVt2/u2wDX2//NAxAkTIUKuXcNAABjpmeUNlKxmEoOQmKrGdNN/kDIUQCQmGiKDYXCvdDLvn+dpMKN2JKmFgeqIPhJ6AOMaHXlTZgJIC7P7mWs///v/9eGVM/lt2mrUoDRGiQVY0fLRoRIGc2jkjkz/80LEFxOw2qZcCYYIH1hqh1xNqEWaiTZhhwDwlQDKkhEHpR3yF5AmGZwPp/C6VirkfU5JJcIqSzCPNLDnbreLsUKlBi2XbXXa2ySNgdYSOjBAAcwBBcxaOai44QOGdwAOxIH3eBXCE5D/80DEJBRJCtpeGEdCuUDYwOmTnoSA2OCiZB8w2Oy4EcgHl5D/SKOBAIAM5x20oCd1NJnlCaQI6uUJqpdZZLHZJIAB+qFzgQZCARhUZf1lj6M4nMOzEOAt2Rs67vaxbwr/eIgIAwhJ1P/zQsQtFKF22l7A0pYTkiYTFj/i6UY1CdVV7cN8J5/vh9v0mwFXLBaqT29c6xANCwZUugbGhHUSlf9D9yQYIECmACQAAtEy9CDNcW5fq3uzdeny+pDVJLGdxRmbB3eLkOIqiJHctu8sh//zQMQ2E5jGpljOBlibiMLqIpBVEo0JmVHi2HZUbMH1hrJ++0O1BvbkUslAzlLJVWGqolYxgTqtlb4T9lgRHzBKsOLcb6MJ+IcFyJ6CSBMBxmMXIhlwEDmuzEZN/f/n2kpVFDjED5Mo//NCxEITYU7VvFvKWqdnAx////////9xBQ82uXAMezMAM4dYIdNgyRxXTEk2dOsD4cYCEsB6x2yuFC0a4oPC6eUKhttrVOpqf/rrNkfQ00QTS4kDRINC4hKlSvb0fZ/////0BoNh0euC//NAxFATwWLI3kjQjg6pB7B2pKlUY0ZVIrJViwiagIJ0jj31+52XO06hSYLPA10ORwhYTJREJzhkmMPAS6U2ESOiw2GRGzPPYeOt/////qUs0jWXO+eZaSJNIpSqBgGpDgyxqw5ixHT/80LEXBQI0qjeeZJwE4OE6F2Mg0kfaZSeNt72iNbCyzAUJIidytat9NchgJztbi5Gojbv9ldYCegCHCkQkjXujK0sGoae+pv///6ZAkdOho8/m0GLcgecKjiQBmk1xSaUBYcTTqZYiRz/80DEZxRBqpTceYSW9V5mhYSKrZnHz/K13qnnKpZEdzcBkvn++caqeq8zh1OlszjHaJgqGmdCpz////6S1Wwq4iisftarBp5OBGZVs22AkHijkDBkfaIOQgHJ4g56JMkQc+6i1BKOs//zQsRxFHFmkFxLzGIDopHU5ho5NKXx1eqsRyL/+bHPLEMOFFmKVR5R4kZ1DhcBmP////jPoHpfaceBAGzHlBFwTgPbEpWrahJEZHCd16C2jhHwPUyql43PGZkcEMIASUICSllUQRJU///zQMR7FEFanb5Jhlr//djk1+t8nciK9f//8vRFZPkt+qDP6v+yr/qbC8ke1ir03sVVCCF1lLTWNA6IjeHAgmalsvvbbaKOtSRaZjs+9DOo4vJAA/FJOQ7jXwaH/R/Lzf/+P2eIeRJF//NCxIUTigpgPMPEUDo9///lSpgn///XpYi4KlLFpUwDaioILUg1iDADYPkTATYsKRCiVQlHm2YoMHCN06U4qkyjRyHUx2fSkhMFnMfTdu3J4s2l1+J/8g39Oynjxybd5HE6q+Q95b7x//NAxJIS+U5QEsBNDG3VJFYGT4tqggDIdceZ5zKAVGkjTTlBKAGK50+eyDYSA7VZMzboxVLttWxv7XVokn+HtFPt1qQtm0kDY1W1Y9G2hn9CF7IrqeICqRCkv9pKLTvfmSktytCKWkT/80LEoRHYgkg0el4siHk4lXo6Osjy0PfDkEH6K+t5Ago0fkX52uh2l0XCan4wg/UpNxKjnXfEn5YKOVj2oQgMcHTiERJU9GyQEYNDCiT2yHOvYYLAWHIql0sQyuV49PCjVOo9VQdUxvr/80DEtRBogkQUYNhIZ6sUxVTsOyAYMPFSim04TUUAZyeIuPoomUwwNBVxytQdBo1WIzTw6ZoNR3BGANcqWr9DazO7O114W8mg1BU7QkjrlnhgoSgu6rwLMMZt55Qv70mz1y/84vKWc//zQsTOEkDiOAp6RBwvpkDMoSfvFNOT/O9bN4TmbHbOJPIkQjyjir0HRnbKYr/fN4aYIl1/Vf/sNnwhJ8RSHzkJsfifconiW+Imb/5QXEnAM5sEg/3XYDOcJLN94idaXdOmem97vul+e//zQMThFKDqLCDDxgBb5F+qUmL7TfnRUQRdF6v6jElqDF1ZCwlaXNUWYRMGkIQAQLEGcT78Mkp5nkDvXRw3L4fpJBT3xiNCMY9retoi+aTT5B0BdLkos4DIQnqF/EyZqd4kooBgA3Sx//NCxOkYgnooqHmGPRKTopBRoxt1KyV2wFBwcnChBiE5xouPGqJRGoZP9dkENNC9oTYsg2Z+OL++JGQqj3RhqlEkDr54REH9S5Y9hM5YgDkEhkcI28/z9rCKMXaFLKoI1YqfQ3Rb4CZU//NAxOMRqmI0EHhEvHTb2YcHhg1FbDsXPgU0+EpESTN+g4AUNIPuv5/2f6KW7sQxHBu3QqfBmppM5tHIKt280SdKM9mTszHf10D8d6+uHV7KQDjIcmDhkzyOI7N1hq6wsi4qnbCsqPv/80LE9yRbQiwSwZDZl3knQn58Tau1okOlTImpqkYkGUHPxE7baLFMzw36o4LlhyyQkWuxRmbtzwMMH0QRWhw0Mn0tCCG8uOLboZ//8Yv++hWxH0WkZAkYSwockT9aniQeZeLanU8HyXX/80DEwRKxwkwyegRcOj4besrawrX76uoT6VjpVq3NVkRDYjiWH/dBC4Ga4t8Jdo+I5MnkEbemvcBMJ1GCOJEcdKDXvYlZCEIe9aiLnOdyOy0a9E+1PtjnHgcH/0CjfUoKYwSl1gFB8P/zQsTRGCnWUDRiR0iQDRyCJ6pZRqdh8ydl8VVk0zGm4zhsfByrHzZSHiqBlFbVy2owzNX27ey1msKmLyUcz7scvf043C8KCFRDkOwt3qS5adJOvuMZmORC8iKVKRpwTQAHv5tA8ZVQpP/zQMTMGdoaVBR6RWTSSB4BmEAX+CrKiqVudU20xxCF2zHGLT2EGYg9u1eehG2fwTGsxKgoGEtWLvLKUMIIFAQBhxRiUrOf8/+pH+voKsDjwgW1hGX9hZPNSDKOCINNLlCb3SzzARdB//NCxL8Zwi5xfkiNwA/11QnZI4kWnZsB6ZH9NjbPgGN1M/G0mdhkVFE0QRHVq9iY3WKSXRtMhyzWn6EayYg3QJtYcreKgHSBAIsTWJa6wIpOAAsVNGejiqVLYVBQ9zWO3VoAkAnw6hnX//NAxLQWihJxlEmGlFq5JmOBQbJkdIGsisHMU1PmS89/F/HZjUgffraBnGEUN51O6AyNIrAa55FRH6LnDUr9+bn9yNP/5+0pLLByoCiZ+xeO3tWFnXMVEFROXUkUkiDuMDjSQNGUDVb/80DEtBRpLoZeSYZUSlgKeHPfv9TPhPU3oCnZnCuz//vZA4FX1SnpRkbVp2K27DNCXV+/YvlKyGaaY50Nsq/+jIwzw2Iy50O7BpmPaXOwMlz/UwErKgZkkAlxgdylrSRg4qkBDKmTdv/zQsS9FYICbVRJhpiPJMqVqDSijk5MVbLxmKs0gtLdq4z+f9zu25rmlMxDyC+hP2hGQlE8UOr/13BpKik64jbQrbsiaK+zaiRqCTcktke23AHXkB0iJo+WOCYJavbCewWk9OWqucrVSv/zQMTDFRH2cXZJhHxdUhIhdFqbLPn37bI+6XQhhYVGwUUZmoZl/RnEnfCTSb3cOwVc8kl1q45aRWs9XZK1MOBJUDYKVBtk60pcRtsUZ4x2sJiIxhJgtPA7uJY5TM1hQEjxMLqvWU////NCxMkTke5xljBHiNMpcwQIKwD3Oq9zheHqzz+6zKgwvPLumCMLPOOgqeS32K//d/9takwK9SxQTJQMpxdO/RZGpObOexlLKz/pez2UcgCRyiStbe6f2BBgFD6FKPDYm+qzMGDCjRVo//NAxNYT2X6CXhpK0A1K9dVy61f6k/3OVFixFN/5VNUUHC+/yU6yJHAOlfDPY6Q/eJQpAraqZ/HE+MueqvmmrEfqXshtJr/Vl3YyX1Yz8l/qrSxOSLERDP/h5XbK9NUxOJPC5cidP8j/80LE4RQZplAsYgbQ9SR70yjaQ/S3czy9QZ1Nk55bZZ+shNBGWpHizWUHJDjKwU03Znu5/rD/3h3OrfluV6vcskOBwRTPMynnNsMM2PGIqxT/zuxlJ4+ekTNSKmfoEIhehpBLg0Ro06P/80DE6xG5hkw0SIac2rpkPIDPbsWvN7ajBp3P93P+/ddNM3um9av8YPJetc69D0QEAgBEBD9RVRKRnfzZVDg/z5Epei6A+XC4d8qJqCgALEBMfQWmZkPJUWMCADbNzes3AygoGxwApP/zQsT/GPNeOPR5hiDgLhQRB2XqZz5dJMlzUnyuDdAN8AEAAYRABIiJuDBSf+aH01M9zQLaifhcYZbLxVLBQIh//XNLvrUySBBDrF0vE8SBNE8US4XHoNV/9mUee1NAoNTdbE6RYuDwS//zQMT3GLmqJAFYGAGcMyaOoom7Gif///atab//9I6cNjp+fsP3Mh21Whax1fkPt29nctMzNJmZ6Z3btxzK+XGqrOoS330IjGCH4jmJHdciHsrFiL6lQKLMUdRs3V57b5w7HrGLiwva//NCxO8qc9pYM4+gAHMosTnlKdP0cvO3vfNhexOf/OMn9G4K78J/i+yzVjs7aiddEsvpLf+x4eFd69Dh1tef+vvq5QwSHKvsbJm7+/1os7+vd9t9vw8PD866O5lhTjHhKQtgthcFY8pr//NAxKEkMz6ky8NgAdMslot48aDWDqmfAVljTE2i93THcn3iOCIcm64N2+s5p4km6x4CxLUzU1prW1EthpSiyn0w+z2w+G/udO3c7d/NQ5s7P+Opj/r3X/8Xw7/lsOe2If8tg2LEFuH/80LEaxyqorppT1gALQeKlY/YdN2jwBjTz/86Vpnt3EIKIu8yRxIHSqUTeOJ30SH6AjnBS83Ng63RPVYhdL5OV4caFJ1dWqzs6iM8ziXJ4CufxKqWthqRaoP05m03TcRS7gLLfPi+6tv/80DEVCTyOrxVmHgAAu5StjVi7yazp7TNt419+7I27h6pbDNEg2rFxnX/p//9f+9M2z////SP6zvowMHh3i0VOeL0Dhb//Hh5/+DQkZQcC3KGPBINZyPF6yWruSPMoCmdoRAU+NvsQf/zQsQbGyJa3XfPQAKaIsxbrMMhxQcioTOWahuMvNcqBj0OOafrjtVidmX2ZolaOYVl1oWKEGouA+xtba31x8rKo1qu3Ddf/88XK5NQdQaIKmBQiaCX//qW48I0A0E1KbQJubAD8loZPP/zQMQKFFnq1P5JhJqqG2uiIh4tYKick2ydVHDXI0bHxvOOaEs9efPIybHfyRWUv9QpuGdMu7YZytLMpHllKyeh2drbChIVQhAEK2kg2CwFOho78soygAybWIYXgkRLlguLUomFlg9F//NCxBMUmaaEfnoElDepgisk5V8aMFaZmdD/+ORwfGsS5TqJvVdwFnL/0+rPeZWf8ymfnMUoI3wVJMKmSObAT1qA1pFn+8W/V//cdTWhf0BIX4sbOB/XJsAA1pnpM0VcGd5u4MBCBBDd//NAxBwT4NJsNHmGOO5xlE9IPgUgGNCcP/a8Ivp/1BE89rTf8y5F38Bmy44mxTlNbWkBicADZd/CTXpBIIHw2aUblk4DAvIugI6iRKieUlWKpfxgwCAgJMGAjrH57dYCNdqAgshPkp3/80LEJxKo1mg8YYYEDT1iW9FKcOkT00D1Z3oPbSR6iLemGjolng76osVdX9WuRchqJcIMFmJYkPE8fJdI2TdaLerv95Pp9a1nOd0b+vXO+zbvU5/RvRlTdCMTc6N9PXs+in7nf+f/ZKf/80DEOBNzVkABTRABT9sjL9yqOiN3rkaoBFizIjjs0WEKPiDK/z/3G2pD/UBjNj8GPgT+AqA5QLCxCNBngJQgW9+4w3MnCBe/+HHwWBJpb/V8N7O4lzKqEWC+6Y0c79nkuhajUe6Xvf/zQsRFJJKypZ2ReALprG4KvtGtTDAyq9jj0jyx4DzUfeHkucxnm5rxKUpm6jtpk/3/SmN/0pf71SJmPrfnw9jq+kCmLa/+/8a//////9PHiZe0dGwoKDz5+urKlJodoDAWMuA2woSsFv/zQMQOE2G2qAHPKADAXycf6e0g3k+K+DvTKys6RJFEoOCBFClOKqzo6enmGDyALBB5mVJr73vWtFiqkUPKQWR0GsKxKSUn///751KKBdhcDCzAGa+Ac6pgBOeCxkYcRFFfT3GEu68Q//NCxBsUGa6JHspEeKFmhUikKWKVzc/v+4IkyQCitLToUY7S/8tUFBSDlMrOui//qlnKpHlZxIoaz1SCrqlP//ilFRLVHWEadWJkFZHacMYBtRjtRmFgwYbGxEJQYC2bPYmtKXMgGdy7//NAxCYUGRJECVwoAJ6z+7jlNM9FSqhEASBEFExan2/SVJRIPPPFXW6jxaVMe/////+/6v/qZWoUAJ21lFQJHQ6NkY5UzbEmRsf/PZimv0MmxzE/6Zc9OhJEV4PcD6fu9MSmMoPxUEH/80LEMB/z1oABmYgAT+T5gaG+gCSA9BAgAcEBAuoFkf9nt7EBJMfQ0DdI0MzT//63/mhfMy+cImXzctG6zVL////75ocOnzAzN0DiBuYE4bFxv///f//+X3LhbNIX2qr0Fm3ZhkxAftr/80DEDBdhirDB2GAByoIKtQ2XiZRqXxKQU9PXhvtuUc5Gyw4ZvtsIauEawN0EwBg1hcco1yg/bRkhxxtYsZ9OucgWLLMQzdNj2UVS/SxcZUZWejYgpmMM3bjyHAM9qoACqQEaJgbkVf/zQsQJFNKu1jZ6RLcfGuYTh24b0RvIKE3OiiHGsiBfiQtpyJMVQfljCZEI1xShn1lKgiMahSqObIy1+q6c3pLFmUosvoV5DOwG3/652///////fW8W+SrAMNiCQDPglH+uhj7yNEmlof/zQMQREqGezV57CpSQTGQdCu+af/LXZZ2+LiYwPxOYute7ar2BKOR4DC4q1OaVv+ykRNDI1lKpt/oisQQdb/T///96KiCK5CcAYk6OD6jk1QdJRkbsfoPbUAU4IJnQCF4MQEpYvWwK//NCxCETWWrNnnrKlLygDLJohYeI9ZWSm04G0/v30//9JSqos9Rd94///9X/ckeaCQ0mY/+ogEWyVdInrk1uJtbR8thAqbXA6de6z8mmUsgu6H66TMWZeJzugrhBqg2hza9BbIJz6med//NAxC8TqZ8OXnlE4rVlV///kcxH9kWOHgu/eNSpH//9FoxqgXV9t2pCWC1KraKiIDrTzcHsuQUc2RsCX1BDHVOMmRnneSbWzh8gLciPWQXUh231qK10E5/w7VR///XRlQG7zJI7oJX/80LEOxPZ6u5eegTKe//+QQy///4JF2EDwDs/8+py2N11pABhACpDoIH7rJyd+PLj7kp6jzZgPNibLi97ZAzgwJ6yozOCoxR4D8myxuOMqaf3IvgYG0O+tQ4+MlXnf/q+uoqRNFoS4dH/80DERxQhnspew8SU3yEk7///yZ5w5ekAsKI3KAQ1ACPgUAa8ZXQZBq3553ML56N/l2eQK4XBsSyR/wVj6RbAkasjrr76c9CnCd19VjDQdF1jhAOELSRTiY3aj/t9XjRQgbCwXUhS8f/zQsRRE+ju2h5b0mRQHQURHcg8hsh3XkGxjQnaFZlC/cdAZTiTgPhdLC7kh+RW+lXeGTLg2hTSCHUNc42rS2R9Pq+qswrd4G4s5n/Z+5HnLZgTHC8XJB86Kf//uVXS1OSN33JKPk3Awf/zQMRdFFl+2j56xJCmhWio0HyIBTAxN2GQazWvHr8LVNQijRDBC9hAR0ZRdIR1bFtO2WonTPKei1Z7IzJipB3//+y4wVbemyRQFbv/94QYdELiaq2ylEUSjT8mhJhXPmITzNiGh2MO//NCxGYUWPb+VnsKyl3UE44xsKt1iEpupIl5wcNRAkKz2Xs7rQz63p71kpLLPrrBjy2eWAnk7in//cWLgsg8HtoaT///uZXORORpJNQOUVfCyiwa2RBXaRAbucBBL0ChFYnEWc17D9br//NAxHATWabqXIBNTiGqwlCoprbFvL+22jbYLV987Kn05u2ctebBOr//+vu1T01CAvT/9RZiBh8q5QQVmJSqDZxABdQNnwbVT4AFcKUCfPHCnSvwy0ub9tJNa+SWX6f14A9RWdqc2fD/80LEfRN5mvZeesTKQmGCbYfV8mv947znFE9OH6xFNf///voQeVtHKot//66K6cAANGBjbjcQT8N6eoKPWFMasJTiZR6EtnilpTQhml44JLHh2jw7Y2+vbNoJzULlsR9nr/yCnVtBUPf/80DEixPhlsVkeI0s///4BBUj1HRZYZEczf/M3JgU6RqRRBlrtkFYQnIQSuSQb5huNASKBmkJNGUFJgm0bEo+TdwqGUdmHzMVm11fbbBGqaz4N2TlzfVst1Whpgzr1//RCEIxxYt1o//zQsSWE6Ga1j55xKx/7//lpVF7s1Xdg5wQjAYYf7r11Ymyk2ZZd8LRynQQEyb1AIB96GImhDH99yJc07NI7OVXDrVCQ62IldGdg8PmdTXMbMZRFWWUoNrreuWsUUeMI+ZLKValIu73ev/zQMSjForKzZZ5xLLpR5HuweB55r//8qHRY2SjV2JkbkW96hPrHbdsrg+RsAG75iDCn5F2gECIdDhs0kJVQsL0WCp2fzvDQIuUEDgQvl9ty7D18llXqqpQK79vKVgsSMVFu+Z+316///NCxKMXmgreXsJKUvorSscS7qTYh/JL/ydOl46tQsMYeQbqR/jSlsvwFH0UQjW2syZrKmJGSOti4WdG7hMUvCmPs0pBW0IGHVUXQcp0crM70c8iIUM03l9le2901XlQIGwQMGCIDDBR//NAxKAWkha5nnjE8kzY17KVf////OleqgwAAoo5JIBVjw5YPtDK6Wv3qdjtlGZrseUzOLIkHKJEv72nz4+tp0a35WJY8hdM07NRe+o7yKXqKBOLDhVCzAPGDL+93jN6NAZq0JyCftv/80LEoBQhnr2+eYRy4ogxyRpSyySyAfAswVzGIsHmaOagfNSxte/xLYKVf4SLwp9Iimj2FGKAJhlU/nKb+RfyswxY6T3taPOlV2qsSHQ6HKnpLzRWwXVlHVC06nYsfQKca2Sekklc1qf/80DEqxRBUoW+wYRcub43c3H2dyNCyhuoUjfMHoSWUtLf7mrumGzidP2h2ecpslYKISLziEIGDxUUY48WtZQp/R9KhzbkQ3FRXUhrEW/e99wkaOUH3UXDcJANfISUV7/RRkSOijDbDv/zQsS1E+lSql55hjYc+vLpUq55DSJ/EzJo46RiK1L/SKlrwSaTH/Tocpzqpznzu/Xv2It39WJfq//vnW6ET79zGBBsgb0UYGUFmkZ1QPEOiFEGyWu9acqDPukSsDrS2PrUrtqsM9z/8P/zQMTBFCFSbEp5hlRBxmiEkp30N7bub4YKnnkSR7cIjsiHaHh0FULOpY6x4ZikHmppQBUCX5X3iz/GP5mVKYcjsu2ttAGYRDZftmXUNjYXOIojBzPrs//+y6P9a8vfg0CcSaNtWnf7//NCxMsT4sJwVEDFEIlyzByDuYIZ8u6f3RQRHlGBnnLaVUhSYhgQcNMgiqMw8o1WQaKqEX8ocVQOAwKIrEddFPvTNHG15XYKnc3WKwQiqn7+vV9HbI91VntfMiGIQYK7jMh9XRqWdSZC//NAxNcUQT5kUkmGOIcrIHMlws9oqqUWHRc6NYJbKdl6sSmR7We5PYVd8rsVAQggUqepsMA0gjpt7gfImTZDvvaxb9gClLL5QPCyA28da6yIF9MPXAYAAHA/Mhri4wuWJtDpgM8iAJb/80LE4RPZpqJeKYSenxwEHJ82YDGDQwsQ4uED+88cLgyBNm7h84rgdGDd4DAALqxyvoL/ZnQQFAjTFljGDtE6ikiCmf///9R5z5omy0Gumr6v/s7WXWbm6HUiUR8FktE2TA5xAR+HKIH/80DE7RV5qlQ1TBAAk5Jgm/X//7VNb//kaQ4uk6ZKkRLpAKl0rEAc4m64C8HAW8y37GhbErIl3+HkfGvLe9ZgqTSMp/M1skvYakAC5LDHvvexHeIfoS79SLZl+I/ydtkKkv/M5eev/P/zQMTyKhvWZDGZoACa4eBgUWIMCKNihJXto9DRwpGO1JaePCqA8r6l5wep9QeqUF+JoVmjikRggGDsEasYCgizjw7MmQGlA4seVLqrIYuvZMZnylchHEnMAfWsU52tLWfXLqnKI6eW//NCxKQaGaKVv88wANd6y621nOlqyVTAWkpetU95pc4CZSzGUu0MjE9zOpVlZDSoiKGHCldHuZ09nm3/o///+X9HUxSiQaB0a2tW117U4wRKIl8DAvpGGuNrCGR+hCEwZ8FCQKHL1PoE//NAxJcfmr6RlssE1hZ317SN8GXP44Nd3cIzJojRUI6EsrfUvl50cRyv9bdbbRNGmhMjXvN/nr5k+amvDg6NWY6xHZXhhJsbLSZQKAukQ3SkhoaihhMU//+ey3qEVNUF5NuNyS60SmX/80LEcxpKEoA20YbyTQ7LkdTlc1HV53a7vbN8/L7k5ubm7myvSF8vF0kjkDC0UZIPIut12s7NIeRgNE3ZZyUJnTyfZj+n/ychPfIRlOy1DnzaDZd7AOPuHaU4IKIODhcHwWncPf/PTtr/80DEZRyK/rm+YI1zH/bH56Tw98f8HUlo8ioBqokkeSAiIrSNuta/nm5q+eeV3crtHl8c0atZq8G4XjuSyM7E2XCYzK2GLXkj2GmM+zgj2GZuwurk3/c9gFIyxGXlufqckQf/bqnR3P/zQsRNJItelBRDEyTZ1FHS70EM65upwualnDMXcjbuvaVFBZpVZluMLI1rGwbVLCsDaUSiBywIEGJIQ3CUfrCMiAwnZRyCdtoE0QIR2nE+JKZVVwP2xwy+Xrvo/K72m5GLCAHb2MFgyf/zQMQWGRLmqMoQUDlKJCrF6BqpqqZfcs/rIy/ph9Q5DxX/fM6snUNP8frFf/O/xfEMP59Zk24b2j0tJ/u26UWEzm9fAewQYgtUnSi1BZpQxb8MIa7KYgL7UMXVSbq50ZD+fuTm8hGK//NCxAwS4Ia+8NbYZAhvJx6FhhghpHRx6Z2Wpk1pv8GaqGmIDTIXpLlgIAAA4YFQ8KgECwdn6Q8WaCC3hRJUQIcGiAifKrlYTh3hrpVvfXgBARu4IB7qFQYDkoiBm1AAYaZN6ZhQY3Af//NAxBwS+MK2ONYGjGzBqMLiQzRAAzKX4XsZ+xtpSxAERhb2ww61HKq2AowS6lVJVxTnDLc+yIx38hVdIABGmnbLB7Jpk7i7PHSoAkXJkpwakRxIH+tQi5ENQOGTinITPVupS4QvvP//80LEKxNRptB+SEbuuXnA5pwavlIAhwWigagxXTQBVf//5eBDIRBMMPb/9z2oSurUEu7aRzXcRiGkTKPM4tHjuvp6YlwlkcxlynLmlzG52lslLKxaSe2qllxbEYlKaaPsZ3WytVVd3v//80DEORPSquW+UYQ+/pT/////+iId3Opzgxxj//F3FTp1haoS/8kL/8TilCK+lqpk+BVBaIzaptZKHsK1e7Xpt+TNfv/l//5z///5SZcwQf//5YKgpki3v42bOl6WopEotgfhdIbIcv/zQsREE8K+xH5gTRzHWSgvnl7v9CEV7wS3dWyis7VW5Dm9wYVlPHMzMT7N1KysSOs5CUDxqjHmX7Mc+9l6TdGtkpW6r/+UpQpjGN1b/+hjGMUKGrz3//9Kh6jwdhsOiKJVTTv/33sqAP/zQMRRE9GWuRx5hM7vyjIQ6SFrXYAYRhG1QeZXjniJAvDg0wYnTBK54YaJBOkghCGJnF26wdFtPPV+T/8lCPT//9XK7JIhzFSVv///+v//9+r+9KiIXUTqBuJFQh7kUhxdVQrV2JKZ//NCxFwTQracfHpEkEmWhUOtchdPrPQPTCp0rASL7l5Uyxa3yJMY9Sw0pHd7L1eCiR3AQqHRj/8FcNXR7v8Y1glv/9VbmhQCjFqSt1UBtRf6UWhDiC0ccGTUDPNnaqTbup1SZS6dlUUj//NAxGsTiRqgXHsEdtwQmjhwOggYGLBjnEX6rQjAjudzq6nv0b4Iq2IvRpxYnKDfpyg1DZ/7e14f/Un/lyhNqxAMDCp0W2u2Rxz+LGBwZOUx2ZHrsQt0cYWKqk/OEx/UMWCF4wfSypf/80LEdxSJqpY8MMS0/IuMvVRBQSJBwXW+m+bvafCSSj/8FUHbPQwAjL1MZ7BsFEPLCk/9A5zkVTV3iHSFKJuxEDauLRlH5aUkCrnddq+IMp55gR5zec2O6AY7q33KX4DatnKSQgCt3y//80DEgBOJKsZcKYbiTn8sStNQXohMSijJH0lxd4jan/hELL/2dNBf/lkVeGZ0hRXvgPth7mFlC5MI6ipUCBRBrsPmhMeagPPjbLbP4AkZjGTb/642idRaByhRdBcxh8UaJwGgV6U7D//zQsSME3G6px4ZhnDYgiAHPV7JWLVGFf9ez21Tb2pHddtWmfUZVWHkLR4RGpYJgZomYlC+LLApFAkyCET18nvptXUz6QS6ELovCCHQnrwvS/5CQoSaaIYPvggA3yjN+oa6if2f/9u/q//zQMSaE8EypxRARyg83H+2VQqbSaaxtuPfuCaC3GDhRho4baanCCwKHn1UspLUPTmEQgH/3zN6ZdbqjCoEddW6jcK0VVUsj6Qw1AyhDzzhOKOgwENQ2Ip4VJUPV9oUStnlL41PV+/Q//NCxKYUGR669MvGKMPlHmsZCkIwJKAblGHERBKy/nSn44P4AoA5bmigjtHhTUIK1hDioqQNjREfZqqSTTq6y1RV31dtffamYHpwRVzycj7K6ZTu0xE0uXKKsM9N9a16Zo09qmcDUEUg//NAxLEbMZreWNje6tY/H3ANZKKuG/1yOir9v873/2SrkYhTnD5zsp1QjE/O85xc4HMCSB0rjGRj69KjIESlgPuydVMViZqpilu4/qLF6iC3+XKaYzVXhvYM144GDIj3Uu0fPnFspY3/80LEnx5a8sZegwtQdfTcvVCSDgwyrmM7A2o+2vf6mnDuRh/////+ndHlJ9W231Up8IBlCgAphI5kCvo4GqL5eLp8dFWBBYl7mHAIuUA8NIGLrj3jdiHg4QTPK+jAatYpiYiBObZ7Zrn/80DEgRcixtsOecS5/aQfwPXJXeX2JG+mJizMHpkKSEmRGOptH3qqN9scHyiAfdSAUQHu1HlJX0/3f6GiYkrp/f/otUJRVEhckw9Xzcf5VfqAE2iXdFAYrMAyqvG5/+orfvLBhI7bwP/zQsR/Gfqy2x56SrGPl+4tCENDwJ7lBwe07axhRNfmqyvXgtUlpVIA6ygdaxrKWjyHFR4eOyIVzPK0jW8zzUILKLiUImo/8pLr///qiV///M9D5hdxE6x2LtVEB2qAIkTdZoqgGNZECv/zQMRzGSqy1x7DCrFaIhW41tJRF2WVwauZzWRFtwRTiBNRHUOAX7Cua5qmcIxyudU7U3fVqnTAcllEZmLPMfXT6G1G41QTiUSIDYXKfv31///9dqJq+/06ttmY9vZctc4RfG7Ux44B//NCxGkYIqrCUsMOyO5MBAaSgQ1a4DJS+tmvuo+J7ip3EkV/LdCoMNeH2Fay78/maNao7Lo/01ZBEEYRD4+LaNVvrzqg+52FQgcquirR////ZEdKM9P/7ZWoVY1xG8ta0Gpd2KE6D1MI//NAxGQWuqbaXnsKrJvbRJK5FsWqsIltJBbKEJLqGfywBTEhkgfzxocJJiYqyNRWojpr/3KwgdgkKlvcmlOiIYcjhOjDwO8K//9SvU21QAEAMCYOuqqgABgSZgKniBJxRXahD8bBXOL/80LEZBRhls28ewqM+AeEdVeWdry1g+VZnBbdQNt1CF3oXBaPlY67aactQIymIEZ+zf8e69nUQRCr2umr//0O/1HxIKjCM6AadGSltRBnD89yFaEjLlvJS6yL6bmm62wT8u5S6sTba5j/80DEbhNhnsJaeIz0tce2J+XUlzlb47WyFazf/1Ta47f/1qYdCNhW/////r2///ROR01YYoEs3aJa6gQlbWQZsyKQJiIidCzSQClZQx4dyIZ2DQat53nyuriasDaDamhaMx/3+2jVQv/zQsR7E1Ky2bx6ROsR/X8r0O4pqC3////+31y//VF1eo5lBDx4nCgZKf/21YSnZEAYA+DtLTrgavOwS2TYHnbA895Svbx7P5Rco1WWuFn9E3hPqUgYQ1Wq1Wzffba37R7LefJzwdwo4f/zQMSJEwqW1RxqxJLCCmBjwh7//1kQqlX7VvAQVDYKvQrBUJy5kKcPyBpWi4WeeyO0ZhJt1VXl/7LMp01rI5hB/FHlzMEcQldVdVNkI/6aG9Vlu3/oVzMjoUIH1ov///9Omn/10uju//NCxJcUGaLJHHiHKhmlyqw16UvMVQA7axNbQ/SBmzDF6uQYJtuJpLUJ9GzXPYZoxIThivTMZ5nIKq2qVDkMrIrb/5fNlRyoY01/6oY0wpQaAo0ZUeEQGd/VO7fKuDQlDZY8IgBoFJJL//NAxKITiq7VvHjE7mSgfXFDxWPm5Df7vwZnAGsglxzjdWvABXlci+hzhIXnP1O6ch5GQjXYhKqd6nnPQiHOREt0+r9Tv/7cnZe39/7+S7NJ3VxcO5v31AWXJJJJJBQBDEAAS543mNb/80LErhOBhqR4w8Q03qyGb7HBEVCEUUahqOo2hj0cSrKpDdqjNPDsU++NV0IQKShkRVR7M8cD/5qYrWyy9BQzUhN4fuU2LxzYhntOWCxCXMHrBFxUhhHdjFsbcffzRzGS06cnAYHgSSP/80DEvBP6tp2+wMRdisjPN5ZO9okSvOJiVwwOQPMoUThnf1lpWNHpuXz6Izggtnj6D7KCQ+6NK0DuBUSVCQzyPq/M5RZb7y9hctTGdNTCIdSIiooYg5iTkIQhGIlf/v1hMhhqGfs2lv/zQsTHI+NGwR46GR9koRmsoogKQiqKyYFwMHQYWREKdaolUOmikVySHeJ3q+ZnQDRGyBaSyKarCNUwTMmnHVJiYUsIRZFi4eb0lKShGpRySqF3WhGyQUkJEiXHVUR0pIkWIpoXJQ3M+f/zQMSTJUtmjArBUtxdWVUAlWzOYMkWPURmtkHDUcS0epOd5TYTinpvsUe859acikz7QxElIIe9xX3H/+p2Bajyt0/9FSVLSqKlHHdo1nSDyq70FR4qVGubhz3Ekgt8cVbe+sNVrpVO//NCxFgWwcKqXHmKfIlGjQQ3pDmE+s6QNs3yFDrPlkaUV3oXPejjD3O0Y5U76h5V4aBiBEHOi6IYyGqv+tBg4kYgdd/xFWdeHQkFQlqqKw0DRZp2Iv9SEHGdxUs6n/WqADhYIWn7U6JX//NAxFkTySqhvHoKdFzkKSq24dFUklkQFUktImEiVNVXpsokYNy9igKCjF0ehv/+hgahRKnehtYKhJ6tyhMDX+ROhp4TAbtKeBg7J4KuEoKtbBX/u+OqACvlt2twCWrCoZZSQkqgFHz/80LEZBSRLpneYYRwwKkUoZ5QEgEBMY3o+hlIBDgJtjZWUrJyl8xgoCJBkN/7/e0qGVCm2PDCbz39FENCWSWd+JXWzuCtmS9q6jgWrGnCCVg9AMFgh2FA0QYItL4C0vp361HkufZ+ugz/80DEbRNRupGeCkQSCgg0SDLphWPwxe0IDBkusafDLx48/YrE7SDGvFtJdZQDwfLpFYPk2IYERYyBVw/hgcIlYTgHIQDKH5IPVSglrnEg8GCPV256gle3sJr7t0yTrmgwRiRolAsFCf/zQsR6EzhCUFJhniRNJk9qJ7D1cjaDLbKMnCECEcJyY3zz86X3RXoRTnWp5GAxj7P1e2k7KHFqHNuEVG/0anS6ZP/3TPdUgzU7bpMeljopyDR1h1kC7fb7//SgAflM23oZI0pgjJEHGf/zQMSJHTNaZCpiRL0C2WvmkqPgsctYz5f0HJiZwDCpTLqeD5mCpzF15uUXbUmlUlijpLtRLSIEZS5REE0jfJAXQ1THVkPK1Eo/gtyYwcCDIYPUEBDKOUmIsheEAhcrVDlcMaZabvZB//NCxG8gUaKmXsPXSNtNBNMuAnN0lnCAu5/uGBKvQlU/i4YgiLKQmQeUYW+Q7mK4uCgT5eDpOOBEGMECCaBi5re2Os6S9pnzQyqC1A0Qpta3DxnV3Cb+WLzQNAOKaNwaihlvjmf1p5WM//NAxEkXUaKgynpEvPKCAQIUJsFvTjgXJu///+i/9c4IFQgBYBVdEgowD5YzrMRwZO1UwzvznWZXC8KkCvf1492hOR9jbukHWWIxgaZx9xp9f3xzQ5Fpx7p30BjD5pZYU0+s7HAiC///80LERhRxIrmfT0AA//qZvPgT9AGQtpmxQ8JArBBQSh6E+Lu7t/31haW7D43AyHZkx4q9Rnmq1e6YbQX/VkR0/kozrpDBY0+b53mM8ToYxfUfR/uIf7eoGSI0RIkOHO1MjP4m0PXbadb/80DEUCG5uqwBmHgA/Z4jSVRYnT+SPimKRN013mpZ2xR3vqsVqck9Cw+/qUlOs6Hf9/8PnJjioaGgseHO/y593/CoKjwWCA+z1OBWEUWQ6VUrkMbLH4g0oZ6PPxGEmjys4bM1ixr2Vv/zQsQkHaG2wMuPYACudP8YsVQuEZ1eTAzfucuNxM80WG2Wol6s8rGwbEQ5yNpQOapWxMRULBFLc8/erLit6uTdZZafrY5z5jP1ayJX8sNbzgeL//bxuX85j//mn/6JSoyUQxxWh0uWRf/zQMQJFJmyzAGMYABYWVz48pCohu11muM0b6s1rWe/jkOaSlEgqtF8+LUcc/brb1nbW2lEcavduyemT1rbhmsXbTL1vvXtM41sCpc9OfStouNfwqR9NR28OV8DsIGphgHeTNVollbT//NAxBEYqa7Ay49gAPV0dbMcKNHqY19lhLb15cdRrJ7prVlwhheRKHA9K3h6Ia5lfW9F03vcya6sMawsK6djjh7SLL2fEWn/Pfzb3Xn/+musZMz+1daq/6/g1/xr/0o3Q/C6A5zuCOL/80LECRYpjrgBj2AAjP5+haEsI+U8czxG0OkalNz/z7PWr7nc0uBMOIoCKeuTa2LmdrA396U/ZmeQR8WtXssqriv34ueydmudarszak0bj0CHlAXFmeUR8Rf4kM0pCM2FGlUghGPG3qn/80DEDBQhTpQ/2SgAiqGy1ja36NZ0abPZuZTVFUeXkz8F9rjWE5/FZWEWUqvelEtYitWlxdAHib3vJI7DiC1qe/173lUGwYV//12f//0kQyA1AaBpS7AxjAQ8umOEp99ZG8KWU2zjBf/zQsQWFEluoZbCRLLTg9FyPM0P9TTr7P3Xj6y2d3lNve18rTKo7I53oCEiw5Djf/bpEjmeD7unfJRIFi6FC//+7//+gBixxKpBtL2UphaMHuIFYAT4Uk6+gpDFyTbA2wMYmiq/WrtkbP/zQMQgE+HmsZ56RI75UJUI1CFUU5XXptKxvzWwsUd6toWXq15pf2f+lfIrFAiRsmyr2///o+MWZSBYIvoBlGmC5QGMmipIQSYsaYxOvC0N4I/G3trZofIvPiNGc1LV9Nz9jmBMoUzP//NCxCsUoc6dnsGEllNNMLDOD/ahVILFuRNLLcqsqOhkerX796uZijICBOfu/2f///+p4eoBoHLwAPnQ6EQGG1qmkFm1To30aBTH44y+3I+SqmjeWdTsQvyiBdB9MtkrDQPW1tvmJ2mW//NAxDQUCc6IX1lAAXO//5WRWQrMqq11x3txxMp11c3/991/F2TXxJLVA1BAxBMLGjQbJWgBC6bxlQmAnYKgjFXHM5Cw4LMXAmZsDswRJhFAlCmrYFgQw93LX8k9hLQNndT5CPP311//80LEPhYpEmzRm1gA//+iBUHKLQVpxGGf/6n//oDz////+c///41SZGi5xjyhj4Ry2BqTxpUACHPdWUBdlrKProw7En+oolTRq/KXZdl2QMZWZREBRwiOevMxnZqZn/2oYSDxnsJGhy7/80DEQRQpMkgJ2igA9v6Oe//////6n7CwMzoiVYNQmsmMdw9Qla0UYzMuEoM40NOVCrOOseVq/ct42VVtP1svqVszDEBgqLtTYpIVipoXI8xKtXGzl36m8Wf/6ETSP+79DXLVCFEEBf/zQsRLEZDGMAFZGAD0MA9i23LBDxEzLCvjOXmanu9x90rJ0V9Y7F2ZsqdTilz1Jd6XRc95xBJDyf2VsjKc5CMR3S7vlqbmWhmr58jWS9mV0dVep501T8gmIPbIKEPcUR2FHA4fNMR/kf/zQMRgGTsSRCWPKAA1/ggXHAQgAgEAAwD40Ds1768/qrcfjhLPcWHZqGTCTUaq+4dVmFct/Yw+cNTWrXq5ZD/iTZI1LDr5felUTFVGe2PQNcpt/G5l+2t//xfT5Otc501/1UbZ499d//NCxFYiW8pETYxYAa29/1qn0CWbSeNw4H8BIeR6JT5mZ+LRaUn6mHX//+5tezNrYdKn/////uqL/////96gSzUyIYwEANs88YnKLaP191X/9rp/ql1dGYtfzWPbZk6XYp7sqFHTrTzZ//NAxCgR41Y8K8gQAL03/Zf116q+3+371yHVf3/8xlVmf7Weh2ZkWeY0OoyloGHA542iRW001uQ3HYD46Y9bXbqVina0QILpefxEJDgKg+02o4lgYESw8JMpqMbhfidCSTNCcE3sDQD/80LEOxHYyjgqSER4hn5SoKpR9acQFXnR6ghKGsmeFIcSqhRArVY17V7c2wgMhikjYxZ6t1etIBJM3oQh9zD6Hcilxe0NXK2RcNUgA7/1MWlX7pEIQxO4kmPKMky4gXHtSeLCAPtFj63/80DETw6AJkDsWMYAYuJRij7ixhzyx6iM5AaKbyraklFMfB1/QrMdV97BFWgAru1cnpKLYt9dR4VbYqpyCQRiwSC4DCsZi0SAPXyiym0AD/8vrhqwV7/z85cB4OfLh4BwQEA8DRi+aP/zQsRwENAWNWNPEACcDYBg6MevTU0EQ8MiDrECf+OeYOURx/1LT5omZC4AsrKRUJz/rl9I8VK4/ilxbQ1eMmdf//+zf5umYHUXYxNkR2jv///oNZqBo6DbF8cgjxPo4iZGRIESo5I/FP/zQMSIJQPSwl+YoAJIibq///////LxqfeIAAAO0AqgMYhl0QuExkk+TwrKXvRZkOdyKq1lRVrEzeuglaTyDzNVUw5Byi6af/6THHUR233nkLj8eDLjYbupd0G5P/LjyF33/1U3q//9//NCxE8UkaLCX884AKreuiqopkhW6oyOUWekqKe6ILTUNW4TIFqOiQKY6oB4DYzV4SJNqKUPnyZ9/u2XWi450X5NcS30euIgY7//5Feq3FALTcWPhU0iPkV+gqNF4qpdRiDUd3DVrlGJ//NAxFgTqZ7mXnnKgmHYYAwXhgmvZctH5C6aWpX5DFpdnyqdnZGeC0ziWUd1d0PO1RH//wS5qLZZySFy6ZYAJ7G1T/9bitX/12FXo/purHsSSTUlvydklGDIfwYEviiC9Ur8hKrrh3L/80LEZBM5lupeU8Q2p04YSJLBPUMWDY258uJaZ7lefFN76/9H+1VZRyuHiAg+C2pTdv/fmSZS9MBht5WDJa3/yTRmVhSU5ITK8xEw4KEGCe7UDqmPQXvPebR2LXRD70cfcTA8gqgqR1D/80DEcxNxat2+U8o242U5/o8Eo9HKRBPolnnSy7FvJmAu5ShLf/9am9VpS5N3+84Uh6LjiC4EBO9leNUfmm6RFzA5NBV1abrSlKsIbB7HQQr1BZSwQ43IBBQix3QajQ4lUFL5K7ub///zQsSAE3DqvRyLxDaCJsKP7Smu6WB7Z//Cq39M4UnxBcn/+68C2K1VAdvcnk3G8lyMmekofEZpgr52FNDgy+6268xpVMuXlkMQrLCG8/HG5lu9bvPWz8dvLj7f3RxCgxRHrsqTDYkA3f/zQMSOE1kasR7LBGzf/Sp/+0caCf/9TySh54rHKiEaZSoco3XR6yWDGiRWNQ7MRW9KO65+Grfcd6yz0GWBOUSBzNoZmIc5zndXdEYn/WkoMz8z+qezp5WoZTzChjhUTf/7vI1nVFf///NCxJsUCS68fsMEXPZQLRRNlFUAsqJRu2NGRMCuW2RhovhayeHARg6IZOgBgNBOJgbnJ6rgQAbB8JREE4eFh4DUOQFQ5okYSouPHrQnBdsgNA4QPBWQ7BaoKQcEUfaFknQEQeVygLzl//NAxKYUCa64/1gQAvmBFhflz4pESobbudSiVZCL7+///5S2/+a5pHe////iEm3//+9htiohFH0tbPX93A4E0uv/86KGv9hllCvxC4AxhTGW9LSEq4uPC9XK8kkOFBrbzWn1NRc/KrL/80LEsCPy9t5fjEAC0f+sFkieUieeP/67kY1MnMN/38TQtNdMWOa5bCIVFDlNguMftPb//////x5Zp40RlWlnCUPcxl4v+mPDC9a8FQ/UrUqKHp6B++q7juOani5qD6g1EsUkx05txc7/80DEfBRBptGXz0ACn0eUBYwFDBUWCp2HUfDYlLP/WEbMtp//x97rlv3bsiBA6LPh2HEAAarABLiQMHujoYaS+X54W6eE6VezOORWo6WSDWDUpOlnK9canhahELA0WDhdWt37UlXMcv/zQsSGFDEqqE56xJqupn/O+v782jjoxT+hNP//9AtUmr3TRpHoNkACl0IFizQwnKcCSjFLqeLOhqpOPBQk3DUa8mPOMl4JStakHLpAQIygJDG/+urKFEimDiizWQbHTgEAlJoNN2RRcf/zQMSRE4Gqmj54zsxu1//pQlcaZao9Leplv/cqhaEI4DqPQBJD+LcuyUiaqdCbVhT4lZfmuq1+fX7fZHnDx2AxSGc0z19HXEhZ2KJC4dYyiLIZ1FSG6lUrGoUralQWvud7NIl//+ey//NCxJ4UiS6MfnmEcDsJeWH/0YBABawHcP0nxAAa6UTqXnCURcPY9WCrPTU6BgaaTXQOu+tbpon0y+I3dfauU0hxmxopT1V9BDNzBEfAVgKoWvvvU3n6ky4ShUPQlBGx+EwErUnWteyn//NAxKcUObZYFU8oALWdddJlNmSZLpkgHPKRobrL5iX9TWUrZP3rV7u7a6A9zdAe5IDwHhWYEgUFElnEfy7X/4YAxdWN2Wu7TW57ba6IQCAEhcVIIPiRs3+wG0F9KAiCQd7Uh3WaUYn/80LEsSMTEkAjj2gAeaVDmzLqQIf1K2Ga0l61509PqxO+lzg6iYVt2NMzvLFB9eXn179+fh5Z9Vr2fmeGyzQI74hlk9eyZVvj5qnHjT+J76JJdnuJb5MQOHjRpMqT/0+2T83xx9V9UtH/80DEgCWL0q5fiVgB9pxfNOmYZT3/////8u47/////pp1s6pEhUj/edtBGHLvLw7xuHS3aLaDC2jRa2MjaNmY0ysGMIVAAwjdhH/5CJujXpMvdnsZVMdDZ2DnoFMX//gzoFQpYgBzp//zQsREFBoGsv3GEADV9foLRrPehIZZEq2VbslltccS/zzmycSTW76yDhZ6G+NNShPvDJM2iNP9ndCxvVzP9bK6CYbgkGBy9FTO/7Lz3EvIGVKf9O2VW1QdoYz7LaUXMVNOs7037P9Mkv/zQMRPE6oqxlwxxRINRGISgTHkpbQaJ1Jey0Tlu2pHYSeK17RK3a1/92Ph0kQU3nMa+Y3tyxpXEAgVlbdE/X9iIYrlIowCuHG63eRSCtYaxiYlK5FVZ39ZUZ/7lgqMGUE+g3DbJhrB//NCxFsUgaKBtEmKXMZoV9h9/A8SFycpE2UiYVlBVqF5t1v+1cdyPj9SwSNgdyKn+qdjMsVI3///MbzGUxzGKiHZ+1txyiJZZ//+L9oc35JSAjZgGbgq4UePhy0AZJfy5Zc4MOyKHqln//NAxGUTAfZwVMJKXFTVsquHd8/v8hjPfRFEgMGhJGVzevfiZUDgFONO6+7c5CMxk0yED76h8jPM5WRbV3ahRVZDHtuK6KSNwVDAPibRsbLathPRFxMwYNZCaAELaStvI0u9/DN5JG3/80LEdBMyAmRdWCgABbyTSRV5ozaFS2OuqgRSXIyCY/DHJQ8cHaMAF0HIPEzL5whGiclAtgSMWSZiUy4QwvY8WJcoIM1CndM1kmofTI+YIMtNILQMAZjkXT/9Knf/JQuCZl9/////tTv/80DEgyVLDoWdmGgAL7bMzpS4YFwe5nA7//bd/KHEVQIMPv9MMBPuAG5oT2NkAmcALSYLPourpHBQRCJtn5tMzlxW1YiJIh6HaXOvtubIqTu53mzlVA/GgoniU5EdzrkaAdpoJtBUFP/zQsRIJHsCoZWYWAARSaauYi8+/ysVCAJjzkW6UTqpNO7O73xW+FHqE44T63Wev//4Z3//8oG7XV/8zH/827dDpquo4mN0/8fxMqUsucMgg////gsYNAQpdiDebo8qFZHO4sGaM81Gb//zQMQSFCGmwbfPEACo1qyMOoEe8153MqtMqqUgu10AgogU8xv/+aEAiP///80ylNCiIWaRJJueLP//64sSEYKAe65V32sImC0JspoG9G1SyzCUYQQUjpzqApALdxiaHrV3fPXGZRrM//NCxBwSYSbFvlJGOi9wGzY6tLq9KdLhMfpiQmowLCrNtLWPHgLHliTNq5EZPVu//+oe//20EdOSaQoFpJy2S324ZXk/kGFZEeQvOn6IXmHWiaPyKhdiScvzh/BDnJkX5pIol60//BIg//NAxC4UQSK5vnmGbsCOUFUCpcNBoUM9E4h945iAMGQtUqj//If3+89gNR8I1kIlAm1Lu22FMKZYBVmyDkEvkIwJRbqQre1/tT7laNOVCYPYAZREhaTHV72Rjk//2UDY/X/f+roRSZD/80LEOBYKnrR+awUEgHaRRaEKf/7+7////XrIo4QAE4IHzUo75+1yT61DgHTVL/D/wwmV1DBpQ2GyIq2tJgMaZ3Dvrvvdvqbh9r78sJx8cIFipjHlrX/0qQMIML6ftTo3eqHKwEYBEhj/80DEOxMqorBUesR5pDOyuj/0/////71nKxolgo/qBPiHYtJr7uO2oBtKxxQuMzKpIKNmZlZE0iRnGp5mc/qpz9q2SNPIdahnl//iIFGB0bv53EriwKgI8sNwVg15YtCdtTf8OxEPBf/zQsRJE6kmud55ilxGAq7//00TwJLbGAJ1hgZSmBDhyRaXpNfHkhzDwCkfRrLmtaqVNfTzt69nLfsa//zGMhDkDldDfqzqrJMKQCdjbSqNo4UutbpuZDy7qJuqevBUO1NOyLpFFpJLRP/zQMRWFHGyaP9bEABQjK+TBLzyzBwEYSWGG1FZVKkAYKINxh2exL4Mkdk2uGKwbXCxfqwCwKUPKpdqjMnxAdf34pILqFIGn+tCtcnBCMOnDVA7CGA3P/9avUwfGNMRwFwggAMwOsUu//NCxF8k29JkyZqIABcx//r/6ozBBBQYss+cJxAvi5xxjjMv////2k4LIIhLRAyuQRkCJpMUBzCp///+///2XN0qiNZtttttkrUZqUckogSYFpJnq1rBQD/J0V0dyjvVFSrX6ERRtMzT//NAxCcdEgriX49YAplctuWw3+dsNAsB9szpRUby6mSieHbXxUMp9eu6vXXHouD+Vk1Qy/5d/83LuNsyePQ3fTrX+WoyvLA0jxKGg0icLLUeupr1B8wMe3/6qq3Ntv645LrRI0glGMr/80DEDROZovpfzCgCpfpg7NI0SjMtmTam932RDMVroiG96X/RxpEcgrsxkOFirlczK3TbR6VKw91U4iOFjGCzj3T///9d4VJKXcx+9zE1IAOYiJhoBosGFyeDaTSCprJHaKwc6piiYv/zQsQZFImevxZ4xJwCMM5g8TRW5A1vllSs4a3/murBg9Wv2q5GArOZ61m/2tzI0MYOEqPEo4Df///cRPIJrKwMASg42ocqIDnt1q1zOD2LKBHDKZMKArYtlxXYW5ySWpUladp2nWlKUf/zQMQiFAGiylZJRxZmm/rXHo5WUnAJAUpZOlerL9GtMw4IOKgqWT0PEQ7/+2gVWWKClKfc44ca1skSRFm1+7Tc3tHSHTl1c3D4aKG89VacJ5Pz85GIOk6shty2jajQoAw4K7m5uZsH//NCxC0UMabaXkhFaqZMpw8JFya7TVNI+aNaOGdkkS5H///XSxgaDTeVKlSyixYeVgCnJdrJbgMB0jwOBtoSGRLVwDTT42ytsm1pFnkTDQ6OVHTdcpUAYgDDytMVEVHMsRFfX9WlbM8q//NAxDgTuWq2X0koAhnKJEXWSw48KlV/////awFRgFeJaLQp2Bl09G3XgYbaZ9Y+mLBudBMhtIemMwOZfHhhkEGQQWqAIATrDwjnGuVB1DmidE4LAcxuRyabn0R5LdEyNNa6q1vPUFL/80LERCJT0kQDnGgB6SmWpJM4hVaha9esvuyZxjS6klbb1stWundFTIO7ezp+/3QW/fpsmnorte3e9VvZDUtSn/up0NbszoV1f//en//+gnN1VWGJ+cpesd/OhJ7n4njMK9ywd64PNkb/80DEFhm5ip2Vj0gADTjMg41ChiSR1dIBECC3r8MDjUd/bfORrJLUxsGDiGtVN5mVIUOUQRyUrlsa9///2x83zzY11dkReGE4aXA+/+QEC3sNF6yw56xom7f/9Dg6BlsvBA7wMIRoBv/zQsQKFLCykL/PYAAQlJzAgwN4JskJlIUmos76E+3FgxmLTp8atAmXUcCmvxR2zufXlQaDQdERieOnoCPTpYY8aSk1B0wB3HgqJkf+LN///z4P8miiQf9qDb8SDnJoVEEHiUmBpMlD/f/zQMQTFEFquZ5IxOql8j3p6uy1PhiZRA6rmQI46gCIIRv//6dWP1KWyQoVllj2BhLlgLn3+zOgB7//9KkJaF55bYHCBUSAd4AGGAeAn2GWKM5F0LqZiFjHU6kaQEZeeSqre86za2tp//NCxB0UEPqI+HmwdNQMRIyCyWQwXGGsyh33oIkp9sMlljWdS9nU52oYG9TSgAvPPr///////zzvdEQocEZa26oAbqFZYLVz8QBw0JxQxCy+NzBpdokvT91XfHCf9Qg4ghaLGsJ3V/uP//NAxCgUAV6lmkPHRtgOEV9L2UCjpSkN/HiNBBOBumABAAOLhwu+LXX///////+pIREicuggFySwBu7Bsdj+Wr0kTIaIJSrKanl2OyYUiLhUvyEzHDGv7CEGoQv8k+m5vT7mKcOb7BD/80LEMxMZdrJeMEbqIEAxKAgRAR86LBdX79n////QgHWMERJdMfVEmWS5lt3Bscv2jQnQsFirPqJlWaUYu7bYT+qqg1hTnrtK+Ch4cUX09CYMjgiIu4q6nsivnVogpg6/fngmoLW/7dj/80DEQhRBWq5eSFDGN///jURxtzGbR1giWZWUIKrr1ACe7YHk0oORIw5ayVF67tz05Zv3M7Nj7EXe/9v4MQ5q6BAr7XQG5k4qvsl+QiN3ruf738krsXI6C0SFpOIhJu7wq78RBZggCP/zQsRMFHImkl4wR2A785/pjqFz7i78B2//4ezdWyLlT/4Z5ImVg3WrIoIH8iv1/M0JVTKwa1Jp1SqKtP595XsQwt009uRTOraIkQ5Vi5RhY4Lmz4YsT2vRasUsSo/OgNSCJVV3bd2MIv/zQMRWFBIiul4YRSjuJDsYGjGooMriHArOLg3l7mxMyjIv+Zw2wshZ1S8Ok3Jp5OeEy/8ia55nWmL5fYUQheQhb/0d0ZGOrwZBAfa6UulqVoSqImOKjeOVeImIh4dvvv/gMKA9/R41//NCxGAUEn6iVhhFcAamLTIFm6uDfu9hKGHaRbT11UIQxkuX+qzz+7Go9AQ0HK0SpJ86kPFXNoHqbFLUgEXGtW5DLlVhcAJNCjHfqQkO3T9UGh/mItkzjGhSi2yMXS2mKefmlfDpy/3t//NAxGsTwTLzHgmGChB0CsgGSwQrt85yVO0mR2Kifb7PXwPd3atEggpDDkl+JwitIsdb6SqGz5sb2Ptb7upfsAlSDjkqgOPdwyvBMphgCjnd2YVcQqdgOkDo8XOl4V1ABJpyvm95Q4j/80LEdxQpwo4yMMVEjdBJfsL23/gsJzpFwxYs8opFGuIiW8At6L3Q1E16r6eyeV+xFCGPLhSZANMGHAxQYrIFGFOF1Y1CoKJS/jiGgM1nEhhLgUwo3pM7LO4YGwoHQog07QgiGQtrDVD/80DEghNBaooqGEdABXFkOOxIe1mCKBFZ+WO7jvYlNSXrDmhTOtiCxKoum4IGpTyllEUjUsi2P3u1hNaLKSjd79iXr/aOod/y0NDzkPuRXH+EKPlbtWHy9JqMs6MpW+UmxURW7bf3a//zQsSQFFEOhioQxDwFYXMX8g95WsNdf1SWzjn6fI0BgmYnbCyZZ5CGRqMqIkRpy+zscSuDzKNNaTUwICmrMFAVuTyBlWsqlzUgomGAkZ3AQFehj2NmbZlPbUo0VvYWeAuwtxgM63f37v/zQMSaE+oOeZQwxUgNStodSIoaOhRCVUlRE1UVXyoqGixLVLtFxJvyhUUPWZGEtn09mbH3FUNATLhRIRFibzi0RGKjiRghElsUP9awtQOd/y//1M/GqdCZI4QpzT6xWDuWYS5rsFBj//NCxKUWEaZhlEmGNJiSMVldHFZ6/vCiJ68doxBjsUrVlzP3BKTIGdWiwX7ortRvq5v/yXGMavSXz9XZenIczqza2ui3Rn6MgVRlf+t0VdEpUVm8YsrBVCcWmSCHedNlit2sAX/a6InO//NAxKgOsN5UNFhEWPDsv/x9CjWTqeZT+wyaDRDAE14jSgYvRR/q6ifQKIRpqgR73AIohjtFBQgVcF1MakkNRRYAFpkxdSiCB0m9YIYhUKzDfDgpL4aBoFQV1hrxE+eiU7JRKGrw1kb/80LEyBYrRjQAeMR9oGnqu1gqd8RHSoKnc7K/BVwizv5b1A086WLQ0In1Hg0qZVgAoYKGBgjzDy2liyiyiyzjSiyjzDyynZ2uLdv/+7NNScWUWUcacaBAYgWIFGnFlHmHmFPTDEu/tNP/80DEyxGpQjwAesYEVVVVf///7TTRVV////2mmmklVVVXTTDI1UxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsTfEghyKNJgTExVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMTyFPkpLBQQjAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV" }[CLIPS[key]];
      const p = narrAudio.play();
      if (p && p.catch) p.catch(() => {
      });
    } catch (e) {
    }
  }
  function haptic(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {
    }
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const g of pads) if (g && g.vibrationActuator) g.vibrationActuator.playEffect("dual-rumble", { duration: ms, strongMagnitude: 0.6, weakMagnitude: 0.3 }).catch(() => {
      });
    } catch (e) {
    }
  }
  let hidForce = null, hidStatus = () => {
  };
  async function connectHID(status) {
    hidStatus = status || hidStatus;
    if (!("hid" in navigator)) {
      hidStatus("WebHID is not available in this browser");
      return;
    }
    try {
      const devs = await navigator.hid.requestDevice({ filters: [] });
      if (!devs.length) {
        hidStatus("No HID device chosen");
        return;
      }
      const d = devs[0];
      if (!d.opened) await d.open();
      d.addEventListener("inputreport", (e) => {
        const v = new DataView(e.data.buffer).getUint8(0);
        hidForce = v / 255;
      });
      hidStatus("HID force source live: " + (d.productName || "device"));
    } catch (e) {
      hidStatus("WebHID connection was not completed");
    }
  }
  let padWasEngaged = false;
  function pollInputs(sim2) {
    let used = false;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const g = pads && [...pads].find(Boolean);
      if (g) {
        const dz = (x) => Math.abs(x) > 0.12 ? x : 0;
        const ax = dz(g.axes[0] || 0), ay = dz(g.axes[1] || 0);
        if (ax || ay) {
          sim2.cmd.u = clamp(sim2.cmd.u + ax * 0.09, -6.6, 6.6);
          sim2.cmd.v = clamp(sim2.cmd.v - ay * 0.09, -6.6, 6.6);
          used = true;
        }
        const trig = g.buttons[7] && g.buttons[7].value || 0;
        if (trig > 0.03) {
          sim2.cmd.level = trig * TOOLS[sim2.tool].max;
          used = true;
        }
        const held = !!(g.buttons[0] && g.buttons[0].pressed);
        if (held !== padWasEngaged) {
          sim2.cmd.engage = held;
          padWasEngaged = held;
          used = true;
        }
        if (g.buttons[9] && g.buttons[9].pressed && !pollInputs._start) {
          pollInputs._start = 1;
          const b = document.getElementById("auto");
          if (b) b.click();
        }
        if (!(g.buttons[9] && g.buttons[9].pressed)) pollInputs._start = 0;
      }
    } catch (e) {
    }
    if (hidForce !== null) {
      sim2.cmd.level = hidForce * TOOLS[sim2.tool].max;
      used = true;
    }
    if (used && sim2.auto) {
      sim2.auto = false;
      sim2.cmd.engage = padWasEngaged;
      const b = document.getElementById("auto");
      if (b) b.setAttribute("aria-pressed", false);
    }
    return used;
  }
  let tex = null;
  function attachAudio(ac2) {
    try {
      const len = ac2.sampleRate * 1.5, buf = ac2.createBuffer(1, len, ac2.sampleRate), d = buf.getChannelData(0);
      let last2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last2 = (last2 + 0.02 * w) / 1.02;
        d[i] = last2 * 3.2;
      }
      const mk = (type, freq, q, gain) => {
        const src = ac2.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const f = ac2.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        f.Q.value = q;
        const gn = ac2.createGain();
        gn.gain.value = 0;
        src.connect(f);
        f.connect(gn);
        gn.connect(globalThis.BBAxiom?.output(ac2) ?? ac2.destination);
        src.start();
        return gn;
      };
      tex = { suction: mk("bandpass", 900, 0.8, 0), sizzle: mk("highpass", 3800, 0.7, 0), room: mk("lowpass", 320, 0.4, 0) };
      tex.room.gain.setTargetAtTime(0.012, ac2.currentTime, 0.5);
    } catch (e) {
      tex = null;
    }
  }
  function audioTextures(sim2) {
    if (!tex) return;
    const t = performance.now() / 1e3;
    const suc = sim2.engaged && sim2.tool === T.suction ? 0.05 + 0.04 * (sim2.cmd.level / 200) : 0;
    const siz = sim2.engaged && sim2.tool === T.cautery && sim2.temp > 58 ? 0.028 : 0;
    tex.suction.gain.setTargetAtTime(suc, t, 0.06);
    tex.sizzle.gain.setTargetAtTime(siz, t, 0.05);
  }
  function detachAudio() {
    tex = null;
  }
  function attending(sim2) {
    const m = sim2.m, P = sim2.patient, out = [];
    const mins = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    out.push(`Case: ${sim2.caseDef.label}. Seed ${sim2.seedNote || ""}\u2014 the room ran ${mins(sim2.time)}. Blood loss ${P.loss.toFixed(0)} mL against a ${(sim2.caseDef.volume / 1e3).toFixed(1)} L volume; lowest MAP ${P.minMAP.toFixed(0)} mmHg, ${P.hypoTime.toFixed(0)} seconds of it under 65.`);
    const phases = ["Landmarks", "Incision", "Scalp bleeders", "Flap", "Burr holes", "Bone flap", "Dura"];
    const slow2 = sim2.phaseTimes.map((s, i) => [s || 0, phases[i]]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0])[0];
    if (slow2) out.push(`Your slowest room was ${slow2[1]} at ${mins(slow2[0])}. ${slow2[1] === "Burr holes" ? "Holes reward patience; the inner table announces itself if you listen with the bit." : slow2[1] === "Scalp bleeders" ? "Hemostasis is the operation before the operation. Everything after it is easier dry." : "Name the step you were avoiding, and drill it alone next session."}`);
    if (m.dura > 0) out.push(`You plunged into the dura ${m.dura} time${m.dura > 1 ? "s" : ""}. That is the mistake this simulator exists to make cheap. Ease off at breakthrough \u2014 or leave the clutch on and say why you didn't.`);
    if (sim2.mmaHit) out.push("You struck the middle meningeal artery. In a real room that sentence ends careers; here it costs points and a bleeder. The radar drew the corridor \u2014 use it.");
    if (m.nofly > 2) out.push(`${m.nofly.toFixed(0)} seconds inside a no-fly margin. Proximity is a decision, not an accident.`);
    if (P.fluidsGiven > 0 || P.pressorDoses > 0) out.push(`Anesthesia worked with you: ${P.fluidsGiven} mL of crystalloid, ${P.pressorDoses} pressor dose${P.pressorDoses === 1 ? "" : "s"}. Remember only about a third of that fluid stays in the vessels \u2014 call early, not late.`);
    else if (P.hypoTime > 25) out.push("The pressure sagged and nobody treated it. Fluids and pressors are in the vitals panel \u2014 a surgeon who watches the MAP is an anesthetist's favorite surgeon.");
    if (m.crisisHit + m.crisisMiss > 0) out.push(`Crises: ${m.crisisHit} managed inside the window, ${m.crisisMiss} missed. ${m.crisisMiss ? "A missed window is a complication the patient pays for." : "That is what the windows are for. Well held."}`);
    out.push(m.tear > 40 ? `Tear risk peaked at ${m.tear.toFixed(0)}%. Force is a budget; you spent it. Next run, brace the hand (Shift) and let travel do the cutting.` : `Hands were honest: tear risk ${m.tear.toFixed(0)}%, path economy ${(m.econ * 100).toFixed(0)}%. ${m.econ > 0.8 ? "Economical motion is attending motion." : "Shorten the path \u2014 the field is small, the wandering is not."}`);
    return out;
  }
  function radarSVG(rows) {
    const axes = rows.slice(0, 5), cx = 110, cy = 104, R = 78;
    const pt2 = (i, v) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / 5, r = R * v / 5;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    let s = `<svg viewBox="0 0 220 208" data-skin="12" role="img" aria-label="OSATS domain radar">`;
    for (let ring = 1; ring <= 5; ring++) s += `<polygon points="${axes.map((_, i) => pt2(i, ring).join(",")).join(" ")}" fill="none" stroke="#2b4759" stroke-width=".7"/>`;
    axes.forEach((r, i) => {
      const [x, y] = pt2(i, 5.6);
      s += `<line x1="${cx}" y1="${cy}" x2="${pt2(i, 5)[0]}" y2="${pt2(i, 5)[1]}" stroke="#2b4759" stroke-width=".7"/><text x="${x}" y="${y}" fill="#9db4c1" font-size="8.5" text-anchor="middle">${r[0].replace(" (house scale)", "")}</text>`;
    });
    s += `<polygon points="${axes.map((r, i) => pt2(i, Math.max(0.2, r[1])).join(",")).join(" ")}" fill="#7fd4ff33" stroke="#7fd4ff" stroke-width="1.6"/>`;
    axes.forEach((r, i) => {
      const [x, y] = pt2(i, Math.max(0.2, r[1]));
      s += `<circle cx="${x}" cy="${y}" r="2.4" fill="#7fd4ff"/>`;
    });
    return s + "</svg>";
  }
  const FIELDS = FSW.FIELDS;
  function frameAt(sim2, frac) {
    const rec = sim2.rec, total = Math.min(rec.n, rec.cap), first = rec.n - total;
    const i = clamp(Math.floor(frac * (total - 1)), 0, total - 1), o = (first + i) % rec.cap * rec.w, b = rec.b;
    const row = {};
    FIELDS.forEach((f, k) => row[f] = b[o + k]);
    return row;
  }
  function timelineHTML(sim2) {
    const marks = [];
    for (const e of sim2.events) marks.push({ t: e.t, kind: e.kind, text: e.text });
    for (const e of sim2.log) if (e.kind === "warn") marks.push({ t: e.t, kind: "warn", text: e.text });
    marks.sort((a, b) => a.t - b.t);
    const dur = Math.max(sim2.time, 1);
    const dots = marks.slice(0, 60).map((e) => `<button class="tlmark" data-t="${e.t}" title="${e.text.replace(/"/g, "'")}" data-left="${Math.round((e.t / dur * 100).toFixed(1))}" aria-label="Event at ${e.t.toFixed(0)} seconds"></button>`).join("");
    return `<div data-skin="13"><b>Replay \u2014 scrub the case</b> <span class="dim">240 Hz recording. Markers are force spikes, warnings, no-fly and crisis events; tap one to inspect that moment.</span>
    <div class="tlwrap"><div class="tlmarks">${dots}</div><input type="range" id="tlRange" min="0" max="1000" value="0" data-skin="14"></div>
    <div id="tlRead" class="dim" data-skin="15">Scrub to inspect a moment.</div></div>`;
  }
  function wireTimeline(sim2) {
    const range = document.getElementById("tlRange"), read = document.getElementById("tlRead");
    if (!range || !read) return;
    const show = (frac) => {
      const r = frameAt(sim2, frac);
      const tool = TOOLS[r.tool] ? TOOLS[r.tool].name : "?";
      read.innerHTML = `t = ${r.t.toFixed(1)} s \xB7 <b>${tool}</b> at (${r.u_mm.toFixed(0)}, ${r.v_mm.toFixed(0)}) mm \xB7 depth ${r.depth_mm.toFixed(1)} mm \xB7 force ${r.fn_N.toFixed(2)} N normal / ${r.fs_N.toFixed(2)} N shear \xB7 HR ${r.hr.toFixed(0)} \xB7 MAP ${r.map.toFixed(0)} \xB7 loss ${r.loss_mL.toFixed(0)} mL`;
    };
    range.addEventListener("input", () => show(range.value / 1e3));
    document.querySelectorAll(".tlmark").forEach((b) => b.addEventListener("click", () => {
      const f = +b.dataset.t / Math.max(sim2.time, 1);
      range.value = Math.round(f * 1e3);
      show(f);
    }));
  }
  const DBN = "blueback-university", STORE = "surgical-runs";
  function idb() {
    return new Promise((res, rej) => {
      if (!("indexedDB" in window)) return rej(new Error("no IndexedDB"));
      const rq = indexedDB.open(DBN, 1);
      rq.onupgradeneeded = () => {
        rq.result.createObjectStore(STORE, { autoIncrement: true }).createIndex("ts", "ts");
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
  }
  async function saveRun(summary) {
    try {
      const db = await idb();
      if (saveRun._seen === summary.hash) return false;
      saveRun._seen = summary.hash;
      await new Promise((res, rej) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).add({ ts: Date.now(), ...summary });
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
      });
      return true;
    } catch (e) {
      return false;
    }
  }
  async function history(limit = 12) {
    try {
      const db = await idb();
      return await new Promise((res, rej) => {
        const out = [], rq = db.transaction(STORE).objectStore(STORE).index("ts").openCursor(null, "prev");
        rq.onsuccess = () => {
          const c = rq.result;
          if (c && out.length < limit) {
            out.push(c.value);
            c.continue();
          } else res(out);
        };
        rq.onerror = () => rej(rq.error);
      });
    } catch (e) {
      return [];
    }
  }
  function trendText(rows, currentPct) {
    if (!rows.length) return "First recorded run in this browser \u2014 your cohort baseline starts here.";
    const prev = rows.find((r) => r.hash !== void 0 && r.pct !== currentPct) || rows[0];
    const best = Math.max(...rows.map((r) => r.pct));
    const sorted = [...rows.map((r) => r.pct)].sort((a, b) => a - b);
    const band = currentPct >= sorted[Math.floor(sorted.length * 0.75)] ? "top quartile of your cohort history" : currentPct >= sorted[Math.floor(sorted.length * 0.5)] ? "above your cohort median" : "below your cohort median \u2014 the trend, not the day, is the grade";
    return `Cohort (your ${rows.length} recorded runs): best ${best.toFixed(0)}%, previous ${prev.pct.toFixed(0)}%. This run sits in the ${band}.`;
  }
  function parseLog(text) {
    const lines = text.split("\n").filter(Boolean);
    let head = null;
    const rows = [];
    for (const ln of lines) {
      try {
        const j = JSON.parse(ln);
        if (j.schema) head = j;
        else if (Array.isArray(j.d)) rows.push(j.d);
      } catch (e) {
      }
    }
    if (!rows.length && head && head.rows) return { head, rows: head.rows };
    return { head, rows };
  }
  function logMetrics(text) {
    const { head, rows } = parseLog(text);
    if (!rows.length) return null;
    let maxFn = 0, engaged = 0, sumFn = 0, minMap = 1e9, maxLoss = 0, dur = 0;
    for (const r of rows) {
      dur = Math.max(dur, r[0]);
      if (r[9] > 0) {
        engaged++;
        sumFn += r[4];
      }
      maxFn = Math.max(maxFn, r[4]);
      minMap = Math.min(minMap, r[11]);
      maxLoss = Math.max(maxLoss, r[12]);
    }
    return { seed: head && head.session ? head.session.seed : "\u2014", frames: rows.length, durationS: dur, peakForceN: maxFn, meanEngagedForceN: engaged ? sumFn / engaged : 0, minMAP: minMap, bloodLossML: maxLoss, scorePct: head && head.metrics ? head.metrics.score_pct : null };
  }
  function compareHTML(a, b) {
    const rows = [["Seed", "seed"], ["Duration (s)", "durationS", 0], ["Peak force (N)", "peakForceN", 2], ["Mean engaged force (N)", "meanEngagedForceN", 2], ["Lowest MAP", "minMAP", 0], ["Blood loss (mL)", "bloodLossML", 0], ["Score % (if JSON export)", "scorePct", 1]];
    const cell = (m, k, d) => m == null || m[k] == null ? "\u2014" : (+m[k]).toFixed(d || 0);
    return `<div class="lanes" data-skin="8">${rows.map(([label, k, d]) => `<div><span class="dim">${label}</span><span>A: <b>${a ? cell(a, k, d) : "\u2014"}</b> \xB7 B: <b>${b ? cell(b, k, d) : "\u2014"}</b></span></div>`).join("")}</div>`;
  }
  let worker = null;
  function exportTelemetry(sim2, kind, meta2, metrics2) {
    return new Promise((resolve) => {
      try {
        if (!worker) worker = new Worker(URL.createObjectURL(new Blob(['(()=>{var T=(()=>{let u=.004166666666666667,S=4,p=(s,t,i)=>s<t?t:s>i?i:s,M=(s,t,i)=>s+(t-s)*i,g=(s,t)=>Number.isFinite(s)?s:t;class b{constructor(t){this.s=t|0||1}next(){let t=this.s;return t^=t<<13,t^=t>>>17,t^=t<<5,this.s=t|0,(t>>>0)/4294967296}gauss(){return(this.next()+this.next()+this.next()+this.next()-2)*1.7320508}}let F=new Uint32Array(256);for(let s=0;s<256;s++){let t=s;for(let i=0;i<8;i++)t=t&1?3988292384^t>>>1:t>>>1;F[s]=t>>>0}function l(s,t=0){let i=~t>>>0;for(let r=0;r<s.length;r++)i=F[(i^s[r])&255]^i>>>8;return~i>>>0}function x(s){let t=1/(Math.hypot(s[0],s[1],s[2],s[3])||1);return s[0]*=t,s[1]*=t,s[2]*=t,s[3]*=t,s}function k(s,t,i,r){let h=t[0],n=t[1],e=t[2],o=i[0],c=i[1],f=i[2],d=r[0],y=r[1],m=r[2],w=h+c+m,a;return w>0?(a=.5/Math.sqrt(w+1),s[3]=.25/a,s[0]=(f-y)*a,s[1]=(d-e)*a,s[2]=(n-o)*a):h>c&&h>m?(a=2*Math.sqrt(1+h-c-m),s[3]=(f-y)/a,s[0]=.25*a,s[1]=(o+n)/a,s[2]=(d+e)/a):c>m?(a=2*Math.sqrt(1+c-h-m),s[3]=(d-e)/a,s[0]=(o+n)/a,s[1]=.25*a,s[2]=(y+f)/a):(a=2*Math.sqrt(1+m-h-c),s[3]=(n-o)/a,s[0]=(d+e)/a,s[1]=(y+f)/a,s[2]=.25*a),x(s)}class z{constructor(){this.q=new Float64Array([0,0,0,1]),this.w=new Float64Array(3),this.err=0}step(t,i,r=260,h=32){let n=this.q,e=this.w,o=-n[0],c=-n[1],f=-n[2],d=n[3],y=t[3]*o+t[0]*d+t[1]*f-t[2]*c,m=t[3]*c-t[0]*f+t[1]*d+t[2]*o,w=t[3]*f+t[0]*c-t[1]*o+t[2]*d,a=t[3]*d-t[0]*o-t[1]*c-t[2]*f;a<0&&(y=-y,m=-m,w=-w,a=-a),this.err=2*Math.acos(p(a,-1,1)),e[0]+=(r*2*y-h*e[0])*i,e[1]+=(r*2*m-h*e[1])*i,e[2]+=(r*2*w-h*e[2])*i;let v=.5*i,_=n[0],j=n[1],N=n[2],H=n[3];n[0]+=v*(e[0]*H+e[1]*N-e[2]*j),n[1]+=v*(e[1]*H+e[2]*_-e[0]*N),n[2]+=v*(e[2]*H+e[0]*j-e[1]*_),n[3]+=v*(-e[0]*_-e[1]*j-e[2]*N),x(n)}}class E{constructor(t){let i=Math.tan(Math.PI*t/240),r=1/(1+Math.SQRT2*i+i*i);this.b=i*i*r,this.a1=2*(i*i-1)*r,this.a2=(1-Math.SQRT2*i+i*i)*r,this.x1=this.x2=this.y1=this.y2=0}reset(t){this.x1=this.x2=this.y1=this.y2=t}step(t){let i=this.b*(t+2*this.x1+this.x2)-this.a1*this.y1-this.a2*this.y2;return this.x2=this.x1,this.x1=t,this.y2=this.y1,this.y1=i,i}}class L{constructor(t){this.rng=t,this.v=new Float64Array(6),this.bad=new Int32Array(3),this.ok=[!0,!0,!0],this.fault=[0,0,0],this.out=new Float64Array(2),this.isolated=0}inject(t){this.fault[t]=1e-6}clear(){this.fault.fill(0),this.ok.fill(!0),this.bad.fill(0)}step(t,i){let r=this.v;for(let h=0;h<3;h++)this.fault[h]>0&&(this.fault[h]+=.8*u),r[h*2]=t+this.rng.gauss()*.0015+this.fault[h],r[h*2+1]=i+this.rng.gauss()*.0015-this.fault[h]*.6;this.out[0]=this.vote(0),this.out[1]=this.vote(1);for(let h=0;h<3;h++){if(!this.ok[h])continue;let n=Math.abs(r[h*2]-this.out[0])+Math.abs(r[h*2+1]-this.out[1])>.06;this.bad[h]=n?this.bad[h]+1:Math.max(0,this.bad[h]-1),this.bad[h]>12&&(this.ok[h]=!1,this.isolated++)}return this.out}vote(t){let i=this.v[t],r=this.v[2+t],h=this.v[4+t],n=this.ok,e=n[0]+n[1]+n[2];return e===3?Math.max(Math.min(i,r),Math.min(Math.max(i,r),h)):e===0?r:((n[0]?i:0)+(n[1]?r:0)+(n[2]?h:0))/e}}class Z{constructor(t){this.stepFn=t,this.acc=0,this.frame=0,this.overruns=0,this.load=0}advance(t,i=24){this.acc+=p(g(t,0),0,1);let r=0,h=performance.now();for(;this.acc>=u&&r<i;)this.stepFn(),this.acc-=u,this.frame++,r++;return this.acc>=u&&(this.overruns++,this.acc=0),r&&(this.load=M(this.load,(performance.now()-h)/(r*u*1e3),.05)),r}}let A=["t","u_mm","v_mm","depth_mm","fn_N","fs_N","speed_mm_s","tool","phase","engaged","hr","map","loss_mL","mode"];class B{constructor(t=172800){this.cap=t,this.w=A.length,this.b=new Float32Array(t*this.w),this.n=0}row(){return this.n++%this.cap*this.w}head(t){let i=Math.min(this.n,this.cap);return{schema:"blueback.or.kinematics.v2",hz:240,fields:A,frames:i,first_frame:this.n-i,...t}}json(t,i){let r=this.head(t),h=[];for(let n=0;n<r.frames;n++){let e=(r.first_frame+n)%this.cap*this.w;h.push(Array.from(this.b.subarray(e,e+this.w),o=>+o.toFixed(4)))}return JSON.stringify({...r,metrics:i,rows:h})}ndjson(t){let i=new TextEncoder,r=[],h=Math.min(this.n,this.cap),n=this.n-h;r.push(JSON.stringify({...this.head(t),crc:\'crc32 of the "d" array text\'}));for(let e=0;e<h;e++){let o=(n+e)%this.cap*this.w,c=JSON.stringify(Array.from(this.b.subarray(o,o+this.w),f=>+f.toFixed(4)));r.push(`{"f":${n+e},"d":${c},"crc":"${l(i.encode(c)).toString(16).padStart(8,"0")}"}`)}return r.join(`\n`)+`\n`}}return{HZ:240,clamp:p,lerp:M,finite:g,Rng:b,crc32:l,quatNorm:x,quatFromBasis:k,Attitude:z,LowPass2:E,Triplex:L,Executive:Z,FIELDS:A,Recorder:B,DT:u,SUB:S}})();self.onmessage=R=>{let{id:u,kind:S,buffer:p,n:M,cap:g,meta:b,metrics:F}=R.data;try{let l=new T.Recorder(g);l.b.set(new Float32Array(p)),l.n=M;let x=S==="ndjson"?l.ndjson(b):l.json(b,F);self.postMessage({id:u,text:x})}catch(l){self.postMessage({id:u,text:null,error:String(l&&l.message||l)})}};})();\n'], { type: "text/javascript" })));
        const id = Math.random().toString(36).slice(2);
        const onMsg = (e) => {
          if (e.data && e.data.id === id) {
            worker.removeEventListener("message", onMsg);
            resolve(e.data.text || null);
          }
        };
        worker.addEventListener("message", onMsg);
        const copy = sim2.rec.b.buffer.slice(0);
        worker.postMessage({ id, kind, buffer: copy, n: sim2.rec.n, cap: sim2.rec.cap, meta: meta2, metrics: metrics2 }, [copy]);
        setTimeout(() => resolve(null), 2e4);
      } catch (e) {
        resolve(null);
      }
    });
  }
  return {
    narrate,
    setNarration: (on) => {
      narrOn = !!on;
      if (!on) narrAudio?.pause();
    },
    haptic,
    pollInputs,
    connectHID,
    attachAudio,
    audioTextures,
    detachAudio,
    attending,
    radarSVG,
    timelineHTML,
    wireTimeline,
    saveRun,
    history,
    trendText,
    logMetrics,
    compareHTML,
    exportTelemetry,
    frameAt
  };
})();

// build/surgery-focus/teaching-points.js
var TP_DOMAINS = ["Respect for Tissue", "Time and Motion", "Instrument Handling", "Flow of Operation", "Knowledge of Procedure", "Bleeding Control (house scale)"];
var TP_MISTAKES = ["over-force", "shear", "wrong-tool", "hazard-entry", "field-flooded"];
var PHYSIO = [
  ["Bleeding is a flow, not a number", "loss leaves the patient at the field rate; MAP answers after a lag of roughly half a minute, so the monitor always tells you yesterday\u2019s news"],
  ["ETCO2 moves first", "end-tidal CO2 sags with cardiac output before SpO2 ever moves \u2014 when the capnograph drifts down, believe it early"],
  ["Crystalloid leaks", "only about a third of a crystalloid bolus stays in the vessels; the rest buys interstitial edema, so fluids are a bridge, not a repair"],
  ["Pressors buy minutes", "a pressor bolus raises the pressure set-point and decays over about a minute; it buys time to fix the cause, it is not the fix"],
  ["Depth blunts defense", "deep anesthesia lowers the pressure set-points and dulls the baroreflex \u2014 a deep patient defends a falling pressure poorly"],
  ["SpO2 lags behind flow", "saturation falls late, when flow is already poor; a falling SpO2 is a late confession, not an early warning"],
  ["Hypotension is timed", "every second under a MAP of 65 is recorded against the run; short dips are weather, long ones are climate"],
  ["Swelling raises the stakes", "a swelling field raises the ICP reflex term and stiffens everything downstream; pressure problems compound"]
];
var PRINCIPLES = [
  "Slicing makes depth; pressing makes damage",
  "The band exists because tissue has a memory for force",
  "A dry field is a safe field",
  "Name the structure before you divide it",
  "Control before opening, always",
  "The second look finds what the first one missed",
  "Slow is smooth, and smooth is fast",
  "Suction is how you see; seeing is how you decide",
  "Tension tears; patience never has",
  "Every pedicle is a promise",
  "The endpoint decides the operation",
  "Economy of motion is respect for the clock",
  "Force you cannot feel is force you cannot defend",
  "Leave it cleaner than you found it",
  "A crisis is a situation to manage, not a screen to fail",
  "The monitor reports the past; your hands write the future"
];
function frame(framing, text) {
  return framing === "pre-brief" ? "Before you begin: " + text : framing === "instructor-note" ? "Instructor note \u2014 " + text : framing === "remediation" ? "Review this before the next run: " + text : text;
}
function stateClause(state, step) {
  return state === "bleeding" ? ` With the field bleeding at this step (${step.name}), that matters now, not later.` : state === "hypotensive" ? " With the pressure already soft, the margin for more loss is thin." : state === "swelling" ? " With swelling in the field, every system is stiffer and less forgiving." : "";
}
function spoken(text) {
  return text.replace(/ — /g, ". ").replace(/\(/g, ", ").replace(/\)/g, "").replace(/\s+/g, " ").trim();
}
function composePoint(caseFile, step, axes) {
  const [lo, hi] = step.forceBand, unit = step.tool === "suction" ? "mmHg" : step.tool === "cautery" ? "W" : "N";
  const hz = caseFile.hazards[axes.variant % Math.max(1, caseFile.hazards.length)];
  const crisis = caseFile.crises[axes.variant % Math.max(1, caseFile.crises.length)];
  const v = axes.variant;
  let domain, trigger, text;
  switch (axes.type) {
    case "force":
      domain = "Respect for Tissue";
      trigger = "step-start";
      text = [
        `At ${step.name}, work inside ${lo}\u2013${hi} ${unit}. Below the band nothing happens; above it, damage accrues silently and is graded.`,
        `${step.name}: the band is ${lo}\u2013${hi} ${unit}. Force is a dosage \u2014 prescribe it, do not improvise it.`,
        `Feel for the band at ${step.name}: ${lo}\u2013${hi} ${unit}. The goal \u2014 ${step.goal.toLowerCase()} \u2014 is reached by travel in the band, not pressure past it.`
      ][v % 3];
      break;
    case "hazard":
      domain = "Knowledge of Procedure";
      trigger = "step-start";
      text = hz ? [
        `${hz.label} is in this field. During ${step.name}, proximity to it is tracked continuously and scored \u2014 know where it is before the tool moves.`,
        `The named danger at ${step.name} is ${hz.label.toLowerCase()}. Work the step with its map in your head, not just its goal.`
      ][v % 2] : `No named hazard structures in this field at ${step.name} \u2014 the discipline is the same: name what you see before you act on it.`;
      break;
    case "physiology": {
      domain = "Flow of Operation";
      trigger = "step-start";
      const [head, body] = PHYSIO[v % PHYSIO.length];
      text = `${head}: ${body}. At ${step.name}, the step bleeds at a relative rate of ${step.bleed ?? 0.5} while it is open \u2014 finish it, dry it, or manage the patient while you work.`;
      break;
    }
    case "crisis":
      domain = "Flow of Operation";
      trigger = crisis ? "crisis:" + crisis.kind : "instructor";
      text = crisis ? [
        `If ${crisis.label.toLowerCase()} declares itself during ${step.name}, you have ${crisis.windowS} seconds. The response: ${crisis.resolve.toLowerCase()}. A crisis managed inside its window raises the run; a missed window is the debrief's first paragraph.`,
        `${crisis.label} \u2014 rehearsed response, ${crisis.windowS}-second window: ${crisis.resolve}. Drill it before you need it.`
      ][v % 2] : `No crisis is catalogued for ${caseFile.name}; the instructor can still schedule the anesthesia and bleeding drills from the physiology model.`;
      break;
    case "osats":
      domain = TP_DOMAINS[v % TP_DOMAINS.length];
      trigger = "debrief";
      text = `${domain}, at ${step.name}: ${{ "Respect for Tissue": "graded on over-band time, damage accrual and hazard proximity during this step", "Time and Motion": "graded on path economy and time against this step\u2019s budget", "Instrument Handling": "graded on wrong-instrument contact and tear risk during this step", "Flow of Operation": "graded on sequence discipline, crisis response and hypotension time around this step", "Knowledge of Procedure": caseFile.osats.knowledgeFocus, "Bleeding Control (house scale)": "graded on total loss against this case\u2019s blood volume" }[domain]}.`;
      break;
    case "principle":
      domain = "Instrument Handling";
      trigger = "step-start";
      text = `${PRINCIPLES[v % PRINCIPLES.length]}. ${step.name} is where that principle is either kept or broken in this operation.`;
      break;
    case "sequence":
      domain = "Knowledge of Procedure";
      trigger = "step-start";
      text = `${step.name}: ${step.goal}. It comes at this point in ${caseFile.name} because everything after it depends on it being done \u2014 and done in order.`;
      break;
    default: {
      domain = "Respect for Tissue";
      trigger = "mistake:" + axes.mistake;
      const M = {
        "over-force": `Over-force at ${step.name}: the band tops out at ${hi} ${unit}. Damage from force is quiet while it happens and loud in the debrief. Ease back into the band and let travel do the work.`,
        "shear": `Shear at ${step.name}: fast lateral travel under load tears what the edge was meant to divide. Slow the hand; the tissue keeps the score.`,
        "wrong-tool": `Wrong instrument at ${step.name}: this step calls for the ${step.tool}. The sim logs wrong-instrument contact against Instrument Handling \u2014 switch, don't improvise.`,
        "hazard-entry": `You are inside a hazard margin at ${step.name}${hz ? " \u2014 " + hz.label : ""}. Proximity time is scored every second. Back out along the path you came in.`,
        "field-flooded": `The field is flooded at ${step.name}. Suction is not housekeeping; it is how you see. Dry the field before the next decision.`
      };
      text = M[axes.mistake] || M["over-force"];
    }
  }
  text = frame(axes.framing, text) + stateClause(axes.state, step);
  return {
    procedure: caseFile.id,
    specialty: caseFile.specialty,
    step: step.id,
    domain,
    trigger,
    point: text,
    narration: spoken(text)
  };
}
function createTeaching(caseFile) {
  let n = 0;
  const mk = (step, axes) => ({ id: `${caseFile.id.toUpperCase()}-TP-${String(++n).padStart(4, "0")}`, ...composePoint(caseFile, step, axes) });
  const byStep = /* @__PURE__ */ new Map(), byMistake = /* @__PURE__ */ new Map(), byCrisis = /* @__PURE__ */ new Map();
  const debriefPool = [];
  for (const step of caseFile.steps) {
    byStep.set(step.id, [
      mk(step, { type: "force", framing: "teach", state: "stable", variant: 0 }),
      mk(step, { type: "hazard", framing: "pre-brief", state: "stable", variant: 1 }),
      mk(step, { type: "sequence", framing: "teach", state: "stable", variant: 2 })
    ]);
    for (const mkd of TP_MISTAKES) byMistake.set(mkd, mk(step, { type: "mistake", framing: "remediation", state: "bleeding", mistake: mkd, variant: 1 }));
    debriefPool.push(
      mk(step, { type: "osats", framing: "instructor-note", state: "stable", variant: 3 }),
      mk(step, { type: "physiology", framing: "teach", state: "stable", variant: 2 })
    );
  }
  for (const c of caseFile.crises) byCrisis.set(c.kind, mk(caseFile.steps[0], { type: "crisis", framing: "pre-brief", state: "stable", variant: 0 }));
  return {
    onStep: (id) => byStep.get(id) || [],
    onMistake: (kind) => byMistake.get(kind),
    onCrisis: (kind) => byCrisis.get(kind),
    forDebrief: (events) => {
      const out = [];
      for (const e of events || []) {
        if (e.kind === "crisis") {
          const p = [...byCrisis.values()][0];
          if (p) out.push(p);
        }
      }
      return [...out, ...debriefPool.slice(0, 4)];
    },
    instructorSet: (seed2, count = 10) => {
      let x = seed2 * 2654435761 >>> 0 || 1;
      const pool = [...byStep.values()].flat().concat(debriefPool);
      const out = [];
      for (let i = 0; i < Math.min(count, pool.length); i++) {
        x ^= x << 13;
        x >>>= 0;
        x ^= x >> 17;
        x ^= x << 5;
        x >>>= 0;
        out.push(pool[x % pool.length]);
      }
      return out;
    }
  };
}

// build/surgery-focus/craniotomy-case.js
var CASE = {
  "approach": "open",
  "crises": [
    {
      "kind": "sinus",
      "label": "Venous sinus tear",
      "resolve": "Suction, then seal the torn bleeder with cautery",
      "windowS": 45
    },
    {
      "kind": "icp",
      "label": "Brain swelling / ICP spike",
      "resolve": "Anesthesia: fluids or pressor, MAP back above 62",
      "windowS": 30
    },
    {
      "kind": "dura",
      "label": "Dura nick",
      "resolve": "Seal with low-power (<=22 W) bipolar at the nick point",
      "windowS": 60
    }
  ],
  "field": {
    "h": 14,
    "label": "Parietotemporal operative site (cm chart)",
    "w": 14
  },
  "hazards": [
    {
      "id": "mma",
      "label": "Middle meningeal artery",
      "penalty": 1.8
    },
    {
      "id": "sinus",
      "label": "Sigmoid sinus",
      "penalty": 2.5
    },
    {
      "id": "eloquent",
      "label": "Eloquent cortex margin",
      "penalty": 1.5
    }
  ],
  "id": "craniotomy",
  "instruments": [
    "probe",
    "scalpel",
    "suction",
    "cautery",
    "clip",
    "retractor",
    "drill",
    "saw"
  ],
  "name": "Parietotemporal craniotomy",
  "narration": {
    "complete": "rendered: narration/complete.mp3",
    "intro": "rendered: narration/intro.mp3"
  },
  "osats": {
    "knowledgeFocus": "pterion and temporal-line anatomy, flap vascularity, burr-hole breakthrough feel"
  },
  "parameters": "Flagship build values, tuned for teaching (the build's own tissue header says so). Not validated clinical values.",
  "patient": {
    "baseline": {
      "hr": 74,
      "map": 92
    },
    "bleedScale": 1,
    "bloodVolumeML": 5e3
  },
  "specialty": "neurosurgery",
  "steps": [
    {
      "bleed": 0,
      "forceBand": [
        0.1,
        1
      ],
      "goal": "Touch the pterion, then the superior temporal line",
      "id": "landmarks",
      "name": "Landmarks",
      "timeBudgetS": 60,
      "tool": "probe",
      "work": 2
    },
    {
      "bleed": 0.8,
      "forceBand": [
        0.5,
        2
      ],
      "goal": "Incise along the planned line to 4.0 mm",
      "id": "incise",
      "name": "Skin and galea",
      "timeBudgetS": 180,
      "tool": "scalpel",
      "work": 160
    },
    {
      "bleed": 0.5,
      "forceBand": [
        15,
        30
      ],
      "goal": "Seal every bleeding point on the scalp edge",
      "id": "scalp-bleeders",
      "name": "Scalp bleeders",
      "timeBudgetS": 150,
      "tool": "cautery",
      "work": 8
    },
    {
      "bleed": 0.2,
      "forceBand": [
        0.1,
        2.5
      ],
      "goal": "Drag the flap down toward the ear",
      "id": "flap",
      "name": "Scalp flap",
      "timeBudgetS": 120,
      "tool": "retractor",
      "work": 100
    },
    {
      "bleed": 0.3,
      "forceBand": [
        5,
        13
      ],
      "goal": "Drill four holes and stop at breakthrough",
      "id": "burr-holes",
      "name": "Burr holes",
      "timeBudgetS": 240,
      "tool": "drill",
      "work": 4
    },
    {
      "bleed": 0.3,
      "forceBand": [
        1,
        5
      ],
      "goal": "Cut from hole to hole, then lift the bone",
      "id": "bone-flap",
      "name": "Bone flap",
      "timeBudgetS": 240,
      "tool": "saw",
      "work": 160
    },
    {
      "bleed": 0.6,
      "forceBand": [
        15,
        30
      ],
      "goal": "Seal the dural bleeders and clear the field",
      "id": "dura",
      "name": "Dura",
      "timeBudgetS": 150,
      "tool": "cautery",
      "work": 3
    }
  ],
  "summary": "The flagship case. Runs on its dedicated 3D build (improved/), not the generic runner; this file is the schema reference implementation \u2014 every other case file is shaped like it.",
  "variants": [
    "standard",
    "sdh",
    "meningioma",
    "pediatric"
  ]
};

// build/surgery-focus/kits/01-radar-hazard-kit.js
function createRadarHazardKit(svgId = "rad") {
  const hazards = [
    { id: "mma", label: "MMA", cx: 0.32, cy: 0.61, r: 0.08, penalty: 1.8 },
    { id: "sinus", label: "Sinus", cx: 0.71, cy: 0.36, r: 0.09, penalty: 2.5 },
    { id: "eloquent", label: "Eloquent", cx: 0.54, cy: 0.72, r: 0.07, penalty: 1.5 }
  ];
  function mount() {
    const svg = document.getElementById(svgId);
    if (!svg || svg.querySelector("[data-bb-hazards]")) return;
    const vb = (svg.getAttribute("viewBox") || "0 0 100 100").split(/\s+/).map(Number);
    const [minX, minY, w, h] = vb.length === 4 ? vb : [0, 0, 100, 100];
    const ns = "http://www.w3.org/2000/svg";
    const g = document.createElementNS(ns, "g");
    g.setAttribute("data-bb-hazards", "1");
    hazards.forEach((hz) => {
      const c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", minX + hz.cx * w);
      c.setAttribute("cy", minY + hz.cy * h);
      c.setAttribute("r", hz.r * Math.min(w, h));
      c.setAttribute("fill", "rgba(239, 68, 68, 0.14)");
      c.setAttribute("stroke", "rgba(248, 113, 113, 0.75)");
      c.setAttribute("stroke-dasharray", "3 2");
      c.setAttribute("stroke-width", "1.2");
      g.appendChild(c);
    });
    svg.appendChild(g);
  }
  function checkProximity(normX, normY) {
    return hazards.filter((hz) => Math.hypot(normX - hz.cx, normY - hz.cy) <= hz.r);
  }
  return { mount, checkProximity, hazards };
}

// build/surgery-focus/kits/02-force-guard-kit.js
function createForceGuardKit({ minN = 1.5, maxN = 4.5, windowSize = 24 } = {}) {
  const history = [];
  function mount() {
    const slider = document.getElementById("fsl");
    if (!slider || slider.parentElement.querySelector("[data-bb-band]")) return;
    const bar = document.createElement("div");
    bar.dataset.bbBand = "1";
    bar.style.cssText = "font-size:11px;opacity:.85;margin-top:4px;display:flex;justify-content:space-between;";
    bar.innerHTML = `<span>Target: ${minN}\u2013${maxN} N</span><span id="bb-band-state">NOMINAL</span>`;
    slider.parentElement.appendChild(bar);
  }
  function evaluate(forceN, shearN = 0, dt = 1 / 60) {
    history.push({ forceN, shearN, dt });
    if (history.length > windowSize) history.shift();
    let dForceSum = 0;
    for (let i = 1; i < history.length; i++) {
      dForceSum += Math.abs(history[i].forceN - history[i - 1].forceN);
    }
    const instability = dForceSum / Math.max(1, history.length - 1);
    const outOfBand = forceN < minN || forceN > maxN;
    const tearRisk = Math.min(1, Math.max(0, (forceN - maxN) * 0.22 + shearN * 0.14 + instability * 0.4));
    const badge = document.getElementById("bb-band-state");
    if (badge) {
      badge.textContent = tearRisk > 0.65 ? "TEAR RISK" : outOfBand ? "OUT OF BAND" : "IN BAND";
      badge.style.color = tearRisk > 0.65 ? "#f87171" : outOfBand ? "#fbbf24" : "#34d399";
    }
    return { outOfBand, instability, tearRisk };
  }
  return { mount, evaluate };
}

// build/surgery-focus/kits/03-hemostasis-kit.js
function createHemostasisKit({ maxSafeBleedMl = 180, autoClutchForceN = 7.5 } = {}) {
  let bleedMl = 0;
  let clutchTripped = false;
  function tick({ dt, forceN, drilling, activeTool = "", bleedRateMlPerSec = 0 }) {
    const isHemostasisTool = /suction|bipolar|cautery|hemostat/i.test(activeTool);
    if (isHemostasisTool && bleedMl > 0) {
      bleedMl = Math.max(0, bleedMl - dt * 18);
    } else if (bleedRateMlPerSec > 0) {
      bleedMl += bleedRateMlPerSec * dt;
    }
    clutchTripped = drilling && forceN >= autoClutchForceN;
    const vb = document.getElementById("vb");
    if (vb) vb.textContent = `${Math.round(bleedMl)} mL`;
    return {
      bleedMl,
      clutchTripped,
      criticalBleed: bleedMl >= maxSafeBleedMl
    };
  }
  function reset() {
    bleedMl = 0;
    clutchTripped = false;
  }
  return { tick, reset };
}

// build/surgery-focus/kits/04-telemetry-kit.js
function createTelemetryKit(capacity = 240 * 120) {
  const ring = [];
  function push(row) {
    ring.push({ ts: performance.now(), ...row });
    if (ring.length > capacity) ring.shift();
  }
  function download(filename = "blueback-session.ndjson") {
    const payload = ring.map((r) => JSON.stringify(r)).join("\n");
    const blob = new Blob([payload], { type: "application/x-ndjson" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  return { push, download, rows: ring };
}

// build/surgery-focus/kits/05-debrief-scrubber-kit.js
function createDebriefScrubberKit(onSeek) {
  function mount(events = [], durationMs = 1e3) {
    const ddeb = document.getElementById("ddeb");
    if (!ddeb) return;
    let host = ddeb.querySelector("[data-bb-scrubber]");
    if (!host) {
      host = document.createElement("div");
      host.dataset.bbScrubber = "1";
      host.style.cssText = "margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.15);";
      ddeb.appendChild(host);
    }
    const buttons = events.slice(0, 12).map((ev, i) => {
      const sec = ((ev.tMs || 0) / 1e3).toFixed(1);
      return `<button type="button" data-seek="${ev.tMs || 0}" data-skin="16">#${i + 1} ${ev.type} (${sec}s)</button>`;
    }).join("");
    host.innerHTML = `
      <div data-skin="17">Timeline Replay</div>
      <input type="range" min="0" max="${Math.max(1, durationMs)}" value="0" data-skin="18" />
      <div data-skin="19">${buttons || '<span data-skin="20">No flagged events.</span>'}</div>
    `;
    const range = host.querySelector('input[type="range"]');
    range.addEventListener("input", () => onSeek?.(Number(range.value)));
    host.querySelectorAll("[data-seek]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ms = Number(btn.dataset.seek);
        range.value = String(ms);
        onSeek?.(ms);
      });
    });
  }
  return { mount };
}

// build/surgery-focus/kits/06-cohort-kit.js
function createCohortKit(telemetryKit) {
  const raw = new URLSearchParams(location.search).get("seed") || location.hash.replace(/^#seed=/, "");
  const seed2 = raw || "KC-DEFAULT";
  function mulberry32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 1831565813;
      let t = Math.imul(h ^ h >>> 15, 1 | h);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function attachExportButton() {
    const ddeb = document.getElementById("ddeb");
    if (!ddeb || ddeb.querySelector("[data-bb-export]")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.bbExport = "1";
    btn.textContent = `Export NDJSON (${seed2})`;
    btn.style.cssText = "margin-top:8px;padding:6px 10px;font-size:12px;cursor:pointer;";
    btn.addEventListener("click", () => telemetryKit.download(`blueback-${seed2}.ndjson`));
    ddeb.appendChild(btn);
  }
  return { seed: seed2, rng: mulberry32(seed2), attachExportButton };
}

// build/surgery-focus/main.js
var tp = createTeaching(CASE);
var TP_STEPS = ["landmarks", "incise", "scalp-bleeders", "flap", "burr-holes", "bone-flap", "dura"];
function showPoint(p) {
  const el = document.querySelector("#teach");
  if (el && p) el.innerHTML = "<b>Teaching point</b> \u2014 " + p.point;
}
var kits = {
  radar: createRadarHazardKit("rad"),
  force: createForceGuardKit({ minN: 1.5, maxN: 4.5 }),
  hemo: createHemostasisKit(),
  teleg: createTelemetryKit(),
  cohort: null,
  scrubber: null
};
kits.cohort = createCohortKit(kits.teleg);
var hemoCritSaid = false;
function kitTick() {
  kits.force.evaluate(sim.fn, sim.fs, 0.1);
  const hk = kits.hemo.tick({ dt: 0.1, forceN: sim.fn, drilling: sim.tool === T2.drill && sim.engaged, activeTool: TOOLS2[sim.tool].name, bleedRateMlPerSec: sim.tissue.flow() * 0.9 });
  txt("vb", `${sim.patient.loss.toFixed(0)} mL`);
  if (hk.criticalBleed && !hemoCritSaid) {
    hemoCritSaid = true;
    sim.say("warn", "Hemostasis kit: field blood estimate past the safe line \u2014 stop and dry the field");
  }
  if (!hk.criticalBleed) hemoCritSaid = false;
  kits.teleg.push({ t: +sim.time.toFixed(2), hr: +sim.patient.hr.toFixed(0), map: +sim.patient.map.toFixed(0), lossML: +sim.patient.loss.toFixed(0), fn: +sim.fn.toFixed(2), tool: TOOLS2[sim.tool].name, phase: sim.phase });
}
function seekReplay(ms) {
  const frac = clamp2(ms / 1e3 / Math.max(sim.time, 1e-3), 0, 1), r = extras.frameAt(sim, frac);
  const nd = $("nd1");
  if (nd) nd.setAttribute("transform", `translate(${(r.u_mm / 10).toFixed(2)} ${(-r.v_mm / 10).toFixed(2)})`);
  stage.view.x = r.u_mm / 10 * 0.3;
  stage.view.y = -r.v_mm / 10 * 0.3;
  const range = $("tlRange"), read = $("tlRead");
  if (range) range.value = Math.round(frac * 1e3);
  if (read) read.innerHTML = `Replay ${r.t.toFixed(1)} s \xB7 ${TOOLS2[r.tool] ? TOOLS2[r.tool].name : "?"} \xB7 force ${r.fn_N.toFixed(2)} N \xB7 HR ${r.hr.toFixed(0)} \xB7 MAP ${r.map.toFixed(0)} \xB7 loss ${r.loss_mL.toFixed(0)} mL \u2014 camera and radar cursor are on it; close the debrief to watch from there.`;
}
var { Executive, clamp: clamp2, HZ } = FSW;
var { Sim, TOOLS: TOOLS2, T: T2, PHASES, MODES, selfTest } = SIM;
var { Stage, TONES } = SCN;
var $ = (i) => document.getElementById(i);
var txt = (i, s) => {
  const e = $(i);
  if (e.textContent !== s) e.textContent = s;
};
var qs = new URLSearchParams(location.search);
var clean = (k) => (qs.get(k) || "").slice(0, 80) || null;
if ([...$("case").options].some((o) => o.value === clean("case"))) $("case").value = clean("case");
var HANDOFF = { track: "cranial", procedure: clean("procedure") || clean("proc") || "craniotomy", structure: clean("structure") || "parietotemporal_field", landmark: clean("landmark"), from: clean("from") };
var sim;
var exec;
var stage;
var seed = 1989;
var source = "pointer_synthetic";
var dragging = null;
var micro = false;
var shown = 0;
var SEED_PARAM = parseInt(qs.get("seed") || (location.hash.match(/seed=(\d+)/) || [])[1]) || null;
if (!SEED_PARAM) {
  const rawSeed = qs.get("seed") || (location.hash.match(/seed=(.+)/) || [])[1];
  if (rawSeed) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < rawSeed.length; i++) {
      h ^= rawSeed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    SEED_PARAM = (h >>> 0) % 1e5;
  }
}
if (SEED_PARAM) seed = SEED_PARAM;
function toast(e) {
  const t = $("toast");
  t.textContent = e.text;
  t.className = e.kind;
  t.style.opacity = 1;
  shown = 3.6;
  if (e.kind === "warn") extras.haptic(60);
}
function start() {
  sim = new Sim(SEED_PARAM ?? seed++, { caseId: $("case") && $("case").value || "standard" });
  sim.seedNote = SEED_PARAM ?? seed - 1;
  exec = new Executive(() => sim.step());
  sim.assist.tremor = $("atr").checked;
  sim.assist.clutch = $("acl").checked;
  if ($("depth")) sim.patient.setDepth(+$("depth").value);
  sim.on = (e) => {
    if (e.kind === "phase") {
      const pts2 = tp.onStep(TP_STEPS[e.phase] || "");
      if (pts2.length) showPoint(pts2[0]);
      paintSteps();
      stage.drawMarks(sim.marks);
      extras.narrate("phase" + e.phase, sim);
      if (e.phase === 7) setTimeout(debrief, 700);
      else if (!sim.auto && e.phase) sound("step");
    } else {
      toast(e);
      if (e.kind !== "info") sound(e.kind);
      if (e.text && e.text.startsWith("CRISIS")) extras.narrate("crisis", sim);
      if (e.text && e.text.includes("plunged into the dura")) {
        extras.narrate("dura", sim);
        extras.haptic(120);
        showPoint(tp.onMistake("over-force"));
      }
      if (e.text && e.text.startsWith("CRISIS")) showPoint(tp.onCrisis(sim.crisis ? sim.crisis.kind : ""));
      if (sim.phase < 1) stage.drawMarks(sim.marks);
    }
  };
  extras.narrate("intro", sim);
  stage.clear();
  $("auto").setAttribute("aria-pressed", false);
  paintSteps();
  syncTool(true);
}
$("tools").innerHTML = TOOLS2.map((t, i) => `<button data-i="${i}" title="Key ${i + 1}">${t.name}<small>${t.note}</small></button>`).join("") + '<button id="fin">Finish and debrief</button>';
$("tools").onclick = (e) => {
  const b = e.target.closest("[data-i]");
  if (b) {
    stopAuto();
    sim.pick(+b.dataset.i);
    syncTool();
  }
};
var NEED = ["Verify pterion and superior temporal line", "Incise skin and galea to 4.0 mm", "Control scalp bleeders", "Raise and hold the scalp flap", "Drill four burr holes", "Cut and lift the bone flap", "Inspect the dura, seal and clear"];
function paintSteps() {
  $("steps").innerHTML = NEED.map((n, i) => `<li class="${sim.phase > i ? "ok" : sim.phase === i ? "now" : ""}"><span>${n}</span>${sim.phase === i ? '<i><u id="pg" data-skin="21"></u></i>' : ""}</li>`).join("");
  $("crumb").innerHTML = PHASES.slice(0, 7).map((p, i) => i === sim.phase ? `<b>${p.name}</b>` : `<span class="${i < sim.phase ? "ok" : ""}">${p.name}</span>`).join("<span>\u2192</span>");
  const want = PHASES[sim.phase].tool;
  document.querySelectorAll("#tools [data-i]").forEach((b) => b.classList.toggle("next", +b.dataset.i === want));
}
var lastTool = -1;
function syncTool(force) {
  if (sim.tool === lastTool && !force) return;
  lastTool = sim.tool;
  const t = TOOLS2[sim.tool];
  document.querySelectorAll("#tools [data-i]").forEach((b) => {
    b.classList.toggle("on", +b.dataset.i === sim.tool);
    b.setAttribute("aria-pressed", +b.dataset.i === sim.tool);
  });
  txt("fl", t.unit === "W" ? "Power" : t.unit === "mmHg" ? "Vacuum" : "Hand force");
  $("band").style.left = t.lo / t.max * 100 + "%";
  $("band").style.width = (t.hi - t.lo) / t.max * 100 + "%";
  level();
}
var fmt = (v, u) => `${v.toFixed(u === "N" ? v < 5 ? 2 : 1 : 0)} ${u}`;
function level() {
  const t = TOOLS2[sim.tool];
  $("fsl").value = sim.cmd.level / t.max * 100;
  txt("fv", fmt(sim.cmd.level, t.unit));
}
$("fsl").oninput = (e) => {
  stopAuto();
  const t = TOOLS2[sim.tool];
  sim.cmd.level = e.target.value / 100 * t.max;
  txt("fv", fmt(sim.cmd.level, t.unit));
};
var nudge = (d) => {
  const t = TOOLS2[sim.tool];
  stopAuto();
  sim.cmd.level = clamp2(sim.cmd.level + d * t.max, 0, t.max);
  level();
};
var cv = $("stage");
var pts = /* @__PURE__ */ new Map();
var uv = [0, 0];
var orbit = null;
function aim(e) {
  const r = cv.getBoundingClientRect();
  if (stage.pickUV((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, sim.base || 0, uv)) {
    sim.cmd.u = uv[0];
    sim.cmd.v = uv[1];
    return true;
  }
  return false;
}
function stopAuto() {
  if (sim.auto) {
    sim.auto = false;
    sim.cmd.engage = false;
    $("auto").setAttribute("aria-pressed", false);
  }
}
cv.addEventListener("contextmenu", (e) => e.preventDefault());
cv.addEventListener("pointerdown", (e) => {
  cv.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size > 1 || e.button) {
    orbit = true;
    sim.cmd.engage = false;
    dragging = null;
    return;
  }
  stopAuto();
  if (!aim(e)) {
    orbit = true;
    return;
  }
  dragging = e.pointerId;
  $("src").textContent = { mouse: "Mouse", touch: "Touch", pen: "Pen, pressure" }[e.pointerType] || "Pointer";
  sim.pos[0] = sim.cmd.u;
  sim.pos[1] = sim.cmd.v;
  sim.lpU.reset(sim.cmd.u);
  sim.lpV.reset(sim.cmd.v);
  sim.vel.fill(0);
  sim.d = Math.max(sim.d, -2.5);
  sim.cmd.engage = true;
  source = e.pointerType === "pen" && e.pressure > 0 && e.pressure !== 0.5 ? "pen_pressure" : "pointer_synthetic";
});
cv.addEventListener("pointermove", (e) => {
  const p = pts.get(e.pointerId);
  if (orbit && p) {
    const dx = e.clientX - p[0], dy = e.clientY - p[1], V = stage.view;
    if (pts.size === 2) {
      const o = [...pts.entries()].find(([k2]) => k2 !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
      if (d0 > 5) V.dist = clamp2(V.dist * d0 / d1, 13, 60);
    }
    const k = pts.size === 2 ? 3e-3 : 6e-3;
    V.yaw = clamp2(V.yaw - dx * k, -1.2, 1.2);
    V.pitch = clamp2(V.pitch + dy * k, -0.7, 1.1);
    p[0] = e.clientX;
    p[1] = e.clientY;
    return;
  }
  if (sim.auto || orbit) return;
  if (dragging === null || dragging === e.pointerId) aim(e);
  if (dragging !== null && e.pressure > 0 && e.pressure !== 0.5) {
    sim.cmd.level = e.pressure * TOOLS2[sim.tool].max;
    level();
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
  if (e.ctrlKey || e.shiftKey) stage.view.dist = clamp2(stage.view.dist * (1 + (e.deltaY || e.deltaX) * 12e-4), 13, 60);
  else nudge(-Math.sign(e.deltaY) * 0.025);
}, { passive: false });
addEventListener("keydown", (e) => {
  if (e.target.matches("input,select") || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey) return;
  const n = +e.key;
  if (n >= 1 && n <= 8) {
    stopAuto();
    sim.pick(n - 1);
    syncTool();
  } else if (e.key === "a") $("auto").click();
  else if (e.key === "m") $("micro").click();
  else if (e.key === "ArrowUp") nudge(0.025);
  else if (e.key === "ArrowDown") nudge(-0.025);
});
var toggle = (id, f) => $(id).onclick = () => {
  const on = $(id).getAttribute("aria-pressed") !== "true";
  $(id).setAttribute("aria-pressed", on);
  f(on);
};
toggle("brace", (on) => {
  sim.brace = on;
});
toggle("narr", (on) => {
  extras.setNarration(on);
  if (on) extras.narrate(sim.phase ? "phase" + sim.phase : "intro", sim);
});
addEventListener("keydown", (e) => {
  if (e.key === "Shift" && !e.repeat) sim.brace = true;
});
addEventListener("keyup", (e) => {
  if (e.key === "Shift") sim.brace = $("brace").getAttribute("aria-pressed") === "true";
});
toggle("auto", (on) => {
  if (sim.mode === 3) {
    $("auto").setAttribute("aria-pressed", false);
    return debrief();
  }
  sim.auto = on;
  sim.ap = {};
  sim.cmd.engage = false;
});
toggle("micro", (on) => {
  micro = on;
  stage.view.dist = on ? 18 : 31;
});
toggle("bones", (on) => stage.setBones(on));
toggle("snd", (on) => audio(on));
$("new").onclick = start;
$("sys").onclick = () => $("dsys").showModal();
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-x]")) e.target.closest("dialog").close();
});
$("atr").onchange = (e) => sim.assist.tremor = e.target.checked;
$("acl").onchange = (e) => sim.assist.clutch = e.target.checked;
$("ahi").onchange = (e) => stage.hints = e.target.checked;
$("tone").onchange = (e) => stage.U.uTone.value.set(TONES[e.target.value]);
$("fenc").onclick = () => sim.fault("enc");
$("flnk").onclick = () => {
  sim.fault("link");
  $("dsys").close();
};
$("fclr").onclick = () => {
  sim.enc.clear();
  sim.linkOut = 0;
  sim.wdt = 0;
};
if ($("fluids")) $("fluids").onclick = () => {
  sim.patient.giveFluids(500, sim.time);
  sim.say("info", "Anesthesia: 500 mL crystalloid in \u2014 about a third stays in the vessels");
};
if ($("pressor")) $("pressor").onclick = () => {
  sim.patient.givePressor(sim.time);
  sim.say("info", "Anesthesia: pressor bolus given");
};
if ($("depth")) $("depth").oninput = (e) => sim.patient.setDepth(+e.target.value);
if ($("fsin")) $("fsin").onclick = () => {
  sim.fault("sinus");
  $("dsys").close();
};
if ($("ficp")) $("ficp").onclick = () => {
  sim.fault("icp");
  $("dsys").close();
};
if ($("fdura")) $("fdura").onclick = () => {
  sim.fault("dura");
  $("dsys").close();
};
if ($("hid")) $("hid").onclick = () => extras.connectHID((s) => toast({ kind: "info", text: s }));
if ($("case")) $("case").onchange = () => start();
if ($("cmpGo")) $("cmpGo").onclick = async () => {
  const fa = $("cmpA").files[0], fb = $("cmpB").files[0];
  if (!fa || !fb) return toast({ kind: "warn", text: "Choose both exported logs first" });
  $("cmpOut").innerHTML = extras.compareHTML(extras.logMetrics(await fa.text()), extras.logMetrics(await fb.text()));
};
var meta = () => ({ session: { ...HANDOFF, seed: sim.seedNote, assist: sim.assist, autopilot_frames: sim.autoFrames }, source, exported: (/* @__PURE__ */ new Date()).toISOString() });
async function save(name, data, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2e3);
}
var metrics = () => {
  const s = sim.score(), m = sim.m;
  return { score_pct: +s.pct.toFixed(1), scales: Object.fromEntries(s.rows.map((r) => [r[0], +r[1].toFixed(2)])), tear_risk_pct: +m.tear.toFixed(1), tremor_mm_s: +m.trem.toFixed(3), jerk_m_s3: +m.jerk.toFixed(3), path_cm: +(m.path / 10).toFixed(1), path_economy_pct: +(m.econ * 100).toFixed(1), blood_loss_ml: +sim.patient.loss.toFixed(1), peak_force_n: +m.peak.toFixed(2) };
};
$("nd").onclick = async () => {
  const text = await extras.exportTelemetry(sim, "ndjson", meta(), metrics());
  save("blueback-craniotomy.ndjson", text ?? sim.rec.ndjson(meta()), "application/x-ndjson");
};
$("js").onclick = async () => {
  const text = await extras.exportTelemetry(sim, "json", meta(), metrics());
  save("blueback-craniotomy.json", text ?? sim.rec.json(meta(), metrics()), "application/json");
};
var ac = null;
var buz = null;
function audio(on) {
  if (!on) {
    ac?.close();
    ac = buz = null;
    extras.detachAudio();
    return;
  }
  ac = new AudioContext();
  extras.attachAudio(ac);
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = "sawtooth";
  f.type = "lowpass";
  f.frequency.value = 900;
  g.gain.value = 0;
  o.connect(f).connect(g).connect(globalThis.BBAxiom?.output(ac) ?? ac.destination);
  o.start();
  buz = { o, g };
}
function beep(f, d, v) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = f;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(1e-4, t + d);
  o.connect(g).connect(globalThis.BBAxiom?.output(ac) ?? ac.destination);
  o.start();
  o.stop(t + d);
}
function sound(k) {
  if (k === "good") beep(880, 0.14, 0.07);
  else if (k === "warn") {
    beep(220, 0.22, 0.12);
  } else if (k === "step") {
    beep(660, 0.12, 0.08);
    setTimeout(() => beep(990, 0.2, 0.08), 110);
  }
}
function fitC(c) {
  const w = c.clientWidth, h = +c.getAttribute("height") > 200 ? 96 : c._h || (c._h = +c.getAttribute("height")), r = Math.min(2, devicePixelRatio || 1);
  if (c._w !== w) {
    c._w = w;
    c.width = w * r;
    c.style.height = h + "px";
    c.height = h * r;
  }
  const x = c.getContext("2d");
  x.setTransform(r, 0, 0, r, 0, 0);
  return [x, w, h];
}
var ECG = new Float32Array(480);
var FN = new Float32Array(360);
var FS = new Float32Array(360);
var ei = 0;
var fi = 0;
var lastPh = 0;
function trace(x, w, h, buf, head, lo, hi, col) {
  const n = buf.length;
  x.strokeStyle = col;
  x.lineWidth = 1.6;
  x.beginPath();
  for (let i = 0; i < n; i++) {
    const v = buf[(head + i) % n], X = i / (n - 1) * w, Y = h - (v - lo) / (hi - lo) * h;
    i ? x.lineTo(X, Y) : x.moveTo(X, Y);
  }
  x.stroke();
}
var grid = (x, w, h) => {
  x.clearRect(0, 0, w, h);
  x.strokeStyle = "#20394a";
  x.lineWidth = 1;
  x.beginPath();
  for (let i = 1; i < 8; i++) {
    x.moveTo(w * i / 8, 0);
    x.lineTo(w * i / 8, h);
  }
  for (let i = 1; i < 4; i++) {
    x.moveTo(0, h * i / 4);
    x.lineTo(w, h * i / 4);
  }
  x.stroke();
};
function plots() {
  let [x, w, h] = fitC($("ecgc"));
  if (w) {
    grid(x, w, h);
    trace(x, w, h, ECG, ei, -0.45, 1.25, "#58dd8c");
  }
  [x, w, h] = fitC($("fosc"));
  if (!w) return;
  const top = Math.max(3, sim.tool === T2.drill ? 20 : 3);
  grid(x, w, h);
  trace(x, w, h, FN, fi, -top * 0.05, top, "#7fd4ff");
  trace(x, w, h, FS, fi, -top * 0.05, top, "#b9c8d0");
  x.font = '13px "Saira Semi Condensed",sans-serif';
  x.fillStyle = "#7fd4ff";
  x.fillText("Normal", 6, 14);
  x.fillStyle = "#b9c8d0";
  x.fillText("Shear", 54, 14);
  x.fillStyle = "#9db4c1";
  x.fillText(top + " N", w - 28, 14);
}
function nav() {
  const out = (d) => {
    let s = "";
    for (let i = 0; i <= 120; i++) {
      const a = i / 120 * 2 * Math.PI, t = A.surfT(Math.cos(a), Math.sin(a), 0, d);
      s += (i ? "L" : "M") + (Math.cos(a) * t).toFixed(2) + " " + (-Math.sin(a) * t).toFixed(2);
    }
    return s;
  }, P = (u, v) => {
    const p = A.uvPoint(u, v, 0, [0, 0, 0]);
    return p[0].toFixed(2) + " " + (-p[1]).toFixed(2);
  }, L = (c) => "M" + c.map((q) => P(...q)).join("L"), pt2 = P(...A.PTERION).split(" ");
  $("rad").innerHTML = `<g fill="none" stroke-linecap="round"><path d="${out(0)}" fill="#13212b" stroke="#48606e" stroke-width=".12"/><path d="${out(0.5)}" fill="#9fb0ba" fill-opacity=".28" stroke="#dfe9ee" stroke-width=".22"/><path d="${out(1.15)}" fill="#22313b" stroke="#7d929e" stroke-width=".1"/>
  <path d="M${pt2[0]} ${pt2[1]}C3.2 -4 2.6 -6.5 1.6 -8.6M${pt2[0]} ${pt2[1]}C1.5 -3.8 -3.5 -3.6 -5.6 .8M-9.3 -3.4C-8 -2 -7 -1 -5.6 .8" stroke="#e7f0f4" stroke-width=".16"/><path d="M3 1.6C2.6 -.6 2 -2.6 .2 -4.4M2.3 -1.6C.6 -1.8 -1.6 -2.4 -3.6 -3.6M1.4 -3.2C2 -4.4 2.2 -5.6 1.8 -6.8M-1 -2.4C-1.6 -4 -2.6 -5.2 -3.8 -5.8" stroke="#e0605a" stroke-width=".16"/>
  <path d="${L(A.MMA)}" stroke="#e0605a" stroke-width=".2"/><path d="${L(A.MMA_BRANCH)}" stroke="#e0605a" stroke-width=".14"/><path d="${L(A.SINUS)}" stroke="#e0605a" stroke-width=".3" stroke-opacity=".75"/><path d="${L(A.ELOQUENT)}" stroke="#ffc861" stroke-width=".14" stroke-dasharray=".3 .2"/>
  <path d="${L(A.TEMPORAL_LINE)}" stroke="#ffc861" stroke-width=".16" stroke-dasharray=".1 .4"/><path d="${L(A.INCISION)}" stroke="#b9a2ff" stroke-width=".22"/><circle cx="${pt2[0]}" cy="${pt2[1]}" r=".42" stroke="#ffc861" stroke-width=".2"/></g><g fill="#e6f0f5" font-size=".95"><text x="${+pt2[0] + 0.7}" y="${+pt2[1] + 0.3}">Pterion</text><text x="-8.6" y="-7.9" fill="#ffc861" transform="rotate(0)"> </text></g><g id="nd1"><circle r=".5" fill="#7fd4ff"/><path d="M-1.3 0H1.3M0-1.3V1.3" stroke="#7fd4ff" stroke-width=".12"/></g>`;
}
function hud() {
  const P = sim.patient, m = sim.m, t = TOOLS2[sim.tool], s = Math.floor(sim.time), L = P.loss;
  txt("hr", `${P.hr.toFixed(0)} bpm`);
  if ($("map")) txt("map", `${P.map.toFixed(0)} mmHg${P.map < 65 ? " \u2014 LOW" : ""}`);
  if ($("anes")) txt("anes", `Fluids ${P.fluidsGiven} mL \xB7 Pressor \xD7${P.pressorDoses} \xB7 Depth ${P.depth.toFixed(2)}${P.swelling > 0.05 ? " \xB7 SWELLING" : ""}`);
  txt("bp", `${P.sys.toFixed(0)}/${P.dia.toFixed(0)}`);
  txt("sp", `${P.spo2.toFixed(0)}%`);
  txt("vb", `${L.toFixed(0)} mL`);
  txt("et", `${P.etco2.toFixed(0)} mmHg`);
  txt("nf", `${sim.fn.toFixed(2)} N`);
  txt("ts", `${sim.fs.toFixed(2)} N`);
  txt("tr", `${m.tear.toFixed(0)}%`);
  txt("ti", `${m.trem.toFixed(2)} mm/s`);
  txt("pe", `${(m.econ * 100).toFixed(1)}%`);
  txt("pl", `${(m.path / 10).toFixed(1)} cm`);
  txt("mj", `${m.jerk.toFixed(2)} m/s\xB3`);
  txt("fr", sim.rec.n.toLocaleString("en-US"));
  txt("clk", `${String(s / 60 | 0).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`);
  txt("sc", sim.phase ? sim.score().pct.toFixed(1) + "%" : "--");
  const g = sim.phase === 5 && sim.prog.kerf > 0.985 ? "Take the retractor and drag the bone flap off" : PHASES[sim.phase].goal, w = sim.phase === 5 && sim.prog.kerf > 0.985 ? T2.retractor : PHASES[sim.phase].tool;
  txt("goal", (sim.auto ? "Autopilot: " : "") + g);
  document.querySelectorAll("#tools [data-i]").forEach((b) => b.classList.toggle("next", +b.dataset.i === w && sim.phase < 7));
  const on = sim.tissue.bleeders.filter((b) => b.on).length, pg = $("pg");
  if (pg) pg.style.width = 100 * [sim.marks.filter(Boolean).length / 2, sim.prog.cut / 0.945, 1 - on / 8, sim.flap, sim.prog.burr, Math.min(sim.prog.kerf, 0.9) + sim.lift * 0.1, 1 - on / 3][sim.phase] + "%";
  const q = A.uvPoint(sim.pos[0], sim.pos[1], 0, [0, 0, 0]);
  $("nd1")?.setAttribute("transform", `translate(${q[0].toFixed(2)} ${(-q[1]).toFixed(2)})`);
  if ($("dsys").open) $("lanes").innerHTML = [["Mode", MODES[sim.mode]], ["Frame", sim.frame], ["Step rate", HZ + " Hz, physics \xD74"], ["CPU load", (exec.load * 100).toFixed(0) + "%"], ["Overruns", exec.overruns], ["Pointing error", (sim.att.err * 57.3).toFixed(1) + "\xB0"], ...["A", "B", "C"].map((n, i) => ["Encoder " + n, sim.enc.ok[i] ? '<b class="ok">Voting</b>' : '<b class="bad">Isolated</b>'])].map((r) => `<div><span class="dim">${r[0]}</span><span>${r[1]}</span></div>`).join("");
  syncTool();
  if (sim.auto) level();
}
function callouts(w, h) {
  const show = sim.d > -8.6 && sim.mode !== 3, f = $("tf"), d = $("td");
  f.hidden = d.hidden = !show;
  f.style.display = d.style.display = show ? "" : "none";
  $("lp").setAttribute("d", "");
  if (!show) return;
  const t = TOOLS2[sim.tool], [x, y] = stage.toScreen(sim.tip, w, h), ci = sim.tool === T2.cautery, val = ci ? sim.temp : sim.fn, safe = ci ? sim.temp < 95 : sim.fn <= t.hi * 1.02;
  f.firstChild.data = ci ? "Tip temperature" : "Force";
  f.lastChild.textContent = ci ? `${val.toFixed(0)} \xB0C  ${sim.temp > 98 ? "charring" : sim.temp > 60 ? "sealing" : "heating"}` : `${val.toFixed(2)} N  ${safe ? "safe" : "too high"}`;
  f.lastChild.style.color = safe ? "var(--gr)" : "var(--rd)";
  const dp = sim.tool === T2.scalpel || sim.tool === T2.drill;
  d.style.display = dp ? "" : "none";
  d.lastChild.textContent = `${sim.depth.toFixed(1)} / ${sim.tool === T2.drill ? sim.boneMM.toFixed(1) : "4.0"} mm  ${sim.layer}`;
  const W = 150, left = x + 70 + W > w, X = left ? x - 60 - W : x + 60, Y = clamp2(y - 20, 60, h - 110);
  f.style.transform = `translate(${X}px,${Y}px)`;
  d.style.transform = `translate(${X}px,${Y + 54}px)`;
  const E = left ? X + W : X;
  $("lp").setAttribute("d", `M${x} ${y}L${E} ${Y + 20}${dp ? `M${x} ${y}L${E} ${Y + 74}` : ""}`);
}
function debrief() {
  const s = sim.score(), m = metrics();
  $("deb").innerHTML = `<div data-skin="22"><div id="pct">${s.pct.toFixed(0)}%</div><p data-skin="23">${sim.done ? "All seven steps complete." : `Stopped at step ${Math.min(7, sim.stopAt + 1)} of 7, so the total is scaled to the steps finished.`} ${sim.autoFrames > sim.frame * 0.05 ? `Autopilot flew ${(sim.autoFrames / sim.frame * 100).toFixed(0)}% of it.` : "Flown by hand."}</p></div>${s.rows.map((r) => `<div class="sc"><b>${r[0]}</b><span>${r[1].toFixed(1)} / 5</span><i><u data-width="${Math.round(r[1] * 20)}"></u></i><small>${r[2]}</small></div>`).join("")}${extras.radarSVG(s.rows)}
  <div data-skin="24">${extras.attending(sim).map((x) => `<p data-skin="25">${x}</p>`).join("")}</div>
  ${extras.timelineHTML(sim)}
  <h3>Teaching points for this run</h3>
  ${tp.forDebrief(sim.events).map((p) => '<p class="small">' + p.point + "</p>").join("")}
  <p class="dim" id="histLine">Recording this run to the local cohort history\u2026</p>
  <p class="dim">Tear risk ${m.tear_risk_pct}%, peak hand force ${m.peak_force_n} N, path ${m.path_cm} cm, run hash ${sim.hash()}. ${HANDOFF.landmark ? 'Opened from landmark: <span id="hl"></span>. ' : ""}Practice score only: it is modelled on OSATS scales but has not been validated, and the tissue values are tuned for teaching.</p><div class="btns"><button id="d1">Save NDJSON</button><button id="d2">Save JSON</button><button id="d3">Operate again</button><button data-x>Close</button></div>`;
  if ($("hl")) $("hl").textContent = HANDOFF.landmark;
  $("d1").onclick = $("nd").onclick;
  $("d2").onclick = $("js").onclick;
  $("d3").onclick = () => {
    $("ddeb").close();
    start();
  };
  if (!$("ddeb").open) $("ddeb").showModal();
  extras.wireTimeline(sim);
  kits.scrubber = createDebriefScrubberKit(seekReplay);
  kits.scrubber.mount([...sim.events.map((e) => ({ tMs: e.t * 1e3, type: e.kind })), ...sim.log.filter((e) => e.kind === "warn").map((e) => ({ tMs: e.t * 1e3, type: "warn" }))].sort((a, b) => a.tMs - b.tMs), sim.time * 1e3);
  extras.saveRun({ hash: sim.hash(), pct: +s.pct.toFixed(1), caseId: sim.caseId, seed: sim.seedNote, lossML: +sim.patient.loss.toFixed(0) }).then(async () => {
    const h = await extras.history(24);
    const el = $("histLine");
    if (el) el.textContent = extras.trendText(h, +s.pct.toFixed(1));
  });
}
$("fin").onclick = () => {
  if (sim.mode === 3) return debrief();
  sim.stopAt = sim.phase;
  sim.finish();
};
var last = 0;
var ht = 0;
var pt = 0;
var slow = 0;
var dpr = Math.min(2, devicePixelRatio || 1);
function resize() {
  const r = $("view").getBoundingClientRect();
  if (r.width) stage.size(r.width, r.height, dpr);
}
function frame2(now) {
  const dt = clamp2((now - last) / 1e3, 1e-3, 0.25);
  last = now;
  const paused = document.querySelector("dialog[open]") && !$("dsys").open;
  if (!paused) {
    const n = exec.advance(dt);
    for (let i = 0; i < n >> 1; i++) {
      ECG[ei] = sim.patient.ecg((sim.patient.phase + i * 4e-3) % 1);
      ei = (ei + 1) % ECG.length;
      FN[fi] = sim.fn;
      FS[fi] = sim.fs;
      fi = (fi + 1) % FN.length;
    }
  }
  if (sim.patient.phase < lastPh) beep(520 + (sim.patient.spo2 - 90) * 22, 0.07, 0.05);
  lastPh = sim.patient.phase;
  if (buz) {
    const c = sim.engaged && [T2.drill, T2.saw, T2.cautery].includes(sim.tool);
    let fq = 260 - sim.fn * 9;
    if (sim.tool === T2.drill) {
      fq = 360 - sim.fn * 13;
      if ((sim.z || 0) > sim.boneMM - 1 && sim.engaged) fq -= 55;
    }
    if (sim.tool === T2.saw) fq = 300 - sim.fn * 10;
    buz.g.gain.setTargetAtTime(c ? 0.035 : 0, ac.currentTime, 0.03);
    buz.o.frequency.setTargetAtTime(sim.tool === T2.cautery ? 110 + sim.temp : fq, ac.currentTime, 0.05);
    extras.audioTextures(sim);
  }
  if (extras.pollInputs(sim) && sim.auto) stopAuto();
  stage.render(sim, dt);
  const v = $("view");
  callouts(v.clientWidth, v.clientHeight);
  if ((ht += dt) > 0.1) {
    ht = 0;
    hud();
    kitTick();
  }
  if ((pt += dt) > 0.05) {
    pt = 0;
    plots();
  }
  if (shown > 0 && (shown -= dt) <= 0) $("toast").style.opacity = 0;
  slow = slow * 0.95 + dt * 0.05;
  if (slow > 0.034 && dpr > 0.75) {
    dpr = Math.max(0.75, dpr * 0.8);
    slow = 0.016;
    resize();
  }
  requestAnimationFrame(frame2);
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
  nav();
  kits.radar.mount();
  kits.force.mount();
  kits.cohort.attachExportButton();
  start();
  const ro = new ResizeObserver(resize);
  ro.observe($("view"));
  resize();
  $("load").remove();
  last = performance.now();
  requestAnimationFrame(frame2);
  toast({ kind: "info", text: "Press and hold to work. Right-drag or two fingers to orbit. Scroll sets hand force." });
  shown = 7;
  window.__bb = { get sim() {
    return sim;
  }, get exec() {
    return exec;
  }, stage };
}
requestAnimationFrame(() => setTimeout(boot, 30));
