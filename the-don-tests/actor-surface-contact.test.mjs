import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {WorldRenderer} from '../public/the-don/render.js';
import {createRun} from '../public/the-don/game-core.js';
import {EPISODES} from '../public/the-don/campaign.js';
const surface=(ep,x,z)=>['port','city','island','fortress','river'].includes(ep.theme)&&
 ((Math.abs(x)<=4.5&&Math.abs(z)<=51)||(Math.abs(x)<=51&&Math.abs(z-8)<=3.5))?.045:-.06;
const floorGap=(rig,floor)=>{rig.updateMatrixWorld(true);return Math.min(...rig.userData.legs.map(l=>new T.Box3().setFromObject(l.ankle,true).min.y))-floor};
function fixture(ep,mode){
 const r=Object.create(WorldRenderer.prototype);
 Object.assign(r,{world:new T.Group(),scene:new T.Scene(),objects:new Map(),pulseMeshes:[],low:true,
  camera:new T.PerspectiveCamera(48,1,.1,240),inspectionCamera:new T.PerspectiveCamera(38,1,.1,150),
  camTarget:new T.Vector3(),gameplayView:'close',renderer:{render(scene){scene.updateMatrixWorld(true)}}});
 r.scene.add(r.world);
 const s=createRun(ep,mode);s.drones=[];s.spawnCd=1e9;
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 try{r.setup(ep,s)}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 return {r,s};
}
test('actual arena actor roots use existing floor/road surface instead of y=0, without moving core coordinates',t=>{
 const failures=[],gaps={sand:[],road:[]},ringClearances={sand:[],road:[]};let checks=0;
 for(const ep of [EPISODES[0],EPISODES[6]])for(const mode of ['ally','don']){
  const {r,s}=fixture(ep,mode);
  try{
   // Points well inside the existing surface, away from edges and the painted centre stripe.
   for(const [x,z] of [[2,20],[12,20],[12,8],[2,24]]){
    Object.assign(s.player,{x,z,heading:0});Object.assign(s.ally,{x:x+.8,z:z+1,heading:0});
    Object.assign(s.objects[0],{x:x+.4,z:z+2,state:'following',heading:0});
    const original=JSON.stringify(s);
    r.update(s,.04,true);
    for(let f=0;f<24;f++)r.update(s,.04);
    for(const [actor,p,rig] of [['player',s.player,r.player],['ally',s.ally,r.ally],['civilian',s.objects[0],r.objects.get(s.objects[0].id)]]){
     const floor=surface(ep,p.x,p.z),gap=floorGap(rig,floor);
     const terrain=floor<0?'sand':'road';
     gaps[terrain].push(gap);checks++;
     if(actor==='civilian'){
      const ring=rig.children.find(o=>o.geometry?.type==='RingGeometry');
      const clearance=new T.Box3().setFromObject(ring,true).min.y-floor;
      ringClearances[terrain].push(clearance);
      if(Math.abs(clearance-.03)>1e-7)failures.push({episode:ep.id,actor:'civilian ring',clearance});
     }
     assert.deepEqual([rig.position.x,rig.position.z],[p.x,p.z]);
     if(Math.abs(rig.position.y-floor)>1e-7||gap<-.012||gap>.025)
      failures.push({episode:ep.id,mode,actor,x:p.x,z:p.z,floor,rootY:rig.position.y,gap});
    }
    assert.equal(JSON.stringify(s),original,'presentation never mutates simulation state');
   }
  }finally{r.disposeGroup(r.world);}
 }
 t.diagnostic(JSON.stringify({checks,gaps:Object.fromEntries(Object.entries(gaps).map(([k,v])=>[k,{min:Math.min(...v),max:Math.max(...v)}])),ringClearances:Object.fromEntries(Object.entries(ringClearances).map(([k,v])=>[k,{min:Math.min(...v),max:Math.max(...v)}])),failures:failures.length}));
 assert.equal(checks,48);
 assert.deepEqual(failures,[],'every settled actor stands on its existing surface');
});
test('road edge crossings retain gait and return exactly to the original arena floor; downed companion stays on surface',()=>{
 const {r,s}=fixture(EPISODES[6],'ally');
 try{
  const dts=[.04,.02,.08];let samples=0;
  for(const dt of dts){
   let prior=undefined;
   for(let i=0;i<40;i++){
    const x=3+3*i/39,z=20;
    Object.assign(s.player,{x,z,heading:Math.PI/2});
    Object.assign(s.ally,{x,z:z+1,heading:Math.PI/2});
    Object.assign(s.objects[0],{x,z:z+2,heading:Math.PI/2});
    r.update(s,dt,i===0);
    const y=surface(s.episode,x,z);
    for(const rig of [r.player,r.ally,r.objects.get(s.objects[0].id)]){
     assert.equal(rig.position.y,y);
     if(prior!==undefined)assert.ok(Math.abs(y-prior)<=.10500001);
    }
    prior=y;samples++;
   }
  }
  assert.equal(samples,120);
  Object.assign(s.ally,{x:2,z:19,hp:0});
  for(let i=0;i<80;i++)r.update(s,.04);
  assert.equal(r.ally.position.y,.045);
  assert.equal(r.recoveryRing.visible,true);
  assert.ok(r.characterSnapshot().ally.recoveryBlend>.99);
 }finally{r.disposeGroup(r.world);}
});
