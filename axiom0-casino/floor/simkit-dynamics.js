// Bounded classroom kinematics. Not calibrated to any OEM truck or aircraft.
// v2 adds extended steps with environmental coupling (wind, surface, load,
// fatigue-style degradation). These remain illustrative classroom models:
// the numbers teach cause and effect inside the fiction, nothing more.
import {rigLayout} from './cdl-training-core.js';
import {seededPhase} from './simkit-replay.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const offset=(p,d)=>({x:p.x+Math.sin(p.yaw)*d,z:p.z+Math.cos(p.yaw)*d});
export function yardStart(kind){
 const l=rigLayout(kind),parts=[{kind:'tractor',x:0,z:2.5,yaw:0,front:5.53,back:.8,hitch:.25}];
 for(const tr of l.trailers){const z=tr.rear+1.75;parts.push({kind:'trailer',x:0,z,yaw:0,front:tr.front-z,back:1.75,hitch:tr.rear-.14-z,drawbar:tr.front-.55-z});const d=l.dollies[tr.n-1];if(d)parts.push({kind:'dolly',x:0,z:d.axle,yaw:0,front:d.hitch-d.axle,back:.8,hitch:0,drawbar:d.hitch-(.14)-d.axle});}
 return {kind,parts,speed:0,steer:0,psi:120,temp:140,distance:0,maxArt:0,collision:0,hit:[],stopped:false};
}
export function yardStep(s,input,dt,cones=[]){
 if(s.stopped)return s;
 const cmd=clamp(input.throttle||0,-1,1),brake=!!input.brake;
 s.steer+= (clamp(input.steer||0,-1,1)*.42-s.steer)*Math.min(1,dt*6);
 const old=s.speed,acc=cmd*2.3;let speed=old+acc*dt;
 // Brake deceleration: 5.5/s baseline. Callers may pass input.brakeDecel to
 // state a different effective decel (the extended step does, from its grip /
 // load model of record); the default keeps every v1 caller unchanged.
 const brakeDecel=Number.isFinite(input.brakeDecel)?Math.max(0,input.brakeDecel):5.5;
 if(brake)speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-brakeDecel*dt);
 speed*=Math.exp(-dt*.15);s.speed=clamp(speed,-2.8,11.2);
 if(cmd===0&&Math.abs(s.speed)<.07)s.speed=0;
 s.psi=clamp(s.psi+(brake&&Math.abs(old)>.3?-4:1.5)*dt,0,125);
 s.temp=clamp(s.temp+(brake&&Math.abs(old)>.3?Math.abs(old)*2.5:-3)*dt,120,600);
 const t=s.parts[0];t.yaw=wrap(t.yaw+Math.tan(s.steer)*s.speed/4.5*dt);
 Object.assign(t,offset(t,s.speed*dt));s.distance+=Math.abs(s.speed*dt);
 let max=0;
 for(let i=1;i<s.parts.length;i++){const prev=s.parts[i-1],p=s.parts[i],h=offset(prev,prev.hitch);const dx=h.x-p.x,dz=h.z-p.z;if(Math.hypot(dx,dz)>.01)p.yaw=Math.atan2(dx,dz);p.x=h.x-Math.sin(p.yaw)*p.drawbar;p.z=h.z-Math.cos(p.yaw)*p.drawbar;max=Math.max(max,Math.abs(wrap(p.yaw-prev.yaw))*180/Math.PI);}
 s.maxArt=Math.max(s.maxArt,max);s.art=max;
 for(let i=0;i<cones.length;i++){if(s.hit.includes(i))continue;const c=cones[i];const hit=s.parts.some(p=>{const dx=c.x-p.x,dz=c.z-p.z,along=dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw),lat=dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw);return Math.abs(lat)<1.54&&along>-p.back-.28&&along<p.front+.28;});if(hit){s.hit.push(i);s.collision++;}}
 if(max>65||s.parts.some(p=>Math.abs(p.x)>85||Math.abs(p.z)>100)){s.stopped=true;s.speed=0;s.reason=max>65?'Articulation limit — reset exercise.':'Yard boundary — reset exercise.'}
 return s;
}
export function flightStart(){return{x:0,y:130,z:0,yaw:0,pitch:0,roll:0,speed:39,vertical:0,throttle:.55,flaps:0,elapsed:0,stopped:false}}
export function flightStep(s,input,dt){
 if(s.stopped)return s;
 s.throttle=clamp(s.throttle+(input.power||0)*dt*.35,0,1);
 s.pitch=clamp(s.pitch+(input.pitch||0)*dt*.45,-.32,.32);s.roll=clamp(s.roll+(input.roll||0)*dt*.7,-.8,.8);
 if(!input.roll)s.roll*=Math.exp(-dt*.3);
 s.yaw=wrap(s.yaw+(Math.sin(s.roll)*.22+(input.rudder||0)*.18)*dt);
 const target=24+32*s.throttle-7*Math.sin(s.pitch)-s.flaps*.08;
 s.speed=clamp(s.speed+(target-s.speed)*dt*.3,14,68);
 const targetV=s.speed*Math.sin(s.pitch)*.7-(Math.abs(s.roll)*.7);s.vertical+=(targetV-s.vertical)*dt*.8;
 s.x+=Math.sin(s.yaw)*s.speed*dt;s.z+=Math.cos(s.yaw)*s.speed*dt;s.y=Math.max(0,s.y+s.vertical*dt);s.elapsed+=dt;
 if(s.y<12||s.y>650||Math.hypot(s.x,s.z)>1100){s.stopped=true;s.reason='Classroom envelope reached — reset practice.'}
 return s;
}

// ---------------------------------------------------------------------------
// v2 extended dynamics. Environment is explicit data so scenarios can script
// it and the debrief can name it: wind (direction the air moves toward, and
// speed), gust phase, surface grip, payload fraction, and a fatigue-style
// responsiveness decay that models a long duty day inside the fiction.
// None of this is calibrated to real equipment; it exists so that choices
// made early (departing into weather, skipping rest, overloading) are felt
// later in the controls — coupled cause and effect, not decoration.
// ---------------------------------------------------------------------------
export const ENV_DEFAULTS=Object.freeze({windDir:0,windSpeed:0,gust:0,surface:1,load:0,fatigue:0});
export function flightStartEx(env={}){return{...flightStart(),env:{...ENV_DEFAULTS,...env},gustPhase:seededPhase(env.seed??1),fatigue:env.fatigue||0,load:env.load||0,drift:0,workload:0}}
export function flightStepEx(s,input,dt){
 if(s.stopped)return s;
 const e=s.env||ENV_DEFAULTS;
 s.gustPhase+=dt*.7;
 const gustNow=e.windSpeed*(1+e.gust*Math.sin(s.gustPhase)*.5);
 // Fatigue dulls control authority and slows correction — a long fictional
 // duty day is felt in the hands, which is the lesson the scenario teaches.
 const authority=1-0.35*clamp(s.fatigue,0,1);
 s.throttle=clamp(s.throttle+(input.power||0)*dt*.35,0,1);
 s.pitch=clamp(s.pitch+(input.pitch||0)*dt*.45*authority,-.32,.32);
 s.roll=clamp(s.roll+(input.roll||0)*dt*.7*authority,-.8,.8);
 if(!input.roll)s.roll*=Math.exp(-dt*.3);
 // Wind pushes the airframe toward windDir; a crosswind component rolls and
 // yaws the aircraft so the learner must actively correct, not trim and forget.
 const cross=Math.sin(e.windDir-s.yaw)*gustNow;
 s.roll=clamp(s.roll+cross*.0016*dt*60*.016,-.85,.85);
 s.yaw=wrap(s.yaw+(Math.sin(s.roll)*.22+(input.rudder||0)*.18)*dt+cross*.00004*dt*60);
 const loadDrag=1+0.35*clamp(s.load,0,1);
 const target=(24+32*s.throttle-7*Math.sin(s.pitch)-s.flaps*.08)/loadDrag;
 s.speed=clamp(s.speed+(target-s.speed)*dt*.3,13,68);
 const targetV=s.speed*Math.sin(s.pitch)*.7-(Math.abs(s.roll)*.7)-gustNow*.012*Math.sin(s.gustPhase*1.7);
 s.vertical+=(targetV-s.vertical)*dt*.8;
 s.x+=Math.sin(s.yaw)*s.speed*dt+Math.sin(e.windDir)*gustNow*dt;
 s.z+=Math.cos(s.yaw)*s.speed*dt+Math.cos(e.windDir)*gustNow*dt;
 s.y=Math.max(0,s.y+s.vertical*dt);s.elapsed+=dt;
 s.drift=Math.hypot(Math.sin(e.windDir)*gustNow,Math.cos(e.windDir)*gustNow);
 s.workload=clamp(Math.abs(cross)*.06+Math.abs(s.roll)*.5+s.fatigue*.4,0,1);
 s.fatigue=clamp(s.fatigue+dt*(s.workload>.65?.004:.0008),0,1); // hard flying tires; easy flying barely does
 if(s.y<12||s.y>650||Math.hypot(s.x,s.z)>1400){s.stopped=true;s.reason='Classroom envelope reached — reset practice.'}
 return s;
}
export function yardStartEx(kind,env={}){const s=yardStart(kind);s.env={...ENV_DEFAULTS,...env};s.fatigue=env.fatigue||0;s.slip=0;s.nearMiss=0;return s}
// Braking model of record (Simulation Standards cycle 2026-12-26, physics
// tolerance battery): effective brake deceleration, in speed-units/s, is
//   a = 5.5 * grip / (1 + 0.5 * load)
// grip = surface clamped to [0.35, 1.15], load = payload fraction [0, 1].
// At grip 1 / load 0 this is the v1 baseline 5.5, so unloaded dry-yard
// behaviour is unchanged. Full load states +50% stopping distance and
// grip 0.4 states 2.5x, before the core's rolling drag (exp(-0.15*dt) per
// step, c = 0.15/s) shortens both — the battery checks the integrated
// distance against the closed form of dv/dt = -(a + c*v) within +/-5%.
// Before this cycle load had NO effect on stopping distance and low grip
// SHORTENED it (an extra speed decay applied while braking) — both inverted
// vs the stated model; that decay is removed.
export function yardBrakeDecel(env={}){
 const grip=clamp(env.surface??1,0.35,1.15),load=clamp(env.load??0,0,1);
 return 5.5*grip/(1+0.5*load);
}
export function yardStepEx(s,input,dt,cones=[]){
 if(s.stopped)return s;
 const e=s.env||ENV_DEFAULTS;
 // Surface grip scales steering bite and braking; load stretches stopping
 // distance and articulation lag; fatigue slows steering response.
 const grip=clamp(e.surface,0.35,1.15),lag=1+0.5*clamp(e.load,0,1),resp=(1-0.3*clamp(s.fatigue,0,1));
 const before={x:s.parts[0].x,z:s.parts[0].z};
 const mod={throttle:(input.throttle||0)/(1+0.3*clamp(e.load,0,1)),steer:(input.steer||0)*grip*resp,brake:input.brake,brakeDecel:yardBrakeDecel(e)};
 const steerBefore=s.steer;
 yardStep(s,mod,dt,cones);
 s.steer=steerBefore+(s.steer-steerBefore)/lag; // articulation responds later when loaded
 s.slip=Math.max(0,(1-grip))*Math.abs(s.speed);
 const moved=Math.hypot(s.parts[0].x-before.x,s.parts[0].z-before.z);
 if(moved>0&&cones.length&&s.collision===0){for(const c of cones){const d=Math.hypot(c.x-s.parts[0].x,c.z-s.parts[0].z);if(d<2.1)s.nearMiss++}}
 s.fatigue=clamp(s.fatigue+dt*(Math.abs(s.speed)>6?.0035:.001),0,1);
 return s;
}
