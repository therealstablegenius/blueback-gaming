/**
 * Truth Ave Relay — AEROSPACE-GRADE 6-DOF VEHICLE DYNAMICS (Howard's AerospaceVehicleCore spec)
 *  - 240 Hz sub-stepped RK4 integrator on a flat 13-element Float64 state (zero GC)
 *  - Quaternion attitude kinematics (gimbal-lock free), Euler rigid-body equations
 *  - Four-corner spring/damper suspension, Pacejka "Magic Formula" tire forces (slip ratio & angle)
 *  - Aero drag + downforce, rear-wheel drive, brakes, handbrake
 *  - Deterministic edge-case guards: NaN/Inf sanitization, robust quaternion renormalization,
 *    velocity/force clamps, zero-allocation telemetry snapshot.
 * Additions for KC streets: reverse gear, a city speed governor, rolling resistance, and
 * hardpoints raised so the procedural muscle car sits on its wheels (body floor ≈ 2 cm up).
 * Body frame: +X left, +Y up, +Z forward (Three.js car facing +Z).
 * Model/controller separation: state and forces are pure; controls are external inputs.
 */
export class AerospaceVehicleCore {
  constructor(config = {}) {
    this.mass = Math.max(100, config.mass ?? 1680.0); this.invMass = 1 / this.mass; this.gravity = 9.80665;
    this.I = new Float64Array([Math.max(50, config.Ixx ?? 620.0), Math.max(100, config.Iyy ?? 2850.0), Math.max(100, config.Izz ?? 3100.0)]);
    this.invI = new Float64Array([1 / this.I[0], 1 / this.I[1], 1 / this.I[2]]);
    this.frontalArea = config.frontalArea ?? 2.25; this.cd = config.cd ?? 0.32; this.cl = config.cl ?? -0.18; this.airDensity = 1.225;
    this.wheelRadius = config.wheelRadius ?? 0.35; this.springK = config.springK ?? 48000.0; this.damperC = config.damperC ?? 4200.0;
    this.restLength = config.restLength ?? 0.42; this.maxSteerAngle = config.maxSteerAngle ?? 0.52;
    this.engineTorque = config.engineTorque ?? 680.0; this.brakeTorque = config.brakeTorque ?? 1400.0;
    this.topSpeed = config.topSpeed ?? 40; // m/s city governor (≈ 90 mph)
    this.hardpoints = config.hardpoints ?? [[0.82, 0.66, 1.42], [-0.82, 0.66, 1.42], [0.84, 0.66, -1.38], [-0.84, 0.66, -1.38]];
    this.pacejka = { B: 11.2, C: 1.65, D: 1.15, E: -0.45 };
    this.state = new Float64Array([0, 0.03, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]);
    this._k1 = new Float64Array(13); this._k2 = new Float64Array(13); this._k3 = new Float64Array(13); this._k4 = new Float64Array(13); this._tmp = new Float64Array(13);
    this._telem = new Float64Array(16); // reusable telemetry: pos, vel, quat, angvel, speed, load
    this.wheels = [new Float64Array(4), new Float64Array(4), new Float64Array(4), new Float64Array(4)]; // [steer, spin, compression, omega]
    this.controls = { throttle: 0, brake: 0, steer: 0, handbrake: 0 };
    this._acc = 0; this.fixedDt = 1 / 240;
    this.maxVel = 120; // m/s hard clamp for determinism under extreme inputs
  }
  /** Place the car on the street facing `yaw` (0 = +Z), at rest on its suspension. */
  setPose(x, z, yaw, groundY = 0) {
    const s = this.state; s.fill(0);
    s[0] = Number.isFinite(x) ? x : 0; s[1] = Number.isFinite(groundY) ? groundY + 0.03 : 0.03; s[2] = Number.isFinite(z) ? z : 0;
    const half = (Number.isFinite(yaw) ? yaw : 0) / 2;
    s[7] = Math.sin(half); s[9] = Math.cos(half);
    this._nq(s);
    for (const w of this.wheels) w.fill(0);
    for (const w of this.wheels) w[2] = 0.086; // settled spring
  }
  get x() { return this.state[0]; } get z() { return this.state[2]; }
  get yaw() { const s = this.state, qx = s[6], qy = s[7], qz = s[8], qw = s[9]; return Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qx * qx + qy * qy)); }
  /** Signed speed along the car's nose (m/s). */
  get forwardSpeed() { const s = this.state, y = this.yaw; return s[3] * Math.sin(y) + s[5] * Math.cos(y); }
  step(frameDt, groundHeightFn = () => 0) {
    const dt = Math.min(Math.max(0, frameDt), 0.05);
    this._acc += dt;
    while (this._acc >= this.fixedDt) { this._rk4(this.fixedDt, groundHeightFn); this._acc -= this.fixedDt; }
  }
  _rk4(dt, g) {
    const s = this.state, t = this._tmp, h = dt / 2;
    this._deriv(s, this._k1, g, dt);
    for (let i = 0; i < 13; i++) t[i] = s[i] + h * this._k1[i]; this._nq(t); this._deriv(t, this._k2, g, 0);
    for (let i = 0; i < 13; i++) t[i] = s[i] + h * this._k2[i]; this._nq(t); this._deriv(t, this._k3, g, 0);
    for (let i = 0; i < 13; i++) t[i] = s[i] + dt * this._k3[i]; this._nq(t); this._deriv(t, this._k4, g, 0);
    for (let i = 0; i < 13; i++) s[i] += dt / 6 * (this._k1[i] + 2 * this._k2[i] + 2 * this._k3[i] + this._k4[i]);
    this._nq(s);
    this._sanitize(s);
  }
  _sanitize(s) {
    for (let i = 0; i < 13; i++) if (!Number.isFinite(s[i])) s[i] = (i === 9 ? 1 : 0); // identity quat fallback
    // clamp linear velocity for extreme edge cases
    const vx = s[3], vy = s[4], vz = s[5], sp = Math.hypot(vx, vy, vz);
    if (sp > this.maxVel) { const k = this.maxVel / sp; s[3] *= k; s[4] *= k; s[5] *= k; }
  }
  _deriv(s, out, groundHeightFn, wdt) {
    let vx = s[3], vy = s[4], vz = s[5], qx = s[6], qy = s[7], qz = s[8], qw = s[9], wx = s[10], wy = s[11], wz = s[12];
    if (!Number.isFinite(vx + vy + vz + qx + qy + qz + qw)) { out.fill(0); out[9] = 1; return; }
    const xx = qx * qx, yy = qy * qy, zz = qz * qz, xy = qx * qy, xz = qx * qz, yz = qy * qz, wxq = qw * qx, wyq = qw * qy, wzq = qw * qz;
    const r00 = 1 - 2 * (yy + zz), r01 = 2 * (xy - wzq), r02 = 2 * (xz + wyq);
    const r10 = 2 * (xy + wzq), r11 = 1 - 2 * (xx + zz), r12 = 2 * (yz - wxq);
    const r20 = 2 * (xz - wyq), r21 = 2 * (yz + wxq), r22 = 1 - 2 * (xx + yy);
    let fx = 0, fy = -this.mass * this.gravity, fz = 0, tx = 0, ty = 0, tz = 0;
    const sp2 = vx * vx + vy * vy + vz * vz;
    if (sp2 > 1e-4 && Number.isFinite(sp2)) {
      const sp = Math.sqrt(sp2), q = 0.5 * this.airDensity * sp2 * this.frontalArea, drag = q * this.cd + 14 * sp;
      fx -= vx / sp * drag; fy -= vy / sp * drag - q * this.cl * r11; fz -= vz / sp * drag;
    }
    const c = this.controls, steer = Math.max(-1, Math.min(1, c.steer)) * this.maxSteerAngle / (1 + Math.sqrt(Math.max(0, sp2)) / 22);
    const vLongCar = vx * r02 + vz * r22;
    const governor = c.throttle > 0 && vLongCar > this.topSpeed ? 0 : 1;
    const ratio = Math.max(2.2, 5.5 - Math.abs(vLongCar) * 0.12);
    const engine = Math.max(0, c.throttle) * this.engineTorque * ratio * governor, brakeT = Math.max(0, c.brake) * this.brakeTorque;
    for (let i = 0; i < 4; i++) {
      const [hx, hy, hz] = this.hardpoints[i], W = this.wheels[i];
      const bx = r00 * hx + r01 * hy + r02 * hz, by = r10 * hx + r11 * hy + r12 * hz, bz = r20 * hx + r21 * hy + r22 * hz;
      const dist = s[1] + by - (Number.isFinite(groundHeightFn(s[0] + bx, s[2] + bz)) ? groundHeightFn(s[0] + bx, s[2] + bz) : 0);
      const reach = this.restLength + this.wheelRadius;
      if (dist < reach && Number.isFinite(dist)) {
        const comp = Math.max(0, Math.min(reach, reach - dist)), compVel = wdt > 0 ? (comp - W[2]) / Math.max(wdt, 1e-6) : 0; if (wdt > 0) W[2] = comp;
        const N = Math.max(0, Math.min(50000, this.springK * comp + this.damperC * compVel));
        const wwx = r00 * wx + r01 * wy + r02 * wz, wwy = r10 * wx + r11 * wy + r12 * wz, wwz = r20 * wx + r21 * wy + r22 * wz;
        const pvx = vx + (wwy * bz - wwz * by), pvz = vz + (wwz * bx - wwx * bz);
        const st = i < 2 ? steer : 0; if (wdt > 0) W[0] = st;
        const cs = Math.cos(st), sn = Math.sin(st);
        const fX = r02 * cs + r00 * sn, fZ = r22 * cs + r20 * sn, rX = r00 * cs - r02 * sn, rZ = r20 * cs - r22 * sn;
        const vLong = pvx * fX + pvz * fZ, vLat = pvx * rX + pvz * rZ;
        const den = Math.max(Math.abs(vLong), 1.5), sgnV = vLong >= 0 ? 1 : -1;
        const drive = i >= 2 ? engine * 0.5 : 0, hb = i >= 2 && c.handbrake > 0;
        let demand = drive / this.wheelRadius - sgnV * brakeT * 0.5 / this.wheelRadius * Math.min(1, Math.abs(vLong) / 0.5);
        let kappa = 0;
        const peak = N * this.pacejka.D * 0.98;
        if (hb && Math.abs(vLong) > 0.5) kappa = -sgnV * 1;
        else if (Math.abs(demand) <= peak) kappa = this._slipFor(demand / Math.max(N, 1));
        else kappa = Math.sign(demand || 0) * 0.45;
        const alpha = Math.atan2(-vLat, den);
        const muL = this._mf(kappa);
        const use = Math.min(1, Math.abs(muL) / this.pacejka.D);
        const muY = this._mf(alpha) * Math.sqrt(Math.max(0.08, 1 - use * use)) * (hb ? 0.55 : 1);
        if (wdt > 0) { W[3] = (vLong + kappa * den) / this.wheelRadius; W[1] += W[3] * wdt; }
        const fL = N * muL, fY = N * muY;
        const Fx = fX * fL + rX * fY, Fy = N, Fz = fZ * fL + rZ * fY;
        fx += Fx; fy += Fy; fz += Fz;
        const fbx = r00 * Fx + r10 * Fy + r20 * Fz, fby = r01 * Fx + r11 * Fy + r21 * Fz, fbz = r02 * Fx + r12 * Fy + r22 * Fz;
        tx += hy * fbz - hz * fby; ty += hz * fbx - hx * fbz; tz += hx * fby - hy * fbx;
      } else if (wdt > 0) { W[2] = 0; W[1] += W[3] * wdt; }
    }
    // force clamps for determinism
    fx = Math.max(-200000, Math.min(200000, fx)); fy = Math.max(-200000, Math.min(200000, fy)); fz = Math.max(-200000, Math.min(200000, fz));
    out[0] = vx; out[1] = vy; out[2] = vz; out[3] = fx * this.invMass; out[4] = fy * this.invMass; out[5] = fz * this.invMass;
    out[6] = 0.5 * (qw * wx + qy * wz - qz * wy); out[7] = 0.5 * (qw * wy + qz * wx - qx * wz); out[8] = 0.5 * (qw * wz + qx * wy - qy * wx); out[9] = 0.5 * (-qx * wx - qy * wy - qz * wz);
    const Iwx = this.I[0] * wx, Iwy = this.I[1] * wy, Iwz = this.I[2] * wz;
    out[10] = (tx - (wy * Iwz - wz * Iwy)) * this.invI[0]; out[11] = (ty - (wz * Iwx - wx * Iwz)) * this.invI[1]; out[12] = (tz - (wx * Iwy - wy * Iwx)) * this.invI[2];
  }
  /** Pacejka Magic Formula μ(x) for slip ratio or slip angle. */
  _mf(x) { const { B, C, D, E } = this.pacejka, bx = B * Math.max(-2, Math.min(2, x)); return D * Math.sin(C * Math.atan(bx - E * (bx - Math.atan(bx)))); }
  /** Inverse on the rising branch: slip ratio κ ∈ [−0.14, 0.14] with μ(κ) = target. */
  _slipFor(mu) {
    let lo = -0.14, hi = 0.14;
    const target = Math.max(-1.2, Math.min(1.2, mu));
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (this._mf(m) < target) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  _nq(s) {
    const h = Math.hypot(s[6], s[7], s[8], s[9]);
    if (!(h > 1e-8) || !Number.isFinite(h)) { s[6] = 0; s[7] = 0; s[8] = 0; s[9] = 1; return; }
    const k = 1 / h; s[6] *= k; s[7] *= k; s[8] *= k; s[9] *= k;
  }
  /** Zero-allocation telemetry: fills `out` (or internal buffer) with [x,y,z, vx,vy,vz, qx,qy,qz,qw, wx,wy,wz, speed, load, yaw]. */
  getTelemetry(out = this._telem) {
    const s = this.state;
    out[0] = s[0]; out[1] = s[1]; out[2] = s[2];
    out[3] = s[3]; out[4] = s[4]; out[5] = s[5];
    out[6] = s[6]; out[7] = s[7]; out[8] = s[8]; out[9] = s[9];
    out[10] = s[10]; out[11] = s[11]; out[12] = s[12];
    out[13] = Math.hypot(s[3], s[4], s[5]);
    out[14] = Math.max(0, -s[4] * this.mass); // approximate vertical load
    out[15] = this.yaw;
    return out;
  }
  /** Hit a wall: back out to the previous position and bounce. */
  bounce(px, pz, k = 0.25) { const s = this.state; s[0] = Number.isFinite(px) ? px : s[0]; s[2] = Number.isFinite(pz) ? pz : s[2]; s[3] *= -k; s[5] *= -k; s[11] *= 0.3; for (const w of this.wheels) w[3] *= 0.2; }
  syncThreeMesh(root, wheelMeshes = []) {
    const s = this.state; root.position.set(s[0], s[1], s[2]); root.quaternion.set(s[6], s[7], s[8], s[9]);
    for (let i = 0; i < 4; i++) {
      const m = wheelMeshes[i]; if (!m) continue; const [hx, hy, hz] = this.hardpoints[i], [steer, spin, comp] = this.wheels[i];
      m.position.set(hx, hy - (this.restLength - comp), hz); m.rotation.order = 'YXZ'; m.rotation.y = steer; m.rotation.x = spin;
    }
  }
}
