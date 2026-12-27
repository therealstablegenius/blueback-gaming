import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,start,pause,resume,advance,freeze,restore,attitude,record,horizonTransform} from '../../dist-school-preview/casino-floor/flight-workshop-core.js';
import {flightStart,flightStep} from '../../dist-school-preview/casino-floor/simkit-dynamics.js';
const run=()=>{const c=create();start(c);return c;};
test('fixed 60 Hz reproduces baseline step exactly across frame partitions',()=>{const a=run(),b=run(),s=flightStart(),u={pitch:.5,roll:.4,power:.1,rudder:-.2};for(let i=0;i<100;i++)advance(a,10000,u);for(let i=0;i<50;i++)advance(b,20000,u);for(let i=0;i<60;i++)flightStep(s,u,1/60);assert.equal(a.tick,60);assert.deepEqual(a.state,b.state);assert.deepEqual(a.state,s);});
test('bounded gap discards 900ms and executes six ticks',()=>{const c=run();assert.equal(advance(c,1e6,{}),6);assert.equal(c.discardedUs,900000);});
test('pause drops substep remainder and gates motion until explicit resume',()=>{const c=run();advance(c,25000,{});pause(c);const old=record(c);advance(c,100000,{pitch:1});assert.deepEqual(record(c),old);resume(c);advance(c,10000,{});assert.equal(c.tick,1);advance(c,7000,{});assert.equal(c.tick,2);});
test('frozen attitude is isolated from dynamics and restores reference',()=>{const a=run(),b=run();freeze(a);for(let i=0;i<8;i++){advance(a,100000,{roll:1,pitch:1});advance(b,100000,{roll:1,pitch:1});}assert.deepEqual(a.state,b.state);assert.deepEqual(attitude(a),{pitch:0,roll:0,frozen:true});assert.ok(a.state.pitch>0&&a.state.roll>0);restore(a);assert.deepEqual(attitude(a),{pitch:a.state.pitch,roll:a.state.roll,frozen:false});});
test('rejects invalid time and clamps inputs',()=>{const a=run(),b=run();for(const v of [0,-1,NaN,Infinity])assert.equal(advance(a,v,{}),0);advance(a,100000,{roll:99,pitch:NaN,rudder:Infinity,power:-9});advance(b,100000,{roll:1,pitch:0,rudder:0,power:-1});assert.deepEqual(a.state,b.state);});
test('school envelope stops and blocks further advancement',()=>{const c=run();for(let i=0;i<1000&&!c.state.stopped;i++)advance(c,100000,{});assert.equal(c.mode,'stopped');const t=c.tick;assert.equal(advance(c,100000,{}),0);assert.equal(c.tick,t);assert.equal(resume(c),false);});
test('trace bounded, export detached, no identity or position-feed fields',()=>{const c=run();for(let i=0;i<300;i++)advance(c,17000,{roll:i%2?1:-1});const r=record(c);assert.equal(r.events.length,256);assert.equal(r.source,'synthetic');r.state.y=-1;r.events[0].kind='edited';assert.notEqual(c.state.y,-1);assert.notEqual(c.trace[0].kind,'edited');});
test('ready and stopped sessions cannot be restarted without reset',()=>{const c=create();assert.equal(advance(c,100000,{}),0);assert.equal(freeze(c),false);assert.equal(start(c),true);assert.equal(start(c),false);});

test('canvas horizon roll direction agrees with the actual camera projection',async()=>{
 const T=await import('../../dist-school-preview/casino-floor/three.module.js');
 for(const roll of [-.5,.5]){
  const camera=new T.PerspectiveCamera(61,1,.05,2400);
  camera.quaternion.setFromEuler(new T.Euler(0,0,-roll,'YXZ')).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI));
  camera.updateMatrixWorld(true);const left=new T.Vector3(20,0,100).project(camera),right=new T.Vector3(-20,0,100).project(camera);
  assert.ok(right.x>left.x);assert.ok(Math.abs(Math.atan2(left.y-right.y,right.x-left.x)-horizonTransform({roll,pitch:0}).clockwiseRad)<1e-10);
 }
 assert.ok(horizonTransform({roll:0,pitch:.2}).downPx>0);
});
