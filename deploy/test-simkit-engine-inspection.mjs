import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {engineInspectionView,ZONES} from '../axiom0-casino/floor/kc3d/simkit-engine-inspection-view.js';
const THREE=process.env.SIMKIT_THREE?await import(pathToFileURL(resolve(process.env.SIMKIT_THREE)).href):await import('three');
const triangles=o=>((o.geometry.index?.count??o.geometry.attributes.position.count)/3)*(o.isInstancedMesh?o.count:1);
test('original 3D model: finite attributes, four selectable regions, bounded high/low complexity',()=>{
 const counts=[];
 for(const low of [true,false]){
  const model=engineInspectionView(THREE,{low});const objects=model.root.children;
  assert.ok(objects.length<55);for(const o of objects){assert.ok(o.isMesh);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.material.isMeshStandardMaterial);if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));}
  assert.equal(new Set(objects.map(o=>o.userData.zone).filter(Boolean)).size,ZONES.length);
  counts.push(objects.reduce((n,o)=>n+triangles(o),0));model.dispose();
 }assert.ok(counts[0]<counts[1]&&counts[1]<40000);console.log('mesh triangle counts low/high',counts);
});
test('selection changes only materials of the requested region; repeat/reset never transforms model',()=>{
 const m=engineInspectionView(THREE),items=m.root.children,initial=items.map(o=>[o.material,o.position.toArray(),o.rotation.toArray()]);
 for(const {id} of ZONES){assert.equal(m.select(id),true);assert.equal(m.active,id);items.forEach((o,i)=>{assert.equal(o.material===initial[i][0],o.userData.zone!==id);assert.deepEqual(o.position.toArray(),initial[i][1]);assert.deepEqual(o.rotation.toArray(),initial[i][2]);});}
 assert.equal(m.select('unknown'),false);assert.equal(m.active,'record');m.select(null);assert.ok(items.every((o,i)=>o.material===initial[i][0]));m.dispose();
});
test('lifecycle removes model and disposes all owned resources once, idempotently',()=>{
 const scene=new THREE.Scene(),m=engineInspectionView(THREE);scene.add(m.root);const gs=new Set(),ms=new Set();
 for(const o of m.root.children){gs.add(o.geometry);ms.add(o.material);}m.select('core');for(const o of m.root.children)ms.add(o.material);
 const seen=new Map();for(const r of [...gs,...ms])r.addEventListener('dispose',()=>seen.set(r,(seen.get(r)??0)+1));
 m.dispose();m.dispose();assert.equal(seen.size,gs.size+ms.size);assert.ok([...seen.values()].every(n=>n===1));assert.equal(scene.children.length,0);assert.equal(m.select('shell'),false);
});
