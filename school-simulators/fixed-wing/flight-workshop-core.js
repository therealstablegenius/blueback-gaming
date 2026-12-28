import {flightStart, flightStep} from './simkit-dynamics.js';
// Integer microsecond accounting; dynamics retain the existing educational model.
export const TICK_HZ=60, MAX_FRAME_US=100000, MAX_TRACE=256;
// Authored classroom sample schedule, not a real avionics specification.
export const SAMPLE_PERIOD_TICKS=5, DELIVERY_DELAY_TICKS=3, MAX_EXPECTED_AGE_TICKS=SAMPLE_PERIOD_TICKS+DELIVERY_DELAY_TICKS-1;
const axes=['pitch','roll','rudder','power'];
const sample=(s,tick,sequence)=>({pitch:s.pitch,roll:s.roll,sequence,measurementTick:tick,deliveryTick:tick+DELIVERY_DELAY_TICKS});
function instrumentStart(s){return {delivered:{...sample(s,0,0),deliveryTick:0},pending:null,sequence:0};}
function stepInstrument(c){const i=c.instrument;
 // One pending receipt is sufficient because delay < period; deliver before sampling.
 if(i.pending&&i.pending.deliveryTick===c.tick){i.delivered=i.pending;i.pending=null;}
 if(c.tick%SAMPLE_PERIOD_TICKS===0)i.pending=sample(c.state,c.tick,++i.sequence);
}
function displayedSample(c){return c.frozen||c.instrument.delivered;}
export function instrument(c){const s=displayedSample(c),ageTicks=c.tick-s.measurementTick;
 return {...s,ageTicks,status:c.frozen?(ageTicks>MAX_EXPECTED_AGE_TICKS?'stale-held':'held'):'sampled',frozen:!!c.frozen};
}
const normalized=input=>Object.fromEntries(axes.map(k=>[k,Number.isFinite(input?.[k])?Math.max(-1,Math.min(1,input[k])):0]));
export function create(){const state=flightStart();return {state,tick:0,accumulator:0,discardedUs:0,mode:'ready',frozen:null,instrument:instrumentStart(state),trace:[],traceDropped:0,lastInput:null};}
function event(c,kind,detail={}){c.trace.push({tick:c.tick,kind,...detail});if(c.trace.length>MAX_TRACE){c.trace.shift();c.traceDropped++;}}
export function start(c){if(c.mode!=='ready')return false;c.mode='running';event(c,'start');return true;}
export function pause(c){if(c.mode!=='running')return false;c.mode='paused';c.accumulator=0;c.lastInput=null;event(c,'pause');return true;}
export function resume(c){if(c.mode!=='paused')return false;c.mode='running';event(c,'resume');return true;}
export function advance(c,frameUs,input){
 if(c.mode!=='running'||!Number.isFinite(frameUs)||frameUs<=0)return 0;
 const elapsed=Math.min(Number.MAX_SAFE_INTEGER,Math.round(frameUs)),dt=Math.min(elapsed,MAX_FRAME_US);
 c.discardedUs=Math.min(Number.MAX_SAFE_INTEGER,c.discardedUs+elapsed-dt);
 const u=normalized(input);c.accumulator+=dt*TICK_HZ;let steps=0;
 while(c.accumulator>=1e6&&steps<6){
  c.accumulator-=1e6;
  if(axes.some(k=>c.lastInput?.[k]!==u[k])){event(c,'input',{...u});c.lastInput=u;}
  flightStep(c.state,u,1/TICK_HZ);c.tick++;steps++;stepInstrument(c);
  if(c.state.stopped){c.mode='stopped';c.accumulator=0;event(c,'envelope');break;}
 }
 return steps;
}
export function freeze(c){if(c.mode!=='running'||c.frozen)return false;c.frozen={...c.instrument.delivered};event(c,'display-freeze',{sequence:c.frozen.sequence,measurementTick:c.frozen.measurementTick,deliveryTick:c.frozen.deliveryTick});return true;}
export function restore(c){if(!c.frozen)return false;c.frozen=null;const s=c.instrument.delivered;event(c,'display-restore',{sequence:s.sequence,measurementTick:s.measurementTick,deliveryTick:s.deliveryTick});return true;}
export function attitude(c){const s=displayedSample(c);return {pitch:s.pitch,roll:s.roll,frozen:!!c.frozen};}
export function record(c){return {educational:true,source:'synthetic',tickHz:TICK_HZ,tick:c.tick,discardedUs:c.discardedUs,state:{...c.state},display:attitude(c),instrument:{...instrument(c),samplePeriodTicks:SAMPLE_PERIOD_TICKS,deliveryDelayTicks:DELIVERY_DELAY_TICKS,maxExpectedAgeTicks:MAX_EXPECTED_AGE_TICKS},events:c.trace.map(e=>({...e})),traceLimit:MAX_TRACE,traceDropped:c.traceDropped,eventHistoryComplete:c.traceDropped===0,mode:c.mode};}

// Canvas +Y is down. For the +Z-forward rig and reversed camera, horizon slopes with positive roll.
export function horizonTransform(d){return {clockwiseRad:d.roll,downPx:d.pitch*150};}
