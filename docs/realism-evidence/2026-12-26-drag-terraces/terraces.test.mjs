// Exact source geometry paired audit. Run in repository or set BASE_DIR/CANDIDATE_DIR.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rel = 'axiom0-casino/floor/drag.js';
const baseSHA = 'a631fe00aec7257c12c782eb3bc6ab8b3492cc2e';
const base = process.env.BASE_DIR;
const candidate = process.env.CANDIDATE_DIR || root;
const source = dir => dir ? fs.readFileSync(path.join(dir, rel), 'utf8') : execFileSync('git', ['show',baseSHA+':'+rel],{cwd:root,encoding:'utf8'});
const [before, after] = [source(base),source(candidate)];
const threePath = process.env.THREE_MODULE || path.join(candidate,'dist-casino/casino-floor/three.module.js');
const THREE = await import(pathToFileURL(path.resolve(threePath)));
const walk = fs.readFileSync(path.join(candidate,'axiom0-casino/floor/walk-kit.js'),'utf8');
const D = await import(pathToFileURL(path.join(candidate,'src/drag-core.mjs')));
const begin = 'const std = (color, roughness = 0.9, more = {})';
const end = 'const town = boxes(';
const block = s => s.slice(s.indexOf(begin),s.indexOf(end));
const boxSrc = walk.slice(walk.indexOf('export function boxes('),walk.indexOf('export { THREE }')).replace('export function','function');
const mkBoxes = new Function('THREE', boxSrc+'\nreturn boxes;')(THREE);
const tol=2e-5, eq=(a,b)=>assert.ok(Math.abs(a-b)<tol, `${a} != ${b}`);
function geom(src) {
 const scene = new THREE.Scene();
 new Function('THREE','D','boxes','scene',block(src))(THREE,D,mkBoxes,scene);
 scene.updateMatrixWorld(true);
 const matrix = new THREE.Matrix4();
 const boxes = scene.children.filter(c=>c.isInstancedMesh).flatMap(m=>{
   m.geometry.computeBoundingBox();
   return Array.from({length:m.count},(_,i)=>{
     m.getMatrixAt(i,matrix);
     const a=m.geometry.boundingBox.clone().applyMatrix4(matrix);
     return {m,i,a, min:a.min.toArray(),max:a.max.toArray(),center:a.getCenter(new THREE.Vector3()).toArray(),size:a.getSize(new THREE.Vector3()).toArray()};
   });
 });
 const isTerrace=b=>Math.abs(b.size[2]-150)<tol&&Math.abs(b.size[0]-1.1)<tol&&Math.abs(b.center[0])>=11;
 const terraces=boxes.filter(isTerrace).sort((a,b)=>a.center[0]-b.center[0]);
 const other=boxes.filter(b=>!isTerrace(b)).map(b=>[b.min,b.max]);
 const ground=scene.children[0];
 return {scene,terraces,other,ground,grade:ground.position.y,batches:scene.children.filter(m=>m.isInstancedMesh).length};
}
const b=geom(before),a=geom(after);
const summarize=g=>{
 const rows=g.terraces.map(t=>({min:t.min,max:t.max,groundGap:t.min[1]-g.grade}));
 return {rows,unsupported:rows.filter(r=>r.groundGap>tol).length,maxHover:Math.max(0,...rows.map(r=>r.groundGap)),minEmbed:Math.min(...rows.map(r=>g.grade-r.min[1])),triangles:g.terraces.reduce((n,t)=>n+t.m.geometry.index.count/3,0),batches:g.batches,profileTriangles:g.scene.children.reduce((n,m)=>n+(m.geometry?.index?.count||0)/3*(m.isInstancedMesh?m.count:1),0),profileMeshes:g.scene.children.length};
};
test('unchanged game source outside the strip block and unchanged non-terrace geometry',()=>{
 assert.equal(before.slice(0,before.indexOf(begin)),after.slice(0,after.indexOf(begin)));
 assert.equal(before.slice(before.indexOf(end)),after.slice(after.indexOf(end)));
 assert.deepEqual(a.other,b.other);
 for(let i=0;i<2;i++){
   assert.deepEqual(a.scene.children[i].position,b.scene.children[i].position);
   assert.deepEqual(a.scene.children[i].geometry.parameters,b.scene.children[i].geometry.parameters);
 }
});
test('all eight closed terrace boxes reach grade, same tread extents and 20 mm embed',()=>{
 assert.equal(b.terraces.length,8); assert.equal(a.terraces.length,8);
 assert.equal(summarize(b).unsupported,8); assert.equal(summarize(a).unsupported,0);
 for(let i=0;i<8;i++){
  const x=b.terraces[i], y=a.terraces[i];
  for(const j of [0,2]){eq(x.min[j],y.min[j]);eq(x.max[j],y.max[j]);}
  eq(x.max[1],y.max[1]);eq(a.grade-y.min[1],0.02);
  assert.equal(y.m.geometry.index.count/3,12);
 }
 for(let i of [1,2,3,5,6,7]) {eq(a.terraces[i-1].max[0],a.terraces[i].min[0]);}
});
function crowdAnchors(g, n){
 // Evaluate the exact authored crowd distribution/placement lines, without a renderer or character mesh.
 const src= (g===b?before:after).split('\n').find(line=>line.startsWith('const N = LOW ? 40 : 150, crowd'));
 const anchors=[];
 class Crowd { dress(){} dressed(){} place(i,f,x,y,z){anchors.push({x,y,z});} placed(){} }
 new Function('LOW','Crowd','scene',src)(n===40,Crowd,g.scene);
 assert.equal(anchors.length,n);
 for(const v of anchors){
  const hit = g.terraces.find(t=>v.x>=t.min[0]&&v.x<=t.max[0]&&v.z>=t.min[2]&&v.z<=t.max[2]);
  assert.ok(hit);eq(hit.max[1],v.y);
 }
 return anchors;
}
test('150 desktop and 40 compact crowd placement anchors remain exactly on their tread',()=>{
 for(const n of [150,40])assert.deepEqual(crowdAnchors(a,n),crowdAnchors(b,n));
});
test('same terrace triangle count; one static PBR instance batch, no maps/lights/dependencies',()=>{
 const m=a.terraces[0].m;
 assert.ok(a.terraces.every(t=>t.m===m));
 assert.equal(m.count,8); assert.equal(m.material.type,'MeshStandardMaterial');
 assert.equal(m.material.roughness,.92); assert.equal(m.material.metalness,0);
 assert.equal(m.material.map,null);assert.equal(m.material.normalMap,null);
 assert.ok(m.receiveShadow);assert.equal(m.castShadow,false);
 const x=summarize(b),y=summarize(a);
 assert.equal(x.triangles,y.triangles);
 assert.equal(y.profileTriangles,x.profileTriangles);
 assert.equal(y.batches,x.batches+1);
 assert.equal(y.profileMeshes,x.profileMeshes+1);
 const data={baseSHA,three:THREE.REVISION,before:x,after:y,anchors:{desktop:150,compact:40},scope:'actual Three instanced box transforms; source-block CPU only; no WebGL'};
 const out=process.env.EVIDENCE_DIR||'.';fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(data,null,2)+'\n');
 console.log(JSON.stringify({baseline:x.unsupported,candidate:y.unsupported,triangles:[x.profileTriangles,y.profileTriangles],batches:[x.batches,y.batches],worstGap:x.maxHover}));
});
