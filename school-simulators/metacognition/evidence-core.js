// Fictional single-axis gauge, integer milli-model-units, fixed 60 Hz ticks.
export const MODEL=Object.freeze({open:1500,reference:1000,A:800,B:1200,step:10,hz:60,tolerance:20,resolution:10,drift:60,dwellTicks:12});
const noise=Object.freeze([-10,0,10]), stages=['reference','check','A','B','final'];
const article=stage=>(stage==='check'||stage==='final')?'reference':stage;
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const blankSeries=()=>({reference:[],check:[],A:[],B:[],final:[]});
const checkResidual=(s,stage)=>mean(s.series[stage])-s.offset-MODEL.reference;
const checkPass=(s,stage)=>Number.isFinite(s.offset)&&s.series[stage].length===3&&Math.abs(checkResidual(s,stage))<=MODEL.tolerance;
function rejectBatch(s,stage){
 const residual=checkResidual(s,stage),discardedSamples=s.series.A.length+s.series.B.length;
 s.rejectedBatches++;s.lastFailure=Object.freeze({stage,residual,tick:s.tick,discardedSamples});
 log(s,stage==='final'?'final-check-failed':'verification-failed');
 s.stage='reference';s.offset=null;s.series=blankSeries();s.sampleTicks=blankSeries();s.dwell=0;s.verified=false;s.finalVerified=false;s.complete=false;
}
function log(s,action){if(s.events.length===64){s.events.shift();s.dropped++}s.events.push({tick:s.tick,action,stage:s.stage})}
export function create(fault=true){const drift=fault==='drift';return {tick:0,stage:'reference',seated:null,gap:MODEL.open,target:null,paused:false,dwell:0,bias:fault===false||fault==='clean'?0:120,drift,driftApplied:false,offset:null,series:blankSeries(),sampleTicks:blankSeries(),verified:false,finalVerified:false,complete:false,rejectedBatches:0,lastFailure:null,events:[],dropped:0}}
export function allowed(s,a){
 if(s.complete)return false;
 if(a==='pause')return s.target!==null&&!s.paused;
 if(a==='resume')return s.target!==null&&s.paused;
 if(s.target!==null||s.paused)return false;
 if(a==='insert')return s.gap===MODEL.open&&s.seated===null;
 if(a==='close')return s.seated!==null&&s.gap===MODEL.open;
 if(a==='read')return s.seated!==null&&s.gap===MODEL[s.seated]&&s.series[s.stage].length<3&&s.dwell===0;
 if(a==='open')return s.seated!==null&&s.gap!==MODEL.open;
 if(a==='remove')return s.seated!==null&&s.gap===MODEL.open;
 if(a==='accept')return s.seated===null&&s.series[s.stage].length===3;
 return false;
}
export function act(s,a){
 if(!allowed(s,a))return false;
 log(s,a);
 if(a==='pause')s.paused=true;
 if(a==='resume')s.paused=false;
 if(a==='insert')s.seated=article(s.stage);
 if(a==='remove')s.seated=null;
 if(a==='close')s.target=MODEL[s.seated];
 if(a==='open'){s.target=MODEL.open;s.dwell=0;}
 if(a==='read'){const n=s.series[s.stage].length;s.series[s.stage].push(MODEL[s.seated]+s.bias+noise[n]);s.sampleTicks[s.stage].push(s.tick);s.dwell=n<2?MODEL.dwellTicks:0;}
 if(a==='accept'){
  if(s.stage==='reference')s.offset=mean(s.series.reference)-MODEL.reference;
  if(s.stage==='check'){
   s.verified=checkPass(s,'check');
   if(!s.verified){rejectBatch(s,'check');return true;}
   // Authored one-shot fault: the gauge drifts only after preliminary verification.
   if(s.drift&&!s.driftApplied){s.bias+=MODEL.drift;s.driftApplied=true;log(s,'drift-injected');}
  }
  if(s.stage==='final'){
   s.finalVerified=checkPass(s,'final');
   if(!s.finalVerified){rejectBatch(s,'final');return true;}
   s.complete=s.verified&&s.finalVerified;
  }else s.stage=stages[stages.indexOf(s.stage)+1];
 }
 return true;
}
// Fixed logical contact dwell, capped: never advance a settled idle or paused instrument.
export function tick(s){
 if(s.paused||s.complete)return false;
 if(s.target===null){
  if(s.dwell<=0||s.seated===null||s.gap!==MODEL[s.seated])return false;
  s.tick++;s.dwell--;return true;
 }
 s.tick++;
 const d=s.target-s.gap;s.gap+=Math.sign(d)*Math.min(Math.abs(d),MODEL.step);
 if(s.gap===s.target){
  s.target=null;s.dwell=s.gap!==MODEL.open&&s.series[s.stage].length<3?MODEL.dwellTicks:0;
  log(s,'contact-or-open');
 }
 return true;
}
export function summary(s,stage){const a=s.series[stage];if(!a.length)return null;return {count:a.length,rawMean:mean(a),spread:Math.max(...a)-Math.min(...a),corrected:stage==='reference'||s.offset===null?null:mean(a)-s.offset}}
function timedSeries(s){
 let previous=-MODEL.dwellTicks;
 for(const stage of stages){
  const times=s.sampleTicks?.[stage];
  if(!Array.isArray(times)||times.length!==3)return false;
  for(const t of times){
   if(!Number.isSafeInteger(t)||t<0||t>s.tick||t-previous<MODEL.dwellTicks)return false;
   previous=t;
  }
 }
 return true;
}
export function outcome(s){if(!s.complete||!s.verified||!s.finalVerified||!timedSeries(s)||!checkPass(s,'check')||!checkPass(s,'final')||stages.some(k=>s.series[k].length!==3||!s.series[k].every(Number.isFinite)))return null;return {schema:'blueback-fictional-gauge-v2',units:'milli-model-units',ticks:s.tick,sampleTiming:{hz:MODEL.hz,minimumDwellTicks:MODEL.dwellTicks,ticksByStage:Object.fromEntries(stages.map(k=>[k,[...s.sampleTicks[k]]]))},offset:s.offset,verification:summary(s,'check'),finalVerification:summary(s,'final'),rejectedBatches:s.rejectedBatches,lastFailure:s.lastFailure?{stage:s.lastFailure.stage,residual:s.lastFailure.residual,tick:s.lastFailure.tick,discardedSamples:s.lastFailure.discardedSamples}:null,samples:{A:summary(s,'A'),B:summary(s,'B')},events:s.events.map(({tick,action,stage})=>({tick,action,stage})),dropped:s.dropped,assumption:'Additive bias and optional one-shot step drift; reference checks bracket samples. Authored logical settling interval and deterministic repeat pattern; not a measured settling time; spread is not certified uncertainty. A passing final check cannot detect all transient errors.'}}
