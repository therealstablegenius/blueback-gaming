// Fictional, miniature, isolated classroom model. No field settings or operating advice.
export const DT=1/60;
export const MODEL=Object.freeze({radius:1.2,density:1.225,inertia:14,cq:.22,freeTipRatio:4,drag:.32,generator:1.6,efficiency:.85,hold:7,energyGoal:15,stopOmega:.05});
const A=Math.PI*MODEL.radius**2;
export function createRun(){return {tick:0,omega:0,theta:0,wind:0,connected:false,fault:false,complete:false,
  windWork:0,electric:0,loss:0,netRotorPower:0,electricPower:0,observedLoaded:false};}
export function setWind(s,value){if(s.fault||s.complete||!Number.isFinite(value)||value<0||value>8)return false;s.wind=value;return true;}
export function connect(s,value){if(s.fault||s.complete||typeof value!=='boolean')return false;s.connected=value;if(!value)s.electricPower=0;return true;}
export function injectFault(s){if(s.complete||s.fault)return false;s.fault=true;s.wind=0;s.connected=false;s.electricPower=0;s.netRotorPower=0;return true;}
export function record(s){if(!s.fault||!s.observedLoaded||s.electric<MODEL.energyGoal||s.omega>MODEL.stopOmega||s.complete)return false;s.complete=true;return true;}
export function step(s,dt=DT){
 if(s.complete)return false;
 if(!Number.isFinite(dt)||dt<=0||dt>DT||!Number.isFinite(s.wind)||s.wind<0||s.wind>8||!Number.isFinite(s.omega)||s.omega<0)return false;
 const v=s.fault?0:s.wind, generator=s.connected&&!s.fault?MODEL.generator:0, brake=s.fault?MODEL.hold:0;
 const t=.5*MODEL.density*A*MODEL.radius*MODEL.cq*v*v;
 const aero=v===0?0:t/(MODEL.freeTipRatio*v/MODEL.radius);
 const b=aero+MODEL.drag+generator+brake;
 // Implicit midpoint for the linear angular momentum equation.
 const old=s.omega,next=((MODEL.inertia-.5*b*dt)*old+t*dt)/(MODEL.inertia+.5*b*dt);
 const mid=(old+next)/2;
 const rotor=(t-aero*mid)*mid, electrical=MODEL.efficiency*generator*mid*mid;
 const loss=(MODEL.drag+brake+(1-MODEL.efficiency)*generator)*mid*mid;
 s.omega=next; s.theta=(s.theta+mid*dt)%(2*Math.PI);s.tick++;
 s.windWork+=rotor*dt;s.electric+=electrical*dt;s.loss+=loss*dt;
 s.netRotorPower=rotor;s.electricPower=electrical;
 if(electrical>0)s.observedLoaded=true;
 return true;
}
export const kinetic=s=>.5*MODEL.inertia*s.omega*s.omega;
export const residual=s=>s.windWork-s.electric-s.loss-kinetic(s);
export const availableWindPower=v=>.5*MODEL.density*A*v*v*v;
export function report(s){return {trainingOnly:true,model:'fictional miniature rotor v1',ticks:s.tick,wind:s.wind,connected:s.connected,fault:s.fault,complete:s.complete,omegaRadPerSec:s.omega,angleRad:s.theta,energyJ:s.electric,netWindWorkJ:s.windWork,lossJ:s.loss,kineticJ:kinetic(s),balanceResidualJ:residual(s)};}
