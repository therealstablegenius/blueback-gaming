// Cold decorative teaching props and fictional normalized thermal state.
// No actual temperatures, alloy properties, process settings or operational advice.
export const DT=1/60;
export const MODEL=Object.freeze({sourceCapacity:10,receiverCapacity:20,conductance:2,maxGap:.8,speed:.6,energyGoal:2.5,separatedGap:.8});
const {sourceCapacity:CA,receiverCapacity:CB,conductance:G,maxGap,speed,energyGoal,separatedGap}=MODEL;
const initialEnergy=CA*.8+CB*.2;
const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
export function createRun(){return {tick:0,gap:maxGap,target:maxGap,a:.8,b:.2,transfer:0,contactTicks:0,fault:false,complete:false};}
export function setTarget(s,gap){if(s.fault||s.complete||!finite(gap,0,maxGap))return false;s.target=gap;return true;}
export function injectFault(s){if(s.complete||s.fault)return false;s.fault=true;s.target=maxGap;return true;}
export function eligible(s){return !s.fault&&!s.complete&&s.contactTicks>0&&s.transfer>=energyGoal&&s.gap>=separatedGap&&s.target===maxGap;}
export function record(s){if(!eligible(s))return false;s.complete=true;return true;}
export function step(s,dt=DT){
 if(s.complete||!finite(dt,Number.MIN_VALUE,DT)||!finite(s.gap,0,maxGap)||!finite(s.target,0,maxGap)||!finite(s.a,0,1)||!finite(s.b,0,1))return false;
 const prior=s.gap,delta=s.target-prior;
 s.gap=Math.abs(delta)<=speed*dt+1e-12?s.target:prior+Math.sign(delta)*speed*dt;
 // Require contact throughout the tick; the first touching tick credits no time.
 if(!s.fault&&prior===0&&s.gap===0&&s.target===0){
   const q=(s.a-s.b)/(1/CA+1/CB)*(-Math.expm1(-G*(1/CA+1/CB)*dt));
   s.a-=q/CA;s.b+=q/CB;s.transfer+=q;s.contactTicks++;
 }
 s.tick++;return true;
}
export const residual=s=>CA*s.a+CB*s.b-initialEnergy;
export function report(s){return {trainingOnly:true,model:'fictional cold-prop thermal analogy v1',ticks:s.tick,gapM:s.gap,targetM:s.target,sourceLevel:s.a,receiverLevel:s.b,transferUnits:s.transfer,balanceResidual:residual(s),contactTicks:s.contactTicks,fault:s.fault,complete:s.complete};}
