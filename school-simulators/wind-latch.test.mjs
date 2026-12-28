import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=async url=>import('data:text/javascript;base64,'+Buffer.from(readFileSync(url,'utf8')).toString('base64'));
const m=await load(new URL('./wind-turbine/wind-core.js',import.meta.url));
const {MODEL,DT,createRun,setWind,connect,injectFault,canRecord,record,step,kinetic,residual,report}=m;
const near=(a,b,e=1e-10)=>assert(Math.abs(a-b)<=e,`${a} vs ${b}`);
function start(dt=DT){
 const s=createRun();assert(setWind(s,6));assert(connect(s,true));
 for(let i=0;i<Math.round(5/dt);i++)assert(step(s,dt));assert(injectFault(s));return s;
}
function atThreshold(dt=DT){
 const s=start(dt);let n=0;
 while(s.omega>MODEL.stopOmega&&n<3000){assert(step(s,dt));n++;}
 assert(n<3000);assert(s.electric>=MODEL.energyGoal);assert(s.omega>0);return {s,n};
}
test('early latch rejected, no mutation; faulty empty run also fails closed',()=>{
 const s=start(),prior=structuredClone(s);assert(!canRecord(s));assert(!record(s));assert.deepEqual(s,prior);
 const empty=createRun();injectFault(empty);assert(!canRecord(empty));assert(!record(empty));
});
test('continuous hold loss equals integrated brake damping, is a subset of total loss',()=>{
 const s=start();assert.equal(s.holdLoss,0);let manual=0;
 for(let i=0;i<900;i++){const old=s.omega;assert(step(s));const mid=(old+s.omega)/2;manual+=MODEL.hold*mid*mid*DT;assert(s.holdLoss>=0);assert(s.holdLoss<=s.loss);}
 near(s.holdLoss,manual,1e-9);near(residual(s),0,1e-8);
});
test('latch resolves residual kinetic energy exactly at the same phase and tick',()=>{
 const {s,n}=atThreshold();assert.equal(n,541);
 const before=structuredClone(s),K=kinetic(s);assert(canRecord(s));assert(record(s));
 assert.equal(s.omega,0);assert.equal(kinetic(s),0);assert.equal(s.latchLoss,K);
 near(s.loss-before.loss,K,1e-10);assert.equal(s.holdLoss,before.holdLoss);assert.equal(s.theta,before.theta);assert.equal(s.tick,before.tick);
 assert.equal(s.electric,before.electric);assert.equal(s.windWork,before.windWork);assert.equal(s.netRotorPower,0);assert.equal(s.electricPower,0);
 near(residual(s),residual(before),1e-10);near(residual(s),0,1e-8);
});
test('repeat latch, step or controls cannot generate energy or move completed rotor',()=>{
 const {s}=atThreshold();assert(record(s));const after=structuredClone(s);
 assert(!record(s));assert(!canRecord(s));assert(!step(s));assert(!setWind(s,8));assert(!connect(s,true));assert(!injectFault(s));assert.deepEqual(s,after);
 const r=report(s);assert.equal(r.latched,true);assert.equal(r.kineticJ,0);assert.equal(r.holdDissipationJ,s.holdLoss);assert.equal(r.latchDissipationJ,s.latchLoss);assert.equal(r.lossJ,s.loss);
});
test('invalid ledger or impossible fault state cannot earn credit; rejected state unchanged',()=>{
 for(const patch of [{omega:NaN},{omega:-.01},{electric:NaN},{electric:Infinity},{loss:NaN},{holdLoss:-1},{holdLoss:1e9},{latchLoss:.01},{wind:1},{connected:true},{theta:NaN},{windWork:Infinity},{observedLoaded:1}]){
  const {s}=atThreshold();Object.assign(s,patch);const before=structuredClone(s);assert(!canRecord(s));assert(!record(s));assert.deepEqual(s,before);
 }
});
test('same timestep replay is deterministic and each 60/120Hz latch closes energy ledger',()=>{
 const a=atThreshold(DT),b=atThreshold(DT/2);assert.equal(a.n*2,b.n);
 for(const {s} of [a,b]){assert(record(s));near(residual(s),0,1e-8);assert.equal(s.omega,0);}
 near(a.s.electric,b.s.electric,.001);near(a.s.latchLoss,b.s.latchLoss,1e-6);
 const replay=atThreshold(DT);assert(record(replay.s));assert.deepEqual(a.s,replay.s);
});
test('while not latched, zero wind/load and low speed never award before fault',()=>{
 const s=createRun();s.observedLoaded=true;s.electric=MODEL.energyGoal;assert(!record(s));
});
test('reset uses fresh local state, no inherited virtual hold or latch credit',()=>{
 const {s}=atThreshold();assert(record(s));const fresh=createRun();assert.equal(fresh.latchLoss,0);assert.equal(fresh.holdLoss,0);assert.equal(fresh.complete,false);assert(!canRecord(fresh));assert.equal(report(fresh).latched,false);
});
