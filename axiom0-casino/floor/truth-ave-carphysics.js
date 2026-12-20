/**
 * Truth Ave Relay — AEROSPACE-GRADE 6-DOF VEHICLE DYNAMICS (Howard's AerospaceVehicleCore spec)
 *  - 240 Hz sub-stepped RK4 integrator on a flat 13-element Float64 state (zero GC)
 *  - Quaternion attitude kinematics (gimbal-lock free), Euler rigid-body equations
 *  - Four-corner spring/damper suspension, Pacejka "Magic Formula" tire forces (slip ratio & angle)
 *  - Aero drag + downforce, rear-wheel drive, brakes, handbrake
 * Additions for KC streets: reverse gear, a city speed governor, rolling resistance, and
 * hardpoints raised so the procedural muscle car sits on its wheels (body floor ≈ 2 cm up).
 * Body frame: +X left, +Y up, +Z forward (Three.js car facing +Z).
 */
export class AerospaceVehicleCore {
  constructor(config = {}) {
    this.mass = config.mass ?? 1680.0; this.invMass = 1 / this.mass; this.gravity = 9.80665;
    this.I = new Float64Array([config.Ixx ?? 620.0, config.Iyy ?? 2850.0, config.Izz ?? 3100.0]);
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
    this.wheels = [new Float64Array(4), new Float64Array(4), new Float64Array(4), new Float64Array(4)]; // [steer, spin, compression, omega]
    this.controls = { throttle: 0, brake: 0, steer: 0, handbrake: 0 };
    this._acc = 0; this.fixedDt = 1 / 240;
  }
  /** Place the car on the street facing `yaw` (0 = +Z), at rest on its suspension. */
  setPose(x, z, yaw, groundY = 0) {
    const s = this.state; s.fill(0);
    s[0] = x; s[1] = groundY + 0.03; s[2] = z; s[7] = Math.sin(yaw / 2); s[9] = Math.cos(yaw / 2);
    for (const w of this.wheels) w.fill(0);
    for (const w of this.wheels) w[2] = 0.086; // settled spring
  }
  get x() { return this.state[0]; } get z() { return this.state[2]; }
  get yaw() { const s = this.state, qx = s[6], qy = s[7], qz = s[8], qw = s[9]; return Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qx * qx + qy * qy)); }
  /** Signed speed along the car's nose (m/s). */
  get forwardSpeed() { const s = this.state, y = this.yaw; return s[3] * Math.sin(y) + s[5] * Math.cos(y); }
  step(frameDt, groundHeightFn = () => 0) {
    this._acc += Math.min(frameDt, 0.05);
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
  }
  _deriv(s, out, groundHeightFn, wdt) {
    const vx = s[3], vy = s[4], vz = s[5], qx = s[6], qy = s[7], qz = s[8], qw = s[9], wx = s[10], wy = s[11], wz = s[12];
    const xx = qx * qx, yy = qy * qy, zz = qz * qz, xy = qx * qy, xz = qx * qz, yz = qy * qz, wxq = qw * qx, wyq = qw * qy, wzq = qw * qz;
    const r00 = 1 - 2 * (yy + zz), r01 = 2 * (xy - wzq), r02 = 2 * (xz + wyq);
    const r10 = 2 * (xy + wzq), r11 = 1 - 2 * (xx + zz), r12 = 2 * (yz - wxq);
    const r20 = 2 * (xz - wyq), r21 = 2 * (yz + wxq), r22 = 1 - 2 * (xx + yy);
    let fx = 0, fy = -this.mass * this.gravity, fz = 0, tx = 0, ty = 0, tz = 0;
    const sp2 = vx * vx + vy * vy + vz * vz;
    if (sp2 > 1e-4) {
      const sp = Math.sqrt(sp2), q = 0.5 * this.airDensity * sp2 * this.frontalArea, drag = q * this.cd + 14 * sp; // + rolling resistance
      fx -= vx / sp * drag; fy -= vy / sp * drag - q * this.cl * r11; fz -= vz / sp * drag;
    }
    const c = this.controls, steer = c.steer * this.maxSteerAngle / (1 + Math.sqrt(sp2) / 22); // less lock at speed
    const vLongCar = vx * r02 + vz * r22;
    const governor = c.throttle > 0 && vLongCar > this.topSpeed ? 0 : 1;
    // automatic gearbox: tall torque multiplication off the line, shorter as speed builds
    const ratio = Math.max(2.2, 5.5 - Math.abs(vLongCar) * 0.12);
    const engine = c.throttle * this.engineTorque * ratio * governor, brakeT = c.brake * this.brakeTorque;
    for (let i = 0; i < 4; i++) {
      const [hx, hy, hz] = this.hardpoints[i], W = this.wheels[i];
      const bx = r00 * hx + r01 * hy + r02 * hz, by = r10 * hx + r11 * hy + r12 * hz, bz = r20 * hx + r21 * hy + r22 * hz;
      const dist = s[1] + by - groundHeightFn(s[0] + bx, s[2] + bz), reach = this.restLength + this.wheelRadius;
      if (dist < reach) {
        const comp = Math.max(0, reach - dist), compVel = wdt > 0 ? (comp - W[2]) / wdt : 0; if (wdt > 0) W[2] = comp;
        const N = Math.max(0, this.springK * comp + this.damperC * compVel);
        const wwx = r00 * wx + r01 * wy + r02 * wz, wwy = r10 * wx + r11 * wy + r12 * wz, wwz = r20 * wx + r21 * wy + r22 * wz;
        const pvx = vx + (wwy * bz - wwz * by), pvz = vz + (wwz * bx - wwx * bz);
        const st = i < 2 ? steer : 0; if (wdt > 0) W[0] = st;
        const cs = Math.cos(st), sn = Math.sin(st);
        const fX = r02 * cs + r00 * sn, fZ = r22 * cs + r20 * sn, rX = r00 * cs - r02 * sn, rZ = r20 * cs - r22 * sn;
        const vLong = pvx * fX + pvz * fZ, vLat = pvx * rX + pvz * rZ;
        // Longitudinal: solve the Pacejka curve for the slip that delivers the requested drive/brake
        // force (stable at 240 Hz). Past the grip peak the tire spins/locks → less grip (power oversteer).
        const den = Math.max(Math.abs(vLong), 1.5), sgnV = vLong >= 0 ? 1 : -1;
        const drive = i >= 2 ? engine * 0.5 : 0, hb = i >= 2 && c.handbrake > 0;
        let demand = drive / this.wheelRadius - sgnV * brakeT * 0.5 / this.wheelRadius * Math.min(1, Math.abs(vLong) / 0.5);
        let kappa = 0;
        const peak = N * this.pacejka.D * 0.98;
        if (hb && Math.abs(vLong) > 0.5) kappa = -sgnV * 1;              // locked rear wheels
        else if (Math.abs(demand) <= peak) kappa = this._slipFor(demand / Math.max(N, 1));
        else kappa = Math.sign(demand) * 0.45;                            // wheelspin / lock-up
        const alpha = Math.atan2(-vLat, den);
        const muL = this._mf(kappa);
        // friction circle: a spinning or locked tire has little sideways grip left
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
    out[0] = vx; out[1] = vy; out[2] = vz; out[3] = fx * this.invMass; out[4] = fy * this.invMass; out[5] = fz * this.invMass;
    out[6] = 0.5 * (qw * wx + qy * wz - qz * wy); out[7] = 0.5 * (qw * wy + qz * wx - qx * wz); out[8] = 0.5 * (qw * wz + qx * wy - qy * wx); out[9] = 0.5 * (-qx * wx - qy * wy - qz * wz);
    const Iwx = this.I[0] * wx, Iwy = this.I[1] * wy, Iwz = this.I[2] * wz;
    out[10] = (tx - (wy * Iwz - wz * Iwy)) * this.invI[0]; out[11] = (ty - (wz * Iwx - wx * Iwz)) * this.invI[1]; out[12] = (tz - (wx * Iwy - wy * Iwx)) * this.invI[2];
  }
  /** Pacejka Magic Formula μ(x) for slip ratio or slip angle. */
  _mf(x) { const { B, C, D, E } = this.pacejka, bx = B * x; return D * Math.sin(C * Math.atan(bx - E * (bx - Math.atan(bx)))); }
  /** Inverse on the rising branch: slip ratio κ ∈ [−0.14, 0.14] with μ(κ) = target. */
  _slipFor(mu) {
    let lo = -0.14, hi = 0.14;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (this._mf(m) < mu) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  _nq(s) { const k = 1 / Math.hypot(s[6], s[7], s[8], s[9]); s[6] *= k; s[7] *= k; s[8] *= k; s[9] *= k; }
  /** Hit a wall: back out to the previous position and bounce. */
  bounce(px, pz, k = 0.25) { const s = this.state; s[0] = px; s[2] = pz; s[3] *= -k; s[5] *= -k; s[11] *= 0.3; for (const w of this.wheels) w[3] *= 0.2; }
  syncThreeMesh(root, wheelMeshes = []) {
    const s = this.state; root.position.set(s[0], s[1], s[2]); root.quaternion.set(s[6], s[7], s[8], s[9]);
    for (let i = 0; i < 4; i++) {
      const m = wheelMeshes[i]; if (!m) continue; const [hx, hy, hz] = this.hardpoints[i], [steer, spin, comp] = this.wheels[i];
      m.position.set(hx, hy - (this.restLength - comp), hz); m.rotation.order = 'YXZ'; m.rotation.y = steer; m.rotation.x = spin;
    }
  }
}
