import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS,ENDINGS,CAST,newState,start,tick,jump,interact,fire,toggleVehicle,choose,progress,checkpoint,save,target,dist,STORAGE} from '../../public/night-shift-on-the-river/campaign.mjs';
const active=i=>{const s=newState(i);start(s);return s};
const advance=(s,n,input={})=>{for(let i=0;i<n;i++)tick(s,1/60,input)};
function go(s,x,z,{sprint=false,crouch=true}={}){
 for(let i=0;i<2400&&Math.hypot(x-s.player.x,z-s.player.z)>.22&&s.status==='playing';i++){
  const dx=x-s.player.x,dz=z-s.player.z,d=Math.hypot(dx,dz);tick(s,1/60,{side:dx/d,forward:dz/d,sprint,crouch});
 }
 assert.ok(Math.hypot(x-s.player.x,z-s.player.z)<.25,'route stalled at '+JSON.stringify(s.player)+' toward '+x+','+z);
}
function climb(s,z,y){assert.ok(jump(s),'grounded jump');go(s,0,z,{sprint:true,crouch:false});advance(s,85);assert.ok(Math.abs(s.player.y-y)<.12,'landing '+JSON.stringify(s.player)+' expected '+y);}
test('original nine chapters, three distinct outcomes, Black human cast',()=>{
 assert.equal(MISSIONS.length,9);assert.equal(ENDINGS.length,3);assert.equal(new Set(MISSIONS.map(m=>m.name)).size,9);assert.ok(CAST.every(c=>c.identity==='Black'));
 for(const m of MISSIONS){assert.ok(m.goal&&m.line&&m.narrator&&m.objects.length)}
});
test('checkpoint is versioned, constrained, safe across invalid storage',()=>{
 let data=null;const storage={getItem:()=>data,setItem:(key,v)=>{assert.equal(key,STORAGE);data=v}};
 assert.equal(checkpoint(storage),0);assert.ok(save(storage,5));assert.equal(checkpoint(storage),5);data='{"v":1,"chapter":99}';assert.equal(checkpoint(storage),0);data='{bad';assert.equal(checkpoint(storage),0);assert.equal(save({setItem(){throw Error()}},3),false);
});
test('back door is traversable without firing',()=>{
 const s=active(0);go(s,0,29.5);assert.equal(interact(s),'complete');assert.equal(s.status,'complete');assert.ok(s.health>0)
});
test('printing hall requires both objects, actual walking routes and gate',()=>{
 const s=active(1);assert.equal(interact(s),'too-far');
 go(s,-7,-3);go(s,-7,6);assert.equal(interact(s),'collected');
 go(s,-7,-3);go(s,7,-3);go(s,7,19);assert.equal(interact(s),'collected');
 go(s,7,30);go(s,0,31);assert.equal(interact(s),'complete')
});
test('roof: actual jumps and elevated relay; no interaction from ground',()=>{
 const s=active(2);go(s,0,0.5);climb(s,4,.9);climb(s,10,1.8);climb(s,16,2.7);climb(s,22,3);assert.equal(interact(s),'collected');
 go(s,7,22,{sprint:true,crouch:false});advance(s,100);go(s,7,31);assert.equal(interact(s),'complete')
});
test('rail yard crouched route survives moving light',()=>{
 const s=active(3);go(s,0,32);assert.equal(interact(s),'complete');assert.ok(s.health>0)
});
test('stairwell: real progressive climbing and upper landing',()=>{
 const s=active(4);go(s,0,-3.4);climb(s,0,1);climb(s,5,1.9);climb(s,10,2.8);climb(s,15,3.7);climb(s,20,4.6);climb(s,26,5.5);assert.equal(interact(s),'complete')
});
test('driving requires vehicle proximity and three ordered gate contacts',()=>{
 const s=active(5);assert.equal(toggleVehicle(s),false);go(s,0,-1.5);assert.ok(toggleVehicle(s));
 for(let i=0;i<2400&&s.status==='playing';i++){
  const v=s.vehicle,o=target(s);const desired=Math.atan2(o.x-v.x,o.z-v.z),delta=Math.atan2(Math.sin(desired-v.yaw),Math.cos(desired-v.yaw));tick(s,1/60,{forward:.65,side:Math.max(-1,Math.min(1,delta*2))})
 }
 assert.equal(s.status,'complete',JSON.stringify(s.vehicle));assert.equal(progress(s),'3/3')
});
test('market route recovers radio, returns safely to gate',()=>{
 const s=active(6);go(s,0,20);go(s,5,23);assert.equal(interact(s),'collected');go(s,0,23);go(s,0,33);assert.equal(interact(s),'complete');
});
test('station boss gate, range, cooldown and actual shots',()=>{
 const s=active(7);assert.ok(!fire(s).hit);advance(s,30);go(s,0,11.5,{crouch:true});
 for(let i=0;i<15&&s.foes[0].hp>0;i++){fire(s);advance(s,24,{crouch:true})}
 assert.equal(s.foes[0].hp,0);go(s,0,33);assert.equal(interact(s),'complete')
});
test('riverbank choice and each ending tested independently',()=>{
 for(let i=0;i<3;i++){const s=active(8);go(s,0,25);assert.equal(interact(s),'choice');assert.equal(choose(s,i),true);assert.equal(s.ending.id,ENDINGS[i].id);assert.equal(s.status,'ended');assert.equal(choose(s,0),false)}
});
test('game state frozen outside gameplay and restart clears transient data',()=>{
 const s=newState(0);const z=s.player.z;advance(s,120,{forward:1});assert.equal(s.player.z,z);start(s);advance(s,30,{forward:1});assert.ok(s.player.z>z);s.health=0;tick(s,1/60);assert.equal(s.status,'failed');assert.equal(newState(0).health,100)
});
