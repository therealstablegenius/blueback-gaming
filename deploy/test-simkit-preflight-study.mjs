import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const floor=resolve(process.env.SIMKIT_FIXTURE||'dist-casino/casino-floor');
const load=path=>import(pathToFileURL(resolve(floor,path)).href);
const THREE=await load('three.module.js');
const {solo}=await load('motor-pool.js');
const {REGIONS,observation,cameraPose,smoothStep,createPreflightView}=await load('kc3d/simkit-preflight-study-view.js');
test('existing Blueback original plane: finite geometry, wheels at ground and static transforms',()=>{
 for(const low of [false,true]){
  const m=createPreflightView(THREE,solo,{low}),box=new THREE.Box3().setFromObject(m.plane);
  assert.ok(box.min.y>=-.015&&box.min.y<.025,JSON.stringify(box.min));assert.ok(box.max.x-box.min.x>10);
  assert.ok(m.plane.userData.prop);let triangles=0;
  m.plane.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  const poses=m.plane.children.map(o=>[o.position.toArray(),o.rotation.toArray()]);
  for(const r of REGIONS){m.set(r.id,'reference');m.set(r.id,'sample');}
  assert.deepEqual(m.plane.children.map(o=>[o.position.toArray(),o.rotation.toArray()]),poses);
  assert.ok(triangles>100&&triangles<20000);console.log('motor-pool triangles',low?'low':'standard',triangles,'ground minimum',box.min.y);
  m.dispose();
 }
});
test('four teaching regions compare reference and sample without changing aircraft; missing sample clearly distinct',()=>{
 const m=createPreflightView(THREE,solo);
 assert.equal(m.tag.visible,false);
 for(const r of REGIONS.slice(1)){
  assert.equal(m.set(r.id,'reference'),true);assert.equal(m.tag.visible,true);assert.equal(m.dots.filter(d=>d.visible).length,2);
  assert.equal(m.set(r.id,'sample'),true);const v=observation(r.id,'sample');
  assert.equal(m.tag.visible,v.dots!==null);assert.equal(m.dots.filter(d=>d.visible).length,v.dots??0);
 }
 assert.equal(m.set('bad','sample'),false);
 assert.equal(m.set('wing','bad'),false);
 assert.equal(observation('nose','sample').description,'Sample tag unavailable.');
 m.dispose();assert.equal(m.set('wing','reference'),false);
});
test('camera presets finite, narrow aspect backs away, monotonic bounded easing',()=>{
 for(const r of REGIONS){
  const a=cameraPose(THREE,r.id,1.65),b=cameraPose(THREE,r.id,.8);
  assert.ok(a.position.toArray().every(Number.isFinite));assert.ok(a.target.equals(b.target));assert.ok(b.position.distanceTo(b.target)>a.position.distanceTo(a.target));
 }
 assert.equal(smoothStep(-1),0);assert.equal(smoothStep(2),1);assert.equal(smoothStep(.5),.5);
 let last=0;for(let i=0;i<=50;i++){let q=smoothStep(i/50);assert.ok(q>=last&&q<=1);last=q;}
 assert.throws(()=>cameraPose(THREE,'bad',1));assert.throws(()=>cameraPose(THREE,'wing',0));
});
test('owned geometry and materials released once; shared vehicle material preserved',()=>{
 const m=createPreflightView(THREE,solo),scene=new THREE.Scene();scene.add(m.root);
 const resources=new Set(),shared=new Set();
 m.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material]){if(mat.userData.keep)shared.add(mat);else resources.add(mat);}}});
 const counts=new Map();for(const r of [...resources,...shared])r.addEventListener('dispose',()=>counts.set(r,(counts.get(r)||0)+1));
 m.dispose();m.dispose();assert.equal(scene.children.length,0);
 assert.ok([...resources].every(r=>counts.get(r)===1));assert.ok([...shared].every(r=>!counts.has(r)));
});
