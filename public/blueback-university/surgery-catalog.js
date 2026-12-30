import {cases,tuned} from './surgery-data.js';
import {composePoint,TP_FRAMINGS,TP_STATES,TP_MISTAKES} from './surgery-engine.js';
export const charts=cases.filter(c=>c.id!=='craniotomy').map(c=>tuned[c.id]||c);
export const contexts=cases.flatMap(c=>c.steps.map(s=>[c,s]));
export const types=['force','hazard','physiology','crisis','osats','principle','sequence','mistake'];
export const count=1000000;
// The source generator runs fastest over the 804 steps, then state, framing,
// type and variant. Reverse that enumeration to open any script without a fetch.
export function pointByNumber(n){
  if(!Number.isInteger(n)||n<1||n>count)throw new RangeError('Use a number from 1 to 1000000.');
  let i=n-1;
  function take(a){const value=a[i%a.length];i=Math.floor(i/a.length);return value;}
  const [c,s]=take(contexts),state=take(TP_STATES),framing=take(TP_FRAMINGS),type=take(types);
  return {id:'TP-'+String(n).padStart(7,'0'),...composePoint(c,s,{type,state,framing,variant:i,mistake:TP_MISTAKES[i%TP_MISTAKES.length]})};
}
export function pointNumber(proc,step,type='force',state='stable',framing='teach',variant=0){
 const ix=contexts.findIndex(([c,s])=>c.id===proc&&s.id===step);
 if(ix<0||!types.includes(type)||!TP_STATES.includes(state)||!TP_FRAMINGS.includes(framing)||!Number.isInteger(variant)||variant<0)return null;
 const n=1+ix+contexts.length*(TP_STATES.indexOf(state)+TP_STATES.length*(TP_FRAMINGS.indexOf(framing)+TP_FRAMINGS.length*(types.indexOf(type)+types.length*variant)));
 return n<=count?n:null;
}
export function scopeFor(c,tool){
 const limits=c.steps.filter(s=>s.tool===tool).map(s=>s.forceBand[1]);
 return limits.length?Math.max(...limits):0;
}
