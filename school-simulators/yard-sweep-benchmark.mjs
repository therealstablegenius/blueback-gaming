// Optional CPU microbenchmark; obtain the exact previous reserve core using the documented git show command.
import * as before from '../axiom0-casino/floor/.yard-clearance-baseline.js';
import * as after from '../axiom0-casino/floor/yard-clearance-core.js';
const results={before:[],after:[]},detail={};
function measure(api,kind,record){
 const r=api.createYard('clear');r.status='RUNNING';
 while(r.status==='RUNNING'&&r.ticks<3600){
  const t=performance.now();api.stepYard(r,{throttle:1});if(record)results[kind].push(performance.now()-t);
 }
 detail[kind]={status:r.status,ticks:r.ticks,margin:r.minMargin,visits:r.sweepVisits,maxVisits:r.maxSweepVisits};
}
for(let i=0;i<5;i++){measure(before,'before',false);measure(after,'after',false);}
for(let i=0;i<30;i++){if(i%2){measure(before,'before',true);measure(after,'after',true);}else{measure(after,'after',true);measure(before,'before',true);}}
for(const key of Object.keys(results)){
 const a=results[key].sort((x,y)=>x-y);
 console.log(JSON.stringify({kind:key,n:a.length,p50Ms:a[Math.floor(.5*(a.length-1))],p95Ms:a[Math.floor(.95*(a.length-1))],p99Ms:a[Math.floor(.99*(a.length-1))],...detail[key]}));
}
