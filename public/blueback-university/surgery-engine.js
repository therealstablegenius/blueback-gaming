// v3/engine/core.js
var FSW = (() => {
  const HZ = 240, DT = 1 / HZ, SUB = 4;
  const clamp3 = (x, a, b) => x < a ? a : x > b ? b : x;
  const lerp2 = (a, b, t) => a + (b - a) * t;
  const finite = (x, safe) => Number.isFinite(x) ? x : safe;
  class Rng2 {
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
  class Executive {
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
      if (n) this.load = lerp2(this.load, (performance.now() - t0) / (n * DT * 1e3), 0.05);
      return n;
    }
  }
  const FIELDS = ["t", "u_mm", "v_mm", "depth_mm", "fn_N", "fs_N", "speed_mm_s", "tool", "phase", "engaged", "hr", "map", "loss_mL", "mode"];
  class Recorder2 {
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
    json(meta, metrics) {
      const h = this.head(meta), rows = [];
      for (let i = 0; i < h.frames; i++) {
        const o = (h.first_frame + i) % this.cap * this.w;
        rows.push(Array.from(this.b.subarray(o, o + this.w), (x) => +x.toFixed(4)));
      }
      return JSON.stringify({ ...h, metrics, rows });
    }
    ndjson(meta) {
      const enc = new TextEncoder(), out = [], m = Math.min(this.n, this.cap), first = this.n - m;
      out.push(JSON.stringify({ ...this.head(meta), crc: 'crc32 of the "d" array text' }));
      for (let i = 0; i < m; i++) {
        const o = (first + i) % this.cap * this.w, d = JSON.stringify(Array.from(this.b.subarray(o, o + this.w), (x) => +x.toFixed(4)));
        out.push(`{"f":${first + i},"d":${d},"crc":"${crc32(enc.encode(d)).toString(16).padStart(8, "0")}"}`);
      }
      return out.join("\n") + "\n";
    }
  }
  return { HZ, clamp: clamp3, lerp: lerp2, finite, Rng: Rng2, crc32, quatNorm, quatFromBasis, Attitude, LowPass2, Triplex, Executive, FIELDS, Recorder: Recorder2, DT, SUB };
})();

// v3/engine/physiology.js
var { clamp } = FSW;
var PHYS = /* @__PURE__ */ (() => {
  const MGT = { fluids: 0, pressor: 0, depth: 1, volume: 5e3, swelling: 0 };
  const f = (s, q, o) => {
    const effVol = s[0] + MGT.fluids * 0.35;
    const deficit = clamp((MGT.volume - effVol) / MGT.volume, 0, 1);
    const pSet = 92 * (1 - 2.1 * deficit) + 26 * s[4] + 20 * MGT.pressor - 26 * (MGT.depth - 1);
    const reflex = 1.25 - 0.55 * (MGT.depth - 0.8) / 0.4 * 0.55;
    o[0] = -q / 60;
    o[1] = (pSet + 0.12 * (s[2] - 74) - s[1]) / 6;
    o[2] = (74 + 1.7 * (92 - s[1]) * (1 - s[4]) * clamp(reflex, 0.55, 1.25) - 26 * s[4] - 8 * (MGT.depth - 1) - s[2]) / 4;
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
      this.depth = clamp(d, 0.8, 1.2);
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
      s[1] = clamp(s[1], 20, 180);
      s[2] = clamp(s[2], 25, 190);
      this.loss = this.volume - s[0];
      this.time += dt;
      this.phase = (this.phase + s[2] / 60 * dt) % 1;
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
  return { Patient, MGT };
})();

// v3/engine/procedures/runner.js
var { clamp: clamp2, lerp, Rng, Recorder } = FSW;
var RUNNER_TOOLS = {
  probe: { name: "Probe", unit: "N", lo: 0.1, hi: 1, max: 1.5, def: 0.4 },
  scalpel: { name: "Scalpel", unit: "N", lo: 0.5, hi: 2, max: 3, def: 1.4 },
  suction: { name: "Suction", unit: "mmHg", lo: 60, hi: 150, max: 200, def: 120 },
  cautery: { name: "Cautery", unit: "W", lo: 15, hi: 30, max: 45, def: 25 },
  forceps: { name: "Forceps", unit: "N", lo: 0.2, hi: 1.5, max: 2.5, def: 0.8 },
  retractor: { name: "Retractor", unit: "N", lo: 0.1, hi: 2.5, max: 4, def: 1.4 },
  drill: { name: "Drill", unit: "N", lo: 5, hi: 13, max: 20, def: 10 },
  saw: { name: "Craniotome / saw", unit: "N", lo: 1, hi: 5, max: 8, def: 3 },
  clip: { name: "Clip applier", unit: "N", lo: 0.1, hi: 2, max: 3, def: 1 },
  suture: { name: "Needle driver", unit: "N", lo: 0.3, hi: 1.8, max: 3, def: 1 },
  stapler: { name: "Stapler", unit: "N", lo: 1, hi: 4, max: 6, def: 2.5 },
  scope: { name: "Scope / camera", unit: "N", lo: 0.1, hi: 0.8, max: 1.2, def: 0.4 }
};
var ProcedureSim = class {
  constructor(caseFile, seed = 1) {
    this.case = caseFile;
    this.rng = new Rng(seed);
    this.patient = new PHYS.Patient();
    this.patient.volume = caseFile.patient.bloodVolumeML;
    this.patient.s[0] = this.patient.volume;
    this.patient.s[1]=caseFile.patient.baseline.map;
    this.patient.s[2]=caseFile.patient.baseline.hr;
    this.rec = new Recorder(60 * 60 * 12);
    this.cmd = { x: 50, y: 50, engage: false, level: 1, tool: caseFile.steps[0].tool };
    this.pos = { x: 50, y: 50 };
    this.tool = caseFile.steps[0].tool;
    this.pick(this.tool);
    this.stepIndex = 0;
    this.work = caseFile.steps.map(() => 0);
    this.fieldBlood = 0;
    this.time = 0;
    this.done = false;
    this.frame = 0;
    this.crisis = null;
    this.events = [];
    this.log = [];
    this.on = () => {
    };
    this.phaseTimes = [];
    this.stepStart = 0;
    this.m = { path: 0, contact: 0, over: 0, damage: 0, tear: 1, wrongTool: 0, nofly: 0, wrong: 0, crisisHit: 0, crisisMiss: 0, econ: 1, stalls: 0 };
    this.prev = { x: 50, y: 50 };
    this.win = { x: 50, y: 50, s: 0, n: 0 };
    this.sealT = 0;
    this.lastSay = {};
  }
  get step() {
    return this.case.steps[this.stepIndex];
  }
  say(kind, text) {
    const e = { t: this.time, kind, text };
    this.log.push(e);
    if (this.log.length > 200) this.log.shift();
    this.on(e);
  }
  sayOnce(key, kind, text, gap = 6) {
    if (this.time - (this.lastSay[key] || -99) > gap) {
      this.lastSay[key] = this.time;
      this.say(kind, text);
    }
  }
  pick(tool) {
    if (RUNNER_TOOLS[tool]) {
      this.tool = tool;
      this.cmd.level = RUNNER_TOOLS[tool].def;
    }
  }
  injectCrisis(kind) {
    const def = this.case.crises.find((c) => c.kind === kind) || this.case.crises[0];
    if (!def || this.crisis) return;
    this.crisis = { kind: def.kind, label: def.label, tLeft: def.windowS, x: 30 + this.rng.next() * 40, y: 30 + this.rng.next() * 40, seal: 0 };
    if (def.kind === "airway") this.patient.setDepth(1.15);
    if (def.kind === "icp") this.patient.swelling = 1;
    if (def.kind === "bleed" || def.kind === "sinus") this.fieldBlood = Math.min(1, this.fieldBlood + 0.5);
    this.say("warn", `CRISIS: ${def.label} \u2014 ${def.resolve} (${def.windowS} s)`);
    this.events.push({ t: this.time, kind: "crisis", text: def.label });
  }
  step_(dt) {
    if (this.done) return;
    this.time += dt;
    this.frame++;
    const c = this.cmd, P = this.patient, st = this.step, m = this.m;
    const k = 1 - Math.exp(-dt * 14);
    const dx = (c.x - this.pos.x) * k, dy = (c.y - this.pos.y) * k;
    this.pos.x += dx;
    this.pos.y += dy;
    const moveMM = Math.hypot(dx, dy), speed = moveMM / Math.max(dt, 1e-6);
    const tool = RUNNER_TOOLS[this.tool], fn = c.engage ? c.level : 0;
    const inZone = Math.hypot(this.pos.x - st.zone.x, this.pos.y - st.zone.y) <= st.zone.r;
    const [lo, hi] = st.forceBand;
    let flow = 0;
    if (c.engage && fn > 0.02) {
      m.contact += dt;
      m.path += moveMM;
      if (this.tool !== st.tool && this.tool !== "suction") m.wrongTool += dt;
      if (fn > hi * 1.02) m.over += dt;
      if (inZone && this.tool === st.tool) {
        if (fn >= lo && fn <= hi) this.work[this.stepIndex] += dt * 22 * (1 - this.fieldBlood * 0.45);
        else if (fn > hi) {
          m.damage += (fn - hi) * dt * 2.2;
          this.sayOnce("dmg", "warn", `Too much force for ${st.name}: tissue damage is accruing`);
        } else this.sayOnce("soft", "info", `${st.name} needs more force than that \u2014 the band is ${lo}\u2013${hi} ${tool.unit}`);
      } else if (this.tool === st.tool && !inZone) this.sayOnce("zone", "info", `The work for ${st.name} is inside the marked zone`);
      if (speed > 55 && fn > lo) {
        m.tear = clamp2(m.tear + dt * 9, 1, 99);
        m.damage += dt * 0.8;
        this.sayOnce("shear", "warn", "Shear: fast hands under load tear tissue. Slow down");
      }
      const hot = ["scalpel", "cautery", "drill", "saw", "stapler"].includes(this.tool);
      if (hot) for (const hz of this.case.hazards) {
        if (Math.hypot(this.pos.x - hz.x, this.pos.y - hz.y) < hz.r) {
          m.nofly += dt;
          this.sayOnce("hz" + hz.id, "warn", `Inside the ${hz.label} margin \u2014 proximity is being scored`);
        }
      }
    }
    const bleedRate = (st.bleed || 0) * this.case.patient.bleedScale * (this.work[this.stepIndex] < st.work ? 1 : 0.25);
    if (this.tool === "suction" && c.engage) {
      this.fieldBlood = Math.max(0, this.fieldBlood - dt * 0.5);
      flow = bleedRate * 0.3;
    } else {
      this.fieldBlood = clamp2(this.fieldBlood + bleedRate * dt * 0.06, 0, 1);
      flow = bleedRate * (0.4 + this.fieldBlood);
    }
    if (this.crisis && (this.crisis.kind === "bleed" || this.crisis.kind === "sinus")) flow += 6;
    P.step(flow * 60, dt);
    if (this.crisis) {
      const cr = this.crisis;
      cr.tLeft -= dt;
      let done = false;
      if (cr.kind === "icp") done = P.lastActionAt > this.time - cr.tLeft - 1 && false;
      if (cr.kind === "icp") done = P.pressor > 0.25 || P.fluidsActive > 0 && P.map > 62;
      else if (cr.kind === "bleed" || cr.kind === "sinus" || cr.kind === "dura") {
        if ((this.tool === "cautery" || this.tool === "suction") && c.engage && Math.hypot(this.pos.x - cr.x, this.pos.y - cr.y) < 13) cr.seal += dt;
        done = cr.seal >= 1.2;
      } else if (cr.kind === "airway") done = P.depth <= 0.95;
      if (done) {
        m.crisisHit++;
        this.say("good", `Crisis managed: ${cr.label}, ${Math.max(0, cr.tLeft).toFixed(0)} s to spare`);
        this.events.push({ t: this.time, kind: "crisis", text: "Managed: " + cr.label });
        this.crisis = null;
      } else if (cr.tLeft <= 0) {
        m.crisisMiss++;
        this.say("warn", `Crisis window missed: ${cr.label}`);
        this.events.push({ t: this.time, kind: "crisis", text: "Missed: " + cr.label });
        this.crisis = null;
      }
    }
    if (!this.crisis && this.work[this.stepIndex] >= st.work) {
      this.phaseTimes[this.stepIndex] = this.time - this.stepStart;
      this.stepStart = this.time;
      this.say("good", `${st.name} complete`);
      if (this.stepIndex >= this.case.steps.length - 1) {
        this.done = true;
        this.say("good", `${this.case.name} complete`);
      } else {
        this.stepIndex++;
        this.cmd.engage = false;
      }
    }
    const W = this.win;
    W.s += moveMM;
    if (++W.n >= 30) {
      if (W.s > 3) m.econ = lerp(m.econ, clamp2(Math.hypot(this.pos.x - W.x, this.pos.y - W.y) / W.s, 0, 1), 0.15);
      W.x = this.pos.x;
      W.y = this.pos.y;
      W.s = 0;
      W.n = 0;
    }
    const b = this.rec.b, r = this.rec.row();
    b[r] = this.time;
    b[r + 1] = this.pos.x;
    b[r + 2] = this.pos.y;
    b[r + 3] = 0;
    b[r + 4] = fn;
    b[r + 5] = speed > 55 && fn > lo ? fn * 0.3 : 0;
    b[r + 6] = speed;
    b[r + 7] = Object.keys(RUNNER_TOOLS).indexOf(this.tool);
    b[r + 8] = this.stepIndex;
    b[r + 9] = +!!c.engage;
    b[r + 10] = P.hr;
    b[r + 11] = P.s[1];
    b[r + 12] = P.loss;
    b[r + 13] = this.done ? 3 : 1;
  }
  advance(seconds) {
    const n = Math.round(seconds * 60);
    for (let i = 0; i < n; i++) this.step_(1 / 60);
  }
  // 60 Hz runner rate (the flagship runs 240)
  score() {
    const m = this.m, P = this.patient, f = (x) => clamp2(x, 0, 5), over = m.contact ? m.over / m.contact : 0;
    const budget = this.case.steps.reduce((a, s) => a + (s.timeBudgetS || 120), 0);
    const rows = [
      ["Respect for Tissue", f(5 - 14 * over - m.damage * 0.12 - 0.8 * m.nofly), `${(over * 100).toFixed(0)}% of contact over the band, damage index ${m.damage.toFixed(1)}, ${m.nofly.toFixed(0)} s in hazard margins`],
      ["Time and Motion", f(5.6 - Math.max(0, this.time - budget) / 90 - 3 * Math.max(0, 0.85 - m.econ)), `${(m.econ * 100).toFixed(0)}% path economy, ${Math.floor(this.time / 60)} min ${Math.floor(this.time % 60)} s against a ${Math.round(budget / 60)} min budget`],
      ["Instrument Handling", f(5.4 - 22 * (m.contact ? m.wrongTool / m.contact : 0) - m.tear * 0.02), `wrong instrument ${(m.contact ? m.wrongTool / m.contact * 100 : 0).toFixed(0)}% of contact, tear risk ${m.tear.toFixed(0)}%`],
      ["Flow of Operation", f(5 - 0.3 * m.wrong - 1.2 * m.crisisMiss + 0.4 * m.crisisHit - Math.max(0, P.hypoTime - 20) / 25), `crises ${m.crisisHit} managed / ${m.crisisMiss} missed, ${P.hypoTime.toFixed(0)} s under MAP 65`],
      ["Knowledge of Procedure", f(5 - 0.2 * m.wrong - 0.5 * m.crisisMiss), this.case.osats.knowledgeFocus],
      ["Bleeding Control (house scale)", f(5.3 - P.loss / (this.case.patient.bloodVolumeML / 5e3 * 45)), `${P.loss.toFixed(0)} mL lost`]
    ];
    return { rows, pct: rows.slice(0, 5).reduce((a, r) => a + r[1], 0) * 4 * (this.done ? 1 : (this.stepIndex + this.work[this.stepIndex] / this.step.work) / this.case.steps.length) };
  }
};

// v3/engine/teaching-points.js
var TP_DOMAINS = ["Respect for Tissue", "Time and Motion", "Instrument Handling", "Flow of Operation", "Knowledge of Procedure", "Bleeding Control (house scale)"];
var TP_STATES = ["stable", "bleeding", "hypotensive", "swelling"];
var TP_FRAMINGS = ["teach", "pre-brief", "instructor-note", "remediation"];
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
    instructorSet: (seed, count = 10) => {
      let x = seed * 2654435761 >>> 0 || 1;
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
export {
  ProcedureSim,
  RUNNER_TOOLS,
  TP_DOMAINS,
  TP_FRAMINGS,
  TP_MISTAKES,
  TP_STATES,
  composePoint,
  createTeaching
};
