import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./wind-turbine/wind-core.js',import.meta.url),'utf8');
const m=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const {DT,MODEL,createRun,setWind,connect,injectFault,canRecord,record,step,residual,report,ledgerConsistent}=m;
function run(dt,wind=6){
 const s=createRun();
 for(const [v,connected,seconds] of [[wind,true,10],[0,false,2],[8,true,10],[1,true,1]]){
  assert(setWind(s,v));assert(connect(s,connected));
  for(let t=0;t<Math.round(seconds/dt);t++)assert(step(s,dt));
 }
 assert(injectFault(s));let n=0;
 while(s.omega>MODEL.stopOmega&&n++<100000)assert(step(s,dt));
 assert(n<100000);assert(ledgerConsistent(s));assert(canRecord(s));return s;
}
test('duplicate finite energy, lost work and other isolated faults cannot award latch credit or advance',()=>{
 const valid=run(DT);
 const faults=[{electric:valid.electric+1},{loss:valid.loss+1},{windWork:valid.windWork+1},{holdLoss:valid.loss+1},{tick:-1},{theta:-1},{omega:NaN},{electric:-1}];
 for(const patch of faults){
  const copy={...valid,...patch},before=structuredClone(copy);
  assert(!ledgerConsistent(copy));assert(!canRecord(copy));assert(!record(copy));assert(!step(copy,DT));assert(!report(copy).complete);assert.deepEqual(copy,before);
 }
 const empty=createRun();empty.electric=1;
 assert(!setWind(empty,6));assert(!connect(empty,true));assert(!injectFault(empty));assert(!step(empty));
});
test('completion is withheld for a corrupted completed export; fresh reset is valid',()=>{
 const s=run(DT);assert(record(s));assert(report(s).complete);
 s.electric+=1;
 assert(!report(s).complete);assert(!report(s).latched);assert(!report(s).ledgerConsistent);
 const reset=createRun();assert(ledgerConsistent(reset));assert(!report(reset).complete);assert(setWind(reset,5));assert(connect(reset,true));assert(step(reset));
});
test('24 synthetic wind schedules across 60, 120, 240 Hz close energy balance and replay deterministically',()=>{
 for(const dt of [DT,DT/2,DT/4])for(let wind=1;wind<=8;wind++){
  const a=run(dt,wind),b=run(dt,wind);
  assert.deepEqual(a,b);assert(record(a));assert(record(b));assert.deepEqual(a,b);
  assert.equal(a.omega,0);assert(ledgerConsistent(a));assert(report(a).complete);assert(Math.abs(residual(a))<1e-7);
  const snapshot=structuredClone(a);assert(!record(a));assert(!step(a,dt));assert.deepEqual(a,snapshot);
 }
});
