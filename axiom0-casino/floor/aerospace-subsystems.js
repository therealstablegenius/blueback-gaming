/**
 * ============================================================================
 * BLUEBACK GAMING — NASA CML SUBSYSTEM SUITE (v4.1)
 * ============================================================================
 * Deterministic models for Reaction Wheels, Propellant Slosh, and IMU/Star
 * Tracker sensors. Zero dynamic heap allocation inside step().
 */

export class ReactionWheelArray {
  constructor(maxTorqueNm = 2.5, maxMomentumNms = 50.0) {
    this.maxTorque = maxTorqueNm;
    this.maxMomentum = maxMomentumNms;

    // Stored angular momentum per axis [Hx, Hy, Hz] (N·m·s)
    this.momentum = new Float64Array(3);
    // Applied reaction torque onto spacecraft body [Tx, Ty, Tz] (N·m)
    this.bodyTorque = new Float64Array(3);
  }

  step(cmdTorqueX, cmdTorqueY, cmdTorqueZ, dt) {
    for (let i = 0; i < 3; i++) {
      // Clamp motor torque command (no array built per call: step() allocates nothing)
      const cmd = i === 0 ? cmdTorqueX : i === 1 ? cmdTorqueY : cmdTorqueZ;
      let tau = Math.max(-this.maxTorque, Math.min(this.maxTorque, cmd));

      // Check wheel saturation ceiling
      const nextH = this.momentum[i] + tau * dt;
      if (nextH > this.maxMomentum) {
        tau = (this.maxMomentum - this.momentum[i]) / dt;
        this.momentum[i] = this.maxMomentum;
      } else if (nextH < -this.maxMomentum) {
        tau = (-this.maxMomentum - this.momentum[i]) / dt;
        this.momentum[i] = -this.maxMomentum;
      } else {
        this.momentum[i] = nextH;
      }

      // Newton's 3rd Law: wheel acceleration exerts equal/opposite torque on hull
      this.bodyTorque[i] = -tau;
    }
    return this.bodyTorque;
  }
}

export class PropellantSloshModel {
  constructor(fluidMassKg = 450.0, pendulumLengthM = 1.8, dampingRatio = 0.08) {
    this.mass = fluidMassKg;
    this.length = pendulumLengthM;
    this.zeta = dampingRatio;
    this.tankOffsetZ = -2.4; // Distance from dry Center of Mass (m)

    // Planar pendulum angles & rates [thetaX, thetaZ, omegaX, omegaZ]
    this.state = new Float64Array(4);
    this.sloshForce = new Float64Array(3);
    this.sloshTorque = new Float64Array(3);
  }

  step(accelX, accelY, accelZ, dt) {
    const gEff = Math.max(0.5, accelY + 9.80665);
    const omegaN = Math.sqrt(gEff / this.length);
    const c = 2.0 * this.zeta * omegaN;

    // Pendulum equations of motion driven by lateral vehicle acceleration
    const alphaX = -(omegaN * omegaN) * this.state[0] - c * this.state[2] - accelZ / this.length;
    const alphaZ = -(omegaN * omegaN) * this.state[1] - c * this.state[3] + accelX / this.length;

    this.state[2] += alphaX * dt;
    this.state[3] += alphaZ * dt;
    this.state[0] += this.state[2] * dt;
    this.state[1] += this.state[3] * dt;

    // Restoring force exerted on tank walls
    const fx = -this.mass * gEff * Math.sin(this.state[1]);
    const fz = this.mass * gEff * Math.sin(this.state[0]);

    this.sloshForce[0] = fx;
    this.sloshForce[1] = 0.0;
    this.sloshForce[2] = fz;

    // Cross-product torque r x F
    this.sloshTorque[0] = -this.tankOffsetZ * fz;
    this.sloshTorque[1] = 0.0;
    this.sloshTorque[2] = this.tankOffsetZ * fx;
  }
}

export class AerospaceSensorSuite {
  constructor(seed = 1337) {
    this._seed = seed >>> 0;
    this.gyroBias = new Float64Array([0.0002, -0.00015, 0.0001]);
    this.measuredOmega = new Float64Array(3);
    this.measuredQuat = new Float64Array([1.0, 0.0, 0.0, 0.0]);
  }

  // Deterministic Xorshift32 PRNG (repeatable across lockstep replays)
  _nextNoise() {
    let x = this._seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this._seed = x >>> 0;
    return (this._seed / 4294967296.0 - 0.5) * 2.0;
  }

  sampleSensors(trueState, noiseScale = 0.0015) {
    // Gyroscope output = true angular rate + drift bias + deterministic noise
    this.measuredOmega[0] = trueState[10] + this.gyroBias[0] + this._nextNoise() * noiseScale;
    this.measuredOmega[1] = trueState[11] + this.gyroBias[1] + this._nextNoise() * noiseScale;
    this.measuredOmega[2] = trueState[12] + this.gyroBias[2] + this._nextNoise() * noiseScale;

    // Star Tracker attitude quaternion
    this.measuredQuat[0] = trueState[6];
    this.measuredQuat[1] = trueState[7];
    this.measuredQuat[2] = trueState[8];
    this.measuredQuat[3] = trueState[9];
  }
}
