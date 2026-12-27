import test from 'node:test';import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
// Source checkout uses npm's pinned Three.js; isolated browser build supplies its deployed path.
const deployed=new URL('../public/casino-floor/three.module.js',import.meta.url);
const hook=registerHooks({resolve(specifier,context,nextResolve){
 if(specifier==='../casino-floor/three.module.js' && !existsSync(deployed))return nextResolve('three',context);
 return nextResolve(specifier,context);
}});
const {MODEL_IDS,createAssetModel,animateAsset,disposeAsset,modelTriangleBudget,setAssetLOD}=await import('../public/the-don/arsenal-models.js');
hook.deregister();
const {Box3,Vector3,Sphere,PerspectiveCamera,Raycaster}=existsSync(deployed)?await import(deployed.href):await import('three');
import {UTILITY,ARSENAL,itemFor,catalogCanInspect} from '../public/the-don/arsenal.js';
test('original PBR models have near/far geometry with finite vertex data and lower far-level triangle budgets',()=>{
 assert.equal(MODEL_IDS.length,34);
 for(const a of UTILITY)assert.ok(MODEL_IDS.includes(a.id));
 for(const id of MODEL_IDS){
   const m=createAssetModel(id),counts=modelTriangleBudget(m);
   assert.ok(m.isLOD&&m.levels.length===2,id);
   assert.ok(counts.far.triangles<counts.near.triangles,id+JSON.stringify(counts));
   assert.ok(counts.near.triangles<=3000&&counts.near.meshes<=25,id+JSON.stringify(counts));
   assert.ok(counts.far.triangles<=350,id+JSON.stringify(counts));
   m.traverse(o=>{if(o.isMesh){assert.ok(o.material.isMeshStandardMaterial);assert.ok(Number.isFinite(o.material.roughness));assert.ok(Number.isFinite(o.material.metalness));assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});
   if(id==='wren'){animateAsset(m,1);assert.equal(m.userData.near.userData.rotor.rotation.y,7);assert.equal(m.userData.far.userData.rotor.rotation.y,7)}
   if(id==='glyph'){animateAsset(m,2);assert.equal(m.userData.near.userData.glyphDial.rotation.y,3.6);assert.equal(m.userData.far.userData.glyphDial.rotation.y,3.6)}
   if(id==='supply'){animateAsset(m,.4);const near=m.userData.near.userData.supplySeal,far=m.userData.far.userData.supplySeal;assert.equal(near.position.y,far.position.y);assert.ok(near.position.y>1.145);assert.equal(near.rotation.y,.8);assert.equal(far.rotation.y,.8)}
   disposeAsset(m);
   console.log(id,JSON.stringify(counts));
 }
 assert.equal(createAssetModel('not-in-catalog'),null);
});

test('five support concepts use bounded detailed and reduced PBR meshes, with matching decorative animation poses',()=>{
 const expected={
  'veil-vest':[392,240],'dune-mask':[756,236],medsling:[200,116],float:[1224,320],'relay-tower':[420,240]
 };
 for(const [id,[detailed,reduced]] of Object.entries(expected)){
  const model=createAssetModel(id),{near,far}=modelTriangleBudget(model);
  assert.equal(near.triangles,detailed,id);assert.equal(far.triangles,reduced,id);
  const meshLimit=id==='veil-vest'?[22,12]:[18,9];
  assert.ok(near.meshes<=meshLimit[0]&&far.meshes<=meshLimit[1],id);
  for(const level of [model.userData.near,model.userData.far]){
   level.traverse(o=>{
    if(o.isMesh){o.geometry.computeBoundingBox();assert.ok(!o.geometry.boundingBox.isEmpty(),id);
     assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite),id);
     assert.ok(o.material.roughness>=0&&o.material.roughness<=1,id);
     assert.ok(o.material.metalness>=0&&o.material.metalness<=1,id);
    }
   });
  }
  for(const angle of [0,.4,1.9,3.2]){
   animateAsset(model,angle);
   const key=id==='float'?'floatBeacon':id==='relay-tower'?'relayCrown':null;
   if(key){
    const a=model.userData.near.userData[key],b=model.userData.far.userData[key];
    assert.deepEqual(a.position.toArray(),b.position.toArray(),id);
    assert.deepEqual(a.rotation.toArray(),b.rotation.toArray(),id);
    assert.equal(a.rotation.y,angle*(id==='float'?1.2:1.4),id);
   }
  }
  disposeAsset(model);
 }
});

test('protective concept artwork has visible original front and rear marks in both LODs',()=>{
 const fixtures=[
  {id:'veil-vest',front:['veil-front-leaf',.68],rear:['veil-rear-leaf',.68],
   identity:['veil-front-shell','veil-rear-shell','veil-front-yoke','veil-rear-yoke','veil-front-inlay','veil-rear-inlay'],meshes:[22,12]},
  {id:'dune-mask',front:['dune-visor-mark',.89],rear:['dune-rear-emblem',.70],
   identity:['dune-ceramic-crown','dune-visor-rim','dune-visor-bezel','dune-optical-face','dune-collar','dune-rear-panel'],meshes:[15,8]}
 ];
 const ray=new Raycaster();
 for(const f of fixtures){
  const model=createAssetModel(f.id);
  try{
   assert.equal(itemFor(f.id).ready,'concept','display art must not imply gameplay availability');
   const levels=[model.userData.near,model.userData.far];
   for(const [i,level] of levels.entries()){
    setAssetLOD(model,i===1);model.updateMatrixWorld(true);
    assert.equal(level.visible,true);
    assert.equal(levels[1-i].visible,false);
    for(const name of f.identity)assert.ok(level.getObjectByName(name)?.isMesh,`${f.id} ${i}: ${name}`);
    // Front and rear emblem must actually be the first surface hit, not
    // an occluded mesh that merely happens to exist in the scene graph.
    for(const [side,[name,y]] of [[1,f.front],[-1,f.rear]]){
     ray.set(new Vector3(0,y,side*3),new Vector3(0,0,-side));
     const hit=ray.intersectObject(level,true)[0];
     assert.equal(hit?.object.name,name,`${f.id} ${i}: visible mark at ${side>0?0:180} degrees`);
     assert.ok(hit.object.material.emissiveIntensity>0);
    }
    const levelBounds=new Box3().setFromObject(level);
    assert.ok(levelBounds.getSize(new Vector3()).toArray().every(x=>Number.isFinite(x)&&x>0));
    assert.equal(modelTriangleBudget(model)[i===0?'near':'far'].meshes,f.meshes[i]);
    level.traverse(o=>{if(o.isMesh){assert.ok(o.material.isMeshStandardMaterial);assert.equal(o.material.map,null);assert.equal(o.material.normalMap,null)}});
   }
   const near=new Box3().setFromObject(levels[0]).getSize(new Vector3());
   const far=new Box3().setFromObject(levels[1]).getSize(new Vector3());
   for(const axis of ['x','y','z'])assert.ok(Math.abs(near[axis]-far[axis])/near[axis]<.16,`${f.id} ${axis}: compatible turntable silhouette`);
  }finally{disposeAsset(model);}
 }
});

test('story, energy, shelter, traversal and relief equipment use bounded PBR geometry and identical decorative LOD poses',()=>{
 const expected={
  storybox:{near:[452,16],far:[188,8],pose:['storyDial','z',1.35]},
  'field-grid':{near:[348,17],far:[132,10],pose:['fieldCore','y',1.5]},
  shelter:{near:[204,17],far:[108,9]},
  lightbridge:{near:[432,25],far:[300,14],pose:['lightbridgePulse','y',1.1]},
  triage:{near:[368,16],far:[104,9],pose:['triageMarker','y',1.2]}
 };
 for(const [id,expect] of Object.entries(expected)){
  const model=createAssetModel(id),counts=modelTriangleBudget(model);
  for(const tier of ['near','far']){
   assert.deepEqual([counts[tier].triangles,counts[tier].meshes],expect[tier],id+':'+tier);
   assert.ok(counts[tier].triangles<=500&&counts[tier].meshes<=25,id);
   const level=model.userData[tier];
   level.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.computeBoundingBox();
    assert.ok(!o.geometry.boundingBox.isEmpty(),id);
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),id);
    assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite),id);
    assert.ok(o.material.isMeshStandardMaterial,id);
    assert.ok(o.material.roughness>=0&&o.material.roughness<=1,id);
    assert.ok(o.material.metalness>=0&&o.material.metalness<=1,id);
   });
  }
  for(const time of [0,.4,1.9,3.2]){
   animateAsset(model,time);
   if(expect.pose){
    const [key,axis,rate]=expect.pose,high=model.userData.near.userData[key],low=model.userData.far.userData[key];
    assert.deepEqual(high.position.toArray(),low.position.toArray(),id);
    assert.deepEqual(high.rotation.toArray(),low.rotation.toArray(),id);
    assert.equal(high.rotation[axis],time*rate,id);
   }
  }
  disposeAsset(model);
 }
});

test('fifteen concept and standard-issue models fit the current locker camera through all eight turns in either detail tier',()=>{
 // CPU projection using the existing static turntable's dimensions/camera.
 // This does not certify real WebGL rendering, shading, or responsive layout.
 for(const id of ['lumen-pulse','aegis-field','storybox','field-grid','shelter','lightbridge','triage','trace-gloves','sable-kit','bridge-guard','caretaker','roadrunner','tideway','breakwater','bluehaven']){
  const model=createAssetModel(id),bounds=new Box3().setFromObject(model);
  const center=bounds.getCenter(new Vector3()),radius=Math.max(.5,bounds.getBoundingSphere(new Sphere()).radius);
  const camera=new PerspectiveCamera(40,320/190,.01,Math.max(100,radius*20));
  camera.position.copy(center).add(new Vector3(2.2,1.65,2.6).normalize().multiplyScalar(radius*3.5));
  camera.lookAt(center);camera.updateMatrixWorld(true);
  for(const low of [false,true])for(let turn=0;turn<8;turn++){
   const angle=turn*Math.PI/4;model.rotation.y=angle;animateAsset(model,angle);setAssetLOD(model,low);model.updateMatrixWorld(true);
   let vertices=0;
   model.traverseVisible(o=>{
    if(!o.isMesh)return;
    const positions=o.geometry.attributes.position,point=new Vector3();
    for(let i=0;i<positions.count;i++){
     point.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld).project(camera);vertices++;
     assert.ok([point.x,point.y,point.z].every(Number.isFinite),id);
     assert.ok(Math.abs(point.x)<=1&&Math.abs(point.y)<=1&&Math.abs(point.z)<=1,id+':'+turn);
    }
   });
   assert.ok(vertices>0,id);
  }
  disposeAsset(model);
 }
});

test('Sable concept and playable Trace, Caretaker and Bridge Guard retain the original model registry and readiness',()=>{
 const expected={
  'trace-gloves':[336,22,216,12],'sable-kit':[404,15,152,9],
  'bridge-guard':[176,11,116,6],caretaker:[300,13,120,9]
 };
 assert.equal(ARSENAL.filter(a=>a.ready==='concept').length,4);
 assert.equal(ARSENAL.filter(a=>a.ready==='concept'&&!catalogCanInspect(a,MODEL_IDS)).length,0);
 assert.equal(UTILITY.length,19);
 for(const [id,counts] of Object.entries(expected)){
  const item=itemFor(id);
  assert.equal(item.ready,['caretaker','bridge-guard','trace-gloves'].includes(id)?'utility':'concept',id);
  assert.equal(item.charges,['caretaker','bridge-guard','trace-gloves'].includes(id)?2:undefined,id);
  assert.equal(item.effect,id==='caretaker'?'care-checkin':id==='bridge-guard'?'companion-guard':id==='trace-gloves'?'module-check':undefined,id);
  const model=createAssetModel(id),{near,far}=modelTriangleBudget(model);
  assert.deepEqual([near.triangles,near.meshes,far.triangles,far.meshes],counts,id);
  assert.ok(near.triangles<=600&&near.meshes<=(id==='trace-gloves'?22:18),id);
  assert.ok(far.triangles<near.triangles&&far.meshes<near.meshes,id);
  for(const level of [model.userData.near,model.userData.far]){
   level.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.computeBoundingBox();assert.ok(!o.geometry.boundingBox.isEmpty(),id);
    for(const attr of ['position','normal'])assert.ok(o.geometry.attributes[attr].array.every(Number.isFinite),id);
    assert.ok(o.material.isMeshStandardMaterial,id);
    for(const value of [o.material.roughness,o.material.metalness])assert.ok(value>=0&&value<=1,id);
   });
  }
  for(const time of [0,.4,1.9,3.2]){
   animateAsset(model,time);
   const key=id==='caretaker'?'caretakerMarker':null;
   if(key){
    const a=model.userData.near.userData[key],b=model.userData.far.userData[key];
    assert.deepEqual(a.position.toArray(),b.position.toArray(),id);
    assert.deepEqual(a.rotation.toArray(),b.rotation.toArray(),id);
    assert.equal(a.rotation.y,time*1.25,id);
   }
  }
  disposeAsset(model);
 }
});

test('both issued equipment displays use bounded PBR geometry and preserve identical decorative LOD poses',()=>{
 const expected={
  'lumen-pulse':{near:[392,11],far:[212,8],key:'lumenPrism',rate:1.6},
  'aegis-field':{near:[1352,10],far:[332,7],key:'aegisOrbit',rate:.85}
 };
 for(const [id,{near,far,key,rate}] of Object.entries(expected)){
  const item=itemFor(id);assert.equal(item.ready,'baseline');
  assert.equal(item.effect,undefined);assert.equal(item.charges,undefined);assert.equal(item.cooldown,undefined);
  assert.ok(catalogCanInspect(item,MODEL_IDS));
  const model=createAssetModel(id),budgets=modelTriangleBudget(model);
  assert.deepEqual([budgets.near.triangles,budgets.near.meshes],near,id);
  assert.deepEqual([budgets.far.triangles,budgets.far.meshes],far,id);
  for(const tier of ['near','far'])model.userData[tier].traverse(o=>{
   if(!o.isMesh)return;
   o.geometry.computeBoundingBox();assert.ok(!o.geometry.boundingBox.isEmpty(),id);
   for(const attr of ['position','normal'])assert.ok(o.geometry.attributes[attr].array.every(Number.isFinite),id);
   assert.ok(o.material.isMeshStandardMaterial,id);
   assert.ok(o.material.roughness>=0&&o.material.roughness<=1,id);
   assert.ok(o.material.metalness>=0&&o.material.metalness<=1,id);
  });
  for(const time of [0,.4,1.9,3.2]){
   animateAsset(model,time);
   const a=model.userData.near.userData[key],b=model.userData.far.userData[key];
   assert.deepEqual(a.position.toArray(),b.position.toArray(),id);
   assert.deepEqual(a.rotation.toArray(),b.rotation.toArray(),id);
   assert.equal(a.rotation.y,time*rate,id);
  }
  disposeAsset(model);
 }
 assert.equal(ARSENAL.filter(item=>catalogCanInspect(item,MODEL_IDS)).length,ARSENAL.length);
});


test('Aegis reduced guard keeps the three original orbital hoops and their centerline geometry while reducing only tube tessellation',()=>{
 const model=createAssetModel('aegis-field');
 const getOrbit=tier=>model.userData[tier].userData.aegisOrbit;
 const getHoops=tier=>getOrbit(tier).children.filter(o=>o.geometry?.type==='TorusGeometry');
 const near=getHoops('near'),far=getHoops('far');
 assert.equal(near.length,3);assert.equal(far.length,3);
 for(let i=0;i<3;i++){
  const a=near[i],b=far[i],g=a.geometry.parameters,h=b.geometry.parameters;
  assert.deepEqual([g.radius,g.tube,g.tubularSegments,g.radialSegments],[.52,.025,32,6]);
  assert.deepEqual([h.radius,h.tube,h.tubularSegments,h.radialSegments],[.52,.025,12,3]);
  assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
  assert.deepEqual(a.position.toArray(),b.position.toArray());
  assert.equal(a.material,b.material);
 }
 assert.deepEqual(getOrbit('near').position.toArray(),getOrbit('far').position.toArray());
 disposeAsset(model);
});


test('Trace and Sable have original visible two-sided inspection marks and matching cosmetic LOD poses',()=>{
 const cases=[
  {id:'trace-gloves',x:[-.36,.36],y:.51,front:'trace-front-leaf',rear:'trace-rear-leaf'},
  {id:'sable-kit',x:[0],y:.62,front:'sable-front-gem',rear:'sable-rear-glyph'}
 ];
 const ray=new Raycaster();
 for(const f of cases){
  const item=itemFor(f.id),model=createAssetModel(f.id);
  try{
   assert.equal(item.ready,f.id==='trace-gloves'?'utility':'concept');assert.equal(item.effect,f.id==='trace-gloves'?'module-check':undefined);assert.equal(item.charges,f.id==='trace-gloves'?2:undefined);
   const tiers=[model.userData.near,model.userData.far];
   for(const [i,level] of tiers.entries()){
    setAssetLOD(model,i===1);animateAsset(model,0);model.updateMatrixWorld(true);
    assert.equal(level.visible,true);assert.equal(tiers[1-i].visible,false);
    for(const x of f.x)for(const [side,name] of [[1,f.front],[-1,f.rear]]){
     ray.set(new Vector3(x,f.y,side*3),new Vector3(0,0,-side));
     const hit=ray.intersectObject(level,true)[0];
     assert.equal(hit?.object.name,name,`${f.id} tier ${i} side ${side} x ${x}`);
     assert.ok(hit.object.material.emissiveIntensity>0);
    }
    level.traverse(o=>{if(o.isMesh){assert.ok(o.material.isMeshStandardMaterial);assert.equal(o.material.map,null);assert.equal(o.material.normalMap,null)}});
   }
   const near=new Box3().setFromObject(tiers[0]).getSize(new Vector3());
   const far=new Box3().setFromObject(tiers[1]).getSize(new Vector3());
   for(const axis of ['x','y','z'])assert.ok(Math.abs(near[axis]-far[axis])/near[axis]<.10,`${f.id} ${axis}`);
   if(f.id==='trace-gloves'){
    for(const tier of tiers){
     const left=tier.getObjectByName('trace-left'),right=tier.getObjectByName('trace-right');
     assert.ok(left&&right);assert.equal(left.position.x,-right.position.x);assert.equal(left.scale.x,-right.scale.x);
    }
   }else for(const time of [0,.4,1.9,3.2]){
    animateAsset(model,time);
    const [a,b]=tiers.map(t=>t.userData.sableToken);
    assert.deepEqual(a.position.toArray(),b.position.toArray());
    assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
    assert.equal(a.rotation.z,time*.9);
   }
  }finally{disposeAsset(model)}
 }
});
