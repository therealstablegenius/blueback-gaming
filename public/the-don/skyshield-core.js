// Original fictional arcade side operation: game-space movement, synthetic machines, visible geometric cues.
// Not real-world drone behavior, weapons performance, targeting, or security guidance.
import {activeGroup} from './action-group.js';
export const SCENARIOS=Object.freeze([
 {id:'harbor',name:'Lantern Harbor',theme:'Coastal evacuation',tone:0x86b3c1,ground:0x687976,brief:'A transport delay leaves families waiting near a relief station. Escort them to the sanctuary while neutralizing rogue machines.'},
 {id:'valley',name:'Cedar Valley',theme:'Remote community',tone:0xd2ad77,ground:0x947956,brief:'Community utilities are unstable. Maintain the relief station and bring waiting residents to safety.'},
 {id:'district',name:'Meridian District',theme:'Urban relief',tone:0x7e8eac,ground:0x596467,brief:'Power interruptions and machine alerts have disrupted a fictional neighborhood. Keep its aid station available.'}
]);
export const FIELD={x:32,z:36},SHELTER={x:0,z:26},DURATION=72;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=v=>Number.isFinite(v)?v:0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function normal(x,z){const d=Math.hypot(x,z);return d?{x:x/d,z:z/d}:{x:0,z:0}}
const points=[[-19,8],[19,10],[-12,-8],[13,-12],[-20,-24],[20,-26]];
export function createDefense(id='harbor',role='ally',mode='ground'){
 const scenario=SCENARIOS.find(s=>s.id===id)||SCENARIOS[0];
 return {scenario,mode:mode==='pilot'?'pilot':'ground',role:role==='don'?'don':'ally',status:'ready',time:0,remaining:DURATION,player:{x:0,z:20,hp:100,shield:100,heading:0},partner:{x:3,z:21},agents:activeGroup(0,10).map((m,i)=>({...m,x:Math.cos(i*.628)*20,z:Math.sin(i*.628)*21,phase:i*.628,next:5+i*.3})),squadDisabled:0,residents:points.map(([x,z],i)=>({id:i,x,z,state:'waiting'})),drones:[],effects:[],safe:0,disabled:0,evaded:0,clinic:100,stress:0,fireCd:0,dashCd:0,dashTime:0,shieldCd:0,serial:0,spawn:1,headline:0,events:['Relief station open. Escort residents to the green sanctuary.']};
}
export function startDefense(s){if(s.status==='ready')s.status='playing';return s}
export function pauseDefense(s){if(s.status==='playing')s.status='paused';else if(s.status==='paused')s.status='playing'}
export function recruitResident(s){
 if(s.status!=='playing')return false;
 const r=s.residents.filter(r=>r.state==='waiting'&&dist(r,s.player)<4.2).sort((a,b)=>dist(a,s.player)-dist(b,s.player))[0];
 if(!r)return false;
 r.state='following';s.events.push('Resident joined your group. Return to the sanctuary.');return true;
}
export function dash(s){if(s.status!=='playing'||s.dashCd>0)return false;s.dashCd=3.2;s.dashTime=.48;return true}
export function shield(s){if(s.status!=='playing'||s.shieldCd>0)return false;s.shieldCd=7;s.player.shield=Math.min(100,s.player.shield+28);s.effects.push({type:'shield',x:s.player.x,z:s.player.z,life:.5});return true}
export function pulse(s,aim){
 if(s.status!=='playing'||s.fireCd>0)return false;
 const candidates=s.drones.filter(d=>d.hp>0&&dist(d,s.player)<=22);
 const target=aim?candidates.sort((a,b)=>dist(a,aim)-dist(b,aim))[0]:candidates.sort((a,b)=>dist(a,s.player)-dist(b,s.player))[0];
 s.fireCd=.37;
 if(!target||(aim&&dist(target,aim)>4.5)){s.effects.push({type:'miss',x:s.player.x,z:s.player.z,life:.2});return false;}
 target.hp--;s.effects.push({type:'pulse',x:s.player.x,z:s.player.z,tx:target.x,tz:target.z,life:.23});
 if(target.hp<=0){s.disabled++;s.effects.push({type:'disperse',x:target.x,z:target.z,life:.65});}
 return true;
}
function spawn(s){
 const i=s.serial++,a=i*2.399963229728653;const kind=i%5===4?'orb':'kite';
 s.drones.push({id:i,kind,hp:kind==='orb'?2:1,x:Math.cos(a)*29,z:Math.sin(a)*30,phase:i*1.13,cue:2+(i%3)*.45,state:'hover',mark:null});
}
export function stepDefense(s,dt,input={}){
 if(s.status!=='playing')return s;
 dt=clamp(finite(dt),0,.06);if(!dt)return s;
 s.time+=dt;s.remaining=Math.max(0,DURATION-s.time);for(const key of ['fireCd','dashCd','dashTime','shieldCd'])s[key]=Math.max(0,s[key]-dt);
 if(input.dash)dash(s);if(input.shield)shield(s);if(input.interact)recruitResident(s);if(input.fire)pulse(s,input.aim);
 const p=s.player,v=normal(clamp(finite(input.x),-1,1),clamp(finite(input.z),-1,1)),speed=s.mode==='pilot'?(s.dashTime>0?27:13):(s.dashTime>0?23:9.5);
 p.x=clamp(p.x+v.x*speed*dt,-FIELD.x,FIELD.x);p.z=clamp(p.z+v.z*speed*dt,-FIELD.z,FIELD.z);if(v.x||v.z)p.heading=Math.atan2(v.x,v.z);p.shield=Math.min(100,p.shield+dt*2.3);
 const w=normal(p.x+2-s.partner.x,p.z+2-s.partner.z);if(dist(s.partner,p)>3){s.partner.x+=w.x*8*dt;s.partner.z+=w.z*8*dt}
 for(const r of s.residents)if(r.state==='following'){
  if(dist(r,p)>2.3){const a=normal(p.x-r.x,p.z-r.z);r.x+=a.x*10.8*dt;r.z+=a.z*10.8*dt}
  if(dist(r,SHELTER)<5){r.state='safe';s.safe++;s.clinic=Math.min(100,s.clinic+3);s.events.push('Resident reached sanctuary.');}
 }
 s.spawn-=dt;if(s.spawn<=0){if(s.drones.filter(d=>d.hp>0).length<9)spawn(s);s.spawn=2.4-Math.min(.9,s.time/100)}
 for(const d of s.drones){
  if(d.hp<=0)continue;
  const a=s.time*.7+d.phase,goal={x:Math.cos(a)*18,z:Math.sin(a)*21};const h=normal(goal.x-d.x,goal.z-d.z);
  d.x+=h.x*5.6*dt;d.z+=h.z*5.6*dt;d.cue-=dt;
  if(d.state==='hover'&&d.cue<=0){
   d.state='warning';d.cue=1.4;d.mark={x:p.x,z:p.z};s.events.push('Orange warning marker: keep moving.');
  }else if(d.state==='warning'&&d.cue<=0){
   const close=dist(p,d.mark)<3.8;const blocked=s.dashTime>0||!close;
   if(blocked)s.evaded++;else{const absorb=Math.min(p.shield,17);p.shield-=absorb;p.hp=Math.max(0,p.hp-(17-absorb));}
   s.effects.push({type:'burst',x:d.mark.x,z:d.mark.z,life:.55});
   // Fictional station readiness is a global game pressure meter; no infrastructure target model.
   s.clinic=Math.max(0,s.clinic-(s.drones.length>5?1.5:.5));d.mark=null;d.state='hover';d.cue=4+(d.id%3)*.55;
  }
 }
 for(const a of s.agents){const t=s.time*.17+a.phase,goal={x:Math.cos(t)*23,z:Math.sin(t)*25},v=normal(goal.x-a.x,goal.z-a.z);a.x+=v.x*3.2*dt;a.z+=v.z*3.2*dt;a.next-=dt;
  if(a.next<=0){a.next=6+a.index%5;const d=s.drones.find(d=>d.hp>0&&dist(d,a)<15);
   if(d){d.hp--;s.effects.push({type:'pulse',x:a.x,z:a.z,tx:d.x,tz:d.z,life:.23});if(d.hp<=0){s.squadDisabled++;s.effects.push({type:'disperse',x:d.x,z:d.z,life:.65})}}}
 }
 s.drones=s.drones.filter(d=>d.hp>0);s.effects=s.effects.filter(e=>(e.life-=dt)>0);
 s.stress=clamp((6-s.safe)*8+s.drones.length*4+(100-s.clinic)*.4,0,100);
 s.headline=s.safe===6?3:s.time>=43?2:s.time>=20?1:0;
 if(p.hp<=0){s.status='failed';s.events.push('Reset and regroup.');}
 else if(s.remaining<=0||(s.mode==='pilot'?s.disabled>=12:s.safe===6)&&s.time>=15){s.status='complete';s.events.push('Operation concluded. Review the relief impact.');}
 if(s.events.length>12)s.events.splice(0,s.events.length-12);
 return s;
}
export const nearestResident=s=>s.residents.filter(r=>r.state==='waiting').sort((a,b)=>dist(a,s.player)-dist(b,s.player))[0]||null;
export function defenseSnapshot(s){return {status:s.status,scenario:s.scenario.id,mode:s.mode,role:s.role,time:s.time,remaining:s.remaining,player:{...s.player},partner:{...s.partner},safe:s.safe,disabled:s.disabled,evaded:s.evaded,clinic:s.clinic,stress:s.stress,headline:s.headline,droneCount:s.drones.length,squadDisabled:s.squadDisabled,agents:s.agents.map(a=>({name:a.name,tag:a.tag,x:a.x,z:a.z})),residents:s.residents.map(r=>({...r})),drones:s.drones.map(d=>({id:d.id,x:d.x,z:d.z,state:d.state,hp:d.hp})),dashCd:s.dashCd,shieldCd:s.shieldCd}}
