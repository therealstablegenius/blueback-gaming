// Independent Blueback educational sky-display adapter, no real navigation or ephemeris.
import { saemundsson } from './vendor/astronomia-refraction.mjs';
const RAD = Math.PI / 180;
const MIN = -1, MAX = 90;

/** Fixed standard atmosphere only. Input is true elevation in degrees.
 * Valid for this narrow illustrative display interval, not an all-sky or weather model.
 */
export function standardSkyRefraction(trueAltitudeDeg) {
  if (!Number.isFinite(trueAltitudeDeg) || trueAltitudeDeg < MIN || trueAltitudeDeg > MAX) {
    throw new RangeError('true altitude must be a finite degree value in [-1, 90]');
  }
  // The approximation goes slightly negative very close to zenith. Because
  // the upward bend must vanish at zenith, clamp that numerical artifact.
  const rawDeg = saemundsson(trueAltitudeDeg * RAD) / RAD;
  const liftDeg = trueAltitudeDeg === MAX ? 0 : Math.min(MAX - trueAltitudeDeg, Math.max(0, rawDeg));
  return {trueAltitudeDeg, apparentAltitudeDeg: trueAltitudeDeg + liftDeg, liftArcmin: liftDeg * 60};
}

/** Normalize a finite Y-up [x,y,z] scene direction; preserve its horizontal
 * bearing and return a unit apparent-direction vector. No real sky location,
 * platform attitude, targets, terrain, time or observer coordinates are used.
 */
export function refractYUpDirection(direction) {
  if (!Array.isArray(direction) || direction.length !== 3 ||
      ![0,1,2].every(i => Number.isFinite(direction[i]))) {
    throw new TypeError('direction must contain exactly three finite numbers');
  }
  const scale = Math.max(...direction.map(Math.abs));
  if (scale === 0) throw new RangeError('zero direction');
  const [x,y,z] = direction.map(v => v / scale);
  const horizontal = Math.hypot(x,z);
  const elevation = Math.atan2(y,horizontal) / RAD;
  // The tolerance is only for roundoff when constructing an exact boundary vector.
  const result = standardSkyRefraction(elevation < MIN && elevation >= MIN - 1e-12 ? MIN : elevation);
  if (horizontal === 0) return {...result, direction: [0,1,0]};
  if (result.apparentAltitudeDeg === MAX) return {...result, direction: [0,1,0]};
  const a = result.apparentAltitudeDeg * RAD;
  const c = Math.cos(a);
  return {...result, direction: [x / horizontal * c, Math.sin(a), z / horizontal * c]};
}
