// Original Blueback civilian educational coordinate adapter. No observation feed, propagation, targeting, or network.
import {gstimeInternal, eciToEcf, ecfToEci} from './vendor/satellite-js-frame.mjs';
export const FRAME = Object.freeze({
  id: 'blueback-mean-sidereal-approx',
  units: 'metres; metres/second; radians; UTC milliseconds',
  // Same Earth rotation rate as Blueback GeodesyFrame; approximate constant.
  omegaRadPerSecond: 7.292115e-5
});
const DAY_MS=86400000;
const J2000=2451545;
const J2000_UTC_MS=946728000000;
function vector(v) {
  if ((!Array.isArray(v)&&!ArrayBuffer.isView(v)) || v.length!==3 || !Array.from(v).every(Number.isFinite))
    throw new TypeError('Expected a finite SI vector of length three');
  if(v.some(x=>Math.abs(x)>1e11)) throw new RangeError('Educational coordinate exceeds numeric envelope');
  return {x:v[0],y:v[1],z:v[2]};
}
function arr(v){return [v.x,v.y,v.z];}
function jdUT1(utcMs, dut1Seconds) {
  if(!Number.isFinite(utcMs)||utcMs<Date.UTC(1900,0,1)||utcMs>=Date.UTC(2101,0,1)
    ||!Number.isFinite(dut1Seconds)||Math.abs(dut1Seconds)>0.9)
    throw new RangeError('Expected explicit UTC ms (1900–2100) and DUT1 within ±0.9 seconds');
  return J2000+(utcMs-J2000_UTC_MS+dut1Seconds*1000)/DAY_MS;
}
// Mean sidereal approximation only. Not ITRF/GCRF, no precession-nutation, polar motion or EOP ingest.
// With omitted DUT1, UTC approximates UT1 (potential tens to hundreds of metres at orbital radii).
export function siderealAngle(utcMs,dut1Seconds=0){return gstimeInternal(jdUT1(utcMs,dut1Seconds));}
export function inertialToEarthFixed(positionM, utcMs,dut1Seconds=0) {
  return arr(eciToEcf(vector(positionM),siderealAngle(utcMs,dut1Seconds)));
}
export function earthFixedToInertial(positionM, utcMs,dut1Seconds=0) {
  return arr(ecfToEci(vector(positionM),siderealAngle(utcMs,dut1Seconds)));
}
// For velocity relative to rotating Earth, subtract omega cross r after axis rotation.
// Deliberately separate from the rotation-only vector APIs; applies to synthetic states only.
export function inertialStateToEarthFixed(positionM,velocityMps,utcMs,dut1Seconds=0) {
  const g=siderealAngle(utcMs,dut1Seconds);
  const p=eciToEcf(vector(positionM),g), v=eciToEcf(vector(velocityMps),g), w=FRAME.omegaRadPerSecond;
  return {positionM:arr(p),velocityMps:[v.x+w*p.y,v.y-w*p.x,v.z]};
}
export function earthFixedStateToInertial(positionM,velocityMps,utcMs,dut1Seconds=0) {
  const g=siderealAngle(utcMs,dut1Seconds),p=vector(positionM),v=vector(velocityMps),w=FRAME.omegaRadPerSecond;
  return {positionM:arr(ecfToEci(p,g)),velocityMps:arr(ecfToEci({x:v.x-w*p.y,y:v.y+w*p.x,z:v.z},g))};
}
// Right-handed Y-up Earth-centred render axes for an educational globe (X=ECEF X, Y=ECEF Z, Z=-ECEF Y).
// Distinct from local Blueback X-east/Y-up/Z-south; no geocentric units passed to the local game solver.
export function earthFixedToGlobe(positionM,metersPerUnit){
  if(!Number.isFinite(metersPerUnit)||metersPerUnit<1||metersPerUnit>1e9)throw new RangeError('Explicit metres per scene unit 1–1e9 required');
  const p=vector(positionM);return [p.x/metersPerUnit,p.z/metersPerUnit,-p.y/metersPerUnit];
}
export function globeToEarthFixed(scenePosition,metersPerUnit){
  if(!Number.isFinite(metersPerUnit)||metersPerUnit<1||metersPerUnit>1e9)throw new RangeError('Explicit metres per scene unit 1–1e9 required');
  const p=vector(scenePosition);const m=[p.x*metersPerUnit,-p.z*metersPerUnit,p.y*metersPerUnit];vector(m);return m;
}
// Use the already-supported GeodesyFrame contract, in SI, with its established local Three.js axes.
// Call once per educational marker update; no mutations of the engine object.
export function earthFixedToBluebackLocal(positionM,frame) {
  const p=vector(positionM);
  const o=vector(frame?.originECEF);
  const a=frame?.enuMatrix;
  if(!ArrayBuffer.isView(a)||a.length!==9||!Array.from(a).every(Number.isFinite))throw new TypeError('Expected Blueback GeodesyFrame');
  const x=p.x-o.x,y=p.y-o.y,z=p.z-o.z;
  return [a[0]*x+a[1]*y+a[2]*z,a[6]*x+a[7]*y+a[8]*z,-(a[3]*x+a[4]*y+a[5]*z)];
}
