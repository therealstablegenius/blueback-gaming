// Original inspection models: CPU geometry and genuine Three disposal
// events, not a WebGL driver. A renderer must be discarded on a resource fault.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {ARSENAL} from '../public/the-don/arsenal.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

function resources(root){
 const geometry=new Set(),materials=new Set(Object.values(root.userData.materials??{})),instances=new Set();
 root.traverse(n=>{
  if(n.isInstancedMesh)instances.add(n);
  if(n.geometry)geometry.add(n.geometry);
  if(n.material)for(const m of [].concat(n.material))materials.add(m);
 });
 return {geometry:[...geometry],materials:[...materials],instances:[...instances]};
}
function watch(assets){
 const counts=new Map();
 for(const a of assets){
  counts.set(a,0);
  a.addEventListener('dispose',()=>counts.set(a,counts.get(a)+1));
 }
 return ()=>{for(const [a,count] of counts)assert.equal(count,1,'resource '+a.id+' attempted exactly once')};
}
for(const domain of ['vehicle','equipment']){
 const entries=ARSENAL.filter(item=>(item.ready==='vehicle'?'vehicle':'equipment')===domain);
 test(domain+': every original model attempts both LODs and all owned resources after geometry and material faults',()=>{
  assert.ok(entries.length>0);
  for(const item of entries){
   const model=createDisplayModel(item.id),root=model.root;
   const scene=new T.Group();scene.add(root);model.pose(Math.PI/4,true);
   const {geometry,materials,instances}=resources(root);
   assert.ok(geometry.length>1&&materials.length>1,item.id);
   const once=watch([...geometry,...materials,...instances]);
   const first=Error('injected geometry disposal for '+item.id);
   geometry[0].addEventListener('dispose',()=>{throw first});
   materials[0].addEventListener('dispose',()=>{throw Error('injected later material disposal')});
   assert.throws(()=>model.dispose(),e=>e===first);
   once();
   assert.equal(root.parent,null,item.id);
   assert.equal(root.children.length,0,item.id);
   model.dispose();once();
  }
 });
 test(domain+': material-only fault still releases later materials',()=>{
  const model=createDisplayModel(entries[0].id),root=model.root;
  const {geometry,materials,instances}=resources(root);
  const once=watch([...geometry,...materials,...instances]);
  const first=Error('injected material disposal');materials[0].addEventListener('dispose',()=>{throw first});
  assert.throws(()=>model.dispose(),e=>e===first);
  once();assert.equal(root.children.length,0);model.dispose();once();
 });
 test(domain+': faulty root and tier removal listeners do not prevent resource release',()=>{
  const model=createDisplayModel(entries[0].id),root=model.root;
  const scene=new T.Group();scene.add(root);
  const {geometry,materials,instances}=resources(root);
  const once=watch([...geometry,...materials,...instances]);
  const first=Error('injected root detach');
  root.addEventListener('removed',()=>{throw first});
  root.children[0].addEventListener('removed',()=>{throw Error('injected tier detach')});
  assert.throws(()=>model.dispose(),e=>e===first);
  once();assert.equal(root.parent,null);assert.equal(scene.children.length,0);assert.equal(root.children.length,0);
  model.dispose();once();
 });
}
