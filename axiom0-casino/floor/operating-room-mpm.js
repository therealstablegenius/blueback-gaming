// Soft-tissue solver for the Operating Room: zero-allocation MLS-MPM
// (moving least squares material point method) with Neo-Hookean elasticity,
// after the Taichi MPM88/VR-Doh pattern, as flat Float32Arrays.
// Runs in operating-room-worker.js. Domain is the [0, 2] cube.
export class SoftTissueMPM {
  constructor({ maxParticles = 8192, gridRes = 32, domainSize = 2, youngsModulus = 1.4e4, poissonsRatio = 0.4, gravity = 0, damping = 0.999 } = {}) {
    this.maxParticles = maxParticles; this.particleCount = 0;
    this.gridRes = gridRes; this.dx = domainSize / gridRes; this.invDx = 1 / this.dx;
    this.mu0 = youngsModulus / (2 * (1 + poissonsRatio));
    this.lambda0 = (youngsModulus * poissonsRatio) / ((1 + poissonsRatio) * (1 - 2 * poissonsRatio));
    this.gravity = gravity; this.damping = damping;
    this.particleMass = 1; this.particleVol = this.dx ** 3;           // one particle per cell
    this.pos = new Float32Array(maxParticles * 3);
    this.vel = new Float32Array(maxParticles * 3);
    this.C = new Float32Array(maxParticles * 9);
    this.F = new Float32Array(maxParticles * 9);
    this.grid = new Float32Array(gridRes ** 3 * 4);
    this.w = new Float32Array(9);                                      // scratch B-spline weights
    this.toolPos = new Float32Array(3); this.toolVel = new Float32Array(3);
    this.toolRadius = 0.1; this.toolActive = false; this.toolGrab = false;
  }

  addParticle(x, y, z) {
    if (this.particleCount >= this.maxParticles) return -1;
    const i = this.particleCount++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.F[i * 9] = 1; this.F[i * 9 + 4] = 1; this.F[i * 9 + 8] = 1;
    return i;
  }

  step(dt = 1e-3, substeps = 8) {
    for (let s = 0; s < substeps; s++) { this.grid.fill(0); this.p2g(dt); this.gridUpdate(dt); this.g2p(dt); }
  }

  weights(fx, fy, fz) {
    const w = this.w;
    w[0] = 0.5 * (1.5 - fx) ** 2; w[1] = 0.75 - (fx - 1) ** 2; w[2] = 0.5 * (fx - 0.5) ** 2;
    w[3] = 0.5 * (1.5 - fy) ** 2; w[4] = 0.75 - (fy - 1) ** 2; w[5] = 0.5 * (fy - 0.5) ** 2;
    w[6] = 0.5 * (1.5 - fz) ** 2; w[7] = 0.75 - (fz - 1) ** 2; w[8] = 0.5 * (fz - 0.5) ** 2;
  }

  p2g(dt) {
    const { pos, vel, C, F, grid, gridRes: N, invDx, dx, mu0, lambda0, particleMass: m, w } = this;
    const sf = -dt * this.particleVol * 4 * invDx * invDx;
    for (let p = 0; p < this.particleCount; p++) {
      const p3 = p * 3, p9 = p * 9;
      const gx = pos[p3] * invDx, gy = pos[p3 + 1] * invDx, gz = pos[p3 + 2] * invDx;
      const bx = Math.floor(gx - 0.5), by = Math.floor(gy - 0.5), bz = Math.floor(gz - 0.5);
      this.weights(gx - bx, gy - by, gz - bz);
      const f00 = F[p9], f01 = F[p9 + 1], f02 = F[p9 + 2], f10 = F[p9 + 3], f11 = F[p9 + 4], f12 = F[p9 + 5], f20 = F[p9 + 6], f21 = F[p9 + 7], f22 = F[p9 + 8];
      const J = f00 * (f11 * f22 - f12 * f21) - f01 * (f10 * f22 - f12 * f20) + f02 * (f10 * f21 - f11 * f20);
      const lj = lambda0 * Math.log(Math.max(0.2, Math.min(5, J)));
      // Kirchhoff stress: mu (F F^T - I) + lambda log(J) I
      const t00 = mu0 * (f00 * f00 + f01 * f01 + f02 * f02 - 1) + lj, t01 = mu0 * (f00 * f10 + f01 * f11 + f02 * f12), t02 = mu0 * (f00 * f20 + f01 * f21 + f02 * f22);
      const t11 = mu0 * (f10 * f10 + f11 * f11 + f12 * f12 - 1) + lj, t12 = mu0 * (f10 * f20 + f11 * f21 + f12 * f22), t22 = mu0 * (f20 * f20 + f21 * f21 + f22 * f22 - 1) + lj;
      const m00 = sf * t00 + m * C[p9], m01 = sf * t01 + m * C[p9 + 1], m02 = sf * t02 + m * C[p9 + 2];
      const m10 = sf * t01 + m * C[p9 + 3], m11 = sf * t11 + m * C[p9 + 4], m12 = sf * t12 + m * C[p9 + 5];
      const m20 = sf * t02 + m * C[p9 + 6], m21 = sf * t12 + m * C[p9 + 7], m22 = sf * t22 + m * C[p9 + 8];
      const vx = vel[p3], vy = vel[p3 + 1], vz = vel[p3 + 2];
      for (let i = 0; i < 3; i++) {
        const ix = bx + i; if (ix < 0 || ix >= N) continue;
        for (let j = 0; j < 3; j++) {
          const iy = by + j; if (iy < 0 || iy >= N) continue;
          for (let k = 0; k < 3; k++) {
            const iz = bz + k; if (iz < 0 || iz >= N) continue;
            const wt = w[i] * w[3 + j] * w[6 + k];
            const dpx = (ix - gx) * dx, dpy = (iy - gy) * dx, dpz = (iz - gz) * dx;
            const c = ((ix * N + iy) * N + iz) * 4;
            grid[c] += wt * (m * vx + m00 * dpx + m01 * dpy + m02 * dpz);
            grid[c + 1] += wt * (m * vy + m10 * dpx + m11 * dpy + m12 * dpz);
            grid[c + 2] += wt * (m * vz + m20 * dpx + m21 * dpy + m22 * dpz);
            grid[c + 3] += wt * m;
          }
        }
      }
    }
  }

  gridUpdate(dt) {
    const { grid, gridRes: N, dx, toolPos: tp, toolVel: tv, toolRadius: r, toolActive, toolGrab } = this;
    const pad = 2, r2 = r * r;
    for (let ix = 0; ix < N; ix++) for (let iy = 0; iy < N; iy++) for (let iz = 0; iz < N; iz++) {
      const c = ((ix * N + iy) * N + iz) * 4, mass = grid[c + 3];
      if (mass <= 1e-10) continue;
      let vx = grid[c] / mass, vy = grid[c + 1] / mass - this.gravity * dt, vz = grid[c + 2] / mass;
      if (toolActive) {
        const rx = ix * dx - tp[0], ry = iy * dx - tp[1], rz = iz * dx - tp[2], d2 = rx * rx + ry * ry + rz * rz;
        if (d2 < r2) {
          if (toolGrab) {                                   // retractor / probe holds the tissue it touches
            const a = 1 - Math.sqrt(d2) / r;
            vx += (tv[0] - vx) * a; vy += (tv[1] - vy) * a; vz += (tv[2] - vz) * a;
          } else if (d2 > 1e-12) {                          // instrument tip: tissue cannot pass into it
            const d = Math.sqrt(d2), nx = rx / d, ny = ry / d, nz = rz / d;
            const vn = (vx - tv[0]) * nx + (vy - tv[1]) * ny + (vz - tv[2]) * nz;
            if (vn < 0) { vx -= vn * nx; vy -= vn * ny; vz -= vn * nz; }
          }
        }
      }
      if (iy < pad) { vx = 0; vy = 0; vz = 0; }            // anchored base
      if (ix < pad && vx < 0) vx = 0; if (ix > N - pad - 1 && vx > 0) vx = 0;
      if (iy > N - pad - 1 && vy > 0) vy = 0;
      if (iz < pad && vz < 0) vz = 0; if (iz > N - pad - 1 && vz > 0) vz = 0;
      grid[c] = vx; grid[c + 1] = vy; grid[c + 2] = vz;
    }
  }

  g2p(dt) {
    const { pos, vel, C, F, grid, gridRes: N, invDx, dx, w, damping } = this;
    const sc = 4 * invDx * invDx;
    for (let p = 0; p < this.particleCount; p++) {
      const p3 = p * 3, p9 = p * 9;
      const gx = pos[p3] * invDx, gy = pos[p3 + 1] * invDx, gz = pos[p3 + 2] * invDx;
      const bx = Math.floor(gx - 0.5), by = Math.floor(gy - 0.5), bz = Math.floor(gz - 0.5);
      this.weights(gx - bx, gy - by, gz - bz);
      let nvx = 0, nvy = 0, nvz = 0, c00 = 0, c01 = 0, c02 = 0, c10 = 0, c11 = 0, c12 = 0, c20 = 0, c21 = 0, c22 = 0;
      for (let i = 0; i < 3; i++) {
        const ix = bx + i; if (ix < 0 || ix >= N) continue;
        for (let j = 0; j < 3; j++) {
          const iy = by + j; if (iy < 0 || iy >= N) continue;
          for (let k = 0; k < 3; k++) {
            const iz = bz + k; if (iz < 0 || iz >= N) continue;
            const wt = w[i] * w[3 + j] * w[6 + k];
            const dpx = (ix - gx) * dx, dpy = (iy - gy) * dx, dpz = (iz - gz) * dx;
            const c = ((ix * N + iy) * N + iz) * 4, gvx = grid[c], gvy = grid[c + 1], gvz = grid[c + 2];
            nvx += wt * gvx; nvy += wt * gvy; nvz += wt * gvz;
            const ws = wt * sc;
            c00 += ws * gvx * dpx; c01 += ws * gvx * dpy; c02 += ws * gvx * dpz;
            c10 += ws * gvy * dpx; c11 += ws * gvy * dpy; c12 += ws * gvy * dpz;
            c20 += ws * gvz * dpx; c21 += ws * gvz * dpy; c22 += ws * gvz * dpz;
          }
        }
      }
      vel[p3] = nvx * damping; vel[p3 + 1] = nvy * damping; vel[p3 + 2] = nvz * damping;
      pos[p3] += vel[p3] * dt; pos[p3 + 1] += vel[p3 + 1] * dt; pos[p3 + 2] += vel[p3 + 2] * dt;
      C[p9] = c00; C[p9 + 1] = c01; C[p9 + 2] = c02; C[p9 + 3] = c10; C[p9 + 4] = c11; C[p9 + 5] = c12; C[p9 + 6] = c20; C[p9 + 7] = c21; C[p9 + 8] = c22;
      const a00 = 1 + dt * c00, a01 = dt * c01, a02 = dt * c02, a10 = dt * c10, a11 = 1 + dt * c11, a12 = dt * c12, a20 = dt * c20, a21 = dt * c21, a22 = 1 + dt * c22;
      const f00 = F[p9], f01 = F[p9 + 1], f02 = F[p9 + 2], f10 = F[p9 + 3], f11 = F[p9 + 4], f12 = F[p9 + 5], f20 = F[p9 + 6], f21 = F[p9 + 7], f22 = F[p9 + 8];
      F[p9] = a00 * f00 + a01 * f10 + a02 * f20; F[p9 + 1] = a00 * f01 + a01 * f11 + a02 * f21; F[p9 + 2] = a00 * f02 + a01 * f12 + a02 * f22;
      F[p9 + 3] = a10 * f00 + a11 * f10 + a12 * f20; F[p9 + 4] = a10 * f01 + a11 * f11 + a12 * f21; F[p9 + 5] = a10 * f02 + a11 * f12 + a12 * f22;
      F[p9 + 6] = a20 * f00 + a21 * f10 + a22 * f20; F[p9 + 7] = a20 * f01 + a21 * f11 + a22 * f21; F[p9 + 8] = a20 * f02 + a21 * f12 + a22 * f22;
    }
  }
}
