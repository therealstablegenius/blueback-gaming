import test from 'node:test';import assert from 'node:assert/strict';
import {initial,tick,advance,clock,balance,ACTUATOR,actuatorPose} from './cdl-airbench/cdl-airbench-model.js';
const near=(a,b,e=1e-10)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
test('fixed initial snapshot and reset are exact and independent',()=>{const a=initial(),b=initial();assert.deepEqual(a,b);assert.notEqual(a.charge,b.charge);assert.equal(a.tick,0);});
test('isolated leak A drains only circuit A with supply off',()=>{const s=advance(initial(),300,{fault:0});near(s.charge[0],.25);near(s.charge[1],.85);near(s.loss[0],.6);near(s.loss[1],0);});
test('isolated leak B drives inverse spring indicator',()=>{const s=advance(initial(),300,{fault:1});near(s.charge[0],.85);near(s.charge[1],.25);near(s.spring,.75);});
test('no idle loss or travel, including 10 minutes',()=>{const s=advance(initial(),36000,{});assert.deepEqual(s.charge,[.85,.85]);assert.deepEqual(s.travel,[0,0]);});
test('supply recovers charge but caps at 1',()=>{let s=advance(initial(),400,{fault:0});s=advance(s,600,{fault:-1,supply:true});assert.deepEqual(s.charge,[1,1]);});
test('service travel rises and release retracts, consumption not indefinite',()=>{let s=advance(initial(),300,{pedal:1});assert(s.travel[0]>.7);const p=s.charge[0];s=advance(s,1200,{pedal:1});near(p,s.charge[0],1e-6);s=advance(s,300,{pedal:0});assert(s.travel[0]<1e-10);});
test('charge, travel, spring remain bounded and ledger closes',()=>{let s=initial();for(let i=0;i<18000;i++){s=tick(s,{fault:i%3-1,pedal:(i%43)/42,supply:i%7===0});for(const v of [...s.charge,...s.travel,s.spring])assert(Number.isFinite(v)&&v>=0&&v<=1);for(let j=0;j<2;j++)near(balance(s,j),0,1e-9);}});
test('state is immutable from caller input and invalid commands retained',()=>{const s=initial(),n=tick(s,{pedal:NaN,supply:0,fault:7});assert.deepEqual(s,initial());assert.equal(n.pedal,0);assert.equal(n.fault,-1);});
test('display cadence independent for same fixed ticks, 30/60/120 Hz',()=>{const run=hz=>{let s=initial();const c=clock();for(let i=0;i<hz*5;i++)c.step(1/hz,()=>s=tick(s,{fault:1,pedal:.5}));return s;};assert.deepEqual(run(30),run(60));assert.deepEqual(run(60),run(120));});
test('background stall bounded, zero/NaN ignored and reset clears remainder',()=>{const c=clock();let n=0;assert.equal(c.step(20,()=>n++),6);assert.equal(n,6);assert.equal(c.step(NaN,()=>n++),0);assert.equal(c.step(.008,()=>n++),0);c.reset();assert.equal(c.step(.009,()=>n++),0);});
test('unbounded tick counts rejected',()=>{for(const v of [-1,36001,NaN,.2])assert.throws(()=>advance(initial(),v,{}),RangeError);});

test('fixed rod remains inside housing through the closed travel range, with unchanged tip',()=>{
 const a=ACTUATOR;let min=Infinity,max=-Infinity;
 for(let i=0;i<=10000;i++){const t=i/10000,p=actuatorPose(t);
  near(p.tipX,.4+.24*t);near(p.tipX-p.rearX,.9);near(p.rodX,(p.tipX+p.rearX)/2);
  assert(p.rearX>a.housingCenter-a.housingLength/2&&p.rearX<a.housingCenter+a.housingLength/2);
  const insertion=a.flangeCenter+a.flangeLength/2-p.rearX;min=Math.min(min,insertion);max=Math.max(max,insertion);
 }
 near(min,.11);near(max,.35);
});
test('fixed-length rocker and coupler close on a continuous branch, without reversal',()=>{
 const a=ACTUATOR;let previous=Infinity;
 for(let i=0;i<=10000;i++){const p=actuatorPose(i/10000);
  near(Math.hypot(p.pinX-p.pivotX,p.pinY-p.pivotY),a.rockerLength);
  near(Math.hypot(p.pinX-p.tipX,p.pinY),a.couplerLength);
  assert(p.rockerAngle<previous);previous=p.rockerAngle;
  assert(p.pinX+.022<.85-.095/2); // existing disc plane, pin clearance only
  assert(p.pinY>=p.pivotY);
 }
});
test('independent circuit state drives distinct poses without modifying state or sharing output',()=>{
 const s=advance(initial(),300,{pedal:1,fault:1}),before=JSON.stringify(s);
 const p=actuatorPose(s.travel[0]),q=actuatorPose(s.travel[1]);assert(p.tipX>q.tipX);
 assert.notEqual(p,q);assert.equal(JSON.stringify(s),before);
 const reuse={};assert.equal(actuatorPose(.25,reuse),reuse);
 assert.deepEqual(actuatorPose(.75,reuse),actuatorPose(.75));
});
test('invalid travel rejected rather than generating impossible geometry',()=>{
 for(const t of [-.001,1.001,Infinity,-Infinity,NaN,null,'0.5'])assert.throws(()=>actuatorPose(t),RangeError);
});

test('independent angle root agrees across the full stroke',()=>{
 for(let i=0;i<=1000;i++){
  const t=i/1000,fx=theta=>Math.hypot(.54+.20*Math.cos(theta)-(.4+.24*t),-.20+.20*Math.sin(theta))-.18;
  let left=0,right=Math.PI/2,fl=fx(left);assert(fl*fx(right)<=0);
  for(let k=0;k<55;k++){const mid=(left+right)/2,v=fx(mid);if(v*fl>0){left=mid;fl=v;}else right=mid;}
  near(actuatorPose(t).rockerAngle,(left+right)/2,1e-12);
 }
});
