// Adapted from the supplied Slaughterhouse 9 simulator. Game dynamics only.
export const STRIDE = 13; // [x, y, z, vx, vy, vz, qw, qx, qy, qz, wx, wy, wz]
export const GRAVITY = 9.80665;

// US Standard Atmosphere 1976 troposphere density (kg/m^3) up to 11 km
export function rhoFromAltitude(altMeters) {
  const h = Math.max(0, Math.min(altMeters, 11000));
  const T0 = 288.15;
  const L = 0.0065;
  const g0 = 9.80665;
  const R = 287.05287;
  const rho0 = 1.225;
  const T = T0 - L * h;
  return rho0 * Math.pow(T / T0, g0 / (R * L) - 1);
}

export class AerospaceSimKernel {
  constructor(maxBodies = 256, externalStateBuffer = null) {
    this.maxBodies = maxBodies;
    this.stride = STRIDE;
    this.state = externalStateBuffer
      ? new Float64Array(externalStateBuffer)
      : new Float64Array(maxBodies * this.stride);

    this.views = Array.from({length:maxBodies}, (_, i) => this.state.subarray(i*STRIDE, (i+1)*STRIDE));
    this.mass = new Float64Array(maxBodies);
    this.invInertia = new Float64Array(maxBodies * 3);
    this.active = new Uint8Array(maxBodies);

    // Pre-allocated RK4 scratch buffers
    this.k1 = new Float64Array(STRIDE);
    this.k2 = new Float64Array(STRIDE);
    this.k3 = new Float64Array(STRIDE);
    this.k4 = new Float64Array(STRIDE);
    this.temp = new Float64Array(STRIDE);
    this.forces = new Float64Array(6); // [Fx, Fy, Fz, Tx, Ty, Tz]
  }

  spawnBody(id, pos, quat, mass, inertiaDiag) {
    const o = id * this.stride;
    this.state.set(
      [pos[0], pos[1], pos[2], 0, 0, 0, quat[0], quat[1], quat[2], quat[3], 0, 0, 0],
      o
    );
    this.mass[id] = mass;
    this.invInertia[id * 3] = 1 / inertiaDiag[0];
    this.invInertia[id * 3 + 1] = 1 / inertiaDiag[1];
    this.invInertia[id * 3 + 2] = 1 / inertiaDiag[2];
    this.active[id] = 1;
  }

  evaluate(id, s, outDeriv, forceCallback) {
    const m = this.mass[id];
    const iBase = id * 3;
    const ixx = this.invInertia[iBase];
    const iyy = this.invInertia[iBase + 1];
    const izz = this.invInertia[iBase + 2];

    this.forces.fill(0);
    forceCallback(id, s, this.forces, m);

    outDeriv[0] = s[3];
    outDeriv[1] = s[4];
    outDeriv[2] = s[5];
    outDeriv[3] = this.forces[0] / m;
    outDeriv[4] = this.forces[1] / m - GRAVITY;
    outDeriv[5] = this.forces[2] / m;

    const qw = s[6], qx = s[7], qy = s[8], qz = s[9];
    const wx = s[10], wy = s[11], wz = s[12];
    outDeriv[6] = 0.5 * (-qx * wx - qy * wy - qz * wz);
    outDeriv[7] = 0.5 * (qw * wx + qy * wz - qz * wy);
    outDeriv[8] = 0.5 * (qw * wy - qx * wz + qz * wx);
    outDeriv[9] = 0.5 * (qw * wz + qx * wy - qy * wx);

    const Ix = 1 / ixx, Iy = 1 / iyy, Iz = 1 / izz;
    outDeriv[10] = (this.forces[3] - (Iz - Iy) * wy * wz) * ixx;
    outDeriv[11] = (this.forces[4] - (Ix - Iz) * wz * wx) * iyy;
    outDeriv[12] = (this.forces[5] - (Iy - Ix) * wx * wy) * izz;
  }

  step(dt, forceCallback) {
    for (let id = 0; id < this.maxBodies; id++) {
      if (!this.active[id]) continue;
      const s0 = this.views[id];

      this.evaluate(id, s0, this.k1, forceCallback);
      for (let i = 0; i < STRIDE; i++) this.temp[i] = s0[i] + 0.5 * dt * this.k1[i];

      this.evaluate(id, this.temp, this.k2, forceCallback);
      for (let i = 0; i < STRIDE; i++) this.temp[i] = s0[i] + 0.5 * dt * this.k2[i];

      this.evaluate(id, this.temp, this.k3, forceCallback);
      for (let i = 0; i < STRIDE; i++) this.temp[i] = s0[i] + dt * this.k3[i];

      this.evaluate(id, this.temp, this.k4, forceCallback);

      for (let i = 0; i < STRIDE; i++) {
        s0[i] += (dt / 6) * (this.k1[i] + 2 * this.k2[i] + 2 * this.k3[i] + this.k4[i]);
      }

      if (s0[1] < 0) {
        s0[1] = 0;
        if (s0[4] < 0) s0[4] = -s0[4] * 0.2;
      }

      const qLen = Math.hypot(s0[6], s0[7], s0[8], s0[9]);
      if (qLen > 0) {
        s0[6] /= qLen; s0[7] /= qLen; s0[8] /= qLen; s0[9] /= qLen;
      }
    }
  }
}

export function slaughterhouseForceCallback(id, s, outForces, mass, controls) {
  const rho = rhoFromAltitude(s[1]);
  const rhoRatio = rho / 1.225;

  if (id < 8) {
    const collective = controls?.collective ?? 1.0;
    const pitchCmd = controls?.pitch ?? 0.0;
    outForces[1] += mass * GRAVITY * collective * rhoRatio;
    outForces[2] += mass * 6.0 * pitchCmd;
    outForces[0] -= 180 * s[3] * rhoRatio;
    outForces[1] -= 240 * s[4] * rhoRatio;
    outForces[2] -= 180 * s[5] * rhoRatio;
    outForces[3] -= 1200 * s[10];
    outForces[4] -= 1200 * s[11];
    outForces[5] -= 1200 * s[12];
  } else {
    outForces[0] -= 12 * s[3] * rhoRatio;
    outForces[2] -= 12 * s[5] * rhoRatio;
  }
}

export function computeHoverSlamCollective(alt, vz, targetAlt = 12, mass = 4200, g = 9.80665) {
  const altError = targetAlt - alt;
  const desiredVz = Math.max(-6.5, Math.min(8.0, altError * 0.65));
  const vzError = desiredVz - vz;

  const kp = 1.8;
  const kd = 2.4;
  const accelCmd = g + kp * altError + kd * vzError;

  return Math.max(0.25, Math.min(1.65, accelCmd / g));
}

// Fixed-step game autopilot. The player chooses one of three lanes and two
// altitudes. The other aircraft leave in sequence and fly their own paths.
export const flightStep = 1 / 240;
export const laneSpan = 8;
export const altitudes = [8, 19];
export const beacons = [
  [0, 0], [-1, 0], [-1, 1], [1, 1],
  [0, 0], [1, 1], [-1, 0], [0, 1]
].map(([lane,high], i) => ({ lane, high, x:lane * laneSpan, y:altitudes[high], z:-96 - i * 62 }));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function createFlight() {
  const kernel = new AerospaceSimKernel(8);
  const f = {kernel, t:0, lane:0, high:0, passed:0, misses:0, hits:0, flash:0, result:''};
  const starts = [[0,0],[-16,-7],[16,-7],[-31,-16],[31,-16],[-46,-25],[46,-25],[-60,-34]];
  for(let i=0;i<8;i++) kernel.spawnBody(i,[starts[i][0],0,starts[i][1]],[1,0,0,0],4200,[8500,14000,9200]);
  const ctrl = {collective:1,pitch:0};
  const force = (id,s,out,m) => {
    const age = f.t - id * .43;
    if(age < 0.9) { out[1] = m*GRAVITY; return; }
    // Preserve a full rotor diameter between the lead's outer lanes and
    // the first pair of escorts. The outermost bird climbs over the roof.
    const alt = id === 7 ? 46 : id ? 14 + 4 * (id % 3) : altitudes[f.high];
    const x = id ? Math.sign(starts[id][0]) * (8 + 14 * Math.ceil(id/2)) : f.lane * laneSpan;
    const speed = age > 2.8 ? (id ? 12.3 + (id % 3)*.7 : 13.6) : 0;
    const ax = clamp(7*(x-s[0])-4.8*s[3],-16,16);
    const az = clamp((-speed-s[5])*2,-7.5,7.5);
    ctrl.collective = computeHoverSlamCollective(s[1],s[4],alt,m);
    ctrl.pitch = az/6;
    slaughterhouseForceCallback(id,s,out,m,ctrl);
    out[0] += m*ax;
    const pitch = -.09 * speed / 13.6 + .02*az;
    const roll = -.023*ax;
    out[3] += 8500*(30*(pitch-2*s[7])-8*s[10]);
    out[4] += 14000*(-60*s[8]-8*s[11]);
    out[5] += 9200*(30*(roll-2*s[9])-8*s[12]);
  };
  let remaining=0;
  f.step = (dt,c) => {
    if(f.result) return;
    if(c.pressLeft || c.pressRight) f.lane = clamp(f.lane + (c.pressRight?1:0) - (c.pressLeft?1:0),-1,1);
    if(c.pressAction) f.high ^= 1;
    remaining += dt;
    while(remaining>=flightStep && !f.result) {
      remaining-=flightStep;
      f.t+=flightStep;
      f.flash = Math.max(0,f.flash-flightStep);
      kernel.step(flightStep,force);
      const lead = kernel.state, gate = beacons[f.passed];
      if(lead[2] <= gate.z) {
        f.passed++;
        f.good = Math.hypot(lead[0]-gate.x, lead[1]-gate.y) <= 4.8;
        if(f.good) f.hits++;
        else f.misses++;
        f.flash=.8;
        if(f.misses>=3) f.result='lost';
        else if(f.passed===beacons.length) f.result='won';
      }
    }
  };
  f.status = () => {
    const target = beacons[f.passed], lead = kernel.state;
    let message;
    if (f.result) message = f.result==='won' ? 'Convoy through. Supplies inbound.' : 'Three beacons missed. Signal lost.';
    else if (f.flash>.28) message = f.good ? 'Beacon clear' : 'Missed • '+(3-f.misses)+' strikes left';
    else {
      const move = target.lane - f.lane;
      const shift = move < 0 ? 'Left' : move > 0 ? 'Right' : 'On lane';
      const height = target.high === f.high ? (f.high?'High':'Low') : f.high?'Lower':'Climb';
      message = shift+(Math.abs(move)>1?' ×2':'')+' · '+height+' · '+Math.ceil(lead[2]-target.z)+' m';
    }
    return {progress:f.passed/beacons.length, metric:f.hits+' / 8', message, result:f.result};
  };
  return f;
}
