import test from 'node:test';
import assert from 'node:assert/strict';
import {bennett, saemundsson} from './vendor/astronomia-refraction.mjs';
import {standardSkyRefraction as refract, refractYUpDirection as direction} from './refraction.mjs';
const R=Math.PI/180;
const close=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t, String(a)+' vs '+String(b));
const vec=(alt,az,scale=1)=>[Math.cos(alt*R)*Math.cos(az*R)*scale,Math.sin(alt*R)*scale,Math.cos(alt*R)*Math.sin(az*R)*scale];
test('pinned upstream standard atmosphere numerical example',()=>{
  const h0=.5*R, lower=bennett(h0), upper=h0-lower+32*R/60;
  close(lower/R*60,28.754,.0005);
  close((h0-lower)/R*60,1.246,.0005);
  close(saemundsson(upper)/R*60,24.618,.0005);
});
test('true horizon lifts about half a degree, zenith exactly zero',()=>{
  const v=refract(0);
  assert.ok(v.liftArcmin>28&&v.liftArcmin<30);
  assert.equal(refract(90).liftArcmin,0);
  assert.equal(refract(90).apparentAltitudeDeg,90);
  assert.ok(refract(-1).apparentAltitudeDeg<0);
});
test('apparent horizon near USNO average, not an accuracy guarantee',()=>{
  let lo=-1,hi=0;
  for(let i=0;i<50;i++){const mid=(lo+hi)/2;if(refract(mid).apparentAltitudeDeg<0)lo=mid;else hi=mid;}
  const trueAtHorizon=(lo+hi)/2;
  assert.ok(Math.abs(-trueAtHorizon*60-34)<2);
  close(refract(trueAtHorizon).apparentAltitudeDeg,0,1e-12);
});
test('dense bounded deterministic sweep and monotonicity',()=>{
  let prevA=-Infinity,prevLift=Infinity;
  for(let i=0;i<=9100;i++){
    const h=-1+i/100,r=refract(h);
    assert.deepEqual(refract(h),r);
    assert.ok(r.apparentAltitudeDeg>=h&&r.apparentAltitudeDeg<=90);
    assert.ok(r.apparentAltitudeDeg>prevA);
    assert.ok(r.liftArcmin<=prevLift+1e-9&&r.liftArcmin>=0);
    close((r.apparentAltitudeDeg-h)*60,r.liftArcmin,1e-9);
    prevA=r.apparentAltitudeDeg;prevLift=r.liftArcmin;
  }
});
test('scene bearing, magnitude and projected elevation invariants',()=>{
  for(const h of [-1,-.5,0,1,5,15,45,85,89.9])for(let az=0;az<360;az+=15){
    const r=direction(vec(h,az));
    close(Math.hypot(...r.direction),1);
    close(Math.atan2(r.direction[1],Math.hypot(r.direction[0],r.direction[2]))/R,r.apparentAltitudeDeg);
    const expected=vec(r.apparentAltitudeDeg,az);
    for(let k=0;k<3;k++)close(r.direction[k],expected[k]);
    for(const scale of [1e-300,1e300]){
      const other=direction(vec(h,az,scale));
      for(let k=0;k<3;k++)close(other.direction[k],r.direction[k]);
    }
  }
  assert.deepEqual(direction([0,1,0]).direction,[0,1,0]);
  for (const scale of [Number.MAX_VALUE,Number.MIN_VALUE]) {
    const out = direction([scale,0,scale]);
    close(Math.hypot(...out.direction),1);
    close(out.direction[0],out.direction[2]);
  }
});
test('exact module formula retained when unmodified',()=>{
  for(const h of [-1,-.5,0,5,15,45,85]){
    close(refract(h).liftArcmin,saemundsson(h*R)/R*60);
  }
});
test('domain and shape fail closed',()=>{
  for(const x of [-1.01,90.01,NaN,Infinity,-Infinity,null,undefined,'0',{}])assert.throws(()=>refract(x),RangeError);
  for(const x of [[],[1,2],[1,2,3,4],[1,,2],[1,NaN,0],[Infinity,0,1],[0,0,0],[0,-1,0],null,new Float64Array([1,1,1])])assert.throws(()=>direction(x));
});
