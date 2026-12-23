/**
 * ============================================================================
 * BLUEBACK 3D ENGINE // AXIOM HYPER-GEODESIC CORE v9.0 ("TRANSCENDENT")
 * Kansas City: Truth Ave Relay — first-person player dynamics.
 *
 * Merges Howard's three specs into one solver:
 *  - AxiomPlayerDynamics v2.0  sprint, momentum slide, coyote time, jump buffer
 *  - AxiomPlayerDynamics v2.5  wall-run, wall-kick, Hooke's-law grapple tether,
 *                              walkable rooftops, ledge mantle / parkour vault
 *  - AxiomHyperGeodesicCore v9 Q64.64 fixed-point state, 240 Hz locked sub-ticks,
 *                              WGS84 geodesic projection, spatial-hash broadphase,
 *                              Howard's 11500K singularity field (time dilation,
 *                              frame drag, Doppler), 4096-frame telemetry ring and
 *                              rolling FNV-1a chain-of-custody hash
 *
 * Pure ES module (no Three.js) so the solver runs and is tested in Node.
 * Convention: pos.y is the runner's eye anchor = feet + 1.75 m.
 * ============================================================================
 */

const Q64_SHIFT = 64n;
const Q64_HALF = 1n << 63n;
const Q64_SCALE = 18446744073709551616; // 2^64
export const SUBTICKS_HZ = 240;
export const FIXED_DT = 1.0 / SUBTICKS_HZ;
export const MAX_FRAME = 0.05;          // longer frames are cut here, so nobody is caught while the tab was hidden
export const SEAL_TICKS = SUBTICKS_HZ;  // one sealed block a second
export const TICK_BYTES = 144;          // tick, position x/y/z and velocity x/y/z (128-bit each), 5 float64
export const EYE = 1.75;

// WGS84 ellipsoid (legacy game origin, KCMO)
const WGS84_A = 6378137.0;
const WGS84_F = 1.0 / 298.257223563;
const WGS84_E2 = WGS84_F * (2.0 - WGS84_F);
const DEG2RAD = Math.PI / 180.0;

export const KCMO_GEODESIC_ANCHOR = Object.freeze({ lat: 39.106800, lon: -94.555800, alt: 268.4 });

// 128-bit Q64.64 fixed-point primitives (BigInt)
export const Q64 = Object.freeze({
  fromFloat(x) {
    if (!Number.isFinite(x)) return 0n;
    const whole = Math.trunc(x);
    const frac = x - whole;
    return (BigInt(whole) << Q64_SHIFT) + BigInt(Math.round(frac * Q64_SCALE));
  },
  toFloat(q) {
    const whole = Number(q >> Q64_SHIFT);
    const frac = Number(q & 0xFFFFFFFFFFFFFFFFn) / Q64_SCALE;
    return whole + frac;
  },
  mul(a, b) { return (a * b + Q64_HALF) >> Q64_SHIFT; },
  add(a, b) { return a + b; },
  sub(a, b) { return a - b; },
});

/** Exact WGS84 radii of curvature at the KCMO anchor and the local-tangent-plane projection. */
export function makeGeodesic(anchor = KCMO_GEODESIC_ANCHOR) {
  const sinLat = Math.sin(anchor.lat * DEG2RAD);
  const denom = Math.sqrt(1.0 - WGS84_E2 * sinLat * sinLat);
  const N = WGS84_A / denom;                               // prime vertical
  const M = (WGS84_A * (1.0 - WGS84_E2)) / (denom * denom * denom); // meridional
  const cosLat = Math.cos(anchor.lat * DEG2RAD);
  return {
    N, M,
    toMeters(lat, lon) {
      return { x: (lon - anchor.lon) * DEG2RAD * N * cosLat, z: -(lat - anchor.lat) * DEG2RAD * M };
    },
    toLatLon(x, z) {
      return { lat: anchor.lat + (-z / M) / DEG2RAD, lon: anchor.lon + (x / (N * cosLat)) / DEG2RAD };
    },
  };
}

/** Planckian blackbody colour (3200K amber -> 6800K cyan-white -> 11500K violet-white). 0..1 RGB. */
export function blackbodyRGB(kelvin) {
  const t = Math.max(1000, Math.min(40000, kelvin)) / 100.0;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681631;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }
  const c = (v) => Math.max(0, Math.min(255, v)) / 255;
  return { r: c(r), g: c(g), b: c(b) };
}

/**
 * Zero-allocation spatial hash broadphase. Each collider may cover many cells,
 * so cells hold entry nodes (collider id + next) rather than one link per collider.
 */
export class SpatialManifoldIndex {
  constructor(cellSizeM = 32.0, tableSize = 4096, maxEntries = 131072) {
    this.cellSize = cellSizeM;
    this.tableSize = tableSize;
    this.head = new Int32Array(tableSize).fill(-1);
    this.entryCollider = new Int32Array(maxEntries);
    this.entryNext = new Int32Array(maxEntries);
    this.entries = 0;
    this.colliders = [];
    this.stamp = new Uint32Array(0);
    this.query = 0;
  }
  clear() { this.head.fill(-1); this.entries = 0; this.colliders.length = 0; }
  /** Forget colliders that match, e.g. a district left behind. */
  removeWhere(gone) { const keep = this.colliders.filter((c) => !gone(c)); if (keep.length === this.colliders.length) return; this.clear(); this.stamp.fill(0); this.query = 0; for (const c of keep) this.insert(c); }
  _hash(cx, cz) { return (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) & (this.tableSize - 1); }
  insert(aabb) {
    const id = this.colliders.length;
    this.colliders.push(aabb);
    const s = this.cellSize;
    for (let cx = Math.floor(aabb.minX / s); cx <= Math.floor(aabb.maxX / s); cx++) {
      for (let cz = Math.floor(aabb.minZ / s); cz <= Math.floor(aabb.maxZ / s); cz++) {
        if (this.entries >= this.entryCollider.length) return;
        const h = this._hash(cx, cz), e = this.entries++;
        this.entryCollider[e] = id; this.entryNext[e] = this.head[h]; this.head[h] = e;
      }
    }
  }
  /** Fills outList with unique colliders near (x, z). */
  queryRadius(x, z, r, outList) {
    outList.length = 0;
    if (this.stamp.length < this.colliders.length) this.stamp = new Uint32Array(this.colliders.length + 256);
    const q = ++this.query, s = this.cellSize;
    for (let cx = Math.floor((x - r) / s); cx <= Math.floor((x + r) / s); cx++) {
      for (let cz = Math.floor((z - r) / s); cz <= Math.floor((z + r) / s); cz++) {
        for (let e = this.head[this._hash(cx, cz)]; e !== -1; e = this.entryNext[e]) {
          const id = this.entryCollider[e];
          if (this.stamp[id] === q) continue;
          this.stamp[id] = q; outList.push(this.colliders[id]);
        }
      }
    }
    return outList;
  }
}

export function rayAABB(ox, oy, oz, dx, dy, dz, minX, minY, minZ, maxX, maxY, maxZ) {
  let tmin = -Infinity, tmax = Infinity;
  if (Math.abs(dx) > 1e-6) { const a = (minX - ox) / dx, b = (maxX - ox) / dx; tmin = Math.max(tmin, Math.min(a, b)); tmax = Math.min(tmax, Math.max(a, b)); }
  else if (ox < minX || ox > maxX) return null;
  if (Math.abs(dy) > 1e-6) { const a = (minY - oy) / dy, b = (maxY - oy) / dy; tmin = Math.max(tmin, Math.min(a, b)); tmax = Math.min(tmax, Math.max(a, b)); }
  else if (oy < minY || oy > maxY) return null;
  if (Math.abs(dz) > 1e-6) { const a = (minZ - oz) / dz, b = (maxZ - oz) / dz; tmin = Math.max(tmin, Math.min(a, b)); tmax = Math.min(tmax, Math.max(a, b)); }
  else if (oz < minZ || oz > maxZ) return null;
  return tmax >= Math.max(0, tmin) ? Math.max(0, tmin) : null;
}

/**
 * Main transcendent first-person solver.
 * spec: walkSpeed, sprintSpeed, jumpImpulse, grappleRange, staminaMax,
 *       tetherResist (0..1), cornerBreak (bool), sprintMult
 */
export class AxiomHyperGeodesicCore {
  constructor(spec = {}) {
    this.pos = { x: Q64.fromFloat(0), y: Q64.fromFloat(EYE), z: Q64.fromFloat(4) };
    this.vel = { x: 0n, y: 0n, z: 0n };
    this.geo = makeGeodesic(spec.anchor);

    // Standard PC FPS tuning (Howard's StandardPCMovement): no catapult — speed always settles to a target, in the air too.
    // EngineFeelCore tuning (supersedes StandardPCMovement numbers)
    this.walkSpeed = spec.walkSpeed || 7.8;      // m/s
    this.sprintSpeed = spec.sprintSpeed || 13.2; // m/s (Left Shift, moving forward)
    this.crouchSpeed = spec.crouchSpeed || 4.2;  // m/s (C / Left Ctrl)
    this.slideBoost = 15.5;                      // momentum slide: crouch while sprinting
    this.sprintMult = 1.0;                // store upgrades (Kinetic Carbon Runners)
    this.jumpImpulse = spec.jumpImpulse || 8.6;  // m/s upward
    this.baseGravity = 25.0;              // m/s²
    this.grip = 1;                        // the real street underfoot: 1 dry, less on wet, snow and ice (kc-ground.js)
    this.asphaltFriction = 11.5;          // (slide drag only)
    this.groundAccel = spec.cornerBreak ? 20.0 : 16.0; // snappy PC response; Marcus: Corner Break turns sharper
    this.airAccel = 5.5;                  // mid-air steering
    this.crouchEye = 0.98; this.crouching = false; this.stepHeight = 0.45;
    this.speedBuff = 1;                   // stim / blade sprint boost
    // camera feel springs (critically damped): landing compression, strafe roll; sprint FOV kick
    this.landSpring = { v: 0, x: 0 }; this.prevPose = null;
    this.staminaMax = spec.staminaMax || 100;
    this.staminaRegenMult = 1.0;
    this.tetherResist = spec.tetherResist || 0;
    this.tetherRate = 5.0;

    this.yaw = 0; this.pitch = 0; this.roll = 0;
    this.eyeHeight = EYE; this.stridePhase = 0;

    this.grounded = true; this.coyoteTime = 0; this.jumpBuffer = 0; this.slideTime = 0; this.vaultCooldown = 0;
    this.wallRunning = false; this.wallNormal = { x: 0, z: 0 }; this.wallSide = 0; this.wallTimer = 0; this.wallCooldown = 0;
    this.maxWallRunTime = 2.4;

    this.grappleActive = false; this.grappleAnchor = { x: 0, y: 0, z: 0 }; this.grappleLength = 0;
    this.grappleRange = spec.grappleRange || 42.0;
    this.grappleWinch = 11.0;             // m/s reel-in (Titan-Carbon Winch Mk.II: 18)
    this._grappleWasHeld = false;

    this.howardPos = { x: 0, y: 0, z: -65 }; this.howardVel = { x: 0, y: 0, z: 0 };
    this.howardActive = false; this.howardKelvin = 3200.0;
    this.timeDilationFactor = 1.0; this.frameDragShear = { x: 0, z: 0 }; this.dopplerShift = 0.0; this.howardShear = 0;

    this.stamina = this.staminaMax; this.adrenaline = 0.0;
    this.soulTetherIntegrity = 100.0;

    this.ringCapacity = 4096; this.ringStride = 12;
    this.ringBuffer = new Float64Array(this.ringCapacity * this.ringStride);
    this.tick = 0; this.accumulator = 0;
    this.stateChainHash = 0x811c9dc5;
    this.skippedTicks = 0; this._skipDebt = 0; // simulation steps cut from long frames (tab switches, stalls)
    this.health = 100;                  // mirrored in by the game so the record covers it
    // One tick as raw bytes, and the block being filled for the next SHA-256 seal (truth-ave-seal.js). Allocated once.
    this._rec = new ArrayBuffer(TICK_BYTES); this._recBig = new BigInt64Array(this._rec); this._recF64 = new Float64Array(this._rec); this._recU32 = new Uint32Array(this._rec); this._recU8 = new Uint8Array(this._rec);
    this._block = new Uint8Array(TICK_BYTES * SEAL_TICKS); this._blockTicks = 0; this.onBlock = null;

    this.spatialIndex = new SpatialManifoldIndex(32.0, 4096);
    this._nearby = [];
    this.dynamic = [];                  // moving platforms (KC Streetcar, RideKC MAX): {minX,maxX,minZ,maxZ,maxY,vx,vz}
    this.standingOn = null;             // the moving roof under the runner, if any
    this.phaseThrough = false;          // Play-as-Howard: buildings don't stop him
    this.lastLanding = 0;               // impact speed of the last hard landing (stumble cue)
  }

  setPosition(x, z, feetY = 0) {
    this.pos.x = Q64.fromFloat(x); this.pos.y = Q64.fromFloat(feetY + EYE); this.pos.z = Q64.fromFloat(z);
    this.vel.x = this.vel.y = this.vel.z = 0n; this._px = undefined; // teleports don't smear
  }
  get x() { return Q64.toFloat(this.pos.x); }
  get y() { return Q64.toFloat(this.pos.y); }
  get z() { return Q64.toFloat(this.pos.z); }

  indexWorldColliders(colliders) {
    this.spatialIndex.clear();
    for (let i = 0; i < colliders.length; i++) this.spatialIndex.insert(colliders[i]);
  }
  addCollider(c) { this.spatialIndex.insert(c); }

  geodesicToMeters(lat, lon) { return this.geo.toMeters(lat, lon); }
  metersToGeodesic(x, z) { return this.geo.toLatLon(x, z); }
  computeBlackbodyRGB(k) { return blackbodyRGB(k); }

  fireGrapple() {
    const ox = this.x, oy = this.y, oz = this.z;
    const cosP = Math.cos(this.pitch);
    const dx = -Math.sin(this.yaw) * cosP, dy = Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cosP;
    const list = this.spatialIndex.queryRadius(ox, oz, this.grappleRange, this._nearby);
    let bestT = this.grappleRange, hit = null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.noGrapple) continue;
      const t = rayAABB(ox, oy, oz, dx, dy, dz, c.minX, 0, c.minZ, c.maxX, c.maxY || 22, c.maxZ);
      if (t !== null && t > 1.8 && t < bestT) { bestT = t; hit = { x: ox + dx * t, y: oy + dy * t, z: oz + dz * t }; }
    }
    if (hit && this.stamina >= 8.0) {
      this.grappleActive = true; this.grappleAnchor = hit; this.grappleLength = bestT * 0.86;
      this.wallRunning = false; this.grounded = false; this.stamina -= 8.0;
      return true;
    }
    return false;
  }
  releaseGrapple() {
    if (!this.grappleActive) return;
    this.grappleActive = false;
    const vy = Q64.toFloat(this.vel.y);
    if (vy > 1.0) this.vel.y = Q64.fromFloat(vy); // let go and fall naturally (no slingshot boost)
  }

  /** frameDt seconds; input {forward,right,sprint,jumpPressed,jumpHeld,slide,grappleHeld}; howardState {pos,vel,kelvin,active} */
  step(frameDt, input, howardState) {
    if (howardState) {
      this.howardPos = howardState.pos; this.howardVel = howardState.vel || { x: 0, y: 0, z: 0 };
      this.howardKelvin = howardState.kelvin || 6800; this.howardActive = !!howardState.active;
    }
    this.skip(frameDt - MAX_FRAME); this.accumulator += Math.min(frameDt, MAX_FRAME);
    while (this.accumulator >= FIXED_DT) { this._integrate240Hz(input); this.accumulator -= FIXED_DT; }
    return this.getHyperTelemetry();
  }

  /** Time the game deliberately does not simulate. Counted, never hidden. */
  skip(seconds) {
    if (!(seconds > 0)) return;
    this._skipDebt += seconds / FIXED_DT; const n = Math.floor(this._skipDebt + 1e-6);
    this._skipDebt = Math.max(0, this._skipDebt - n); this.skippedTicks += n;
  }

  /** Hand over whatever is waiting for a seal (called every second, and at the end of a run). */
  flushBlock() {
    if (this._blockTicks && this.onBlock) this.onBlock(this._block.slice(0, this._blockTicks * TICK_BYTES));
    this._blockTicks = 0;
  }

  _integrate240Hz(input) {
    this.tick++;
    this._px = this.x; this._py = this.y; this._pz = this.z;
    const px = this.x, py = this.y, pz = this.z;
    let vx = Q64.toFloat(this.vel.x), vy = Q64.toFloat(this.vel.y), vz = Q64.toFloat(this.vel.z);

    // 1. Howard's 11500K singularity field: adrenaline, time dilation, Kerr frame drag, Doppler, soul tether
    const hx = this.howardPos.x - px, hz = this.howardPos.z - pz;
    const hDist = Math.max(0.5, Math.hypot(hx, hz));
    const thermal = Math.max(0, (this.howardKelvin - 3200) / 8300);
    if (this.howardActive && hDist < 32.0) {
      const prox = 1 - hDist / 32;
      this.adrenaline = Math.min(1, this.adrenaline + prox * 2.2 * FIXED_DT);
      const rs = 2.4 * (0.4 + thermal * 0.6);
      this.timeDilationFactor = Math.sqrt(Math.max(0.25, 1 - rs / Math.max(rs + 0.2, hDist)));
      this.howardShear = hDist < 10 ? Math.pow(1 - hDist / 10, 1.5) * 0.40 : 0;
      if (hDist < 12) {
        const pull = Math.pow(1 - hDist / 12, 1.6) * (3.5 + thermal * 5.0);
        const nx = hx / hDist, nz = hz / hDist;
        this.frameDragShear.x = nx * pull - nz * pull * 0.35;
        this.frameDragShear.z = nz * pull + nx * pull * 0.35;
        this.soulTetherIntegrity = Math.max(0, this.soulTetherIntegrity - (12 - hDist) * this.tetherRate * (1 - this.tetherResist) * FIXED_DT);
      } else { this.frameDragShear.x = 0; this.frameDragShear.z = 0; }
      const rvx = (this.howardVel.x || 0) - vx, rvz = (this.howardVel.z || 0) - vz;
      this.dopplerShift = Math.max(-1, Math.min(1, -(rvx * hx / hDist + rvz * hz / hDist) / 25));
    } else {
      this.adrenaline = Math.max(0, this.adrenaline - 0.3 * FIXED_DT);
      this.timeDilationFactor = 1; this.howardShear = 0;
      this.frameDragShear.x = 0; this.frameDragShear.z = 0; this.dopplerShift = 0;
      this.soulTetherIntegrity = Math.min(100, this.soulTetherIntegrity + 4.0 * FIXED_DT);
    }
    const dt = FIXED_DT * this.timeDilationFactor;

    // 2. Timers and grapple edge detection
    if (this.grounded) { this.coyoteTime = 0.12; this.wallRunning = false; this.wallTimer = 0; }
    else this.coyoteTime = Math.max(0, this.coyoteTime - dt);
    if (input.jumpPressed) this.jumpBuffer = 0.15; else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.vaultCooldown > 0) this.vaultCooldown -= dt;
    if (this.wallCooldown > 0) this.wallCooldown -= dt;
    const gHeld = !!input.grappleHeld;
    if (gHeld && !this._grappleWasHeld && !this.grappleActive) this.fireGrapple();
    else if (!gHeld && this.grappleActive) this.releaseGrapple();
    this._grappleWasHeld = gHeld;

    // 3. Wish vector
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    let wishX = -sinY * (input.forward || 0) + cosY * (input.right || 0);
    let wishZ = -cosY * (input.forward || 0) - sinY * (input.right || 0);
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1e-5) { wishX /= wishLen; wishZ /= wishLen; }

    // 4. Biometric stamina curve
    const crouchHeld = !!(input.crouch || input.slide);
    const sprinting = !!input.sprint && (input.forward || 0) > 0.1 && !crouchHeld && this.stamina > 2 && this.slideTime <= 0;
    if (sprinting || this.wallRunning) {
      const burn = (this.wallRunning ? 12.0 : 16.0) * (1 - this.adrenaline * 0.35) * (100 / this.staminaMax);
      this.stamina = Math.max(0, this.stamina - burn * this.staminaMax / 100 * dt);
    } else if (!this.grappleActive) {
      this.stamina = Math.min(this.staminaMax, this.stamina + (this.grounded ? 18.0 : 8.0) * this.staminaRegenMult * dt);
    }

    const nearby = this.phaseThrough ? (this._nearby.length = 0, this._nearby) : this.spatialIndex.queryRadius(px, pz, 14.0, this._nearby);
    for (let i = 0; i < this.dynamic.length; i++) { const d = this.dynamic[i]; if (Math.abs(d.minX - px) < 40 && Math.abs(d.minZ - pz) < 40) nearby.push(d); }

    // 5. Wall-run: tangential projection, reduced gravity, bank toward the brick
    if (!this.grounded && !this.grappleActive && this.wallCooldown <= 0 && wishLen > 0.2 && this.stamina > 5 && this.wallTimer < this.maxWallRunTime) {
      const wall = this._findWallNormal(px, pz, py, nearby);
      if (wall && Math.hypot(vx, vz) > 5.0) {
        if (!this.wallRunning) { this.wallRunning = true; vy = Math.max(vy, 0.5); }
        this.wallNormal = wall.normal; this.wallTimer += dt;
        this.wallSide = (wall.normal.x * cosY + wall.normal.z * -sinY) < 0 ? 1 : -1;
        const vn = vx * wall.normal.x + vz * wall.normal.z;
        vx -= wall.normal.x * vn; vz -= wall.normal.z * vn;
        vx += wishX * 38 * dt; vz += wishZ * 38 * dt;
        const cap = this.sprintSpeed * this.sprintMult * (1 - this.howardShear * 0.5), s = Math.hypot(vx, vz);
        if (s > cap) { vx = vx / s * cap; vz = vz / s * cap; }
        vy -= this.baseGravity * (0.28 + (this.wallTimer / this.maxWallRunTime) * 0.45) * dt;
      } else this.wallRunning = false;
    } else this.wallRunning = false;

    // 6. Grapple tether: Hooke spring-damper, winch, pendulum pump
    if (this.grappleActive) {
      if (input.sprint || input.jumpHeld) this.grappleLength = Math.max(3.0, this.grappleLength - this.grappleWinch * dt);
      const rx = this.grappleAnchor.x - px, ry = this.grappleAnchor.y - py, rz = this.grappleAnchor.z - pz;
      const d = Math.hypot(rx, ry, rz);
      if (d > 0.001) {
        const nx = rx / d, ny = ry / d, nz = rz / d;
        if (d > this.grappleLength) {
          const a = (d - this.grappleLength) * 48.0 - (vx * nx + vy * ny + vz * nz) * 4.8;
          vx += nx * a * dt; vy += ny * a * dt; vz += nz * a * dt;
        }
        vx += wishX * 24 * dt; vz += wishZ * 24 * dt;
      }
      vy -= this.baseGravity * 0.82 * dt;
    }

    // 7. Ground / slide / air
    if (!this.wallRunning && !this.grappleActive) {
      const horiz = Math.hypot(vx, vz);
      // momentum slide: press crouch while moving faster than 1.15× walk → 15.5 m/s burst that decays (exp −2.4/s), max 0.75 s
      if (crouchHeld && !this.crouching && this.grounded && horiz > this.walkSpeed * 1.15 && this.slideTime <= 0 && this.stamina >= 10) {
        this.slideTime = 0.75 / Math.max(0.5, this.grip); this.stamina -= 10; this.fovKick = 6;
        vx = vx / horiz * this.slideBoost; vz = vz / horiz * this.slideBoost;
      }
      if (!crouchHeld) this.slideTime = 0; // releasing crouch ends the slide
      this.crouching = crouchHeld;
      if (this.slideTime > 0) {
        this.slideTime -= dt;
        const drag = Math.exp(-2.4 * this.grip * dt);
        vx *= drag; vz *= drag;
      } else {
        // velocity blends toward wishDir × target speed (1 − e^(−k·dt)): ground k = 16, air k = 5.5
        const target = (crouchHeld ? this.crouchSpeed : sprinting ? this.sprintSpeed * this.sprintMult : this.walkSpeed) * this.speedBuff * (1 + this.adrenaline * 0.14) * (1 - this.howardShear);
        const k = 1 - Math.exp(-(this.grounded ? this.groundAccel * (this.grip < 1 ? this.grip * this.grip : 1) : this.airAccel) * dt);
        vx += (wishX * target - vx) * k; vz += (wishZ * target - vz) * k;
      }
      vy -= this.baseGravity * dt;
    }
    // Kerr frame drag
    vx += this.frameDragShear.x * dt; vz += this.frameDragShear.z * dt;

    // 8. Jump and wall-kick
    if (this.jumpBuffer > 0) {
      if (this.wallRunning) {
        vx += this.wallNormal.x * 5.0 + wishX * 1.5; vz += this.wallNormal.z * 5.0 + wishZ * 1.5;
        vy = this.jumpImpulse; this.wallRunning = false; this.wallCooldown = 0.28; this.jumpBuffer = 0;
      } else if (this.coyoteTime > 0) {
        vy = this.jumpImpulse * (1 - this.howardShear * 0.25); this.landSpring.v += -1.8;
        this.grounded = false; this.coyoteTime = 0; this.jumpBuffer = 0; this.slideTime = 0;
      }
    }

    // 9. Q64.64 integration, rooftop landing, wall slide, mantle (riding a moving roof carries you with it)
    const ride = this.standingOn && this.grounded ? this.standingOn : null;
    let nx = px + (vx + (ride ? ride.vx : 0)) * dt, ny = py + vy * dt, nz = pz + (vz + (ride ? ride.vz : 0)) * dt;
    this.standingOn = null;
    let onRoof = false;
    for (let i = 0; i < nearby.length; i++) {
      const c = nearby[i], roofY = (c.maxY || 20) + EYE;
      if (nx > c.minX && nx < c.maxX && nz > c.minZ && nz < c.maxZ && py >= roofY - 0.35 && ny <= roofY && vy <= 0) {
        if (!this.grounded && vy < -9) this.lastLanding = -vy; if (!this.grounded && vy < -3) this.landSpring.v += Math.max(-9, vy * 0.45);
        ny = roofY; vy = 0; this.grounded = true; onRoof = true; if (c.vx !== undefined) this.standingOn = c; break;
      }
    }
    let fx = px;
    const hx2 = this._hitsHorizontal(nx, pz, ny, nearby);
    if (!hx2) fx = nx;
    else if (hx2.maxY + EYE - ny <= this.stepHeight || (hx2.maxY + EYE - ny <= 1.25 && this.vaultCooldown <= 0 && wishLen > 0.2)) { ny = hx2.maxY + EYE; vy = 0; this.vaultCooldown = 0.45; fx = nx; }
    else vx = 0;
    let fz = pz;
    const hz2 = this._hitsHorizontal(fx, nz, ny, nearby);
    if (!hz2) fz = nz;
    else if (hz2.maxY + EYE - ny <= this.stepHeight || (hz2.maxY + EYE - ny <= 1.25 && this.vaultCooldown <= 0 && wishLen > 0.2)) { ny = hz2.maxY + EYE; vy = 0; this.vaultCooldown = 0.45; fz = nz; }
    else vz = 0;
    if (!onRoof) {
      if (ny <= EYE) {
        if (!this.grounded && vy < -9) this.lastLanding = -vy; if (!this.grounded && vy < -3) this.landSpring.v += Math.max(-9, vy * 0.45);
        ny = EYE; vy = 0; this.grounded = true;
      } else this.grounded = false;
    }
    for (let i = 0; i < this.dynamic.length; i++) {
      const d = this.dynamic[i];
      if (fx > d.minX && fx < d.maxX && fz > d.minZ && fz < d.maxZ && ny - EYE < d.maxY - 0.15) {
        const ex = [d.minX - fx, d.maxX - fx, d.minZ - fz, d.maxZ - fz], ab = ex.map(Math.abs), k = ab.indexOf(Math.min(...ab));
        if (k < 2) fx += ex[k] + (k ? 0.05 : -0.05); else fz += ex[k] + (k === 3 ? 0.05 : -0.05);
      }
    }
    this.pos.x = Q64.fromFloat(fx); this.pos.y = Q64.fromFloat(ny); this.pos.z = Q64.fromFloat(fz);
    this.vel.x = Q64.fromFloat(vx); this.vel.y = Q64.fromFloat(vy); this.vel.z = Q64.fromFloat(vz);

    // 10. Inertial camera: eye height, stride bob, bank roll
    this.eyeHeight += ((this.slideTime > 0 || (this.crouching && this.grounded) ? this.crouchEye : EYE) - this.eyeHeight) * Math.min(1, 18 * dt);
    { const sp = this.landSpring; sp.v = (sp.v + (0 - sp.x) * 220 * dt) * Math.exp(-20 * dt); sp.x += sp.v * dt; }
    this.fovKick = Math.max(0, (this.fovKick || 0) - 12 * dt);
    const speed = Math.hypot(vx, vz);
    if (this.grounded && speed > 0.5 && this.slideTime <= 0) this.stridePhase += speed * 1.45 * dt;
    const targetRoll = this.wallRunning ? this.wallSide * 0.25 : (this.slideTime > 0 ? -0.045 : -(input.right || 0) * 0.018);
    this.roll += (targetRoll - this.roll) * 12 * dt;

    this._commitTelemetry(speed);
  }

  _findWallNormal(px, pz, py, list) {
    const r = 1.15;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (py - 1.5 > (c.maxY || 20)) continue;
      if (pz > c.minZ && pz < c.maxZ) {
        if (Math.abs(px - c.minX) < r) return { normal: { x: -1, z: 0 } };
        if (Math.abs(px - c.maxX) < r) return { normal: { x: 1, z: 0 } };
      }
      if (px > c.minX && px < c.maxX) {
        if (Math.abs(pz - c.minZ) < r) return { normal: { x: 0, z: -1 } };
        if (Math.abs(pz - c.maxZ) < r) return { normal: { x: 0, z: 1 } };
      }
    }
    return null;
  }
  _hitsHorizontal(px, pz, py, list) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i], maxY = c.maxY || 20;
      if (px > c.minX && px < c.maxX && pz > c.minZ && pz < c.maxZ && py - EYE < maxY - 0.15) return { maxY };
    }
    return null;
  }

  _commitTelemetry(speed) {
    const slot = (this.tick % this.ringCapacity) * this.ringStride, b = this.ringBuffer;
    // The whole state: every bit of position and velocity on all three axes, plus stamina, tether, adrenaline, health.
    const B = this._recBig, F = this._recF64, U = this._recU32, p = this.pos, v = this.vel;
    B[0] = BigInt(this.tick);
    B[1] = p.x; B[2] = p.x >> 64n; B[3] = p.y; B[4] = p.y >> 64n; B[5] = p.z; B[6] = p.z >> 64n;
    B[7] = v.x; B[8] = v.x >> 64n; B[9] = v.y; B[10] = v.y >> 64n; B[11] = v.z; B[12] = v.z >> 64n;
    F[13] = this.stamina; F[14] = this.soulTetherIntegrity; F[15] = this.adrenaline; F[16] = this.health; F[17] = this.skippedTicks;
    let h = this.stateChainHash; for (let i = 0; i < U.length; i++) h = Math.imul(h ^ U[i], 0x01000193);
    this.stateChainHash = h >>> 0;
    this._block.set(this._recU8, this._blockTicks++ * TICK_BYTES); if (this._blockTicks === SEAL_TICKS) this.flushBlock();
    b[slot] = this.tick; b[slot + 1] = this.x; b[slot + 2] = this.y; b[slot + 3] = this.z;
    b[slot + 4] = speed; b[slot + 5] = this.stamina; b[slot + 6] = this.adrenaline; b[slot + 7] = this.timeDilationFactor;
    b[slot + 8] = this.dopplerShift; b[slot + 9] = this.soulTetherIntegrity; b[slot + 10] = this.howardKelvin; b[slot + 11] = this.stateChainHash;
  }

  getHyperTelemetry() {
    // render between the last two physics substeps (no micro-jitter at 144 Hz+)
    const a = this._px === undefined ? 1 : Math.min(1, this.accumulator / FIXED_DT);
    const x = this._px === undefined ? this.x : this._px + (this.x - this._px) * a;
    const y = this._px === undefined ? this.y : this._py + (this.y - this._py) * a;
    const z = this._px === undefined ? this.z : this._pz + (this.z - this._pz) * a;
    const speed = Math.hypot(Q64.toFloat(this.vel.x), Q64.toFloat(this.vel.z));
    const gps = this.metersToGeodesic(x, z);
    const bob = this.grounded && this.slideTime <= 0;
    const bobY = bob ? Math.sin(this.stridePhase) * 0.045 : 0, bobX = bob ? Math.cos(this.stridePhase * 0.5) * 0.025 : 0;
    return {
      pose: {
        x: x + Math.cos(this.yaw) * bobX, y: (y - EYE) + this.eyeHeight + bobY + this.landSpring.x * 0.045, z: z - Math.sin(this.yaw) * bobX,
        feetY: y - EYE, yaw: this.yaw, pitch: this.pitch, roll: this.roll,
        // sprint FOV kick past 85% of sprint speed, plus slide kick and Howard's time dilation
        fov: 75 + Math.min(20, Math.max(0, (speed / this.sprintSpeed - 0.85) * 24) + (this.fovKick || 0) + (1 - this.timeDilationFactor) * 18 + (this.grappleActive ? 5 : 0)),
      },
      geodesic: { lat: gps.lat, lon: gps.lon, q64HexX: '0x' + this.pos.x.toString(16), q64HexZ: '0x' + this.pos.z.toString(16) },
      relativity: { timeDilation: this.timeDilationFactor, dopplerShift: this.dopplerShift, blackbodyRGB: blackbodyRGB(this.howardKelvin), howardKelvin: this.howardKelvin, shear: this.howardShear },
      biometrics: {
        speedMps: speed, stamina: this.stamina, staminaMax: this.staminaMax, adrenaline: this.adrenaline, soulTether: this.soulTetherIntegrity,
        grounded: this.grounded, sliding: this.slideTime > 0, wallRunning: this.wallRunning, grappleActive: this.grappleActive,
        grappleAnchor: this.grappleActive ? { ...this.grappleAnchor } : null,
      },
      receipt: { tick: this.tick, skipped: this.skippedTicks, chainHashHex: '0x' + this.stateChainHash.toString(16).padStart(8, '0') },
    };
  }
}
