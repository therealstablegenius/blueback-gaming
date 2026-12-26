// Native Three.js CPU geometry and renderer integration. No WebGL/GPU claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {FLEET,createMobility,begin,stepMobility,useAux} from '../public/the-don/mobility-core.js';
import {createMobilityStation,stationProfile,updateMobilityStation} from '../public/the-don/mobility-station.js';
import {MobilityRenderer,vehicleModelBudget} from '../public/the-don/mobility-render.js';

const profileExamples={zephyr:'flight',wren:'lift',cloudline:'transport',kite:'relay',petal:'deck',tideglide:'bridge',cairn:'rover',deepwatch:'deep'};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const shapes=root=>root.userData.motion.children.map(o=>[o.geometry.type,...o.position.toArray(),...o.scale.toArray(),o.rotation.x,o.rotation.z]);
test('33 craft select eight original station profiles, each with distinct grips at both low-budget PBR tiers',()=>{
 const signatures={detailed:new Map(),reduced:new Map()};
 for(const [id,profile] of Object.entries(profileExamples))assert.equal(stationProfile(FLEET.find(c=>c.id===id)),profile);
 for(const c of FLEET){
  const high=createMobilityStation(c),low=createMobilityStation(c,'reduced');
  for(const model of [high,low]){
   const {tier,profile}=model.userData;
   const signature=JSON.stringify(shapes(model));
   if(signatures[tier].has(profile))assert.equal(signature,signatures[tier].get(profile));
   else signatures[tier].set(profile,signature);
   const budget=vehicleModelBudget(model);
   assert.ok(budget.triangles<=500&&budget.meshes<=23,c.id+' '+tier);
   model.traverse(o=>{if(o.isMesh){
    assert.ok(o.material.isMeshStandardMaterial,c.id);
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
   }});
  }
  const highBudget=vehicleModelBudget(high),lowBudget=vehicleModelBudget(low);
  assert.ok(lowBudget.triangles<highBudget.triangles&&lowBudget.meshes<highBudget.meshes,c.id);
 }
 for(const map of Object.values(signatures)){assert.equal(map.size,8);assert.equal(new Set(map.values()).size,8)}
});
test('central game indicator bank fits six representative camera aspects without obscuring center',()=>{
 let checked=0;
 for(const craft of FLEET)for(const tier of ['detailed','reduced']){
  const model=createMobilityStation(craft,tier);model.updateMatrixWorld(true);
  for(const aspect of [.35,.46,.56,1,16/9,2.2]){
   const cam=new T.PerspectiveCamera(66,aspect,.1,1100);cam.updateMatrixWorld();
   model.userData.bank.traverse(o=>{if(o.isMesh){
    const attr=o.geometry.attributes.position;
    for(let i=0;i<attr.count;i++){
     const v=new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).project(cam);
     assert.ok(Math.abs(v.x)<=1&&v.y>=-1&&v.y<-.15&&Math.abs(v.z)<=1,craft.id+' '+tier+' '+aspect+': '+v.toArray());
     checked++;
    }
   }});
  }
 }
 console.log('Visible indicator projected vertices checked:',checked);
});
test('game meters and grip animate from real arcade state without mutation or resource allocations',()=>{
 for(const c of FLEET)for(const tier of ['detailed','reduced'])for(const role of ['don','ally']){
  const state=begin(createMobility(c.id,role,9)),model=createMobilityStation(c,tier);
  const {powerFill,reserveFill,motion}=model.userData;
  const resources=[];model.traverse(o=>{if(o.isMesh)resources.push([o,o.geometry,o.material])});
  useAux(state);for(let i=0;i<15;i++)stepMobility(state,.06,{x:1,y:-1,power:1});
  const before=JSON.stringify(state);updateMobilityStation(model,state);assert.equal(JSON.stringify(state),before);
  close(powerFill.scale.x,.37*state.throttle);close(reserveFill.scale.x,.37*state.energy/100);
  close(powerFill.position.x-powerFill.scale.x/2,-.185);close(reserveFill.position.x-reserveFill.scale.x/2,-.185);
  close(motion.rotation.z,state.bank*1.2);close(motion.rotation.x,state.pitch*1.5);
  for(const [o,g,m] of resources){assert.equal(o.geometry,g);assert.equal(o.material,m)}
  updateMobilityStation(model,{throttle:-1,energy:0,bank:Infinity,pitch:NaN});
  assert.equal(powerFill.visible,false);assert.equal(reserveFill.visible,false);close(motion.rotation.x,0);close(motion.rotation.z,0);
  updateMobilityStation(model,{throttle:11,energy:200,bank:-2,pitch:2});
  assert.equal(powerFill.visible,true);assert.equal(reserveFill.visible,true);close(powerFill.scale.x,.37);close(reserveFill.scale.x,.37);
 }
});
test('actual renderer setup/replay, station/chase switching, and old shared resource disposal',()=>{
 // Execute the real renderer methods with a CPU Three.js scene and a minimal
 // draw sink in place of WebGLRenderer. This covers both real setup and render.
 for(const tier of ['reduced','detailed']){
  const r=Object.create(MobilityRenderer.prototype);
  r.quality={preference:tier,tier,pixelRatio:1};r.scene=new T.Scene();r.root=new T.Group();
  r.camera=new T.PerspectiveCamera(66,1,.1,1100);r.station=new T.Group();
  r.scene.add(r.root,r.camera);r.camera.add(r.station);
  r.graphics={ready:()=>true};let draws=0;
  r.renderer={render(){draws++},getPixelRatio:()=>1,info:{render:{calls:0,triangles:0}}};
  const first=begin(createMobility('wren','don',2));r.setup(first);const model=r.stationModel;
  assert.equal(r.station.children.length,1);assert.equal(r.telemetry().station.profile,'lift');
  const resources=new Set();model.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}});
  const disposals=new Map();for(const asset of resources)asset.addEventListener('dispose',()=>disposals.set(asset,(disposals.get(asset)||0)+1));
  first.view='chase';r.render(first);assert.equal(r.telemetry().station.visible,false);assert.equal(r.player.visible,true);
  first.view='station';useAux(first);r.render(first);assert.equal(r.telemetry().station.visible,true);assert.equal(r.player.visible,false);
  close(model.userData.reserveFill.scale.x,.37*first.energy/100);
  r.setup(begin(createMobility('deepwatch','ally',9)));
  assert.notEqual(r.stationModel,model);assert.equal(r.station.children.length,1);
  assert.equal(model.parent,null);assert.equal(r.telemetry().station.profile,'deep');
  for(const asset of resources)assert.equal(disposals.get(asset),1);
  assert.ok(draws>=4);
 }
});
