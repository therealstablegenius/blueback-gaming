// Run with the exact parent wind-core.js as argument. No network or production I/O.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const load=async path=>import('data:text/javascript;base64,'+readFileSync(path).toString('base64'));
const old=await load(process.argv[2]);
const current=await load(new URL('./wind-turbine/wind-core.js',import.meta.url));
function run(m,hz){
 const s=m.createRun(),dt=1/hz;assert(m.setWind(s,6));assert(m.connect(s,true));
 for(let i=0;i<5*hz;i++)assert(m.step(s,dt));assert(m.injectFault(s));
 let n=0;while(s.omega>m.MODEL.stopOmega&&n<3000){assert(m.step(s,dt));n++;}
 assert(n<3000);
 const before=m.report(s);assert(m.record(s));return {hz,faultTicks:n,before,after:m.report(s)};
}
for(const hz of [60,120]){
 const parent=run(old,hz),candidate=run(current,hz);
 for(const k of ['angleRad','energyJ','netWindWorkJ','lossJ','kineticJ','omegaRadPerSec'])assert.equal(candidate.before[k],parent.before[k]);
 assert.equal(candidate.after.omegaRadPerSec,0);assert.equal(candidate.after.kineticJ,0);
 assert.equal(candidate.after.latchDissipationJ,parent.after.kineticJ);
 assert(Math.abs(candidate.after.balanceResidualJ)<1e-8);
 console.log(JSON.stringify({parent,candidate}));
}
