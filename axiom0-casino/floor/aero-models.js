/**
 * Howard's space-program garage: five vehicles built like spacecraft. Numbers and names only (no 3D), so every game can
 * use them. The 3D models are in aero-vehicles.js. Fictional vehicles: not NASA products, no agency marks.
 * family: which rules a game applies ('car' or 'bike'). top m/s and pull are for Truth Ave's physics; road = I-70 numbers.
 */
export const AERO = Object.freeze({
  orbiter: { id: 'orbiter', family: 'car', name: 'OV-106 Orbiter GT', short: 'ORBITER GT', note: 'Heat-shield tiles, carbon nose, three thrusters', code: 'OV-106', color: 0xf1f3f5, trim: 0xd9a227, L: 4.95, W: 2.1, top: 62, pull: 1250, thrust: 1.7, road: { accel: 13, top: 84, brake: 24, grip: 0.28, crashKeep: 0.35, dmg: 24 }, city: { top: 68, acc: 13, grip: 1.25 } },
  crewcab: { id: 'crewcab', family: 'car', name: 'OV-250 Crew Cab', short: 'CREW CAB 4X4', note: 'Four doors, seats five, drop tailgate', code: 'OV-250', color: 0xe8ecf0, trim: 0x1f6fb2, L: 6.1, W: 2.2, top: 42, pull: 880, thrust: 1.35, road: { accel: 8.5, top: 58, brake: 18, grip: 0.21, crashKeep: 0.62, dmg: 11 }, city: { top: 52, acc: 8, grip: 0.95 } },
  dually: { id: 'dually', family: 'car', name: 'OV-450 Dually', short: 'DUALLY HAULER', note: 'Six wheels, takes the hardest hits', code: 'OV-450', color: 0xa81e22, trim: 0xe0a62a, L: 6.1, W: 2.5, top: 38, pull: 1000, thrust: 1.35, road: { accel: 7.6, top: 54, brake: 17, grip: 0.19, crashKeep: 0.7, dmg: 8 }, city: { top: 48, acc: 7.2, grip: 0.85 } },
  valkyrie: { id: 'valkyrie', family: 'bike', name: 'OV-X1 Valkyrie', short: 'VALKYRIE SUPERBIKE', note: 'Full fairing, winglets, twin thrusters', code: 'OV-X1', color: 0xf4f6f8, trim: 0x2aa3dd, L: 2.15, W: 0.7, top: 58, pull: 1050, thrust: 1.6, road: { accel: 15, top: 82, brake: 19, grip: 0.33, crashKeep: 0.15, dmg: 38 }, city: { top: 72, acc: 14, grip: 1.5 } },
  interceptor: { id: 'interceptor', family: 'bike', name: 'OV-X9 Interceptor', short: 'INTERCEPTOR STREETFIGHTER', note: 'Bare carbon frame, quickest off the line', code: 'OV-X9', color: 0x27313d, trim: 0xe58a1f, L: 2.1, W: 0.74, top: 52, pull: 1200, thrust: 1.5, road: { accel: 16.5, top: 76, brake: 20, grip: 0.35, crashKeep: 0.17, dmg: 35 }, city: { top: 66, acc: 15.5, grip: 1.55 } },
});
export const AERO_IDS = Object.freeze(Object.keys(AERO));
/** The model if we know it, otherwise null: what arrives in a link or a save is never trusted. */
export const aeroModel = (id) => (typeof id === 'string' && Object.hasOwn(AERO, id) ? AERO[id] : null);

/* ---------------- the ducted-fan craft ---------------- */
export const CRAFT = Object.freeze({ id: 'apex', name: 'OV-VTOL Apex 300', code: 'OV-VTOL', color: 0x3b4454, trim: 0x2aa3dd, cruise: 65, top: 134.11 /* 300 mph */ });
/** Hover to 300 mph. in: { ahead, side, up, turn: -1..1, jets }. ground(x, z) → height; blocked(x, y, z) → a wall is there. */
/* withTrack(track) puts it on Howard's aerospace kernel (kc-flight.js KernelTrack): each move is the kernel's RK4 step, and the fans
   push and lift with the air density at its height (thrust and drag both follow the air, so the top speed is still 300 mph). */
export class DuctedCraft {
  constructor(x = 0, y = 0, z = 0, yaw = 0) { Object.assign(this, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, tilt: 0, pitch: 0, roll: 0, jets: false, landed: true, bump: 0 }); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  withTrack(track) { Object.defineProperty(this, 'track', { value: track, enumerable: false, configurable: true }); track.place(this.x, this.y, this.z, this.vx, this.vy, this.vz, Math.PI - this.yaw); return this; }
  step(dt, { ahead = 0, side = 0, up = 0, turn = 0, jets = false } = {}, ground = () => 0, blocked = () => false) {
    // No physics on an unusable clock sample: KernelTrack divides by dt.
    if (!Number.isFinite(dt) || dt <= 0 || !Number.isFinite(1 / dt)) return;
    const n = Math.max(1, Math.ceil(dt * Math.max(60, this.speed / 2))); for (let i = 0; i < n; i++) this._sub(dt / n, ahead, side, up, turn, jets, ground, blocked); // never more than 2 m a step: no tunnelling
  }
  _sub(dt, ahead, side, up, turn, jets, ground, blocked) {
    this.landed = this.landed && up <= 0; if (this.landed) { ahead = side = turn = 0; this.vx = this.vz = this.vy = 0; }
    this.jets = !!jets && ahead > 0; this.yaw += turn * 1.25 * dt / (1 + this.speed / 90);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx, along = this.vx * fx + this.vz * fz, across = this.vx * rx + this.vz * rz;
    this.tilt += ((this.jets ? 1 : Math.max(0, Math.min(1, (Math.abs(along) - 8) / 38))) - this.tilt) * Math.min(1, dt * 2.8);
    const sg = this.track ? this.track.air(this.y).sigma : 1; // air density over sea level's, from the kernel's 1976 atmosphere
    const top = this.jets ? CRAFT.top : CRAFT.cruise, push = (this.jets ? 34 : 20) * sg, k = push / top; // drag balances thrust exactly at top speed
    const a = along + (ahead * push - along * (ahead ? k : 0.55)) * dt, c = across + (side * 16 - across * (side ? 0.7 : 2.2)) * dt;
    this.vx = fx * a + rx * c; this.vz = fz * a + rz * c; this.vy += (up * 26 * sg - this.vy * 1.5) * dt;
    let nx = this.x + this.vx * dt, ny = this.y + this.vy * dt, nz = this.z + this.vz * dt; this.bump = Math.max(0, this.bump - dt);
    if (this.track) { const p = this.track.move(dt, this.x, this.y, this.z, this.vx, this.vy, this.vz, Math.PI - this.yaw, -this.pitch, -this.roll); nx = p[0]; ny = p[1]; nz = p[2]; }
    if (blocked(nx, Math.max(ny, ground(nx, nz)) + 0.9, nz)) { if (this.speed > 6) this.bump = 1; if (blocked(this.x, ny + 0.9, this.z)) { this.vy = Math.max(0, this.vy); this.y += 6 * dt; } else this.y = ny; this.vx *= -0.25; this.vz *= -0.25; } else { this.x = nx; this.y = ny; this.z = nz; }
    const g = ground(this.x, this.z); if (this.y <= g) { this.y = g; if (this.vy < 0) this.vy = 0; if (this.speed < 5 && up <= 0) this.landed = true; }
    const e = Math.min(1, dt * 5); this.pitch += ((this.jets ? 0.07 : ahead * 0.17 * (1 - this.tilt * 0.6)) - this.pitch) * e; this.roll += (side * 0.3 - turn * 0.3 * this.tilt - this.roll) * e;
  }
}
