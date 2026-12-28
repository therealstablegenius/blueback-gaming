// Deterministic indexed, unpowered fictional classroom mechanism. Not a real operating engine.
export const STEP_DEG=15, STEPS=24, OFFSET=2;
const wrap=n=>((n%STEPS)+STEPS)%STEPS;
export function initialState(){return {fan:0,core:0,fault:false,actions:0};}
export function step(s,spool,direction){
 if(!['fan','core'].includes(spool)||![-1,1].includes(direction))throw new RangeError('Invalid indexed control');
 return {...s,[spool]:wrap(s[spool]+direction),actions:s.actions+1};
}
export function setFault(s,fault){if(typeof fault!=='boolean')throw new TypeError('Invalid fault');return {...s,fault};}
export function reading(s){return {fanDegree:s.fan*STEP_DEG,coreDegree:s.core*STEP_DEG,coreIndicatorDegree:wrap(s.core+(s.fault?OFFSET:0))*STEP_DEG};}
export function angles(s){return {fan:s.fan*Math.PI/12,core:s.core*Math.PI/12};}

// Signed shortest indexed difference and independent display pose; fictional angles only.
export function comparison(s){
 const r=reading(s),errorDegree=((r.coreIndicatorDegree-r.coreDegree+540)%360)-180;
 return {...r,errorDegree,aligned:errorDegree===0};
}
export function dialAngles(s){
 const r=comparison(s);
 return {fan:s.fan*Math.PI/12,core:s.core*Math.PI/12,indicator:r.coreIndicatorDegree*Math.PI/180};
}
