/**
 * Hot air balloon flight for Kansas City in 3D (Howard, 2026-12-27: "Add hot air balloon as
 * transportation next to fly."). A balloon has no engine and no steering wheel: the burner
 * buys altitude, the vent spends it, and the wind does the driving. The pilot's one real
 * control over direction is choosing an altitude, because the wind turns and strengthens
 * with height — that is the honest physics of the craft, and it is what this module models.
 *
 * Wind layers: a deterministic field over the whole map. Near the ground the wind is the
 * surface wind; climbing, it veers (turns clockwise) and strengthens through the layers,
 * the way real soundings behave. Same minute, same altitude, same wind — for every player.
 *
 * Pure functions, no scene: kc-3d.js flies the mesh, tests fly the numbers.
 */

/** Wind at a height above the ground: { dir (radians, direction of travel), speed (m/s) }.
 *  Layers veer +62° and roughly triple in speed from the surface to 1,200 m. */
export function windAt(altM, minute = 0) {
  const t = Math.max(0, altM);
  const veer = Math.min(1, t / 1200); // 0 at the ground, 1 at the top layer
  const base = 0.9 + 0.35 * Math.sin(minute / 240 + 1.7); // the day's surface wind, breathing slowly
  const dir = base + veer * 1.08 + 0.12 * Math.sin(t / 300 + minute / 720);
  const speed = 2.2 + veer * 6.5 + 0.8 * Math.sin(minute / 180 + t / 500);
  return { dir, speed: Math.max(0.6, speed) };
}

export const BALLOON = Object.freeze({
  ceiling: 1500,     // metres above the ground the envelope will take you
  climbMax: 5.2,     // m/s under a full burner
  sinkMax: 4.2,      // m/s venting hard
  idleSink: 0.55,    // m/s the cooling envelope settles when you do nothing
  basket: 1.6,       // metres from the ground to the basket floor at rest
  dragK: 0.55,       // how fast the balloon gives itself to the wind layer (1/s-ish)
});

/** A balloon at rest on the ground at (x, z). alt = basket height above the ground. */
export function newBalloon(x, z) {
  return { x, z, alt: BALLOON.basket, vy: 0, vx: 0, vz: 0, heat: 0.35, landed: true };
}

/**
 * One step. input: { burn, vent } booleans. groundY: the ground height under the balloon
 * (metres, world frame) — the balloon's world height is groundY + alt, and `surfaceY` is the
 * highest thing it could come down on (ground or a roof), in the same frame as groundY.
 * Returns the new state; `landed` is true when it rests on the surface.
 */
export function stepBalloon(b, input, dt, minute, groundY, surfaceY = groundY) {
  const heat = Math.max(0, Math.min(1, b.heat + (input.burn ? dt / 3.2 : input.vent ? -dt / 1.6 : -dt / 26)));
  // Buoyancy: hot envelope climbs toward climbMax, cold one sinks toward sinkMax; a middling
  // envelope settles at the idle sink. Venting dumps lift directly.
  const target = input.vent ? -BALLOON.sinkMax : (heat - 0.42) * 11 - BALLOON.idleSink * (1 - heat);
  const vy = b.vy + (Math.max(-BALLOON.sinkMax, Math.min(BALLOON.climbMax, target)) - b.vy) * Math.min(1, dt * 1.4);
  let alt = b.alt + vy * dt;
  const w = windAt(Math.max(0, alt), minute);
  const k = 1 - Math.exp(-dt * BALLOON.dragK);
  const vx = b.vx + (Math.sin(w.dir) * w.speed - b.vx) * k;
  const vz = b.vz + (Math.cos(w.dir) * w.speed - b.vz) * k;
  let x = b.x + vx * dt, z = b.z + vz * dt, landed = false;
  if (alt <= BALLOON.basket) { // the surface (ground or roof) is the floor
    alt = BALLOON.basket; landed = vy <= 0.4;
    if (landed) { x = b.x + vx * dt * 0.2; z = b.z + vz * dt * 0.2; } // a landed basket barely drags
  }
  if (alt > BALLOON.ceiling) alt = BALLOON.ceiling;
  return { x, z, alt, vy: landed ? 0 : vy, vx: landed ? 0 : vx, vz: landed ? 0 : vz, heat, landed, wind: w };
}
