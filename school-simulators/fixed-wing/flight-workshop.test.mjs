import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,start,pause,resume,advance,freeze,restore,attitude,record,horizonTransform,instrument,SAMPLE_PERIOD_TICKS,DELIVERY_DELAY_TICKS,MAX_EXPECTED_AGE_TICKS} from '../../dist-school-preview/casino-floor/flight-workshop-core.js';
import {flightStart,flightStep} from '../../dist-school-preview/casino-floor/simkit-dynamics.js';
const run=()=>{const c=create();start(c);return c;};
test('fixed 60 Hz reproduces baseline step exactly across frame partitions',()=>{const a=run(),b=run(),s=flightStart(),u={pitch:.5,roll:.4,power:.1,rudder:-.2};for(let i=0;i<100;i++)advance(a,10000,u);for(let i=0;i<50;i++)advance(b,20000,u);for(let i=0;i<60;i++)flightStep(s,u,1/60);assert.equal(a.tick,60);assert.deepEqual(a.state,b.state);assert.deepEqual(a.state,s);});
test('bounded gap discards 900ms and executes six ticks',()=>{const c=run();assert.equal(advance(c,1e6,{}),6);assert.equal(c.discardedUs,900000);});
test('pause drops substep remainder and gates motion until explicit resume',()=>{const c=run();advance(c,25000,{});pause(c);const old=record(c);advance(c,100000,{pitch:1});assert.deepEqual(record(c),old);resume(c);advance(c,10000,{});assert.equal(c.tick,1);advance(c,7000,{});assert.equal(c.tick,2);});
test('frozen attitude is isolated from dynamics and restores reference',()=>{const a=run(),b=run();freeze(a);for(let i=0;i<8;i++){advance(a,100000,{roll:1,pitch:1});advance(b,100000,{roll:1,pitch:1});}assert.deepEqual(a.state,b.state);assert.deepEqual(attitude(a),{pitch:0,roll:0,frozen:true});assert.ok(a.state.pitch>0&&a.state.roll>0);restore(a);assert.deepEqual(attitude(a),{pitch:instrument(b).pitch,roll:instrument(b).roll,frozen:false});});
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

const step=(c,u={pitch:.8,roll:.7,power:.1})=>advance(c,16667,u);
test('sample receipt uses original measurement state, three ticks later',()=>{
 const c=run();const initial=instrument(c);assert.equal(initial.measurementTick,0);assert.equal(initial.deliveryTick,0);
 for(let i=0;i<5;i++)step(c);const at5={pitch:c.state.pitch,roll:c.state.roll};
 assert.equal(instrument(c).sequence,0);assert.equal(c.instrument.pending.sequence,1);
 step(c);step(c);assert.equal(instrument(c).sequence,0);
 step(c);const displayed=instrument(c);assert.equal(displayed.sequence,1);assert.equal(displayed.measurementTick,5);assert.equal(displayed.deliveryTick,8);assert.equal(displayed.ageTicks,3);
 assert.deepEqual(attitude(c),{...at5,frozen:false});assert.notEqual(displayed.pitch,c.state.pitch);
});
test('normal receipt age stays within modeled bound and only one pending sample',()=>{
 const c=run();let max=0;
 for(let i=0;i<180;i++){step(c);const v=instrument(c);max=Math.max(max,v.ageTicks);assert.ok(v.ageTicks<=MAX_EXPECTED_AGE_TICKS);assert.equal(v.status,'sampled');
  if(v.sequence>0)assert.equal(v.deliveryTick-v.measurementTick,DELIVERY_DELAY_TICKS);
  if(c.instrument.pending)assert.equal(c.instrument.pending.measurementTick%SAMPLE_PERIOD_TICKS,0);
 }
 assert.equal(max,7);
});
test('freeze holds last delivered receipt, not newer ground truth or pending sample',()=>{
 const c=run();for(let i=0;i<12;i++)step(c);const pre=instrument(c);assert.equal(pre.measurementTick,5);
 assert.equal(freeze(c),true);assert.equal(freeze(c),false);assert.equal(instrument(c).status,'held');
 step(c);assert.equal(instrument(c).status,'stale-held');assert.equal(instrument(c).measurementTick,5);
 for(let i=0;i<17;i++)step(c);assert.deepEqual(attitude(c),{pitch:pre.pitch,roll:pre.roll,frozen:true});
 assert.equal(instrument(c).deliveryTick,pre.deliveryTick);assert.equal(instrument(c).ageTicks,25);
 assert.ok(c.instrument.delivered.sequence>pre.sequence);
});
test('restore uses latest background delivered receipt without restamping',()=>{
 const c=run();for(let i=0;i<12;i++)step(c);freeze(c);for(let i=0;i<19;i++)step(c);
 const latest={...c.instrument.delivered};assert.equal(restore(c),true);assert.equal(restore(c),false);
 const v=instrument(c);assert.equal(v.measurementTick,latest.measurementTick);assert.equal(v.deliveryTick,latest.deliveryTick);
 assert.equal(v.sequence,latest.sequence);assert.equal(v.ageTicks,c.tick-latest.measurementTick);
 assert.equal(v.status,'sampled');assert.notEqual(v.measurementTick,c.tick);
 const e=c.trace.at(-1);assert.equal(e.kind,'display-restore');assert.equal(e.measurementTick,latest.measurementTick);
});
test('pause and discarded frame time do not advance simulated sample clock',()=>{
 const c=run();for(let i=0;i<8;i++)step(c);freeze(c);pause(c);const old=instrument(c);
 advance(c,5000000,{pitch:1});assert.deepEqual(instrument(c),old);resume(c);
 assert.equal(advance(c,1e6,{pitch:1}),6);assert.equal(instrument(c).ageTicks,old.ageTicks+6);
 assert.equal(c.discardedUs,900000);
});
test('sample sequence and receipt replay independent of frame partition',()=>{
 const a=run(),b=run(),u={pitch:.8,roll:.7};for(let i=0;i<100;i++)advance(a,10000,u);for(let i=0;i<50;i++)advance(b,20000,u);
 assert.deepEqual(a.state,b.state);assert.deepEqual(a.instrument,b.instrument);assert.deepEqual(instrument(a),instrument(b));assert.equal(a.tick,60);
});
test('new session initializes clean receipt and detached export',()=>{
 const c=run();for(let i=0;i<13;i++)step(c);freeze(c);const r=record(c),v=instrument(c);r.instrument.measurementTick=-1;r.events.at(-1).measurementTick=-2;
 assert.deepEqual(instrument(c),v);assert.equal(c.trace.at(-1).measurementTick,v.measurementTick);
 const clean=create();assert.equal(clean.traceDropped,0);assert.equal(instrument(clean).sequence,0);assert.equal(instrument(clean).ageTicks,0);
});
test('150 pause/resume pairs retain 256 events and disclose all 45 omissions',()=>{
 const c=run();for(let i=0;i<150;i++){pause(c);resume(c);}const r=record(c);
 assert.equal(r.events.length,256);assert.equal(r.traceDropped,45);assert.equal(r.eventHistoryComplete,false);
 assert.notEqual(r.events[0].kind,'start');assert.equal(record(run()).eventHistoryComplete,true);
});
test('display freeze and restore never modify original flight law',()=>{
 const a=run(),b=run(),u={pitch:.2,roll:-.2,power:.1};
 for(let i=0;i<140;i++){if(i===17)freeze(a);if(i===100)restore(a);step(a,u);step(b,u);}
 assert.deepEqual(a.state,b.state);assert.deepEqual(a.instrument,b.instrument);assert.equal(a.tick,b.tick);
});
