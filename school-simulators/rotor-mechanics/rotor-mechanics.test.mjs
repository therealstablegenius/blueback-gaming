import test from 'node:test';
import assert from 'node:assert/strict';
import * as api from './rotor-mechanics-core.js';
function runRotorTests(a){
 const outcomes=[];let worstPlane=0,worstMean=0,worstRadius=0,worstLink=0;
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const close=(x,y,tol=1e-10)=>assert(Math.abs(x-y)<=tol,`${x} != ${y}`);
 const sum=v=>v.reduce((x,y)=>x+y,0);
 const test=(name,fn)=>{try{fn();outcomes.push({name,pass:true})}catch(e){outcomes.push({name,pass:false,error:String(e.message)})}};
 const deg=Math.PI/180;
 test("neutral pitch: four equal blades and 0/90/180/270 azimuth",()=>{const s=a.createState();const k=a.kinematics(s);k.blades.forEach((b,i)=>{close(b.pitch,6*deg);close(b.azimuth,i*Math.PI/2)});});
 test("collective moves all four blades equally and translates the plate",()=>{const s=a.createState();a.setControls(s,{collective:0});const b=a.kinematics(s);a.setControls(s,{collective:1});const c=a.kinematics(s);close(c.center[1]-b.center[1],.25);c.blades.forEach((v,i)=>close(v.pitch-b.blades[i].pitch,12*deg));});
 test("cyclic produces opposite pairs; zero change in four-blade mean",()=>{const s=a.createState();for(let p=0;p<360;p+=3){a.setPhase(s,p*deg);a.setControls(s,{x:.6,z:.8});const b=a.kinematics(s).blades.map(v=>v.pitch);const mean=sum(b)/4;worstMean=Math.max(worstMean,Math.abs(mean-6*deg));close(mean,6*deg);close(b[0]+b[2],12*deg);close(b[1]+b[3],12*deg);}});
 test("one full rotation is periodic",()=>{const s=a.createState();a.setControls(s,{x:-.3,z:.7});a.setPhase(s,.37);const u=a.kinematics(s);a.setPhase(s,.37+20*a.TAU);const v=a.kinematics(s);for(let i=0;i<4;i++){close(u.blades[i].pitch,v.blades[i].pitch);u.blades[i].plate.forEach((x,j)=>close(x,v.blades[i].plate[j]));}});
 test("cyclic clamped to unit disk and invalid input rejected atomically",()=>{const s=a.createState();assert(a.setControls(s,{collective:17,x:2,z:-9}),"valid");close(s.collective,1);close(Math.hypot(s.x,s.z),1);const before=JSON.stringify(s);assert(!a.setControls(s,{collective:0,x:NaN}),"reject NaN");assert(!a.setPhase(s,Infinity),"reject infinity");assert(JSON.stringify(s)===before,"atomic");});
 test("branch-independent ring and link endpoints on tilted plate and horn",()=>{for(let c of [0,.5,1])for(let x of [-1,0,1])for(let z of [-1,0,1])for(let p=0;p<360;p+=10){const s=a.createState();a.setControls(s,{collective:c,x,z});a.setPhase(s,p*deg);const k=a.kinematics(s);const dot=(u,v)=>sum(u.map((q,j)=>q*v[j]));close(dot(k.ex,k.normal),0);close(dot(k.ez,k.normal),0);close(dot(k.ex,k.ez),0);for(const b of k.blades){const d=b.plate.map((v,j)=>v-k.center[j]);const err=Math.abs(dot(d,k.normal));worstPlane=Math.max(worstPlane,err);close(err,0);const radius=Math.hypot(...d);worstRadius=Math.max(worstRadius,Math.abs(radius-a.RING));close(radius,a.RING);const radial=b.horn[0]*Math.sin(b.azimuth)+b.horn[2]*Math.cos(b.azimuth);const tangent=b.horn[0]*Math.cos(b.azimuth)-b.horn[2]*Math.sin(b.azimuth);close(radial,a.RING);const hornRadius=Math.hypot(tangent,b.horn[1]-a.HUB);worstLink=Math.max(worstLink,Math.abs(hornRadius-.30));close(hornRadius,.30);assert(b.pitch>=-6*deg-1e-10&&b.pitch<=18*deg+1e-10,"pitch bound");}}});
 test("neutral cyclic leaves plate horizontal",()=>{const s=a.createState();const k=a.kinematics(s);k.normal.forEach((v,i)=>close(v,[0,1,0][i]));k.blades.forEach(b=>close(b.plate[1],k.center[1]));});
 test("paused and invalid-time update leaves phase unchanged",()=>{const s=a.createState();a.setPhase(s,1.7);a.advance(s,.05);close(a.phase(s),1.7);a.setPlaying(s,true);a.advance(s,NaN);a.advance(s,-2);close(a.phase(s),1.7);});
 test("120 Hz deterministic phase under differently partitioned time",()=>{const s=a.createState(),t=a.createState();a.setPlaying(s,true);a.setPlaying(t,true);for(let i=0;i<1200;i++)a.advance(s,1/120);for(let i=0;i<600;i++)a.advance(t,1/60);assert(s.ticks===1200&&s.ticks===t.ticks,"tick partition");close(a.phase(s),a.phase(t));close(a.phase(s),8-a.TAU);});
 test("catch-up bounded to twelve ticks and dropped time recorded",()=>{const s=a.createState();a.setPlaying(s,true);assert(a.advance(s,1)===12,"cap");close(s.droppedSeconds,.9);close(a.phase(s),.08);});
 test("manual phase wraps and clears residual tick state",()=>{const s=a.createState();a.setPlaying(s,true);a.advance(s,.035);a.setPhase(s,-Math.PI/2);close(a.phase(s),1.5*Math.PI);assert(s.ticks===0&&s.remainder===0,"reset");});
 test("long-run rebasing maintains phase continuity",()=>{const s=a.createState();a.setPlaying(s,true);s.ticks=1199999;const expected=(a.phase(s)+a.DT*a.RATE)%a.TAU;a.advance(s,a.DT);assert(s.ticks===0,"rebase");close(a.phase(s),expected);});
 return {outcomes,measurements:{assemblyCases:3*3*3*36,bladeCases:3*3*3*36*4,worstPlane,worstMean,worstRadius,worstLink,tolerance:1e-10}};
}
const result=runRotorTests(api);
for(const row of result.outcomes)test(row.name,()=>assert.ok(row.pass,row.error));
console.log(JSON.stringify(result.measurements));
