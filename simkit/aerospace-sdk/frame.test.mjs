import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {siderealAngle,inertialToEarthFixed,earthFixedToInertial,inertialStateToEarthFixed,earthFixedStateToInertial,earthFixedToGlobe,globeToEarthFixed,earthFixedToBluebackLocal} from './frame.mjs';
const base=await import('data:text/javascript;base64,'+readFileSync(new URL('../../axiom0-casino/floor/aerospace-core.js',import.meta.url)).toString('base64'));
const epoch=Date.UTC(2000,0,1,12),r=6778137;
const near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b} (tol ${e})`);
const norm=x=>Math.hypot(...x);
const distance=(x,y)=>norm(x.map((v,i)=>v-y[i]));
const angle=x=>((x+Math.PI*3)%(Math.PI*2))-Math.PI;
test('independent J2000 mean sidereal angle and solar-day drift',()=>{
  near(siderealAngle(epoch)*180/Math.PI,280.460618375,1e-8);
  near(angle(siderealAngle(epoch+86400000)-siderealAngle(epoch))*180/Math.PI,.985647366,1e-6);
  near(angle(siderealAngle(epoch+21600000)-siderealAngle(epoch))*180/Math.PI,90.24641184,1e-6);
});
test('approximate UT1 offset rotates the Earth in correct direction',()=>{
  const delta=angle(siderealAngle(epoch,.9)-siderealAngle(epoch));
  near(delta,7.292115e-5*.9,3e-9);
});
test('inertial conversion roundtrip preserves distance, handedness and axial component',()=>{
  let max=0;
  for(let t=0;t<24;t++)for(let k=0;k<32;k++){
    const p=[r*Math.cos(k*.2),r*Math.sin(k*.2),Math.sin(k)*r/3];
    const q=inertialToEarthFixed(p,epoch+t*3600000);
    const back=earthFixedToInertial(q,epoch+t*3600000);
    max=Math.max(max,distance(p,back));near(norm(q),norm(p),5e-9);assert.equal(q[2],p[2]);
  }
  assert.ok(max<5e-9);console.log('768 position cases max roundtrip metres', max);
});
test('fixed inertial demonstration shows Earth-fixed longitude moves west approximately 90.246 degrees after six hours',()=>{
  const initial=earthFixedToInertial([r,0,0],epoch);
  const q=inertialToEarthFixed(initial,epoch+21600000);
  near(Math.atan2(q[1],q[0])*180/Math.PI,-90.24641184,1e-6);
  console.log('synthetic unrotated comparison displacement metres',distance([r,0,0],q));
});
test('rotating Earth state correction, inertial inverse, and central finite difference',()=>{
  const p=[r,0,0],v=[0,0,0];const t=epoch+12345678;
  const s=inertialStateToEarthFixed(p,v,t);
  near(norm(s.velocityMps),7.292115e-5*r,1e-9);
  const p0=inertialToEarthFixed(p,t-5000),p1=inertialToEarthFixed(p,t+5000);
  assert.ok(distance(s.velocityMps,p1.map((x,i)=>(x-p0[i])/10))<.004);
  const pre=earthFixedStateToInertial(s.positionM,s.velocityMps,t);
  assert.ok(distance(pre.positionM,p)<5e-9);assert.ok(norm(pre.velocityMps)<1e-10);
});
test('right-handed Y-up scaled globe roundtrip',()=>{
  assert.deepEqual(earthFixedToGlobe([1e6,2e6,3e6],1e6),[1,3,-2]);
  assert.deepEqual(globeToEarthFixed([1,3,-2],1e6),[1e6,2e6,3e6]);
});
test('compatible with pinned Blueback GeodesyFrame at 81 combinations; axes are East Up South',()=>{
  let max=0;
  for(const lat of [-65,0,39.0997])for(const lon of [-170,-94.5786,135]){
    const f=new base.GeodesyFrame(lat,lon,270);
    for(const dt of [-.01,0,.01])for(const dl of [-.01,0,.01]){
      const p=new Float64Array(3),q=new Float64Array(3);
      f.geodeticToECEF(lat+dt,lon+dl,415,p);
      f.geodeticToLocalENU(lat+dt,lon+dl,415,q);
      max=Math.max(max,distance(earthFixedToBluebackLocal(p,f),[...q]));
      if(!dl&&!dt)near(q[1],145,1e-7);
    }
  }
  assert.ok(max<1e-8);console.log('81 existing-engine local comparisons max metres',max);
});
test('invalid time, DUT1, vector and render scale reject instead of silent NaN',()=>{
  for(const x of [NaN,Infinity,'2000-01-01',Date.UTC(1899,0,1)])assert.throws(()=>siderealAngle(x));
  assert.throws(()=>siderealAngle(epoch,1));assert.throws(()=>inertialToEarthFixed([0,NaN,1],epoch));
  assert.throws(()=>inertialToEarthFixed([1,2],epoch));assert.throws(()=>earthFixedToGlobe([0,0,0],0));
  assert.throws(()=>earthFixedToBluebackLocal([0,0,0],{}));assert.throws(()=>globeToEarthFixed([1e9,0,0],1e9));
});
