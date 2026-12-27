import {yardStart,yardStep,flightStart,flightStep} from './simkit-dynamics.js';
export const truckModes=['single','doubles','triples'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Fictional classroom parameters, SI units, no specific airframe or flight envelope.
// Only the helicopter path uses this fixed-step model. No external observations.
export const ROTOR=Object.freeze({step:1/120,maxFrame:.1,gravity:9.80665,mass:950,radius:4.5,density:1.225,
 hoverCollective:.52,spoolTau:.55,attitudeTau:.32,yawTau:.25,dragHorizontal:.38,dragVertical:.70,
 groundDrag:4.2,maxAltitude:160,maxRange:420,faultEfficiency:.72,nominalRadSec:36});
export const ROTOR_SCENARIOS=Object.freeze(['nominal','reduced-lift']);
const axis=v=>Number.isFinite(v)?clamp(v,-1,1):0;
const relax=(old,target,dt,tau)=>target+(old-target)*Math.exp(-dt/tau);
export function createVehicle(mode){
 if(truckModes.includes(mode)){const s=yardStart(mode);s.elapsed=0;return s;}
 if(mode==='aircraft')return flightStart();
 return{x:0,z:0,y:0,yaw:0,pitch:0,roll:0,vertical:0,speed:0,vx:0,vz:0,throttle:.46,
  elapsed:0,stopped:false,landings:0,airborne:false,scenario:'nominal',rotor:0,phase:0,yawRate:0,
  ticks:0,remainder:0,thrustN:0,liftRatio:0,idealPowerW:0,grounded:true,lastTouchdownMps:0};
}
export function setRotorScenario(s,scenario){
 if(s.ticks!==0||!ROTOR_SCENARIOS.includes(scenario))return false;
 s.scenario=scenario;return true;
}
// Ideal momentum-theory hover reference ONLY; not engine power, climb or VRS/inflow dynamics.
export function idealHoverPower(thrustN){
 return Number.isFinite(thrustN)&&thrustN>=0?thrustN*Math.sqrt(thrustN/(2*ROTOR.density*Math.PI*ROTOR.radius**2)):0;
}
export function rotorForces(throttle,rotor,pitch,roll,yaw,scenario='nominal'){
 const eff=scenario==='reduced-lift'?ROTOR.faultEfficiency:1;
 const thrustN=ROTOR.mass*ROTOR.gravity*clamp(throttle,0,1)/ROTOR.hoverCollective*clamp(rotor,0,1)**2*eff;
 // Unit normal: two bounded virtual tilt axes, then rotate into local X/Z.
 const forward=-Math.sin(pitch)*Math.cos(roll),right=Math.sin(roll),up=Math.cos(pitch)*Math.cos(roll);
 const sn=Math.sin(yaw),cs=Math.cos(yaw);
 return {x:thrustN*(sn*forward+cs*right),z:thrustN*(cs*forward-sn*right),y:thrustN*up,thrustN};
}
function tick(s,input){
 const h=ROTOR.step;
 s.throttle=clamp(s.throttle+axis(input.power)*h*.22,0,1);
 s.rotor=relax(s.rotor,1,h,ROTOR.spoolTau);
 s.yawRate=relax(s.yawRate,axis(input.rudder)*.95,h,ROTOR.yawTau);
 s.yaw=wrap(s.yaw+s.yawRate*h);
 s.pitch=relax(s.pitch,axis(input.pitch)*.20,h,ROTOR.attitudeTau);
 s.roll=relax(s.roll,axis(input.roll)*.24,h,ROTOR.attitudeTau);
 const f=rotorForces(s.throttle,s.rotor,s.pitch,s.roll,s.yaw,s.scenario);
 s.thrustN=f.thrustN;s.liftRatio=f.y/(ROTOR.mass*ROTOR.gravity);s.idealPowerW=idealHoverPower(f.thrustN);
 // Semi-implicit Euler in local +Y up. Linear damping is illustrative, not CFD.
 s.vx+=(f.x/ROTOR.mass-ROTOR.dragHorizontal*s.vx)*h;
 s.vz+=(f.z/ROTOR.mass-ROTOR.dragHorizontal*s.vz)*h;
 s.vertical+=(f.y/ROTOR.mass-ROTOR.gravity-ROTOR.dragVertical*s.vertical)*h;
 const nextY=s.y+s.vertical*h;
 if(nextY<=0){
   if(s.airborne){s.landings++;s.lastTouchdownMps=Math.max(0,-s.vertical);s.airborne=false;}
   s.y=0;s.vertical=0;s.grounded=true;
   const friction=Math.exp(-ROTOR.groundDrag*h);s.vx*=friction;s.vz*=friction;
 }else{
   s.y=nextY;s.grounded=false;if(s.y>.5)s.airborne=true;
 }
 s.x+=s.vx*h;s.z+=s.vz*h;s.speed=Math.hypot(s.vx,s.vz);
 s.phase=wrap(s.phase+ROTOR.nominalRadSec*s.rotor*h);
 s.ticks++;s.elapsed=s.ticks*h;
 const range=Math.hypot(s.x,s.z);
 if(s.y>ROTOR.maxAltitude||range>ROTOR.maxRange){
   s.y=Math.min(s.y,ROTOR.maxAltitude);
   if(range>ROTOR.maxRange){s.x*=ROTOR.maxRange/range;s.z*=ROTOR.maxRange/range;}
   s.stopped=true;s.reason='Fictional practice boundary reached — reset or change configuration.';
 }
}
export function helicopterStep(s,input={},dt){
 if(s.stopped||!Number.isFinite(dt)||dt<=0)return s;
 // Bounded catch-up; caller controls pause and drops elapsed wall time above maxFrame.
 s.remainder+=Math.min(dt,ROTOR.maxFrame);
 let n=Math.floor((s.remainder+1e-12)/ROTOR.step);
 n=Math.min(n,Math.ceil(ROTOR.maxFrame/ROTOR.step));
 s.remainder=Math.max(0,s.remainder-n*ROTOR.step);
 for(let i=0;i<n&&!s.stopped;i++)tick(s,input||{});
 if(s.stopped)s.remainder=0;
 return s;
}
export function stepVehicle(mode,s,input,dt,cones=[]){
 if(truckModes.includes(mode)){yardStep(s,input,dt,cones);s.elapsed+=dt;return s;}
 return mode==='aircraft'?flightStep(s,input,dt):helicopterStep(s,input,dt);
}
