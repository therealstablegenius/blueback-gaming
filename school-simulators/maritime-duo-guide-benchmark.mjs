// Pure CPU gate timing, not frame rate or hardware simulation performance.
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as after from './maritime-duo/maritime-duo-core.js';
const before=await import(pathToFileURL(resolve(process.argv[2]||'original/maritime-duo/maritime-duo-core.js')));
const rows=[before,after].map(m=>{
 const r=m.createRun(),p=r.ships.cargo;Object.assign(p,{x:-5.4,z:-10,yaw:.19});return {m,r,times:[],accept:0};
});
for(let i=0;i<1000;i++)for(const {m,r} of rows)m.canDock(r);
for(let i=0;i<5000;i++)for(const row of i%2?rows:[...rows].reverse()){
 // Alternating two known poses in each variant; no state mutation by canDock.
 Object.assign(row.r.ships.cargo,i%2?{x:-6,z:-10,yaw:0}:{x:-5.4,z:-10,yaw:.19});
 const t=performance.now();const allow=row.m.canDock(row.r);row.times.push(performance.now()-t);
 row.accept+=Number(allow);
}
for(const [i,row] of rows.entries()){
 row.times.sort((a,b)=>a-b);const q=p=>row.times[Math.ceil(row.times.length*p)-1];
 console.log(JSON.stringify({variant:i?'candidate':'parent',n:row.times.length,accepted:row.accept,p50ms:q(.5),p95ms:q(.95),p99ms:q(.99),maxMs:row.times.at(-1),node:process.version}));
}
