import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {createRun,completeGoal} from '../axiom0-casino/floor/practice3d-core.js';

// The isolated browser build provides three.module.js. Geometry tests load the
// identical Three dependency directly. Unused vehicle-model functions throw
// rather than invoking separate renderer/vehicle dependencies.
const modelSource=readFileSync(new URL('../axiom0-casino/floor/practice3d-models.js',import.meta.url),'utf8')
 .replace("import * as THREE from './three.module.js';","import * as THREE from "+JSON.stringify(import.meta.resolve('three'))+";")
 .replace("import {solo} from './motor-pool.js';","const solo=()=>{throw Error('Unexpected vehicle geometry');};")
 .replace("import {buildInspectionRig,buildDumpRig} from './cdl-rig-view.js';","const buildInspectionRig=()=>{throw Error('Unexpected truck geometry');},buildDumpRig=buildInspectionRig;");
const {model}=await import('data:text/javascript;base64,'+Buffer.from(modelSource).toString('base64'));
const spec=LABS['wind-turbine'];
const object=id=>spec.objects.find(o=>o.id===id);
const cast=(g,o,d)=>{g.updateMatrixWorld(true);return new THREE.Raycaster(new THREE.Vector3(...o),new THREE.Vector3(...d)).intersectObject(g,true);};
const color=h=>h?.object.material.color.getHexString();

test('wind blade red discrepancy is visible above its sample surface',()=>{
 assert.equal(object('blade').fault,true);
 const g=model(object('blade'));
 const hits=cast(g,[0,3,.35],[0,-1,0]);
 assert.equal(color(hits[0]),'c14f4b');
 assert(hits[0].point.y>.305);
 assert(hits.some(h=>color(h)==='d5dce1'&&Math.abs(h.point.y-.305)<1e-6));
});
test('wind status HOLD is actual geometry visible from both sides',()=>{
 const g=model(object('panel'));
 const glyphs=[['1001','1001','1111','1001','1001'],['0110','1001','1001','1001','0110'],['1000','1000','1000','1000','1111'],['1110','1001','1001','1001','1110']];
 for(const side of [-1,1])for(let i=0;i<4;i++)for(let row=0;row<5;row++)for(let col=0;col<4;col++){
  const x=side*(-.57+i*.3+(col+.5)*.06),y=1.75+(2-row)*.062;
  const hits=cast(g,[x,y,side*3],[0,0,-side]);
  assert.equal(color(hits[0]),glyphs[i][row][col]==='1'?'d5dce1':'c14f4b','status raster '+[side,i,row,col]);
 }
 // Other generic panels and healthy blade samples keep their existing look.
 assert.equal(color(cast(model({model:'panel',fault:true}),[0,1.75,3],[0,0,-1])[0]),'273846');
 assert.equal(color(cast(model({model:'blade',fault:false}),[0,3,-.45],[0,-1,0])[0]),'d5dce1');
});
test('wind inspection/report order must match selected modeled observations',()=>{
 const r=createRun(spec);
 r.selected='panel';assert(!completeGoal(r,spec).ok);assert.equal(r.step,0);
 r.selected='hub';assert(completeGoal(r,spec).ok);assert(r.objects.hub.inspected);assert(!r.objects.hub.reported);
 assert(!completeGoal(r,spec).ok);assert.equal(r.step,1);
 r.selected='panel';assert(completeGoal(r,spec).ok);assert(r.objects.panel.inspected);
 r.selected='hub';assert(!completeGoal(r,spec).ok);assert.equal(r.step,2);
 r.selected='panel';assert(completeGoal(r,spec).ok);assert(r.objects.panel.reported);
 r.selected='blade';assert(completeGoal(r,spec).ok);assert(completeGoal(r,spec).ok);
 assert(r.completed);assert.equal(r.actions.length,5);assert(r.objects.blade.reported);
 assert(!completeGoal(r,spec).ok);
});
