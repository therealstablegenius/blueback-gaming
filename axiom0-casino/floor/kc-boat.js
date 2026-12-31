/**
 * Boating for Kansas City in 3D (Howard, 2026-12-27: "Add boat rental — Missouri River —
 * can rent boat and travel all waterways"). A rental runabout: throttle and rudder, honest
 * water under it. The rule of the layer is simple: a boat travels where the map has water
 * (the tile service's hydrography — U.S. Census TIGER areal + linear water) and nowhere
 * else. Shores stop it the way buildings stop a car; there are no invisible walls on the
 * water itself. Bridge decks cross above the waterline and the boat passes under them —
 * masts and clearance gauges are not modelled, and the docs say so.
 *
 * Pure functions, no scene: kc-3d.js floats the mesh, tests float the numbers.
 */

export const BOAT = Object.freeze({
  top: 7.5,        // m/s, a rental runabout at full throttle (~15 knots)
  reverse: 2.2,    // m/s astern
  accel: 1.9,      // m/s^2 toward the throttle's ask
  turn: 0.55,      // rudder authority at speed (rad/s at full lock and full speed)
  draft: 0.7,      // metres of boat below the waterline
});

/** A boat afloat at (x, z) on water whose surface is `level` (world metres). */
export function newBoat(x, z, level, yaw = 0) {
  return { x, z, level, yaw, v: 0, beached: false };
}

/**
 * One step. input: { ahead: -1..1 throttle, turn: -1..1 rudder }.
 * onWater(x, z) → the water surface level there, or null on land. If the bow's next
 * resting place is not water, the boat beaches: it stops at the last wet point rather
 * than crossing land, and says so through `beached` until the throttle reverses it off.
 */
export function stepBoat(b, input, dt, onWater) {
  const ask = input.ahead > 0 ? input.ahead * BOAT.top : input.ahead * BOAT.reverse;
  let v = b.v + Math.max(-BOAT.accel * dt, Math.min(BOAT.accel * dt, ask - b.v));
  if (!input.ahead) v *= Math.exp(-dt * 0.5); // water drag bleeds speed off
  const yaw = b.yaw + input.turn * BOAT.turn * dt * Math.min(1, Math.abs(v) / 2.5) * (v < 0 ? -1 : 1);
  const nx = b.x + Math.sin(yaw) * v * dt, nz = b.z + Math.cos(yaw) * v * dt;
  const level = onWater(nx, nz);
  if (level === null || level === undefined) {
    // Aground: hold position, kill the way, remember it until reversed off the shore.
    return { ...b, yaw, v: 0, beached: true };
  }
  return { x: nx, z: nz, level, yaw, v, beached: false };
}
