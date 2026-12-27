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
