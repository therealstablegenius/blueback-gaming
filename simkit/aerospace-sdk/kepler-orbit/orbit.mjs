// Civilian educational two-body model; no real flight or mission guidance.
// Explicit SI units and inertial right-handed reference axes. This is a
// fixed-orbit approximation, not a measured satellite/planet ephemeris.
import { kepler3, radius, pmod } from './vendor/astronomia-kepler.mjs';
const TAU = 2*Math.PI;
const wrap = angle => pmod(angle + Math.PI, TAU) - Math.PI;
function bounded(name,v,lo,hi) {
  if (!Number.isFinite(v) || v<lo || v>hi) throw new RangeError(name);
  return v;
}
export const MAX_CYCLES = 1e6;
export function createOrbit({
  semimajorMeters, eccentricity, muMeters3PerSecond2,
  inclinationRad = 0, ascendingNodeRad = 0, argumentOfPeriapsisRad = 0,
  meanAnomalyAtEpochRad = 0,
}={}) {
  const a = bounded('semimajorMeters',semimajorMeters,1e3,1e15);
  const e = bounded('eccentricity',eccentricity,0,.95);
  const mu = bounded('muMeters3PerSecond2',muMeters3PerSecond2,1e5,1e25);
  const i = bounded('inclinationRad',inclinationRad,0,Math.PI);
  const O = bounded('ascendingNodeRad',ascendingNodeRad,-TAU,TAU);
  const w = bounded('argumentOfPeriapsisRad',argumentOfPeriapsisRad,-TAU,TAU);
  const M0 = bounded('meanAnomalyAtEpochRad',meanAnomalyAtEpochRad,-TAU,TAU);
  const n = Math.sqrt(mu / a**3), periodSeconds = TAU / n;
  const beta = Math.sqrt(1-e*e);
  // Columns of Rz(O) Rx(i) Rz(w); orientation preserves lengths.
  const cO=Math.cos(O), sO=Math.sin(O), ci=Math.cos(i), si=Math.sin(i),
    cw=Math.cos(w), sw=Math.sin(w);
  const p=[cO*cw-sO*sw*ci,sO*cw+cO*sw*ci,sw*si];
  const q=[-cO*sw-sO*cw*ci,-sO*sw+cO*cw*ci,cw*si];
  const rotate=(x,y)=>p.map((v,k)=>v*x+q[k]*y);
  const position = E=>rotate(a*(Math.cos(E)-e),a*beta*Math.sin(E));
  function stateAtSeconds(elapsedSeconds) {
    bounded('elapsedSeconds',elapsedSeconds,-MAX_CYCLES*periodSeconds,MAX_CYCLES*periodSeconds);
    const M=wrap(M0 + n*(elapsedSeconds % periodSeconds));
    const E=kepler3(e,M);
    const factor=n*a/(1-e*Math.cos(E));
    return { positionMeters:position(E),
      velocityMetersPerSecond:rotate(-factor*Math.sin(E),factor*beta*Math.cos(E)),
      radiusMeters:radius(E,e,a), meanAnomalyRad:M, eccentricAnomalyRad:E };
  }
  function sampleOrbit(segments=128) {
    if (!Number.isInteger(segments)||segments<16||segments>512) throw new RangeError('segments');
    const points=Array.from({length:segments},(_,j)=>position(TAU*j/segments));
    points.push([...points[0]]);
    return points;
  }
  return Object.freeze({semimajorMeters:a,eccentricity:e,muMeters3PerSecond2:mu,periodSeconds,
    periapsisMeters:a*(1-e),apoapsisMeters:a*(1+e),stateAtSeconds,sampleOrbit});
}
// Visualization only. +X stays +X, inertial +Z becomes up (+Y), +Y
// becomes -Z; determinant +1. Never feed compressed render units to physics.
export function toSceneUnits(vector,metersPerSceneUnit) {
  if (!Array.isArray(vector)||vector.length!==3||!vector.every(Number.isFinite)) throw new TypeError('vector');
  bounded('metersPerSceneUnit',metersPerSceneUnit,1,1e15);
  return [vector[0]/metersPerSceneUnit,vector[2]/metersPerSceneUnit,-vector[1]/metersPerSceneUnit];
}
export const SYNTHETIC_PARAMS=Object.freeze({
  semimajorMeters:1e9,eccentricity:.38,muMeters3PerSecond2:1e16,
  inclinationRad:.29,ascendingNodeRad:.21,argumentOfPeriapsisRad:.42
});
export const SCENE_METERS_PER_UNIT=1e8;
export const SAMPLE_TIERS=Object.freeze({low:64,medium:128,high:256,ultra:256});
