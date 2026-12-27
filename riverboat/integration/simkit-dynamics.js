// Bounded classroom kinematics. Not calibrated to any OEM truck or aircraft.
import {RIG_REGISTRY,RIG_CONFIGS} from './simkit-rig.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const offset=(p,d)=>({x:p.x+Math.sin(p.yaw)*d,z:p.z+Math.cos(p.yaw)*d});
export function yardStart(kind){
 // The yard's rig resolves through the shared RigRegistry (simkit-rig.js):
 // the manifest's build() hands back the same layout rigLayout always made.
 const l=RIG_REGISTRY.get(RIG_CONFIGS[kind]?kind:'single').build(),parts=[{kind:'tractor',x:0,z:2.5,yaw:0,front:5.53,back:.8,hitch:.25}];
 for(const tr of l.trailers){const z=tr.rear+1.75;parts.push({kind:'trailer',x:0,z,yaw:0,front:tr.front-z,back:1.75,hitch:tr.rear-.14-z,drawbar:tr.front-.55-z});const d=l.dollies[tr.n-1];if(d)parts.push({kind:'dolly',x:0,z:d.axle,yaw:0,front:d.hitch-d.axle,back:.8,hitch:0,drawbar:d.hitch-(.14)-d.axle});}
 return {kind,parts,speed:0,steer:0,psi:120,temp:140,distance:0,maxArt:0,collision:0,hit:[],stopped:false};
}
export function yardStep(s,input,dt,cones=[],opts={}){
 if(s.stopped)return s;
 // opts.massFactor (default 1 = the classroom numbers, bit-identical): a host
 // sim with real loads aboard scales tractive effort and brake decel by it.
 const mf=opts&&opts.massFactor>0?opts.massFactor:1;
 const cmd=clamp(input.throttle||0,-1,1),brake=!!input.brake;
 s.steer+= (clamp(input.steer||0,-1,1)*.42-s.steer)*Math.min(1,dt*6);
 const old=s.speed,acc=cmd*2.3/mf;let speed=old+acc*dt;
 if(brake)speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-(5.5/mf)*dt);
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
