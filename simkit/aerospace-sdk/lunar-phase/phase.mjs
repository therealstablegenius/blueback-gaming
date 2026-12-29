// Blueback original educational adapter: geometry only, no live ephemeris/network.
import { illuminated, phaseAngle3 } from './vendor/astronomia-moonillum.mjs';

function unitDirection(vector) {
  if (!Array.isArray(vector) || vector.length !== 3 || ![vector[0], vector[1], vector[2]].every(Number.isFinite)) throw new TypeError('Expected three finite numeric direction components');
  const scale = Math.max(...vector.map(Math.abs));
  if (scale === 0) throw new RangeError('Direction cannot be zero');
  const scaled = vector.map(x => x / scale);
  const length = Math.hypot(...scaled);
  return scaled.map(x => x / length);
}

// Directions point FROM the spherical body centre TO the light and observer, same frame.
// Orthographic, distant light approximation; no shadowing, eclipse, terrain or brightness.
export function phaseFromSceneDirections(bodyToLight, bodyToObserver) {
  const [ax, ay, az] = unitDirection(bodyToLight);
  const [bx, by, bz] = unitDirection(bodyToObserver);
  const dot = Math.max(-1, Math.min(1, ax * bx + ay * by + az * bz));
  const cross = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  const phaseAngleRad = Math.atan2(cross, dot);
  return {phaseAngleRad, illuminatedFraction: illuminated(phaseAngleRad), viewLightCosine: dot};
}

// Supply JDE in terrestrial time (TT), not a JavaScript Date or Unix timestamp.
// Approximate geocentric Earth-Moon disc only; not an eclipse or visibility predictor.
export function approximateEarthMoonPhase(jdeTT) {
  // Explicit numerical interval for this educational adapter, not an accuracy certification.
  if (!Number.isFinite(jdeTT)) throw new TypeError('Expected finite Julian ephemeris day (TT)');
  if (jdeTT < 2415020.5 || jdeTT > 2488069.5) throw new RangeError('JDE outside configured educational interval');
  const raw = phaseAngle3(jdeTT);
  const phaseAngleRad = Math.atan2(Math.abs(Math.sin(raw)), Math.cos(raw));
  return {phaseAngleRad, illuminatedFraction: illuminated(raw)};
}
