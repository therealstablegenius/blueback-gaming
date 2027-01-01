import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&/\/the-don\/(character-rig|render)\.js$/.test(context.parentURL??''))return {url:pinned,shortCircuit:true};
  return next(specifier,context);
 }});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const {WorldRenderer}=await import('../public/the-don/render.js');
const {EPISODES}=await import('../public/the-don/campaign.js');
const {createRun,step,interact}=await import('../public/the-don/game-core.js');
const adapter=WorldRenderer.prototype;
const floorAt=(ep,x,z)=>['port','city','island','fortress','river'].includes(ep.theme)&&((Math.abs(x)<=4.5&&Math.abs(z)<=51)||(Math.abs(x)<=51&&Math.abs(z-8)<=3.5))?.045:-.06;
const geometryCost=rig=>{
 let meshes=0,triangles=0;
 rig.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 return {meshes,triangles};
};
function makeMarkers(ep){
 const s=createRun(ep,'ally'),world={objects:new Map(),world:new T.Group(),marker:adapter.marker};
 const markers=s.objects.map(ob=>adapter.entity.call(world,ob.id,ob.kind));
 return {s,markers};
}
const feet=rig=>{rig.updateMatrixWorld(true);return rig.userData.legs.map(l=>new T.Box3().setFromObject(l.ankle,true).min.y)};
test('each existing survivor blinks independently without changing the shared rig budget',t=>{
 const failures=[];
 for(const ep of EPISODES.filter(e=>e.mode==='rescue')){
  const {s,markers}=makeMarkers(ep),closed=markers.map(()=>0),seen=new Set(),simultaneous=[];
  s.objects.forEach((o,i)=>adapter.positionObjective.call({ep},markers[i],o,.02,true));
  const original=JSON.stringify(s.objects);
  for(let i=0;i<420;i++){
   s.objects.forEach((o,j)=>adapter.positionObjective.call({ep},markers[j],o,.02));
   const blinking=markers.map((r,j)=>rigSnapshot(r).blink<.25?j:-1).filter(j=>j>=0);
   blinking.forEach(j=>closed[j]++);
   if(blinking.length){seen.add(blinking.join(','));if(blinking.length>1)simultaneous.push(i);}
  }
  t.diagnostic(JSON.stringify({episode:ep.id,civilians:markers.length,closed,sharedClosedFrames:simultaneous.length,blinkPatterns:[...seen],cost:geometryCost(markers[0])}));
  assert.ok(closed.every(n=>n>0),'every individual blinks');
  if(simultaneous.length||seen.size!==markers.length)failures.push({episode:ep.id,sharedClosedFrames:simultaneous.length,patterns:seen.size});
  assert.equal(JSON.stringify(s.objects),original);
  for(const r of markers)assert.deepEqual(geometryCost(r),geometryCost(adapter.marker('civilian')));
 }
 assert.deepEqual(failures,[],'no lockstep blinks at equal elapsed time in either rescue episode');
});
test('individual gait offsets are deterministic, distinct, preserve actual objective motion and grounded boots',t=>{
 const failures=[];
 for(const ep of EPISODES.filter(e=>e.mode==='rescue'))for(const dt of [1/60,.04,.08]){
  const {s,markers}=makeMarkers(ep),replay=makeMarkers(ep).markers;
  // Equal motion exposes phase lockstep rather than masking it with different routes.
  const p={x:0,z:0,heading:0,hp:100};
  for(const r of [...markers,...replay])updateCharacterRig(r,p,dt,true);
  let distinct=0,steady=0,min=Infinity,max=-Infinity;
  for(let i=0;i<Math.ceil(4/dt);i++){
   p.z+=dt*8;
   for(let j=0;j<markers.length;j++){
    updateCharacterRig(markers[j],p,dt);updateCharacterRig(replay[j],p,dt);
    assert.deepEqual(rigSnapshot(markers[j]),rigSnapshot(replay[j]));
    const h=feet(markers[j]);assert.deepEqual(markers[j].position.toArray(),[p.x,0,p.z]);
    if(i*dt>.5){min=Math.min(min,...h);max=Math.max(max,Math.min(...h));}
   }
   if(i*dt>.5){steady++;if(new Set(markers.map(r=>rigSnapshot(r).hips[0])).size>1)distinct++;}
  }
  t.diagnostic(JSON.stringify({episode:ep.id,dt,distinct,steady,minimumBoot:min,maxLowerBoot:max}));
  if(distinct/steady<=.95)failures.push({episode:ep.id,dt,distinct,steady});
  assert.ok(min>=-.002&&max<=.018,'grounding tolerance retained');
  // Now use real game-core interaction and escort path, no simulation mutations by rendering.
  s.drones=[];s.spawnCd=1e9;
  for(const o of s.objects){s.player.x=o.x;s.player.z=o.z;assert.ok(interact(s));}
  for(let i=0;i<45;i++){
   step(s,dt,{z:-1});
   const before=JSON.stringify(s);
   s.objects.forEach((o,j)=>{adapter.positionObjective.call({ep},markers[j],o,dt);assert.deepEqual(markers[j].position.toArray(),[o.x,floorAt(ep,o.x,o.z),o.z]);});
   assert.equal(JSON.stringify(s),before);
  }
 }
 assert.deepEqual(failures,[],'survivor stride phases must differ');
});
test('hero and single-survivor authored phase, model budget and pose remain unchanged',()=>{
 for(const don of [false,true]){
  const a=buildCharacterRig(don,false),b=buildCharacterRig(don,false,3);
  for(let i=0;i<120;i++){
   const p={x:i*.02,z:0,heading:0,hp:100};
   updateCharacterRig(a,p,.02,i===0);updateCharacterRig(b,p,.02,i===0);
   assert.deepEqual(rigSnapshot(a),rigSnapshot(b));
  }
 }
 const ep=EPISODES.find(e=>e.mode==='escort'),{markers}=makeMarkers(ep);
 const a=markers[0],b=adapter.marker('civilian');
 for(let i=0;i<120;i++){
  const p={x:i*.05,z:0,heading:0,hp:100};
  updateCharacterRig(a,p,.02,i===0);updateCharacterRig(b,p,.02,i===0);
  assert.deepEqual(rigSnapshot(a),rigSnapshot(b));
 }
});
