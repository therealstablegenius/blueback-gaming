// ============================================================================
// IN THE MARGIN — Mandingo Range simulation core.
// INTEGRATION NOTE: MandingoTerrainField, createMandingoTerrainMaterial and the
// sector physics solver below are adapted AS SOURCE TEXT from Howard's own kit,
// vendor/MandingoRangeSim.html (his supplied Three.js simulation kit). The kit's
// truncated unpkg importmap is NOT used — this module imports 'three', which the
// game's importmap resolves to the locally vendored Three.js r170 (the same
// version/build the other Blueback games use). Per Howard's instruction the kit
// has NOT been run/executed yet; this integration is source-text work, statically
// syntax-checked only, pending his run approval. See BUILD-REPORT.md.
// ============================================================================
import * as THREE from "./three.module.js";

// ----------------------------------------------------------------------------
// 1. DETERMINISTIC NOISE & MANDINGO OROGRAPHIC TERRAIN KERNEL (from the kit)
// ----------------------------------------------------------------------------
export class MandingoTerrainField {
  constructor(seed = 1337) {
    this.seed = seed;
    this.width = 2400;
    this.depth = 3600;
    this.segmentsX = 320;
    this.segmentsZ = 480;
  }

  hash(x, z) {
    let n = Math.sin(x * 127.1 + z * 311.7 + this.seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  noise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3.0 - 2.0 * fx);
    const uz = fz * fz * (3.0 - 2.0 * fz);
    const a = this.hash(ix, iz);
    const b = this.hash(ix + 1, iz);
    const c = this.hash(ix, iz + 1);
    const d = this.hash(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  // Ridged Multifractal for sharp granite/basalt escarpments
  ridgedFBM(x, z, octaves = 6) {
    let value = 0.0, amplitude = 0.5, frequency = 1.0, weight = 1.0;
    for (let i = 0; i < octaves; i++) {
      let n = 1.0 - Math.abs(this.noise(x * frequency, z * frequency) * 2.0 - 1.0);
      n = n * n * weight;
      weight = Math.max(0.0, Math.min(1.0, n * 2.0));
      value += n * amplitude;
      frequency *= 2.12;
      amplitude *= 0.48;
    }
    return value;
  }

  /** The ground you stand on is the ground that is drawn: heights are read off the same grid and triangles as the terrain mesh. */
  bake() {
    const nx = this.segmentsX + 1, nz = this.segmentsZ + 1, h = this.grid = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = this.shape(-this.width / 2 + i * this.width / this.segmentsX, -this.depth / 2 + j * this.depth / this.segmentsZ);
  }
  sample(x, z) {
    if (!this.grid) return this.shape(x, z);
    const u = THREE.MathUtils.clamp((x + this.width / 2) / this.width * this.segmentsX, 0, this.segmentsX - 1e-4), v = THREE.MathUtils.clamp((z + this.depth / 2) / this.depth * this.segmentsZ, 0, this.segmentsZ - 1e-4);
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, n = this.segmentsX + 1, h = this.grid, a = h[j * n + i], b = h[(j + 1) * n + i], c = h[(j + 1) * n + i + 1], d = h[j * n + i + 1];
    return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  }

  // Analytical elevation + sector zone classification
  shape(x, z) {
    const nx = x * 0.0014;
    const nz = z * 0.0014;

    // Base ridge spine running along Z with sinuous tectonic curve
    const spineX = Math.sin(z * 0.0018) * 260.0;
    const distFromSpine = Math.abs(x - spineX);
    const spineMask = Math.exp(-(distFromSpine * distFromSpine) / (2.0 * 440.0 * 440.0));

    // Three distinct massifs along Z:
    // Peak 1: Mt Truth (z ~ -1100) - Flat-topped sandstone plateaus & gorges
    // Peak 2: Mt Prospect (z ~ 0) - Razor-sharp ironstone crest
    // Peak 3: Loma Mansa (z ~ +1150) - Towering granite dome
    const p1 = Math.exp(-Math.pow((z + 1100) / 520, 2)) * 420;
    const p2 = Math.exp(-Math.pow((z - 0) / 480, 2)) * 560;
    const p3 = Math.exp(-Math.pow((z - 1150) / 550, 2)) * 680;

    const ridge = this.ridgedFBM(nx, nz, 6);
    const micro = this.noise(x * 0.035, z * 0.035) * 6.5;

    // Terraced sandstone step effect in Southern sector
    let rawHeight = (p1 + p2 + p3) * spineMask * (0.45 + 0.85 * ridge) + ridge * 140 * spineMask + micro;
    if (z < -550) {
      const terrace = Math.floor(rawHeight / 28) * 28;
      rawHeight = THREE.MathUtils.lerp(rawHeight, terrace, 0.35);
    }

    return Math.max(0, rawHeight);
  }

  getNormalAndSlope(x, z) {
    const eps = 1.2;
    const hL = this.sample(x - eps, z);
    const hR = this.sample(x + eps, z);
    const hD = this.sample(x, z - eps);
    const hU = this.sample(x, z + eps);
    const normal = new THREE.Vector3(hL - hR, 2.0 * eps, hD - hU).normalize();
    const slopeRad = Math.acos(THREE.MathUtils.clamp(normal.y, -1, 1));
    return { normal, slopeDeg: THREE.MathUtils.radToDeg(slopeRad) };
  }

  // Sector challenges — values from Howard's kit, with Nimba friction set to
  // μ = 0.22 per Howard's stated spec (the kit source listed 0.28 in this
  // function; Howard's brief for the sector specifies 0.22, which governs).
  getSectorChallenge(z, altitude) {
    if (z < -550) {
      return {
        id: 1,
        name: "MT TRUTH (SOUTH)",
        hazard: "HARMATTAN CROSSWINDS",
        windBase: new THREE.Vector3(24.0, -2.0, 6.0),
        friction: 0.88,
        fogDensity: 0.00065,
        fogColor: new THREE.Color(0xc99c72),
        o2Drain: 0.02
      };
    } else if (z <= 550) {
      return {
        id: 2,
        name: "MT PROSPECT (CENTRAL)",
        hazard: "LOOSE IRON-ORE SCREE",
        windBase: new THREE.Vector3(11.0, 0.0, -8.0),
        friction: 0.22, // μ = 0.22 magnetic scree per Howard's spec — sliding above 34°
        fogDensity: 0.00095,
        fogColor: new THREE.Color(0x9ea7b0),
        o2Drain: 0.05
      };
    } else {
      return {
        id: 3,
        name: "MT INDEPENDENCE (NORTH)",
        hazard: "WHITEOUT & HYPOXIA",
        windBase: new THREE.Vector3(-16.0, -4.0, -14.0),
        friction: 0.52,
        fogDensity: altitude > 420 ? 0.0042 : 0.0016, // whiteout: ~18 m visibility at the top
        fogColor: new THREE.Color(0xd5dde3),
        o2Drain: altitude > 420 ? 0.16 : 0.07
      };
    }
  }
}

// ----------------------------------------------------------------------------
// 2. CUSTOM SLOPE-ALTITUDE SHADER MATERIAL (from the kit)
// ----------------------------------------------------------------------------
export function createMandingoTerrainMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.65, 0.52, -0.55).normalize() },
      uFogColor: { value: new THREE.Color(0xc99c72) },
      uFogDensity: { value: 0.0007 },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.07;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vNormal);
        float slope = 1.0 - max(dot(N, vec3(0.0, 1.0, 0.0)), 0.0);
        float alt = vWorldPos.y;

        float grain = fbm(vWorldPos.xz * 0.18);
        float strata = sin(vWorldPos.y * 0.45 + grain * 4.0) * 0.5 + 0.5;

        // Biome Palettes (West African Mandingo Geology)
        vec3 lateriteSoil = vec3(0.46, 0.21, 0.12) * (0.75 + 0.5 * grain);   // Red iron-rich soil
        vec3 highlandGrass = vec3(0.18, 0.26, 0.12) * (0.7 + 0.6 * grain);   // Guinea montane grass
        vec3 basaltCliff   = vec3(0.16, 0.17, 0.19) * (0.65 + 0.5 * strata); // Dark exposed rock
        vec3 ironScree     = vec3(0.28, 0.19, 0.16) * (0.8 + 0.4 * grain);   // Nimba oxidized ore
        vec3 summitMist    = vec3(0.62, 0.65, 0.68);                         // Lichen & wet granite

        vec3 groundCol = mix(highlandGrass, lateriteSoil, smoothstep(140.0, 340.0, alt));
        if (abs(vWorldPos.z) < 550.0) {
          groundCol = mix(groundCol, ironScree, 0.65);
        }

        vec3 albedo = mix(groundCol, basaltCliff, smoothstep(0.18, 0.45, slope));

        albedo = mix(albedo, summitMist, smoothstep(480.0, 660.0, alt) * (1.0 - slope * 0.5));

        vec3 microN = normalize(N + vec3(grain - 0.5, 0.0, strata - 0.5) * 0.22);

        float diff = max(dot(microN, uSunDir), 0.0);
        vec3 skyAmbient = vec3(0.45, 0.52, 0.62) * (0.5 + 0.5 * microN.y);
        vec3 bounceLight = vec3(0.28, 0.16, 0.10) * max(0.0, -microN.y);
        vec3 sunColor = vec3(1.15, 0.98, 0.82);

        vec3 color = albedo * (skyAmbient + bounceLight + sunColor * diff);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
}

// ----------------------------------------------------------------------------
// 3. SECTOR PHYSICS SOLVER (adapted from the kit's stepPhysics)
// Input is abstracted ({moveX, moveZ, sprint, brace, jump}) so keyboard,
// joystick and touch all drive the same solver. Kit math preserved.
// ----------------------------------------------------------------------------
/** The flattest ground near a point: nobody starts a climb already sliding. */
function level(field, x, z) { let best = null; for (let r = 0; r <= 60; r += 6) for (let a = 0; a < 6.28; a += 0.5) { const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, s = field.getNormalAndSlope(X, Z).slopeDeg + r * 0.12; if (!best || s < best.s) best = { s, X, Z }; if (!r) break; } return [best.X, best.Z]; }
export const START_Z = { 1: -1500, 2: -430, 3: 690 };
export function createRangePlayer(field, startZ = -1500) {
  const [spineX, z0] = level(field, Math.sin(startZ * 0.0018) * 260.0, startZ);
  startZ = z0;
  const player = {
    pos: new THREE.Vector3(spineX, 0, startZ),
    vel: new THREE.Vector3(),
    yaw: Math.PI, // face north (+Z, toward the range)
    pitch: -0.08,
    height: 2.2,
    grounded: false,
    stamina: 100,
    heartRate: 68,
  };
  player.pos.y = field.sample(player.pos.x, player.pos.z) + player.height;
  return player;
}

export function warpToSector(player, field, sector) {
  const z0 = START_Z[sector] ?? START_Z[1], [x, z] = level(field, Math.sin(z0 * 0.0018) * 260.0, z0); // the foot of the climb, never the summit itself
  player.pos.set(x, field.sample(x, z) + player.height, z);
  player.yaw = Math.PI;
  player.vel.set(0, 0, 0);
  player.stamina = 100;
}

// Returns a telemetry snapshot for the HUD each step.
// opts.traversalActive: when the vertical-traversal module owns the player
// (piton climbing or grapple active), the standard gravity line is gated OFF,
// per Howard's wiring instruction:
//   gate gravity on (!traversal.isClimbing && traversal.grappleState === 'IDLE')
export function stepRangePhysics(field, player, input, dt, elapsed, opts = {}) {
  const groundY = field.sample(player.pos.x, player.pos.z);
  const { normal, slopeDeg } = field.getNormalAndSlope(player.pos.x, player.pos.z);
  const challenge = field.getSectorChallenge(player.pos.z, groundY);

  // Dynamic Wind Gusts (kit)
  const gust = Math.sin(elapsed * 1.7 + player.pos.z * 0.01) * 0.5 + 0.5;
  const activeWind = challenge.windBase.clone().multiplyScalar(0.6 + gust * 0.8);

  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const moveDir = new THREE.Vector3();
  moveDir.addScaledVector(forward, input.moveZ || 0);
  moveDir.addScaledVector(right, input.moveX || 0);
  if (moveDir.lengthSq() > 1) moveDir.normalize();
  if (opts.traversalActive) moveDir.set(0, 0, 0); // on the wall or the rope, the hands do the moving
  const moving = moveDir.lengthSq() > 0.01;

  const isSprinting = !!input.sprint && player.stamina > 5 && moving;
  const moveSpeed = isSprinting ? 12.5 : 7.0; // metres a second: a hard hike, and a run you pay for

  // Skills modifiers (MandingoPlayerSkills.getModifiers(), wired per Howard's
  // notes): scree grip bonus applies on Sector 2 (Nimba); hypoxia drain mult
  // scales the O2-driven stamina penalty; wind resistance mult scales shear.
  const mods = opts.mods || null;
  const frictionEff = (mods && challenge.id === 2)
    ? Math.min(0.95, challenge.friction + mods.screeGripBonus)
    : challenge.friction;
  const o2DrainEff = challenge.o2Drain * (mods ? mods.hypoxiaDrainMult : 1.0);
  const windResist = mods ? mods.windResistanceMult : 1.0;

  // Stamina & Hypoxia management (kit): regen falls as sector o2Drain rises
  if (isSprinting) {
    player.stamina = Math.max(0, player.stamina - 18.0 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + (10.0 - o2DrainEff * 40.0) * dt);
  }

  // Slope resistance & surface grip (kit, friction may carry the scree bonus)
  const slopePenalty = THREE.MathUtils.clamp(1.0 - slopeDeg / 65.0, 0.15, 1.0);
  const gripFactor = player.grounded ? frictionEff * slopePenalty : 0.15;

  // Uphill costs speed. Grip decides how fast the boots answer, so loose ore drifts and rock doesn't.
  const uphill = Math.max(0, -(normal.x * moveDir.x + normal.z * moveDir.z));
  const want = moveSpeed * THREE.MathUtils.clamp(1.0 - uphill * 0.75, 0.25, 1.0);
  const answer = 1 - Math.exp(-(player.grounded ? 1.2 + 9.0 * gripFactor : 0.55) * dt);
  if (!opts.traversalActive && (player.grounded || moving)) {
    player.vel.x += (moveDir.x * want - player.vel.x) * answer;
    player.vel.z += (moveDir.z * want - player.vel.z) * answer;
  }

  // Wind shear (kit): bracing (stationary + brace) cuts it to 25%;
  // Endurance Tier 2+ halves it again via windResistanceMult.
  const braceMult = (input.brace && !moving) ? 0.25 : 1.0;
  const shear = opts.traversalActive ? 0 : player.grounded ? (moving ? 0.2 : 0.06) : 0.35; // standing still, boots hold
  player.vel.x += activeWind.x * windResist * shear * braceMult * dt;
  player.vel.z += activeWind.z * windResist * shear * braceMult * dt;

  // Scree & steep-slope sliding (kit): above 34°, worse on low-μ surfaces
  let sliding = false;
  if (player.grounded && !opts.traversalActive && slopeDeg > 34.0) {
    // gravity along the slope less what friction holds: scree lets go, sandstone mostly doesn't
    const a = THREE.MathUtils.degToRad(slopeDeg), pull = 9.8 * (Math.sin(a) - frictionEff * Math.cos(a));
    if (pull > 0.4) {
      sliding = true;
      const flat = Math.hypot(normal.x, normal.z) || 1;
      player.vel.x += normal.x / flat * pull * dt;
      player.vel.z += normal.z / flat * pull * dt;
    }
  }

  // Gravity & piton jump (kit) — gravity gated while vertical traversal owns
  // the player (climbing a face or on the rope), per Howard's instruction.
  if (!opts.traversalActive) player.vel.y -= 28.0 * dt;
  if (!opts.traversalActive && input.jump && player.grounded && player.stamina > 8) {
    player.vel.y = 14.5;
    player.grounded = false;
    player.stamina -= 8;
  }


  player.pos.addScaledVector(player.vel, dt);

  // World bounds: keep the climber inside the range field
  player.pos.x = THREE.MathUtils.clamp(player.pos.x, -1150, 1150);
  player.pos.z = THREE.MathUtils.clamp(player.pos.z, -1750, 1750);

  const newGroundY = Math.max(field.sample(player.pos.x, player.pos.z), opts.top ? opts.top(player.pos) : -Infinity);
  if (player.pos.y <= newGroundY + player.height + (player.grounded && player.vel.y <= 0 && !opts.traversalActive ? 0.45 : 0)) { // walking downhill, stay on the hill
    player.pos.y = newGroundY + player.height;
    player.vel.y = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  // Physiology extensions (In the Margin): heart rate + O2 + temperature
  const altitudeM = Math.round(newGroundY + 950); // kit altitude mapping
  const exertion = (moving ? (isSprinting ? 1.0 : 0.55) : 0.12) + Math.max(0, slopeDeg - 20) / 90;
  const hrTarget = 66 + exertion * 78 + Math.max(0, altitudeM - 1500) * 0.012;
  player.heartRate += (hrTarget - player.heartRate) * Math.min(1, dt * 0.8);
  const o2 = Math.max(74, Math.min(99, 100 - (altitudeM - 950) * 0.014));
  const tempC = 29 - (altitudeM - 950) * 0.0065 - activeWind.length() * 0.12;

  return {
    groundY: newGroundY, slopeDeg, challenge, activeWind, gust,
    gripFactor, sliding, altitudeM, o2, tempC,
    windKmh: activeWind.length() * 3.6,
    speed: Math.hypot(player.vel.x, player.vel.z),
  };
}

// Summit points on the spine for the three real peaks (kit warp targets).
export function summitPoint(field, sector) {
  const z = sector === 1 ? -1100 : sector === 2 ? 0 : 1150;
  const x = Math.sin(z * 0.0018) * 260.0;
  return new THREE.Vector3(x, field.sample(x, z), z);
}
