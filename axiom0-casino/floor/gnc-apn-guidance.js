/**
 * Intercept guidance from Howard's GNC module set (Dec 2026): a fixed-gain alpha-beta-gamma target tracker and
 * augmented proportional navigation. Nothing is allocated after construction. Flies the clockwork ravens in London.
 * Telemetry: residual and command magnitude available for validation without extra allocation.
 */
export class GNCInterceptGuidance {
  constructor(navConstant = 4.0) {
    this.N = Math.max(2.0, Math.min(8.0, navConstant));
    this.alpha = 0.45;
    this.beta = 0.15;
    this.gamma = 0.025;

    // [px, py, pz, vx, vy, vz, ax, ay, az]
    this.track = new Float64Array(9);
    this.initialized = false;
    this.cmdAccel = new Float64Array(3);
    this.lastResidual = 0;
    this.lastCmdMag = 0;
  }

  reset() {
    this.track.fill(0);
    this.initialized = false;
    this.lastResidual = 0;
    this.lastCmdMag = 0;
  }

  updateTargetTrack(measPos, dt) {
    if (!Number.isFinite(dt) || dt <= 1e-6 || !measPos || measPos.length < 3) return;
    if (!Number.isFinite(measPos[0]) || !Number.isFinite(measPos[1]) || !Number.isFinite(measPos[2])) return;

    if (!this.initialized) {
      this.track[0] = measPos[0];
      this.track[1] = measPos[1];
      this.track[2] = measPos[2];
      this.initialized = true;
      this.lastResidual = 0;
      return;
    }

    const invDt = 1.0 / dt;
    const invDt2 = 2.0 * invDt * invDt;
    let resSum = 0;

    for (let i = 0; i < 3; i++) {
      const pPred = this.track[i] + this.track[i + 3] * dt + 0.5 * this.track[i + 6] * dt * dt;
      const vPred = this.track[i + 3] + this.track[i + 6] * dt;
      const residual = measPos[i] - pPred;
      resSum += residual * residual;

      this.track[i]     = pPred + this.alpha * residual;
      this.track[i + 3] = vPred + (this.beta * invDt) * residual;
      this.track[i + 6] = this.track[i + 6] + (this.gamma * invDt2) * residual;
    }
    this.lastResidual = Math.sqrt(resSum);
  }

  computeCommand(pursuerPos, pursuerVel, maxAccel = 120.0) {
    if (!pursuerPos || !pursuerVel || pursuerPos.length < 3 || pursuerVel.length < 3) {
      this.cmdAccel.fill(0);
      this.lastCmdMag = 0;
      return this.cmdAccel;
    }

    const rx = this.track[0] - pursuerPos[0];
    const ry = this.track[1] - pursuerPos[1];
    const rz = this.track[2] - pursuerPos[2];
    const rSq = rx * rx + ry * ry + rz * rz;

    if (rSq < 1e-4) {
      this.cmdAccel.fill(0);
      this.lastCmdMag = 0;
      return this.cmdAccel;
    }

    const r = Math.sqrt(rSq);
    const invR = 1.0 / r;
    const ux = rx * invR, uy = ry * invR, uz = rz * invR;

    const vx = this.track[3] - pursuerVel[0];
    const vy = this.track[4] - pursuerVel[1];
    const vz = this.track[5] - pursuerVel[2];

    // Line-of-sight angular rate: Omega = (R x V) / (R . R)
    const ox = (ry * vz - rz * vy) / rSq;
    const oy = (rz * vx - rx * vz) / rSq;
    const oz = (rx * vy - ry * vx) / rSq;

    const vClose = Math.max(1.0, -(rx * vx + ry * vy + rz * vz) * invR);
    const halfN = 0.5 * this.N;

    let ax = this.N * vClose * (oy * uz - oz * uy) + halfN * this.track[6];
    let ay = this.N * vClose * (oz * ux - ox * uz) + halfN * this.track[7];
    let az = this.N * vClose * (ox * uy - oy * ux) + halfN * this.track[8];

    // Actuator saturation clamp
    const mag = Math.hypot(ax, ay, az);
    this.lastCmdMag = mag;
    if (mag > maxAccel) {
      const scale = maxAccel / mag;
      ax *= scale; ay *= scale; az *= scale;
    }

    this.cmdAccel[0] = ax;
    this.cmdAccel[1] = ay;
    this.cmdAccel[2] = az;
    return this.cmdAccel;
  }
}
