// SPDX-License-Identifier: MIT
// Scalar Hohmann expressions adapted from poliastro 0.17.0 (see vendor/LICENSE).
// Copyright (c) 2012-2021 Juan Luis Cano Rodríguez and the poliastro development team.
// Original Blueback educational adapter and geometry; metres, seconds, m^3/s^2.
// Two circular, coplanar orbits about a hypothetical spherical body. No operational use.
const finite = Number.isFinite;
export function circularTransfer(mu, ri, rf) {
  if (![mu, ri, rf].every(v => finite(v) && v > 0)) throw new RangeError('Positive finite SI inputs required');
  // Deliberately bounded classroom domain; not a general astrodynamics solver.
  if (mu < 1e6 || mu > 1e22 || ri < 1e3 || rf < 1e3 || ri > 1e10 || rf > 1e10 || Math.max(ri,rf)/Math.min(ri,rf)>100)
    throw new RangeError('Outside educational domain');
  const a = (ri + rf) / 2;
  const vi = Math.sqrt(mu / ri), vf = Math.sqrt(mu / rf);
  const ti = Math.sqrt(2 * mu / ri - mu / a);
  const tf = Math.sqrt(2 * mu / rf - mu / a);
  let dv1 = ti - vi, dv2 = vf - tf;
  if (ri === rf) dv1 = dv2 = 0;
  const e = (rf - ri) / (rf + ri); // signed: start periapsis or apoapsis
  const coastSeconds = Math.PI * Math.sqrt(a ** 3 / mu);
  return Object.freeze({mu,ri,rf,a,e,vi,vf,ti,tf,dv1,dv2,totalDv:Math.abs(dv1)+Math.abs(dv2),coastSeconds});
}
// Bisection of signed-eccentricity Kepler equation. Fixed bound, monotonic for |e| < 1.
export function atFraction(t, fraction) {
  if (!finite(fraction) || fraction < 0 || fraction > 1) throw new RangeError('Coast fraction must be in [0,1]');
  let E;
  if (fraction === 0) E = 0;
  else if (fraction === 1) E = Math.PI;
  else {
    let lo=0, hi=Math.PI; const M=Math.PI*fraction;
    for(let i=0;i<52;i++){const mid=(lo+hi)/2;if(mid-t.e*Math.sin(mid)<M)lo=mid;else hi=mid;}
    E=(lo+hi)/2;
  }
  const x=t.a*(Math.cos(E)-t.e), y=t.a*Math.sqrt(1-t.e*t.e)*Math.sin(E);
  const radius=Math.hypot(x,y);
  return {x,y,radius,elapsedSeconds:t.coastSeconds*fraction,
    speed:Math.sqrt(t.mu*(2/radius-1/t.a)), eccentricAnomaly:E};
}
// Original classroom extension: differentiate the existing focus ellipse in time.
// The result is an inertial tangent, in m/s, for the ideal fictional model only.
export function velocityAtFraction(t, fraction) {
  const {eccentricAnomaly:E}=atFraction(t,fraction);
  const rate=Math.sqrt(t.mu/t.a**3)/(1-t.e*Math.cos(E));
  return {vx:-t.a*Math.sin(E)*rate,vy:t.a*Math.sqrt(1-t.e*t.e)*Math.cos(E)*rate};
}
// Original classroom extension: resolve velocity into the outward radial and
// prograde local tangent directions (m/s), and their signed flight-path angle.
// This is a readout for the existing fictional coast, not a guidance control.
export function localVelocityAtFraction(t, fraction) {
  const {x,y,radius}=atFraction(t,fraction);
  const {vx,vy}=velocityAtFraction(t,fraction);
  const radial=(fraction===0 || fraction===1 || t.e===0) ? 0 : (x*vx+y*vy)/radius;
  const transverse=(x*vy-y*vx)/radius;
  const angleDegrees=Math.atan2(radial,transverse)*180/Math.PI;
  return {radial,transverse,angleDegrees,tangentX:-y/radius,tangentY:x/radius};
}
// Original ideal two-body gravity vector, in m/s²; no trajectory or guidance data.
export function gravityAtFraction(t, fraction) {
  const {x,y,radius}=atFraction(t,fraction);
  const magnitude=t.mu/radius**2;
  return {ax:-magnitude*x/radius,ay:-magnitude*y/radius};
}
export const TIERS=Object.freeze({mobile:24,medium:48,high:96});
export function sampleArc(t,tier='medium'){
  const n=TIERS[tier];if(!Object.hasOwn(TIERS,tier))throw new RangeError('Unknown quality');
  // Equal-time samples are for playback; display uses 24/48/96 polyline segments.
  return Array.from({length:n+1},(_,i)=>atFraction(t,i/n));
}
