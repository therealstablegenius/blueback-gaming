// Matched aligned confirmation, excluding rendering, input, and state creation.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import os from 'node:os';
const versions=await Promise.all(['baseline-preview','dist-school-preview'].map(async dir=>{
 const core=await import('../'+dir+'/casino-floor/practice3d-core.js'),{LABS}=await import('../'+dir+'/casino-floor/practice3d-specs.js');
 return {core,spec:LABS.tugboat,samples:[]};
}));
function run(v,measure){
 const r=v.core.createRun(v.spec);r.step=2;r.selected='vehicle';Object.assign(r.objects.vehicle,{x:7.12,z:-8.74,y:0,heading:1.6});
 const t=performance.now();const out=v.core.completeGoal(r,v.spec);const dt=performance.now()-t;
 assert(out.ok&&r.completed);if(measure)v.samples.push(dt);
}
for(let i=0;i<500;i++)for(const v of versions)run(v,false);
for(let i=0;i<3000;i++)for(const j of i%2?[1,0]:[0,1])run(versions[j],true);
const stats=a=>{a.sort((x,y)=>x-y);return {n:a.length,p50:a[Math.floor(.5*(a.length-1))],p95:a[Math.floor(.95*(a.length-1))],p99:a[Math.floor(.99*(a.length-1))],max:a.at(-1)}};
console.log(JSON.stringify({node:process.version,hostCPU:os.cpus()[0]?.model,method:'500 warmups + 3000 paired alternating calls per version; wall elapsed ms per completeGoal of identical aligned pose; state setup excluded; no graphics/input',baseline:stats(versions[0].samples),candidate:stats(versions[1].samples)},null,2));
