import {test} from 'node:test';import assert from 'node:assert/strict';
import {DT,M,createRun,command,insertBarrier,canInsert,step,eligible,record,gap,report} from './construction/construction-core.js';
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
const ticks=(s,n,dt=DT)=>{for(let i=0;i<n;i++)assert.equal(step(s,dt),true);};
function getSpeed(dt=DT){const s=createRun();command(s,1);ticks(s,Math.round(1.25/dt),dt);return s;}
function stop(s,dt=DT){command(s,0);for(let i=0;i<1000&&s.v!==0;i++)step(s,dt);assert.equal(s.v,0);}
test('stationary, no early credit, invalid input and tick fail closed',()=>{const s=createRun();ticks(s,10);near(s.x,M.minX);assert.equal(record(s),false);assert.equal(command(s,2),false);assert.equal(step(s,0),false);assert.equal(step(s,DT*2),false);});
test('acceleration reaches cap and integrates analytic distance',()=>{const s=getSpeed();near(s.v,1);near(s.x,M.minX+.5*M.accel*1.25**2);});
test('constant braking distance analytic and no reversal',()=>{const s=getSpeed(),x=s.x;stop(s);near(s.x-x,1/(2*M.brake));ticks(s,30);near(s.x-x,1/(2*M.brake));});
test('timestep 60/120 Hz yields same analytic braking position',()=>{const a=getSpeed(),b=getSpeed(DT/2);stop(a);stop(b,DT/2);near(a.x,b.x);});
test('advance then brake in bay earns credit, frozen after record',()=>{const s=createRun();command(s,1);while(s.x<1.65)step(s);assert.equal(record(s),false);stop(s);assert.ok(eligible(s));assert.equal(record(s),true);assert.equal(step(s),false);assert.equal(command(s,-1),false);});
test('wrong stopped location and moving bay deny credit',()=>{const s=createRun();command(s,1);while(s.x<M.bayMin)step(s);assert.equal(eligible(s),false);});
test('barrier predictive interlock stops before clearance guard without contact',()=>{const s=createRun();assert.ok(insertBarrier(s));command(s,1);ticks(s,600);assert.equal(s.interlock,true);assert.equal(s.contact,false);assert.equal(s.v,0);assert.ok(gap(s)>=M.margin);assert.equal(command(s,1),false);assert.equal(record(s),false);});
test('injected late-but-eligible barrier at speed preserves clearance',()=>{const s=createRun();command(s,1);while(s.x<-1.05)step(s);assert.ok(canInsert(s));assert.ok(insertBarrier(s));ticks(s,600);assert.equal(s.contact,false);assert.ok(gap(s)>=M.margin);});
test('cannot insert behind or within trolley',()=>{const s=createRun();command(s,1);while(s.x<=M.insertMaxX)step(s);assert.equal(insertBarrier(s),false);});
test('travel bounds and hard fallback never credit',()=>{const s=createRun();command(s,-1);ticks(s,60);assert.equal(s.x,M.minX);assert.equal(s.contact,true);assert.equal(s.interlock,true);assert.equal(record(s),false);});
test('reverse command first brakes then moves in reverse; deterministic replay',()=>{const run=()=>{const s=getSpeed();command(s,-1);ticks(s,75);assert.ok(s.v<0);return report(s);};assert.deepEqual(run(),run());});

// Internal deterministic samples only, with zero delivery delay; simulated fault, not real equipment.
import {dropSignal,sensorAge,sensorStatus,SENSOR_TIMEOUT_S} from './construction/construction-core.js';
test('healthy sample sequence, measurement time, and delivery time follow completed virtual steps',()=>{
 const s=createRun();ticks(s,11);let r=report(s).sensor;assert.equal(r.sequence,11);near(r.measurementTimeS,11*DT);near(r.deliveryTimeS,r.measurementTimeS);near(r.ageS,0);assert.equal(sensorStatus(s),'SYNTHETIC FRESH');
 assert.ok(insertBarrier(s));step(s);near(report(s).sensor.lastGapM,gap(s));assert.equal(s.interlock,false);
});
test('dropout freezes original sample and denies new drive and credit immediately',()=>{
 const s=getSpeed();const before=report(s).sensor;assert.equal(dropSignal(s),true);assert.equal(dropSignal(s),false);
 assert.equal(command(s,1),false);assert.equal(command(s,-1),false);assert.equal(record(s),false);
 ticks(s,14);assert.equal(s.interlock,false);near(sensorAge(s),14*DT);assert.equal(sensorStatus(s),'SYNTHETIC DROPOUT');
 let r=report(s).sensor;assert.equal(r.sequence,before.sequence);near(r.measurementTimeS,before.measurementTimeS);near(r.deliveryTimeS,before.deliveryTimeS);
 step(s);assert.equal(s.interlock,true);assert.equal(s.faultReason,'sensor-stale');near(r.measurementTimeS+SENSOR_TIMEOUT_S,s.sensor.latchTime);assert.equal(s.command,0);assert.equal(sensorStatus(s),'SYNTHETIC STALE');
});
test('cap-speed dropout latency plus braking matches analytic distance at 60 and 120 Hz',()=>{
 const run=dt=>{const s=getSpeed(dt),x=s.x;dropSignal(s);ticks(s,Math.round(SENSOR_TIMEOUT_S/dt),dt);near(s.sensor.latchX-x,M.maxV*SENSOR_TIMEOUT_S);
 for(let i=0;i<200&&s.v!==0;i++)step(s,dt);near(s.v,0);near(s.x-x,M.maxV*SENSOR_TIMEOUT_S+M.maxV**2/(2*M.brake));assert.equal(s.contact,false);assert.equal(eligible(s),false);return s.x;};
 near(run(DT),run(DT/2));
});
test('non-dividing virtual timestep expires at first boundary within one tick',()=>{
 const s=createRun(),dt=.013;dropSignal(s);while(!s.interlock)assert.ok(step(s,dt));
 assert.ok(s.sensor.latchTime>=SENSOR_TIMEOUT_S&&s.sensor.latchTime<SENSOR_TIMEOUT_S+dt);near(s.x,M.minX);assert.equal(s.v,0);
});
test('dropout at rest ages only by explicit ticks and reset is separate new state',()=>{
 const s=createRun();dropSignal(s);const snapshot=report(s);assert.deepEqual(report(s),snapshot);ticks(s,15);
 assert.equal(s.interlock,true);assert.equal(command(s,1),false);assert.equal(record(s),false);near(s.x,M.minX);
 const next=createRun();assert.equal(sensorStatus(next),'SYNTHETIC FRESH');assert.equal(next.interlock,false);assert.equal(next.sensor.sequence,0);assert.ok(command(next,1));
});
test('brake permitted before expiry, no record even if in bay during dropout',()=>{
 const s=createRun();command(s,1);while(s.x<1.65)step(s);stop(s);assert.ok(eligible(s));
 dropSignal(s);assert.equal(eligible(s),false);assert.equal(record(s),false);assert.ok(command(s,0));ticks(s,15);assert.equal(s.interlock,true);assert.equal(command(s,0),false);
});
test('barrier geometry retains priority over stale sample and cannot be bypassed',()=>{
 const s=getSpeed();while(s.x<-1.05)step(s);assert.ok(insertBarrier(s));dropSignal(s);ticks(s,100);
 assert.equal(s.interlock,true);assert.equal(s.contact,false);assert.ok(gap(s)>=M.margin);assert.equal(s.v,0);assert.equal(record(s),false);assert.notEqual(s.sensor.latchTime,null);
});
test('invalid simulated sample metadata rejects step without mutating state',()=>{
 for(const patch of [{measurementTime:1},{measurementTime:-1},{sequence:1},{sequence:-1},{sequence:NaN},{connected:'yes'}]){
  const s=createRun();Object.assign(s.sensor,patch);const before=structuredClone(s);assert.equal(step(s),false);assert.deepEqual(s,before);
 }
});
test('dropout cannot be triggered after successful record; nominal route unchanged',()=>{
 const s=createRun();command(s,1);while(s.x<1.65)step(s);stop(s);assert.ok(record(s));assert.equal(dropSignal(s),false);assert.equal(step(s),false);
});
