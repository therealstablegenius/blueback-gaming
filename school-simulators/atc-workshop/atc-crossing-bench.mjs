import {initial,command,step} from './atc-crossing-core.js';
import {performance} from 'node:perf_hooks';
import os from 'node:os';
const count=300, warm=80, times=[];
function run(){let s=initial();command(s,'amber','request');command(s,'azure','request');const start=performance.now();for(let i=0;i<200;i++)step(s);return performance.now()-start;}
for(let i=0;i<warm;i++)run();
for(let i=0;i<count;i++)times.push(run());
times.sort((a,b)=>a-b);
console.log(JSON.stringify({method:'Node CPU-only 200 step calls per sample, fresh deterministic synthetic two-marker scenario, 80 discarded warm-ups; no rendering, input, browser or actual hardware comparison',samples:count,node:process.version,arch:process.arch,platform:process.platform,cpu:os.cpus()[0]?.model||'unavailable',batch_ms:Object.fromEntries([.5,.95,.99].map(q=>['p'+q*100,+(times[Math.ceil(q*count)-1]).toFixed(5)])),note:'Includes advance and completion bookkeeping; each batch contains 192 active ticks plus 8 completed no-ops. Timer jitter and host contention unknown. Not actual frame rate.'},null,2));
