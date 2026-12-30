import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createAirportTurnService} from './airport-turn-service.mjs';
const xyz=o=>[o.x,o.y,o.z],delta=(a,b)=>xyz(a).map((v,i)=>v-xyz(b)[i]),dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const mag=a=>Math.hypot(...a);
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b} (tolerance ${tol})`);
const origin={x:0,y:0,z:0}, make=overrides=>createAirportTurnService({origin,...overrides});
test('flat reference route: analytic endpoints and time labels for both turn directions',()=>{
 for(const turn of [-1,1]){
  const s=make({turn});assert.equal(s.completionSeconds,67);
  const R=48/Math.PI;
  const phases=['TAXI_TO_FUEL','FUELING','TAXI_TO_PARK','PARKED','TAXI_TO_HANGAR','HANGARED'];
  const ts=[0,12,42,51,61,67];
  ts.forEach((t,i)=>{const a=s.sample(t);assert.equal(a.phase,phases[i]);assert.equal(a.source,'SIM');close(a.speedMps,0);assert.ok(a.wheels.every(w=>w.speedMps===0));});
  const fuel=s.sample(12),park=s.sample(51),hangar=s.sample(67);
  close(fuel.x,0);close(fuel.z,-32);close(park.x,turn*R);close(park.z,-32-R);
  close(hangar.x,turn*(R+16));close(hangar.z,-32-R);close(hangar.headingRadians,turn*Math.PI/2);
  assert.deepEqual(hangar,s.sample(3600));
 }
});
test('continuity, smooth stop and true pavement path distance',()=>{
 const s=make({grade:.03,crossfall:-.04,headingRadians:.61});
 for(const t of [12,42,51,61,67]){
  const a=s.sample(t-1e-5),b=s.sample(t+1e-5);
  assert.ok(mag(delta(a,b))<1e-8);close(mag(delta(a.forward,b.forward)),0,1e-8);
  assert.ok(a.speedMps<1e-4&&b.speedMps<1e-4);
  a.wheels.forEach((w,i)=>{assert.ok(mag(delta(w.contact,b.wheels[i].contact))<1e-8);close(w.rollRadians,b.wheels[i].rollRadians,1e-7);});
 }
 for(let t=0;t<=67;t+=.125){const a=s.sample(t);assert.ok(a.speedMps>=0&&a.speedMps<=4+1e-12);}
 assert.equal(s.sample(67).distanceMetres,72);
});
test('fuel/park/hangar stationary and only fictional fuel changes',()=>{
 const s=make();for(const [start,stop] of [[12,42],[51,61],[67,3600]]){
  const a=s.sample(start),b=s.sample(stop);
  for(let i=0;i<3;i++){close(xyz(a)[i],xyz(b)[i]);close(a.wheels[i].rollRadians,b.wheels[i].rollRadians);}
 }
 close(s.sample(12).fuelFraction,.25);close(s.sample(27).fuelFraction,.625);close(s.sample(42).fuelFraction,1);
});
test('orthonormal plane, rigid tricycle distances and wheel contact across 10 headings, slopes and both turns',()=>{
 let samples=0,maxPlane=0,maxRadius=0,maxTrack=0;
 for(const [grade,crossfall] of [[0,0],[.03,.04],[-.03,-.04],[.04,-.02],[0,.05]])
 for(const headingRadians of [0,.31,.61,1,Math.PI/2,2,Math.PI,-Math.PI/2,-.73,5.8])
 for(const turn of [-1,1]){
  const start={x:200,y:170,z:-24};
  const s=createAirportTurnService({origin:start,grade,crossfall,headingRadians,turn});
  const rawN=[-grade*Math.sin(headingRadians)-crossfall*Math.cos(headingRadians),1,grade*Math.cos(headingRadians)-crossfall*Math.sin(headingRadians)];const n=rawN.map(v=>v/mag(rawN));
  for(const t of [0,6,12,27,42,43,45,46.5,49,50,51,55,61,64,67,3600]){
   const a=s.sample(t),f=xyz(a.forward),r=xyz(a.right);samples++;
   close(mag(f),1);close(mag(r),1);close(mag(xyz(a.normal)),1);close(dot(f,r),0);close(dot(f,n),0);close(dot(r,n),0);
   for(const w of a.wheels){
    const p=Math.abs(dot(delta(w.contact,start),n));maxPlane=Math.max(maxPlane,p);close(p,0,1e-10);
    const off=delta(w.center,w.contact),err=Math.abs(mag(off)-w.radius);maxRadius=Math.max(maxRadius,err);
    close(err,0,1e-10);close(dot(off,n),w.radius,1e-10);
   }
   const [nose,left,right]=a.wheels;
   const track=mag(delta(right.contact,left.contact));maxTrack=Math.max(maxTrack,Math.abs(track-2.3));close(track,2.3,1e-10);
   close(mag(delta(nose.contact,left.contact)),Math.hypot(3,1.15),1e-10);close(mag(delta(nose.contact,right.contact)),Math.hypot(3,1.15),1e-10);
  }
 }
 assert.equal(samples,1600);
 console.log(JSON.stringify({poses:samples,wheelContacts:samples*3,maxPlaneResidualM:maxPlane,maxRadiusResidualM:maxRadius,maxTrackResidualM:maxTrack}));
});
test('main-wheel inner/outer paths and nose path match analytic quarter arc on both sides',()=>{
 const k=Math.PI/48;
 for(const turn of [-1,1]){
  const s=make({turn});const a=s.sample(42),b=s.sample(51),m=s.sample(46.5);
  const travel=b.wheels.map((w,i)=>(w.rollRadians-a.wheels[i].rollRadians)*w.radius);
  close(travel[0],24*Math.hypot(1,3*k));close(travel[1],24*(1+1.15*k*turn));close(travel[2],24*(1-1.15*k*turn));
  assert.equal(Math.sign(travel[1]-travel[2]),turn);close(Math.abs(travel[1]-travel[2]),2*1.15*Math.PI/2);
  close(m.wheels[0].steerRadians,Math.atan(turn*3*k));
  close(m.wheels[1].steerRadians,0);close(m.wheels[2].steerRadians,0);
  close(a.wheels[0].steerRadians,0);close(b.wheels[0].steerRadians,0);
 }
});
test('central differences verify axle and each wheel velocity, rolling direction and roll-distance derivative',()=>{
 let samples=0,maxSpeed=0,maxDirection=0;
 for(const turn of [-1,1])for(const [grade,crossfall] of [[0,0],[.03,.04],[-.03,.04]]){
  const s=make({turn,grade,crossfall,headingRadians:.61});
  for(const t of [1,3,6,9,11,43,44,45,46.5,48,49,50,62,64,66]){
   const h=1e-4,a=s.sample(t-h),b=s.sample(t+h),m=s.sample(t),d=delta(b,a).map(x=>x/(2*h));close(mag(d),m.speedMps,1e-6);
   for(let i=0;i<3;i++){
    const w=m.wheels[i],vel=delta(b.wheels[i].contact,a.wheels[i].contact).map(x=>x/(2*h));
    const expected=xyz(m.forward).map((x,i)=>(x*Math.cos(w.steerRadians)+xyz(m.right)[i]*Math.sin(w.steerRadians))*w.speedMps);
    const speedErr=Math.abs(mag(vel)-w.speedMps);maxSpeed=Math.max(maxSpeed,speedErr);
    const directionErr=mag(vel.map((x,i)=>x-expected[i]));maxDirection=Math.max(maxDirection,directionErr);
    close(speedErr,0,1e-6);close(directionErr,0,1e-6);
    close((b.wheels[i].rollRadians-a.wheels[i].rollRadians)*w.radius/(2*h),w.speedMps,1e-6);
    samples++;
   }
  }
 }
 assert.equal(samples,270);console.log(JSON.stringify({wheelVelocityChecks:samples,maxSpeedResidualMps:maxSpeed,maxVectorResidualMps:maxDirection}));
});
test('deterministic random access, state isolation and invalid data rejection',()=>{
 const input={x:20,y:7,z:-15},s=createAirportTurnService({origin:input,grade:.02,crossfall:.01,turn:-1}),r=createAirportTurnService({origin:{...input},grade:.02,crossfall:.01,turn:-1});
 input.x=9999;
 const times=[67,46.5,0,12,43,27,46.5,1e15];
 for(const t of times){const a=s.sample(t);assert.deepEqual(a,r.sample(t));a.wheels[0].center.x=99;assert.deepEqual(s.sample(t),r.sample(t));}
 for(const t of [-1,NaN,Infinity,'3',null])assert.throws(()=>s.sample(t),RangeError);
 for(const settings of [{origin:null},{headingRadians:NaN},{grade:Infinity},{crossfall:'0.02'},{grade:.05,crossfall:.01},{turn:0},{turn:'1'},{origin:{x:1e7,y:0,z:0}}])assert.throws(()=>make(settings),RangeError);
});
test('exact current observed buffer rejects synthetic service frames and mixed tracks',async()=>{
 const core=await readFile(new URL('../../axiom0-casino/floor/kmkc-air-core.js',import.meta.url));
 const {ObservedAirBuffer}=await import('data:text/javascript;base64,'+core.toString('base64'));
 const b=new ObservedAirBuffer(),now=10000;
 const observed={source:'OBSERVED',id:'fictional-observed-fixture',lat:39,lon:-94,alt_msl_m:230,heading_deg:0,ts_ms:now};
 const sim={...observed,...make().sample(46.5),id:'synthetic-turn-fixture'};
 b.ingest({source:'OBSERVED',state:'AVAILABLE',tracks:[observed,sim]},now);assert.deepEqual(b.positions(now).map(p=>p.id),[observed.id]);
 b.ingest({source:'SIM',state:'AVAILABLE',tracks:[observed]},now);assert.deepEqual(b.positions(now),[]);
});
