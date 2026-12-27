import {flightStart, flightStep} from './simkit-dynamics.js';
// Integer microsecond accounting; dynamics retain the existing educational model.
export const TICK_HZ=60, MAX_FRAME_US=100000, MAX_TRACE=256;
const axes=['pitch','roll','rudder','power'];
const normalized=input=>Object.fromEntries(axes.map(k=>[k,Number.isFinite(input?.[k])?Math.max(-1,Math.min(1,input[k])):0]));
export function create(){return {state:flightStart(),tick:0,accumulator:0,discardedUs:0,mode:'ready',frozen:null,trace:[],lastInput:null};}
function event(c,kind,detail={}){c.trace.push({tick:c.tick,kind,...detail});if(c.trace.length>MAX_TRACE)c.trace.shift();}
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
  flightStep(c.state,u,1/TICK_HZ);c.tick++;steps++;
  if(c.state.stopped){c.mode='stopped';c.accumulator=0;event(c,'envelope');break;}
 }
 return steps;
}
export function freeze(c){if(c.mode!=='running'||c.frozen)return false;c.frozen={pitch:c.state.pitch,roll:c.state.roll,tick:c.tick};event(c,'display-freeze');return true;}
export function restore(c){if(!c.frozen)return false;c.frozen=null;event(c,'display-restore');return true;}
export function attitude(c){return {pitch:c.frozen?.pitch??c.state.pitch,roll:c.frozen?.roll??c.state.roll,frozen:!!c.frozen};}
export function record(c){return {educational:true,source:'synthetic',tickHz:TICK_HZ,tick:c.tick,discardedUs:c.discardedUs,state:{...c.state},display:attitude(c),events:c.trace.map(e=>({...e})),traceLimit:MAX_TRACE,mode:c.mode};}

// Canvas +Y is down. For the +Z-forward rig and reversed camera, horizon slopes with positive roll.
export function horizonTransform(d){return {clockwiseRad:d.roll,downPx:d.pitch*150};}
