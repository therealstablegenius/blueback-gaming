// Run: UG_BASELINE_FILE=/path/to/parent/underground.js node --test docs/realism-evidence/2026-12-26-underground-stools/stools.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const THREE = await import(process.env.THREE_MODULE ? pathToFileURL(process.env.THREE_MODULE).href : 'three');
const current = readFileSync('axiom0-casino/floor/underground.js','utf8');
const original = process.env.UG_BASELINE_FILE && readFileSync(process.env.UG_BASELINE_FILE,'utf8');
const eps=1e-6, near=(x,y)=>assert.ok(Math.abs(x-y)<eps,`${x} != ${y}`);
function build(source,quality){
 const start=source.indexOf('scene.add(new THREE.HemisphereLight'), end=source.indexOf('flush();',start)+8;
 assert.ok(start>=0&&end>start);
 const scene=new THREE.Scene();
 const document={createElement:()=>({width:0,height:0,getContext:()=>({clearRect(){},fillText(){}})})};
 return new Function('THREE','scene','high','low','cityKey','document',source.slice(start,end)+'\nreturn {scene,fixtures,doorMeshes,boxGeo,cylGeo,brass,leather,black};')(THREE,scene,quality==='high',quality==='low','kc',document);
}
const pos = new THREE.Vector3(), m = new THREE.Matrix4(), sc = new THREE.Vector3(), q = new THREE.Quaternion();
function parts(s){
 const list=[];
 for(const o of s.scene.children.filter(x=>x.isInstancedMesh)){
  o.geometry.computeBoundingBox();
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);m.decompose(pos,q,sc);
   const bounds=o.geometry.boundingBox.clone().applyMatrix4(m);
   list.push({geometry:o.geometry,mat:o.material,pos:pos.clone(),scale:sc.clone(),bounds,matKey:o.material.color.getHex(),matrix:m.toArray(),triangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
  }
 }
 return list;
}
function stool(s,i){
 const x=-3.6+i*1.45,z=-3.55;
 const p=parts(s);
 const at=(p,y)=>Math.abs(p.pos.y-y)<eps&&Math.abs(p.pos.x-x)<eps&&Math.abs(p.pos.z-z)<eps;
 const base=p.find(a=>a.mat===s.black&&a.geometry===s.cylGeo&&Math.abs(a.scale.x-.24)<eps&&Math.abs(a.pos.x-x)<eps&&Math.abs(a.pos.z-z)<eps);
 const stem=p.find(a=>a.mat===s.black&&a.geometry===s.cylGeo&&at(a,.37));
 const collar=p.find(a=>a.mat===s.brass&&a.geometry===s.cylGeo&&Math.abs(a.scale.x-.23)<eps&&Math.abs(a.pos.x-x)<eps&&Math.abs(a.pos.z-z)<eps);
 const seat=p.find(a=>a.mat===s.leather&&a.geometry===s.cylGeo&&at(a,.79));
 const ring=p.find(a=>a.geometry.type==='TorusGeometry'&&a.mat===s.brass&&at(a,.29));
 const spokes=p.filter(a=>a.geometry===s.boxGeo&&a.mat===s.brass&&Math.abs(a.pos.y-.29)<eps&&Math.hypot(a.pos.x-x,a.pos.z-z)<.13);
 return {x,z,base,stem,collar,seat,ring,spokes};
}
function checkContacts(s) {
 for(let i=0;i<6;i++){
  const {x,z,base,stem,collar,seat,ring,spokes}=stool(s,i);
  assert.ok(base&&stem&&collar&&seat&&ring);
  near(base.bounds.min.y,0);near(seat.bounds.max.y,.84);
  assert.ok(stem.bounds.min.y<base.bounds.max.y && stem.bounds.max.y>collar.bounds.min.y);
  assert.ok(collar.bounds.max.y>seat.bounds.min.y);
  assert.equal(spokes.length,4);
  near(ring.bounds.max.y,.308);
  near(ring.bounds.min.y,.272);
  near(ring.bounds.max.x-x,.223);
  near(ring.bounds.max.z-z,.223);
  assert.ok(ring.bounds.min.x>=seat.bounds.min.x&&ring.bounds.max.x<=seat.bounds.max.x);
  for(const a of spokes){
   const radial=Math.abs(a.pos.x-x)>eps ? 'x':'z',c=radial==='x'?x:z;
   const r=[Math.abs(a.bounds.min[radial]-c),Math.abs(a.bounds.max[radial]-c)].sort((a,b)=>a-b);
   assert.ok(r[0]<.043 && r[1]>.205-.018 && r[1]<.223);
  }
 }
}
function tris(s){return parts(s).reduce((a,p)=>a+p.triangles,0);}
for(const quality of ['high','default','low']){
 test(quality+': six grounded seats, connected collars and footrest supports; unchanged envelope',()=>{
  const c=build(current,quality);checkContacts(c);
  if(original){
   const b=build(original,quality);
   for(let i=0;i<6;i++){const d=stool(b,i);near(d.base.bounds.min.y,.007);near(d.seat.bounds.min.y-d.collar.bounds.max.y,.01);assert.equal(d.ring,undefined);assert.equal(d.spokes.length,0);}
   const baseCount=parts(b).length, candCount=parts(c).length;
   assert.equal(candCount-baseCount,30);
   assert.equal(c.scene.children.length-b.scene.children.length,1);
   assert.equal(tris(c)-tris(b),6*(quality==='high'?8*24*2:8*16*2)+24*12);
   const state=s=>[s.fixtures,s.doorMeshes.map(d=>[d.position.toArray(),d.userData.door]),s.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.getHex(),o.intensity,o.distance])];
   assert.deepEqual(state(c),state(b));
   // Ignore only the six translated bases/collars and the thirty added support parts.
   const key=p=>JSON.stringify([p.matKey,p.geometry.type,p.matrix]);
   const rest=s=>{const excluded=new Set(Array.from({length:6},(_,i)=>stool(s,i)).flatMap(t=>[t.base,t.collar,t.ring,...t.spokes].filter(Boolean).map(key)));
    return parts(s).map(key).filter(k=>!excluded.has(k)).sort();};
   assert.deepEqual(rest(c),rest(b));
   console.log(JSON.stringify({quality,before:{instances:baseCount,triangles:tris(b)},after:{instances:candCount,triangles:tris(c)},stoolRingCount:6,sceneChildrenDelta:1}));
  }
 });
}
