import {yardStart,yardStep,flightStart,flightStep} from './simkit-dynamics.js';
export const truckModes=['single','doubles','triples'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createVehicle(mode){if(truckModes.includes(mode)){const s=yardStart(mode);s.elapsed=0;return s;}if(mode==='aircraft')return flightStart();return{x:0,z:0,y:0,yaw:0,pitch:0,roll:0,vertical:0,speed:0,vx:0,vz:0,throttle:.46,elapsed:0,stopped:false,landings:0,airborne:false};}
export function helicopterStep(s,input,dt){
 if(s.stopped)return s;
 s.throttle=clamp(s.throttle+(input.power||0)*dt*.22,0,1);
 s.yaw=wrap(s.yaw+(input.rudder||0)*dt*.95);
 s.pitch+=(clamp(input.pitch||0,-1,1)*.2-s.pitch)*Math.min(1,dt*3);
 s.roll+=(clamp(input.roll||0,-1,1)*.24-s.roll)*Math.min(1,dt*3);
 const forward=-s.pitch*25,right=s.roll*25;s.vx+=(Math.sin(s.yaw)*forward+Math.cos(s.yaw)*right-s.vx)*Math.min(1,dt*1.4);s.vz+=(Math.cos(s.yaw)*forward-Math.sin(s.yaw)*right-s.vz)*Math.min(1,dt*1.4);
 const target=(s.throttle-.52)*12;s.vertical+=(target-s.vertical)*Math.min(1,dt*1.8);
 s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vertical*dt;s.speed=Math.hypot(s.vx,s.vz);
 if(s.y>.5)s.airborne=true;
 if(s.y<=0){if(s.airborne){s.landings++;s.airborne=false;}s.y=0;s.vertical=0;s.vx*=.7;s.vz*=.7;}
 if(s.y>160||Math.hypot(s.x,s.z)>420){s.stopped=true;s.reason='Practice boundary reached — reset or change configuration.';}
 s.elapsed+=dt;return s;
}
export function stepVehicle(mode,s,input,dt,cones=[]){if(truckModes.includes(mode)){yardStep(s,input,dt,cones);s.elapsed+=dt;return s;}return mode==='aircraft'?flightStep(s,input,dt):helicopterStep(s,input,dt);}
