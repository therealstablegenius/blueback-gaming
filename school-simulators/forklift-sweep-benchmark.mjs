// Same clear route on both separately built preview trees. No renderer or wall-clock simulation.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import os from 'node:os';
const roots=['baseline-preview','dist-school-preview'];
const versions=await Promise.all(roots.map(async root=>{
 const path='../'+root+'/casino-floor/';
 const [f,c,s]=await Promise.all(['practice3d-forklift.js','practice3d-core.js','practice3d-specs.js'].map(p=>import(path+p)));
 return {f,c,spec:f.makeLiftExercise(s.LABS.forklift),samples:[]};
}));
function route(v,record){
 const {f,c,spec,samples}=v;
 const run=c.createRun(spec);run.selected='vehicle';run.objects.vehicle.forkHeight=f.FORK.floor;
 function move(d,n){for(let i=0;i<n;i++){let t=performance.now();const r=f.moveLift(run,d,.54,spec);const ms=performance.now()-t;assert(r.ok,d);if(record)samples.push(ms);}}
 move('forward',21);assert(f.performLift(run,spec).ok);move('up',3);move('back',6);move('rightTurn',10);move('forward',22);move('leftTurn',10);move('forward',7);move('down',3);assert(f.performLift(run,spec).ok);move('back',19);assert(f.performLift(run,spec).ok);assert(run.completed);
}
for(let i=0;i<5;i++)for(const v of versions)route(v,false);
for(let i=0;i<30;i++)for(const index of i%2?[1,0]:[0,1])route(versions[index],true);
const stats=a=>{a.sort((x,y)=>x-y);return {n:a.length,p50:a[Math.floor(.5*(a.length-1))],p95:a[Math.floor(.95*(a.length-1))],p99:a[Math.floor(.99*(a.length-1))],max:a.at(-1)}};
console.log(JSON.stringify({node:process.version,cpu:os.cpus()[0]?.model||'not reported',platform:process.platform,method:'CPU wall elapsed ms per moveLift; 5 warmup + 30 paired alternating clear routes each; includes action logging; excludes rendering/input',baseline:stats(versions[0].samples),candidate:stats(versions[1].samples)},null,2));
