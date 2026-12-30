import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const base=process.env.HOLLER_BASELINE;
assert.ok(base,'Set HOLLER_BASELINE to an exact baseline checkout');
const root=path.resolve(import.meta.dirname,'../..');
const beforeRoot=path.resolve(base);
const resource=(r,p)=>import(pathToFileURL(path.join(r,'public/the-holler',p)).href);
const [before,after,T0,T1,story0,story1]=await Promise.all([
 resource(beforeRoot,'art.js'),resource(root,'art.js'),resource(beforeRoot,'vendor/three.module.js'),resource(root,'vendor/three.module.js'),resource(beforeRoot,'story.js'),resource(root,'story.js')]);
const DOGS=story1.scenes.filter(s=>s.prop==='dog');
const EPS=1e-6;
const bounds=(T,o)=>new T.Box3().setFromObject(o,true);
const signature=o=>({name:o.name,position:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray(),geometry:o.geometry.type,params:o.geometry.parameters,material:o.material.color.getHex(),shadow:[o.castShadow,o.receiveShadow]});
const materials=T=>({ash:new T.MeshStandardMaterial({color:0x79766b,roughness:.8}),black:new T.MeshStandardMaterial({color:0x141616,roughness:.47,metalness:.12})});
function make(A,T,scene,yaw){
 const sceneRoot=new T.Group();
 const g=A.centerpiece(sceneRoot,materials(T),scene.prop,0,-17,A.rng(scene.seed),[]);
 g.rotation.y=yaw; sceneRoot.updateMatrixWorld(true);
 return g;
}
const oldMeshes=g=>g.children.filter(o=>o.isMesh&&!o.name.startsWith('stray paw'));
const triangles=g=>g.children.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);
const report={three:T1.REVISION,scenes:DOGS.map(({id,title,world})=>({id,title,world})),posePairs:0,before:{gaps:0,minGap:Infinity,maxGap:0},after:{gaps:0,minY:Infinity,maxY:-Infinity},meshCounts:[],triangles:[]};
test('54 scene records unchanged; only two existing narrative dog props use this constructor',()=>{
 assert.equal(story0.scenes.length,54);assert.deepEqual(story1.scenes,story0.scenes);assert.equal(DOGS.length,2);assert.ok(DOGS.every(s=>s.id!==1&&s.mode==='mercy'));
});
test('original anatomy, positions, rotation, materials and 10 meshes unchanged',()=>{
 for(const s of DOGS){
  const a=make(before,T0,s,0),b=make(after,T1,s,0);
  assert.deepEqual(oldMeshes(b).map(signature),a.children.map(signature));
  assert.equal(b.children.length,a.children.length+8);
  report.meshCounts=[a.children.length,b.children.length];report.triangles=[triangles(a),triangles(b)];
 }
});
test('four original shin gaps close with grounded pads, no penetration, real mesh overlap across yaw',()=>{
 for(const s of DOGS)for(let i=0;i<12;i++){
  const a=make(before,T0,s,i*Math.PI/6),b=make(after,T1,s,i*Math.PI/6);
  const oldFeet=a.children.filter(o=>Math.abs(o.position.y-.19)<EPS);
  const shins=b.children.filter(o=>Math.abs(o.position.y-.19)<EPS);
  const pads=b.children.filter(o=>o.name==='stray paw pad');
  const uppers=b.children.filter(o=>o.name==='stray paw upper');
  assert.equal(oldFeet.length,4);assert.equal(shins.length,4);assert.equal(pads.length,4);assert.equal(uppers.length,4);
  for(let j=0;j<4;j++){
   const oldBox=bounds(T0,oldFeet[j]),pad=bounds(T1,pads[j]),upper=bounds(T1,uppers[j]),shin=bounds(T1,shins[j]);
   assert.ok(oldBox.min.y>.029&&oldBox.min.y<.031);
   assert.ok(Math.abs(pad.min.y)<EPS);assert.ok(upper.min.y>=-EPS);
   // Bounds overlap on all axes; independent center-axis point lies inside
   // the actual pad, ellipsoid and shin at the respective shared joint levels.
   assert.ok(pad.intersectsBox(upper)&&upper.intersectsBox(shin));
   const u=uppers[j],p=pads[j],sh=shins[j];
   assert.ok(Math.abs(sh.position.x-u.position.x)<EPS);
   assert.ok(Math.abs(sh.position.z-u.position.z)<u.scale.z);
   const inside=(x,y,z)=>((x-u.position.x)/u.scale.x)**2+((y-u.position.y)/u.scale.y)**2+((z-u.position.z)/u.scale.z)**2<1;
   assert.ok(inside(sh.position.x,.05,sh.position.z)); // 20mm above original shin bottom
   assert.ok(inside(p.position.x,.020,p.position.z)); // within physical pad
   report.before.gaps++;report.before.minGap=Math.min(report.before.minGap,oldBox.min.y);report.before.maxGap=Math.max(report.before.maxGap,oldBox.min.y);
   report.after.gaps+=pad.min.y>EPS?1:0;report.after.minY=Math.min(report.after.minY,pad.min.y);report.after.maxY=Math.max(report.after.maxY,pad.min.y);
  }
  report.posePairs++;
  assert.ok(Math.abs(bounds(T1,b).min.y)<EPS);
 }
});
test('same existing material identities and shared geometry: no new textures or allocations per paw',()=>{
 const g=make(after,T1,DOGS[0],0),pads=g.children.filter(o=>o.name==='stray paw pad'),uppers=g.children.filter(o=>o.name==='stray paw upper');
 assert.ok(pads.every(o=>o.geometry===pads[0].geometry&&after.sharedGeometries.has(o.geometry)));
 assert.ok(uppers.every(o=>o.geometry===uppers[0].geometry&&after.sharedGeometries.has(o.geometry)));
 assert.ok(pads.every(o=>o.material===g.children[2].material));
 assert.ok(uppers.every(o=>o.material===g.children[0].material));
});
test.after(()=>{const out=process.env.HOLLER_REPORT||'artifacts/holler-stray/native.json';mkdirSync(path.dirname(out),{recursive:true});writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(report)});
