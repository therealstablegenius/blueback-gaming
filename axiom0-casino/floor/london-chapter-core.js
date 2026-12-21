/**
 * Kansas City Werewolf in London — the rules that make each stage do what its title says (no rendering, runs in Node tests).
 * The Moon that rises over nine stages, the King's horse, the Beefeaters' patrol, the 334 steps of Elizabeth Tower,
 * the ghost train from Aldwych to Tower Hill, and the curse record kept in the save. Drawing lives in london-chapter.js.
 */

/* ---------- Cue 1: the Moon ---------- */
// From the fifth stage (taskIndex 4) the moon turns you and does not let go until the bell rings.
export const MOON = Object.freeze({ turnAt: 4, regen: 1.5, heat: 2, tether: 0.5, howard: 1.1, howlStamina: 25, howlCd: 1.2 });
/** 0..1 across the nine stages; `progress` is how far through the current one you are. */
export function moonMeter(taskIndex, progress = 0) { return Math.min(1, (Math.min(9, taskIndex) + Math.max(0, Math.min(1, progress)) * 0.9) / 9); }
/** Where the moon hangs: up out of the east, high in the south by the ninth stage. Unit vector, north is -z. */
export function moonDirection(meter) {
  const alt = (7 + 50 * meter) * Math.PI / 180, az = (95 + 80 * meter) * Math.PI / 180, c = Math.cos(alt);
  return { x: Math.sin(az) * c, y: Math.sin(alt), z: -Math.cos(az) * c };
}

/* ---------- Cue 3: the horse ---------- */
export const HORSE = Object.freeze({ gallop: 14, reverse: 2.2, accel: 7.5, brake: 13, coast: 2.4, turn: 2.3, steal: 2.2 });
/** Same handles as the car core (controls, step, bounce, setPose, syncThreeMesh), so the vehicle system can carry it. */
export class HorsePhys {
  constructor(gait = null) { this.controls = { throttle: 0, brake: 0, steer: 0, handbrake: 0 }; this.x = this.z = this.yaw = 0; this.forwardSpeed = 0; this.t = 0; this.stride = 0; this.beats = 0; this.gait = gait; }
  setPose(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.forwardSpeed = 0; }
  step(dt) {
    const c = this.controls, H = HORSE; let v = this.forwardSpeed; this.t += dt;
    if (c.brake > 0 || c.handbrake) v -= Math.sign(v) * Math.min(Math.abs(v), H.brake * Math.max(c.brake, c.handbrake) * dt);
    else if (c.throttle) { const want = c.throttle > 0 ? H.gallop * c.throttle : H.reverse * c.throttle; v += Math.max(-H.brake * dt, Math.min(H.accel * dt, want - v)); }
    else v -= Math.sign(v) * Math.min(Math.abs(v), H.coast * dt);
    this.forwardSpeed = v;
    this.yaw += c.steer * H.turn * (1 - 0.45 * Math.min(1, Math.abs(v) / H.gallop)) * dt * (v < -0.2 ? -1 : 1);
    this.x += Math.sin(this.yaw) * v * dt; this.z += Math.cos(this.yaw) * v * dt;
    // hoofbeats: a four-beat walk, a two-beat trot, a three-beat gallop
    const s = Math.abs(v); if (s > 0.4) { this.stride += dt * (s < 4 ? 1.1 : s < 9 ? 1.7 : 2.3); }
  }
  /** How many hooves have landed since the last call. */
  hooves() { const s = Math.abs(this.forwardSpeed), per = s < 4 ? 4 : s < 9 ? 2 : 3, n = Math.floor(this.stride * per); const d = n - this.beats; this.beats = n; return s > 0.4 ? Math.max(0, Math.min(2, d)) : 0; }
  bounce(px, pz) { this.x = px; this.z = pz; this.forwardSpeed *= -0.18; }
  syncThreeMesh(mesh) { mesh.position.set(this.x, 0, this.z); mesh.rotation.y = this.yaw; this.gait?.(mesh, this.t, Math.abs(this.forwardSpeed)); }
}

/* ---------- Stage 6: slipping past the Beefeaters ---------- */
export const WARDER = Object.freeze({ range: 13, half: 0.62, near: 2.6, spot: 0.75, calm: 1.4, speed: 2.1 });
export class WarderPatrol {
  constructor(cx, cz) {
    this.cx = cx; this.cz = cz; this.seen = 0; this.t = 0;
    this.men = Array.from({ length: 6 }, (_, i) => { const inner = i % 2 === 0; return { r: inner ? 32 : 47, a: (i / 6) * Math.PI * 2, dir: inner ? 1 : -1, x: 0, z: 0, yaw: 0 }; });
    this.place();
  }
  place() { for (const m of this.men) { m.x = this.cx + Math.cos(m.a) * m.r; m.z = this.cz + Math.sin(m.a) * m.r; m.yaw = Math.atan2(-Math.sin(m.a) * m.dir, Math.cos(m.a) * m.dir); } }
  /** Can this one see you? Lantern cone ahead of him; crouching halves how far it reaches. */
  sees(m, p, crouch) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz), range = WARDER.range * (crouch ? 0.5 : 1); if (d < WARDER.near * (crouch ? 0.6 : 1)) return true; return d < range && (dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) / (d || 1) > Math.cos(WARDER.half); }
  /** Returns 'halt' on the frame you are caught, else null. `p` null = nobody to look for. */
  update(dt, p, crouch = false) {
    this.t += dt; for (const m of this.men) m.a += m.dir * WARDER.speed / m.r * dt; this.place();
    if (!p) { this.seen = 0; return null; }
    if (this.men.some((m) => this.sees(m, p, crouch))) this.seen += dt / WARDER.spot; else this.seen = Math.max(0, this.seen - dt / WARDER.calm);
    if (this.seen < 1) return null; this.seen = 0; return 'halt';
  }
}

/* ---------- Cue 4: 334 steps and the bell ---------- */
export const CLIMB = Object.freeze({ steps: 334, rise: 0.165, r: 4.5, half: 1.2, tread: 0.6, side: 12, window: 22, walk: 2.4, sprint: 3.9, ledgeCost: 14, winded: 0.62, restRegen: 3, ledges: [4, 9, 14, 19, 24], gaps: [7, 17, 22], rests: [84, 168, 252], pull: 1.3, tolls: 3, tollGap: 2.6 });
const CORNER = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
/** Step k (1..334): where it is, how high, and the box it fills. Coordinates are relative to the middle of the tower. */
export function towerStep(k) {
  const C = CLIMB, sd = Math.floor((k - 1) / C.side), j = (k - 1) % C.side, a = CORNER[sd % 4], b = CORNER[(sd + 1) % 4], dx = (b[0] - a[0]) / 2, dz = (b[1] - a[1]) / 2;
  const base = sd * C.side * C.rise, landing = j === C.side - 1, at = landing ? 2 * C.r : C.half + (j + 0.5) * C.tread;
  let y = k * C.rise;
  if (!landing && C.ledges.includes(sd)) y = base + (j < 4 ? 0.02 : j < 8 ? 1.0 : 1.96); // a broken flight: two ledges to pull yourself over
  const missing = !landing && C.gaps.includes(sd) && (j === 5 || j === 6), hl = landing ? C.half : C.tread / 2;
  return { k, side: sd, x: a[0] * C.r + dx * at, z: a[1] * C.r + dz * at, y, hx: dx ? hl : C.half, hz: dz ? hl : C.half, landing, missing, ledge: !landing && C.ledges.includes(sd) && (j === 4 || j === 8), dx, dz };
}
export const TOP = CLIMB.steps * CLIMB.rise;
/** Which step is under (x, z) at this height? null over the open shaft. */
export function stepAt(x, z, feet) {
  const C = CLIMB, edge = C.r - C.half; let m;
  if (Math.abs(x) > edge && Math.abs(z) > edge) { const i = CORNER.findIndex((c) => c[0] === Math.sign(x) && c[1] === Math.sign(z)); m = i * C.side; }
  else {
    const i = z > edge ? 0 : x > edge ? 1 : z < -edge ? 2 : x < -edge ? 3 : -1; if (i < 0) return null;
    const a = CORNER[i], b = CORNER[(i + 1) % 4], along = (x - a[0] * C.r) * (b[0] - a[0]) / 2 + (z - a[1] * C.r) * (b[1] - a[1]) / 2;
    m = i * C.side + Math.max(0, Math.min(C.side - 2, Math.floor((along - C.half) / C.tread))) + 1;
  }
  const lap = C.side * 4; return Math.max(0, Math.min(C.steps, m + lap * Math.round((feet / C.rise - m) / lap)));
}
const OFF = 0.01;
/**
 * The climb itself. The steps are ordinary solid boxes for the physics core; because its solids always start at the
 * ground, only the half-lap around you is raised at any time, so the staircase can wind over itself seven times.
 */
export class TowerClimb {
  constructor(x, z) {
    this.x = x; this.z = z; this.steps = Array.from({ length: CLIMB.steps }, (_, i) => towerStep(i + 1));
    const box = (x0, x1, z0, z1, on, tag) => ({ minX: x + x0, maxX: x + x1, minZ: z + z0, maxZ: z + z1, maxY: OFF, noGrapple: true, tag, on });
    this.treads = this.steps.map((s) => box(s.x - s.hx, s.x + s.hx, s.z - s.hz, s.z + s.hz, s.y, 'TOWER_STEP'));
    this.walls = [[-8, -5.75, -8, 8], [5.75, 8, -8, 8], [-8, 8, -8, -5.75], [-8, 8, 5.75, 8]].map((w) => box(...w, 120, 'TOWER_WALL'));
    const e = CLIMB.r - CLIMB.half; this.floor = box(-e, e, -e, e, TOP, 'BELFRY');
    this.colliders = [...this.treads, ...this.walls, this.floor]; this.reset();
  }
  reset() { this.on = false; this.k = 0; this.best = 0; this.check = 0; this.t = 0; this.tired = false; this.falls = 0; this.pull = 0; this.tolls = 0; this.tollT = 0; this.phase = 'climb'; for (const c of this.colliders) c.maxY = OFF; }
  start() { this.reset(); this.on = true; for (const w of this.walls) w.maxY = w.on; this.raise(0); return { x: this.x - CLIMB.r, z: this.z + CLIMB.r, y: 0 }; }
  raise(k) { for (let i = 0; i < this.treads.length; i++) { const s = this.steps[i]; this.treads[i].maxY = !s.missing && Math.abs(s.k - k) <= CLIMB.window ? s.y : OFF; } this.floor.maxY = k >= CLIMB.steps - 6 ? TOP : OFF; }
  get rest() { return CLIMB.rests.includes(this.k) || this.phase !== 'climb'; }
  /** Call before the physics step. p = {x, z, feet, stamina}. Returns {speed, regen, cost, back, events}. */
  update(dt, p, hold = false) {
    const out = { speed: 1, regen: 1, cost: 0, back: null, events: [] }; if (!this.on) return out; this.t += dt;
    const x = p.x - this.x, z = p.z - this.z, k = stepAt(x, z, p.feet), inside = Math.abs(x) < 3.3 && Math.abs(z) < 3.3;
    if (this.phase === 'climb') {
      if (k !== null && Math.abs(k - this.k) < 24 && p.feet > (k ? this.steps[k - 1].y : 0) - 0.5) {
        if (k !== this.k) { for (let i = this.k + 1; i <= k; i++) if (i > this.best && this.steps[i - 1].ledge) { out.cost += CLIMB.ledgeCost; out.events.push({ t: 'ledge' }); } this.k = k; this.raise(k); }
        if (k > this.best) { this.best = k; out.events.push({ t: 'step', k }); if (CLIMB.rests.includes(k)) out.events.push({ t: 'rest', k }); }
        if ((k === 0 || this.steps[k - 1].landing) && k > this.check) this.check = k;
      }
      if (inside && p.feet > TOP - 0.3) { this.phase = 'belfry'; this.k = CLIMB.steps; this.raise(this.k); out.events.push({ t: 'top' }); }
      else if (p.feet < (this.check ? this.steps[this.check - 1].y : 0) - 2.2) { this.falls++; this.k = this.check; this.raise(this.k); const s = this.check ? this.steps[this.check - 1] : { x: -CLIMB.r, z: CLIMB.r, y: 0 }; out.back = { x: this.x + s.x, z: this.z + s.z, y: s.y }; out.events.push({ t: 'fall' }); }
    } else if (this.phase === 'belfry') {
      const near = Math.hypot(x, z) < 2.6; if (!inside && p.feet < TOP - 1) { out.back = { x: this.x, z: this.z + 2, y: TOP }; }
      this.pull = near && hold ? this.pull + dt / CLIMB.pull : Math.max(0, this.pull - dt * 2); this.near = near;
      if (this.pull >= 1) { this.phase = 'toll'; this.tollT = 0; }
    }
    if (this.phase === 'toll') { this.tollT -= dt; if (this.tollT <= 0) { if (this.tolls < CLIMB.tolls) { this.tolls++; this.tollT = CLIMB.tollGap; out.events.push({ t: 'toll', n: this.tolls }); } else { this.phase = 'done'; out.events.push({ t: 'broken' }); } } }
    if (p.stamina < 4) this.tired = true; else if (p.stamina > 34) this.tired = false;
    out.speed = this.tired ? CLIMB.winded : 1; out.regen = this.rest ? CLIMB.restRegen : 1; return out;
  }
}

/* ---------- Cue 8: the ghost train ---------- */
export const TUBE = Object.freeze({ time: 20, hold: 1.2, beats: [
  [1.0, 'MIND THE GAP. This train is for Tower Hill. It never ran there when the station was open. Tonight the city has folded.'],
  [6.5, 'TRUE LONDON — Aldwych opened as Strand station in 1907 and closed in 1994. Film crews still use its platforms.'],
  [13.0, 'TRUE LONDON — In the Second World War Londoners slept down here through the Blitz, and British Museum treasures were stored in the tunnel.'],
] });
/** The road east: police across it, then fog off the river. t = 0..1 along the Strand from Aldwych to Tower Hill. */
export function fogBank(t) { return t < 0.52 || t > 0.8 ? 1 : 1 + 3.4 * Math.sin((t - 0.52) / 0.28 * Math.PI); }

/* ---------- Cue 10: London is yours ---------- */
export function curseRecord(rec) { const r = rec && typeof rec === 'object' ? rec : {}; return { stage: Math.max(0, Math.min(9, Number(r.stage) || 0)), horse: !!r.horse, bell: !!r.bell, curse: r.curse === 'broken' ? 'broken' : 'active', date: typeof r.date === 'string' ? r.date : '' }; }
/** One line for the lobby tile. */
export function curseLine(rec) { const r = curseRecord(rec); return `STAGES ${r.stage}/9 · HORSE ${r.horse ? 'STOLEN' : 'NOT YET'} · BELL ${r.bell ? 'RUNG' : 'SILENT'} · CURSE: ${r.curse === 'broken' ? 'BROKEN' + (r.date ? ' ' + r.date : '') : 'ACTIVE'}`; }
