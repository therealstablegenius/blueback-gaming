import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {createRun,completeGoal} from '../axiom0-casino/floor/practice3d-core.js';
// Same model source and Three version as the browser. Unused vehicle imports
// throw, so this geometry suite does not need a generated browser Three file.
const source=readFileSync(new URL('../axiom0-casino/floor/practice3d-models.js',import.meta.url),'utf8')
 .replace("import * as THREE from './three.module.js';","import * as THREE from "+JSON.stringify(import.meta.resolve('three'))+";")
 .replace("import {solo} from './motor-pool.js';","const solo=()=>{throw Error('Unexpected vehicle geometry');};")
 .replace("import {buildInspectionRig,buildDumpRig} from './cdl-rig-view.js';","const buildInspectionRig=()=>{throw Error('Unexpected truck geometry');},buildDumpRig=buildInspectionRig;");
const {model}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const spec=LABS.cdl, specimen=id=>spec.objects.find(o=>o.id===id);
const hit=(model,origin,direction)=>{
 model.updateMatrixWorld(true);
 return new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction)).intersectObject(model,true);
};
const color=h=>h?.object.material.color.getHexString();
test('CDL tire discrepancy is visibly on the sidewall on either side, not the floor',()=>{
 const o=specimen('tire');
 assert.equal(o.fault,true);
 const g=model(o);
 for(const side of [-1,1]){
  const hits=hit(g,[.64,.85,side*3],[0,0,-side]);
  assert.equal(color(hits[0]),'c14f4b');
  assert(hits[0].point.z*side>.16);
  assert(hits.some(h=>Math.abs(h.point.z*side-.16)<1e-6));
  assert.notEqual(color(hit(model({...o,fault:false}),[.64,.85,side*3],[0,0,-side])[0]),'c14f4b');
 }
});
test('CDL hose discrepancy is visibly on the top of the curved hose surface, not a disconnected floor mark',()=>{
 const o=specimen('hose');
 assert.equal(o.fault,true);
 const g=model(o);
 const hits=hit(g,[0,3,.75],[0,-1,0]);
 assert.equal(color(hits[0]),'c14f4b');
 assert(hits[0].point.y>.405&&hits[0].point.y<.5);
 assert(hits.some(h=>h.point.y>.35&&h.point.y<.43&&color(h)!=='c14f4b'));
 assert.notEqual(color(hit(model({...o,fault:false}),[0,3,.75],[0,-1,0])[0]),'c14f4b');
});
test('healthy lamp and coupling have no red fault geometry',()=>{
 for(const id of ['lamp','coupling']){
  const o=specimen(id),g=model(o);
  assert.equal(o.fault,false);
  let red=0;g.traverse(n=>{if(n.isMesh&&n.material.color.getHexString()==='c14f4b')red++});
  assert.equal(red,0);
 }
});
test('all six inspection and report actions require the selected correct object in order, with both healthy items unreported',()=>{
 const r=createRun(spec);
 r.selected='rig';assert(!completeGoal(r,spec).ok);assert.equal(r.step,0);
 for(const goal of spec.goals){
  r.selected='rig';assert(!completeGoal(r,spec).ok);
  r.selected=goal.object;assert(completeGoal(r,spec).ok);
 }
 assert.equal(r.step,6);assert(r.completed);
 assert.deepEqual(r.actions.map(a=>[a.type,a.id]),[['inspect','tire'],['report','tire'],['inspect','lamp'],['inspect','hose'],['report','hose'],['inspect','coupling']]);
 assert(r.objects.tire.reported&&r.objects.hose.reported&&!r.objects.lamp.reported&&!r.objects.coupling.reported);
 assert(!completeGoal(r,spec).ok);
});
