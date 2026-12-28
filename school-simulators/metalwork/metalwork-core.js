// Two equal abstract energy capacities. All values are invented educational units.
export const DT=1/60;
export const MODEL=Object.freeze({power:.7,exchange:.4,loss:.15,gradientGoal:.28,settledGradient:.09,remainingFraction:.55,maxTicks:60*90});
export function evolve(a,b,p,k,h,dt){
 if(![a,b,p,k,h,dt].every(Number.isFinite)||Math.min(a,b,p,k,h,dt)<0||dt>1)throw RangeError('Invalid virtual state');
 const solve=(x,r)=>r===0?x+p*dt:x*Math.exp(-r*dt)-p*Math.expm1(-r*dt)/r;
 const sum=solve(a+b,h),diff=solve(a-b,h+2*k);
 return {a:Math.max(0,(sum+diff)/2),b:Math.max(0,(sum-diff)/2)};
}
export function createRun(){return {tick:0,a:0,b:0,energyIn:0,energyOut:0,source:false,gradientSeen:false,peak:0,fault:false,recorded:false};}
export function toggle(s){if(s.fault||s.recorded||s.tick>=MODEL.maxTicks)return false;s.source=!s.source;return true;}
export function injectFault(s){if(s.recorded||s.fault)return false;s.fault=true;s.source=false;return true;}
export function step(s){
 if(s.recorded||s.tick>=MODEL.maxTicks)return false;
 const p=s.source?MODEL.power:0,old=s.a+s.b,n=evolve(s.a,s.b,p,MODEL.exchange,MODEL.loss,DT);
 s.a=n.a;s.b=n.b;s.tick++;s.energyIn+=p*DT;s.energyOut+=old+p*DT-s.a-s.b;
 if(s.source&&s.a-s.b>=MODEL.gradientGoal)s.gradientSeen=true;
 s.peak=Math.max(s.peak,s.a+s.b);if(s.tick===MODEL.maxTicks)s.source=false;
 return true;
}
export function canRecord(s){return !s.source&&!s.fault&&!s.recorded&&s.gradientSeen&&s.tick<MODEL.maxTicks&&Math.abs(s.a-s.b)<=MODEL.settledGradient&&s.a+s.b<=s.peak*MODEL.remainingFraction;}
export function record(s){if(!canRecord(s))return false;s.recorded=true;return true;}
export function report(s){return {schema:'blueback-metalwork-virtual-v1',units:'abstract virtual units; not temperature or real safety clearance',tick:s.tick,dt:DT,a:s.a,b:s.b,energyIn:s.energyIn,energyOut:s.energyOut,balanceResidual:s.energyIn-s.energyOut-s.a-s.b,gradientSeen:s.gradientSeen,source:s.source,fault:s.fault,recorded:s.recorded};}
