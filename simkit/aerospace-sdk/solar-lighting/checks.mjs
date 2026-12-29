// Original Blueback deterministic solar qualification suite; no browser or network required.
// NOAA GML's fractional-year geometric solar model is an independent approximation,
// not a measured ephemeris or a precision reference service.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
import { getPosition } from './vendor/solar-position.mjs';
import { localSun, earthFixedSun, fixedDirectionToLocal, directBeamFactor, groundBeamFactor } from './sun-direction.mjs';

const RAD = Math.PI / 180;
const isNear = (a, b, tol) => Math.abs(a-b) <= tol;
function requireCheck(condition, label) { if (!condition) throw new Error(label); }
function throws(fn) { try { fn(); return false; } catch(e) { return e instanceof TypeError || e instanceof RangeError; } }
function angle(a,b) {
  return Math.atan2(Math.hypot(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x),a.x*b.x+a.y*b.y+a.z*b.z)/RAD;
}
function noaaApprox(ms, lat, lon) {
  const t = new Date(ms), y = t.getUTCFullYear();
  const day = (Date.UTC(y,t.getUTCMonth(),t.getUTCDate())-Date.UTC(y,0,1))/86400000+1;
  const days = (Date.UTC(y+1,0,1)-Date.UTC(y,0,1))/86400000;
  const hrs = t.getUTCHours()+t.getUTCMinutes()/60+t.getUTCSeconds()/3600;
  const gamma = 2*Math.PI/days*(day-1+(hrs-12)/24), c=Math.cos,s=Math.sin;
  const eq = 229.18*(.000075+.001868*c(gamma)-.032077*s(gamma)-.014615*c(2*gamma)-.040849*s(2*gamma));
  const dec = .006918-.399912*c(gamma)+.070257*s(gamma)-.006758*c(2*gamma)+.000907*s(2*gamma)-.002697*c(3*gamma)+.00148*s(3*gamma);
  const p = lat*RAD, H=((hrs*60+eq+4*lon)/4-180)*RAD;
  return {x:-c(dec)*s(H),y:s(p)*s(dec)+c(p)*c(dec)*c(H),z:s(p)*c(dec)*c(H)-c(p)*s(dec)};
}

// Returning results makes every metric directly inspectable by a standalone harness.
export function runSolarChecks() {
  const results = [];
  function group(name, check) {
    try { results.push({name,pass:true,metrics:check()}); }
    catch(e) { results.push({name,pass:false,error:String(e)}); }
  }
  group('pinned upstream position fixture',()=>{
    const s=getPosition(new Date('2013-03-05T00:00:00Z'),50.5,30.5);
    requireCheck(isNear(s.azimuth,-2.5003175907168385,1e-12)&&isNear(s.altitude,-.7000406838781611,1e-12),'upstream position mismatch');
    return s;
  });
  group('unit vector, fixed/local and NOAA approximation grid',()=>{
    let count=0,maxUnitError=0,maxFixedAngleDeg=0,maxReferenceAngleDeg=0;
    for(const year of [2000,2013,2024,2026,2050]) for(const month of [0,2,5,8,11])
      for(const hr of [0,6,12,18]) for(const lat of [-80,-45,0,39.0997,65,80])
        for(const lon of [-180,-94.5786,0,90,180]){
          const ms=Date.UTC(year,month,21,hr), v=localSun(ms,lat,lon);
          const other=fixedDirectionToLocal(earthFixedSun(ms),lat,lon);
          maxUnitError=Math.max(maxUnitError,Math.abs(Math.hypot(v.x,v.y,v.z)-1));
          maxFixedAngleDeg=Math.max(maxFixedAngleDeg,angle(v,other));
          maxReferenceAngleDeg=Math.max(maxReferenceAngleDeg,angle(v,noaaApprox(ms,lat,lon)));
          requireCheck(v.azimuthDeg>=0&&v.azimuthDeg<360&&v.altitudeDeg>=-90&&v.altitudeDeg<=90,'coordinate range');
          requireCheck(v.aboveGeometricHorizon===(v.y>0),'horizon sign');count++;
        }
    requireCheck(count===3000,'grid count');
    requireCheck(maxUnitError<1e-12&&maxFixedAngleDeg<1e-7,'geometry/unit transform tolerance');
    requireCheck(maxReferenceAngleDeg<1.0,'independent approximate model disagreement');
    return {count,maxUnitError,maxFixedAngleDeg,maxReferenceAngleDeg};
  });
  group('date line and pole continuity',()=>{
    let maxDateLineDeg=0,maxPoleTransformDeg=0;
    for(const lat of [-90,-60,0,60,90])for(const ms of [Date.UTC(2000,0,1),Date.UTC(2026,5,21,12),Date.UTC(2050,11,31,23,59,59)]){
      maxDateLineDeg=Math.max(maxDateLineDeg,angle(localSun(ms,lat,-180),localSun(ms,lat,180)));
      for(const lon of [-180,-90,0,90,180])maxPoleTransformDeg=Math.max(maxPoleTransformDeg,angle(localSun(ms,lat,lon),fixedDirectionToLocal(earthFixedSun(ms),lat,lon)));
    }
    requireCheck(maxDateLineDeg<1e-7&&maxPoleTransformDeg<1e-7,'date line or pole inconsistency');
    return {maxDateLineDeg,maxPoleTransformDeg};
  });
  group('ideal one-square-metre normal and ground horizon factors',()=>{
    const east={x:1,y:0,z:0}, west={x:-1,y:0,z:0}, up={x:0,y:1,z:0};
    const morning=localSun(Date.UTC(2026,2,20,7),0,0), noon=localSun(Date.UTC(2026,2,20,12),0,0),
      afternoon=localSun(Date.UTC(2026,2,20,17),0,0), midnight=localSun(Date.UTC(2026,2,20),0,0);
    const faint=localSun(Date.UTC(2026,2,20,6),0,0);
    const samples=[['morning',morning],['noon',noon],['afternoon',afternoon],['midnight',midnight],['before-horizon',faint]].map(([time,s])=>({time,altitudeDeg:s.altitudeDeg,azimuthDeg:s.azimuthDeg,east:groundBeamFactor(east,s),up:groundBeamFactor(up,s),west:groundBeamFactor(west,s),unoccludedEast:directBeamFactor(east,s)}));
    requireCheck(samples[0].east>.95&&samples[0].west===0&&samples[2].west>.9&&samples[2].east===0,'east/west daylight orientation');
    requireCheck(samples[1].up>.99&&samples[3].up===0&&samples[4].east===0&&samples[4].unoccludedEast>.99,'horizon gate versus off-world incidence');
    requireCheck(directBeamFactor(up,up)===1&&directBeamFactor(up,east)===0&&directBeamFactor(east,west)===0,'cosine cardinal checks');
    requireCheck(isNear(directBeamFactor({x:1,y:1,z:0},up),Math.SQRT1_2,1e-15),'45 degree cosine');
    return {samples};
  });
  group('invalid time, coordinate, and vector inputs fail closed',()=>{
    const d=Date.UTC(2026,0,1), valid={x:1,y:0,z:0}, zero={x:0,y:0,z:0}, nan={x:NaN,y:0,z:0};
    const cases=[
      ()=>localSun('2026-01-01',0,0),()=>localSun(new Date(d),0,0),()=>localSun(d+.5,0,0),
      ()=>localSun(Date.UTC(1999,11,31),0,0),()=>localSun(Date.UTC(2051,0,1),0,0),()=>localSun(Infinity,0,0),
      ()=>localSun(d,91,0),()=>localSun(d,0,-181),()=>localSun(d,NaN,0),()=>localSun(d,0,'12'),
      ()=>directBeamFactor(zero,valid),()=>directBeamFactor(valid,nan),()=>fixedDirectionToLocal(null,0,0),
      ()=>fixedDirectionToLocal(valid,0,181),()=>groundBeamFactor(zero,{x:1,y:-1,z:0})
    ];
    requireCheck(cases.every(throws),'invalid argument accepted');
    return {count:cases.length};
  });
  group('extreme finite vector normalization and deterministic replay',()=>{
    const big={x:Number.MAX_VALUE,y:Number.MAX_VALUE,z:0}, tiny={x:Number.MIN_VALUE,y:Number.MIN_VALUE,z:0};
    requireCheck(isNear(directBeamFactor(big,tiny),1,1e-15),'scaled finite normalization');
    const utc=Date.UTC(2026,11,27,19,47), run=()=>JSON.stringify(localSun(utc,39.0997,-94.5786));
    const once=run();for(let i=0;i<100;i++)requireCheck(run()===once,'nondeterminism');
    return {repetitions:100};
  });
  return results;
}
