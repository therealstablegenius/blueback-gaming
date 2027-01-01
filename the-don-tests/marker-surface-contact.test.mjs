import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {WorldRenderer} from '../public/the-don/render.js';
import {createRun,step,COMPANION_RECOVERY_RANGE} from '../public/the-don/game-core.js';
import {EPISODES} from '../public/the-don/campaign.js';

const city=ep=>['port','city','island','fortress','river'].includes(ep.theme);
const surface=(ep,x,z)=>city(ep)&&((Math.abs(x)<=4.5&&Math.abs(z)<=51)||(Math.abs(x)<=51&&Math.abs(z-8)<=3.5))?.045:-.06;
const tolerance=1e-7;
const near=(a,b)=>Math.abs(a-b)<tolerance;
const marker=o=>o.children.find(m=>m.geometry?.type==='RingGeometry');
function sampledRing(ring,ep){
 ring.updateWorldMatrix(true,false);const p=ring.geometry.attributes.position;
 const vals=[];for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(ring.matrixWorld);
  vals.push(v.y-surface(ep,v.x,v.z));
 }
 return {min:Math.min(...vals),max:Math.max(...vals),buried:vals.filter(v=>v<0).length,samples:vals.length};
}
function fixture(ep,mode,low){
 const r=Object.create(WorldRenderer.prototype);
 Object.assign(r,{world:new T.Group(),scene:new T.Scene(),objects:new Map(),pulseMeshes:[],low,
  camera:new T.PerspectiveCamera(48,1,.1,240),inspectionCamera:new T.PerspectiveCamera(38,1,.1,150),
  camTarget:new T.Vector3(),gameplayView:'close',renderer:{render(scene){scene.updateMatrixWorld(true)}}});
 r.scene.add(r.world);const s=createRun(ep,mode);s.drones=[];s.spawnCd=1e9;
 const previous=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 try{r.setup(ep,s)}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 return {r,s};
}
test('existing gold data and survivor rings clear the whole existing road edge while preserving their radius and actor contact',t=>{
 const totals={checks:0,buried:0,min:Infinity,max:-Infinity},failures=[];
 for(const ep of [EPISODES[0],EPISODES[6]])for(const kind of ['civilian','data']){
  const view={ep},rig=WorldRenderer.prototype.marker.call(view,kind,'o0'), ring=marker(rig);
  const source=ring.geometry.attributes.position.array.slice();
  // Existing vertical/horizontal road edges from both directions, interior, and sand.
  for(const [x,z] of [[5.2,20],[-5.2,20],[20,12.2],[20,3.8],[4.3,20],[0,20],[12,20],[20,8]])for(const heading of [0,Math.PI/8,Math.PI/2]){
   const ob={id:'o0',kind,x,z,heading,state:'waiting'},before=JSON.stringify(ob);
   WorldRenderer.prototype.positionObjective.call(view,rig,ob,.016,true);
   rig.rotation.y=heading;
   const measured=sampledRing(ring,ep);
   totals.checks++;totals.buried+=measured.buried;totals.min=Math.min(totals.min,measured.min);totals.max=Math.max(totals.max,measured.max);
   if(measured.min<.03-tolerance||measured.max>.135+tolerance)failures.push({kind,ep:ep.id,x,z,heading,...measured});
   assert.deepEqual(rig.position.toArray(),[x,surface(ep,x,z),z]);
   assert.equal(ring.geometry.parameters.outerRadius,1.35);
   assert.deepEqual(ring.geometry.attributes.position.array,source);
   assert.equal(JSON.stringify(ob),before);
  }
 }
 t.diagnostic(JSON.stringify({...totals,failedCases:failures.length,examples:failures.slice(0,4)}));
 assert.equal(totals.checks,96);
 assert.deepEqual(failures,[]);
});
test('original recovery ring stays near the floor on both tiers and both roles, keeps range and follows road edges',t=>{
 const checks=[],failures=[];
 for(const ep of [EPISODES[0],EPISODES[6]])for(const mode of ['don','ally'])for(const low of [false,true]){
  const {r,s}=fixture(ep,mode,low),ring=r.recoveryRing;
  try{
   for(const [x,z,contact] of [[12,20,'sand'],[0,20,'inside road'],[6,20,'edge'],[-6,20,'edge'],[20,13,'edge']]){
    Object.assign(s.ally,{x,z,hp:0});const before=JSON.stringify(s);r.update(s,.02,true);
    const m=sampledRing(ring,ep);checks.push({ep:ep.id,mode,low,contact,...m});
    const expected=city(ep)&&contact==='edge'?.135:.03;
    if(!near(m.min,.03)||!near(m.max,expected))failures.push(checks.at(-1));
    assert.equal(ring.visible,true);assert.equal(ring.geometry.parameters.outerRadius,COMPANION_RECOVERY_RANGE);
    assert.deepEqual([ring.position.x,ring.position.z],[x,z]);assert.equal(JSON.stringify(s),before);
   }
   // The existing threshold remains the gameplay authority: outside range no
   // progress, inside range the same recovery transition hides the ring.
   Object.assign(s.ally,{x:12,z:20,hp:0,reviveProgress:0});
   Object.assign(s.player,{x:12+COMPANION_RECOVERY_RANGE+.1,z:20});
   step(s,.08);r.update(s,.08);assert.equal(s.ally.reviveProgress,0);
   Object.assign(s.player,{x:12+COMPANION_RECOVERY_RANGE-.1,z:20});
   for(let i=0;i<50;i++)step(s,.08);
   r.update(s,.08);assert.equal(s.ally.hp,40);assert.equal(ring.visible,false);
  }finally{r.disposeGroup(r.world)}
 }
 t.diagnostic(JSON.stringify({checks:checks.length,failedCases:failures.length,min:Math.min(...checks.map(c=>c.min)),max:Math.max(...checks.map(c=>c.max)),examples:failures.slice(0,5)}));
 assert.equal(checks.length,40);assert.deepEqual(failures,[]);
});
