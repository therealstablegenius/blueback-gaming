import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
if(!existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url))){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&/\/the-don\/(character-rig|render)\.js$/.test(context.parentURL??''))return {url:pinned,shortCircuit:true};
  return next(specifier,context);
 }});
}
const {WorldRenderer}=await import('../public/the-don/render.js');
const {rigSnapshot}=await import('../public/the-don/character-rig.js');
const {EPISODES}=await import('../public/the-don/campaign.js');
const {createRun,step,interact,EXIT}=await import('../public/the-don/game-core.js');
const adapter=WorldRenderer.prototype;
const floorAt=(ep,x,z)=>['port','city','island','fortress','river'].includes(ep.theme)&&((Math.abs(x)<=4.5&&Math.abs(z)<=51)||(Math.abs(x)<=51&&Math.abs(z-8)<=3.5))?.045:-.06;
const headingError=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

test('rescue and escort rigs follow simulation heading, articulate, settle and preserve objective positions',()=>{
 for(const ep of EPISODES.filter(e=>['rescue','escort'].includes(e.mode)))for(const mode of ['ally','don']){
  const s=createRun(ep,mode),ob=s.objects[0],marker=adapter.marker('civilian');
  s.drones=[];s.spawnCd=1e9;
  adapter.positionObjective.call({ep},marker,ob,.02,true);
  const ring=marker.children.find(o=>o.geometry?.type==='RingGeometry');
  assert.ok(ring,'selection ring belongs to non-animated root');
  assert.equal(ring.position.y,.03);
  assert.equal(rigSnapshot(marker).pace,0);
  s.player.x=ob.x;s.player.z=ob.z+3;
  assert.ok(interact(s));
  s.player.x=ob.x+8;s.player.z=ob.z;
  let maxKnee=0,maxPace=0;
  for(let i=0;i<32;i++){
   step(s,.02);
   const before=JSON.stringify(ob);
   adapter.positionObjective.call({ep},marker,ob,.02);
   assert.equal(JSON.stringify(ob),before);
   assert.deepEqual(marker.position.toArray(),[ob.x,floorAt(ep,ob.x,ob.z),ob.z]);
   const pose=rigSnapshot(marker);maxKnee=Math.max(maxKnee,...pose.knees);maxPace=Math.max(maxPace,pose.pace);
  }
  assert.ok(maxKnee>.35&&maxPace>.9,{maxKnee,maxPace});
  assert.ok(headingError(marker.rotation.y,ob.heading)<.03);
  for(let i=0;i<100;i++){step(s,.02);adapter.positionObjective.call({ep},marker,ob,.02);}
  assert.ok(rigSnapshot(marker).pace<.01);
  assert.ok(rigSnapshot(marker).knees.every(k=>Math.abs(k)<.01));
  assert.equal(ring.position.y,.03);
  s.player.x=EXIT.x;s.player.z=EXIT.z;ob.x=EXIT.x;ob.z=EXIT.z;
  step(s,.02);
  assert.equal(ob.state,'secured');assert.equal(s.progress,1);
 }
});

test('data marker keeps its original non-character presentation and coordinate mapping',()=>{
 const m=adapter.marker('data');assert.equal(m.userData.civilian,undefined);
 const ep=EPISODES[4],ob=createRun(ep,'ally').objects[1];
 const before=JSON.stringify(ob);
 adapter.positionObjective.call({ep},m,ob,.02,true);
 assert.equal(JSON.stringify(ob),before);
 assert.deepEqual(m.position.toArray(),[ob.x,.045,ob.z]);
 assert.equal(m.children.filter(o=>o.isMesh).length,3);
});
