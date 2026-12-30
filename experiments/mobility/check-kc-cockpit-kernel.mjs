// Validation-only: reproduces actual original KernelTrack methods and kernel step,
// pinning each source blob and isolating it in a temporary ESM directory.
// No browser, live provider, game state, geographic data, or production requests.
import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {deriveMotion,FRAME,WIND_FRAME} from './kc-cockpit-motion.mjs';

const profiles={
  baseline:{root:process.env.MOBILITY_OLD_ROOT,commit:'17c869756485cfce62cd3eb61dd69b3d745c3d18',blobs:{'kc-flight.js':'f45cd13e8a7e3a15f7119e1ce2691b94c3086b49','aerospace-core.js':'1fa6b8ef8793a380fac7e3a21d4ce60dce9ba4dd'}},
  current:{root:process.env.MOBILITY_MAIN_ROOT,commit:'19f041ec242dbd4e5087467e7bcc2085ce7c3ba4',blobs:{'kc-flight.js':'24a5ea442f989ba76c2d60d9e7d52c01312a538d','aerospace-core.js':'cdc9e55fc51da36771dab033a05cbf3027731c1f'}}
};
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const temp=await mkdtemp(join(tmpdir(),'blueback-cockpit-validation-'));
let modules={};
try{
 for(const [name,p] of Object.entries(profiles)){
  assert(p.root,`Set ${name==='baseline'?'MOBILITY_OLD_ROOT':'MOBILITY_MAIN_ROOT'} to an exact source checkout; no automatic fetch.`);
  const dir=join(temp,name);await mkdir(dir);
  await writeFile(join(dir,'package.json'),'{"type":"module"}\n');
  for(const [file,expected] of Object.entries(p.blobs)){
   const b=await readFile(resolve(p.root,'axiom0-casino/floor',file));
   assert.equal(sha(b),expected,`${name}:${file} must be exact blob`);
   await writeFile(join(dir,file),b);
  }
  modules[name]=await import(pathToFileURL(join(dir,'kc-flight.js')).href);
 }
 const close=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
 const scenarios=[{name:'ducted-craft-mass',mass:1450,vel:[30,12,-40]},{name:'tour-paraglider-mass',mass:110,vel:[8,-1,-11]}];
 for(const c of scenarios)test(`exact historical baseline first airborne step fails: ${c.name}`,()=>{
  const t=new modules.baseline.KernelTrack({mass:c.mass,msl0:225});
  t.place(0,300,0,...c.vel,Math.PI/2,.2,-.3);
  assert.throws(()=>t.move(1/60,...t.out,...c.vel,Math.PI/2,.2,-.3),{name:'TypeError',message:'c.step is not a function'});
 });
 function replay(c){
  const t=new modules.current.KernelTrack({mass:c.mass,msl0:225});
  t.place(0,300,0,...c.vel,Math.PI/2,.2,-.3);
  let trace=[],last,initial,checks=0,maxSpeedError=0,maxPoseError=0;
  for(let tick=1;tick<=240;tick++){
   // Bounded synthetic command sequence, NOT an actual flight/landing, device,
   // georeferenced trajectory, vehicle game controller or calibrated flight data.
   const h=Math.PI/2+.25*Math.sin(tick/30),pitch=.2*Math.cos(tick/37),roll=-.3*Math.sin(tick/41);
   const v=[c.vel[0]+.5*Math.sin(tick/17),c.vel[1]+.2*Math.cos(tick/29),c.vel[2]+.3*Math.sin(tick/23)];
   const p=t.move(1/60,...t.out,...v,h,pitch,roll);
   const s=t.snapshot(new Float64Array(48));
   assert(s.every(Number.isFinite));assert(p.every(Number.isFinite));
   assert.equal(s[41],tick);close(s[40],tick/60,1e-10);
   close(Math.hypot(...s.slice(6,10)),1);
   close(s[14],Math.hypot(...s.slice(3,6)));assert.equal(s[18],t.core.telemetry[5]);
   maxPoseError=Math.max(maxPoseError,Math.abs(p[0]-s[0]),Math.abs(p[1]-(s[1]-225)),Math.abs(p[2]-s[2]));
   close(p[0],s[0]);close(p[1],s[1]-225);close(p[2],s[2]);
   const sample={source:'SIM',frame:FRAME,epoch:1,slots:s},clock={epoch:1,tick,paused:false};
   const wind={source:'SIM',frame:WIND_FRAME,epoch:1,atTick:tick,validThroughTick:tick+3,eastMS:4,northMS:-2,upMS:1};
   const reading=deriveMotion(sample,clock,wind),noWind=deriveMotion(sample,clock);
   assert.equal(reading.status,'CURRENT');assert.equal(reading.ageTicks,0);
   assert.equal(reading.windStatus,'SIM');assert.equal(reading.windAgeTicks,0);
   assert.equal(noWind.airRelativeMS,null);
   close(reading.groundMS,Math.hypot(s[3],s[5]));close(reading.worldMS,s[14]);
   close(reading.verticalMS,s[4]);close(reading.airRelativeMS,Math.hypot(s[3]-4,-s[5]+2,s[4]-1));
   const hd=((h*180/Math.PI)%360+360)%360;
   close(Math.abs(((reading.headingDeg-hd+540)%360)-180),0,1e-8);
   maxSpeedError=Math.max(maxSpeedError,Math.abs(reading.worldMS-s[14]));
   assert.equal(deriveMotion({...sample,source:'LIVE'},clock,wind).status,'SOURCE_REJECTED');
   assert.equal(deriveMotion(sample,{...clock,tick:tick+4},wind).status,'STALE');
   assert.equal(deriveMotion(sample,{...clock,epoch:2},wind).status,'EPOCH_MISMATCH');
   assert.equal(deriveMotion(sample,{...clock,paused:true},wind).status,'PAUSED');
   assert.equal(deriveMotion(sample,clock,{...wind,source:'OBSERVED'}).airRelativeMS,null);
   assert.equal(deriveMotion(sample,{...clock,tick:tick+1},{...wind,validThroughTick:tick}).windStatus,'STALE');
   trace.push([...s,...p,reading.worldMS,reading.groundMS,reading.airRelativeMS]);checks++;
   initial??={worldMS:reading.worldMS,groundMS:reading.groundMS,airRelativeMS:reading.airRelativeMS};
   last={worldMS:reading.worldMS,groundMS:reading.groundMS,airRelativeMS:reading.airRelativeMS};
  }
  return {trace,checks,maxSpeedError,maxPoseError,initial,last};
 }
 for(const c of scenarios)test(`current exact real producer, source separation and replay: ${c.name}`,()=>{
  const a=replay(c),b=replay(c);assert.deepEqual(a,b);
  const {trace,...summary}=a;
  assert.equal(summary.checks,240);assert.equal(summary.maxPoseError,0);assert.ok(summary.maxSpeedError<=1e-9);
  console.log(JSON.stringify({profile:c.name,stepsPerReplay:240,replays:2,summary,traceSHA256:createHash('sha256').update(JSON.stringify(trace)).digest('hex')}));
 });
}finally{
 // Node test callbacks above are synchronous, use after to keep files until all tests finish.
 after(()=>rm(temp,{recursive:true,force:true}));
}
