import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../../../heist-after/three.module.js';
import { bindDisplayBook } from '../../../heist-after/heist-surfaces.js';
import * as base from '../../../heist-before/heist-core.js';
import * as candidate from '../../../heist-after/heist-core.js';
const source = (v)=>fs.readFileSync(`heist-${v}/heist.js`,'utf8');
const scope = s=>s.split('\n').find(line=>line.includes('const book ='));
const EPS=1e-6, close=(a,b)=>assert.ok(Math.abs(a-b)<EPS,`${a} vs ${b}`);
function build(v){
  const orig=Math.random;let calls=0,s=0xabcdef;
  Math.random=()=>{calls++;s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
  try {
    const created=[], brass = new THREE.MeshStandardMaterial({color:0xd4a54a,roughness:.35,metalness:.45});
    const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...o});
    const box=(w,h,d,m,x,y,z)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;created.push(mesh);return mesh;};
    const book=new Function('box','M','brass','bindDisplayBook',scope(source(v))+'return book;')(box,M,brass,bindDisplayBook);
    return {book,pedestal:created[0],created,calls};
  } finally {Math.random=orig;}
}
function localBounds(g,start=0,count=g.attributes.position.count) {
  const b=new THREE.Box3(), v=new THREE.Vector3();
  for(let i=start;i<start+count;i++) b.expandByPoint(v.fromBufferAttribute(g.attributes.position,i));
  return b;
}
const a=build('before'),b=build('after');
const bounds=o=>new THREE.Box3().setFromObject(o);
const oldGap=bounds(a.book).min.y-bounds(a.pedestal).max.y;
const newGap=bounds(b.book).min.y-bounds(b.pedestal).max.y;
test('actual original prop seats with unchanged envelope and shadow flags',()=>{
  close(oldGap,.01); close(newGap,0);
  const x=bounds(a.book),y=bounds(b.book),p=bounds(b.pedestal);
  const xs=x.getSize(new THREE.Vector3()),ys=y.getSize(new THREE.Vector3());assert.ok(xs.distanceTo(ys)<EPS);
  for (const k of ['x','z']) {close(x.min[k],y.min[k]); close(x.max[k],y.max[k]); assert.ok(y.min[k]>p.min[k]&&y.max[k]<p.max[k]);}
  assert.equal(a.book.rotation.y,b.book.rotation.y);
  assert.equal(a.book.castShadow,b.book.castShadow);assert.equal(a.book.receiveShadow,b.book.receiveShadow);
});
test('4 actual authored solids meet cover, spine and text-block contacts without positive gaps',()=>{
  const g=b.book.geometry, n=a.book.geometry.attributes.position.count;
  const [bottom,pages,spine,top]=[0,1,2,3].map(i=>localBounds(g,i*n,n));
  for(const middle of [pages,spine]) {close(bottom.max.y,middle.min.y);close(middle.max.y,top.min.y);}
  close(spine.max.x,pages.min.x);
  const overall=localBounds(g),orig=localBounds(a.book.geometry);
  assert.ok(overall.min.distanceTo(orig.min)<EPS&&overall.max.distanceTo(orig.max)<EPS);
  close(overall.max.x-pages.max.x,.019);
  close(overall.max.z-pages.max.z,.022);
  for(const k of [bottom,pages,spine,top])assert.ok(k.getSize(new THREE.Vector3()).toArray().every(v=>v>0));
  assert.equal(g.index.count/3,48);
});
test('one original mesh, geometry and material; exactly same random calls and no texture additions',()=>{
  assert.equal(a.calls,b.calls);
  assert.equal(a.created.length,b.created.length);
  assert.equal(b.book.geometry.type,'BoxGeometry');
  assert.equal(b.book.material.type,'MeshStandardMaterial');
  assert.equal(b.book.material.vertexColors,true);
  assert.equal(b.book.material.map,null);
  assert.equal(a.book.geometry.index.count/3,12);
  for(const attr of Object.values(b.book.geometry.attributes))assert.ok([...attr.array].every(Number.isFinite));
  const color=b.book.geometry.attributes.color;
  const cols=new Set(Array.from({length:color.count},(_,i)=>[color.getX(i),color.getY(i),color.getZ(i)].join(',')));
  assert.equal(cols.size,3);
  assert.equal(b.book.material.roughness,.78); assert.equal(b.book.material.metalness,0);
});
test('complete game source differs only in exact authored asset import and allocation',()=>{
  const before=source('before'), after=source('after');
  assert.equal(after.replace("import { bindDisplayBook } from './heist-surfaces.js';\n",'').replace(scope(after),scope(before)),before);
  const sb=fs.readFileSync('heist-before/heist-surfaces.js','utf8'),sa=fs.readFileSync('heist-after/heist-surfaces.js','utf8');
  assert.equal(sa.replace(/\/\*\* Original fictional display-book presentation[\s\S]*?(?=\/\*\* Lathed chamfered face)/,''),sb);
  for(const p of ['heist-core.js','heist.html','heist.css','heist-hook.js','run-record.js']){
    assert.deepEqual(fs.readFileSync('heist-before/'+p),fs.readFileSync('heist-after/'+p));
  }
});
test('unchanged local practice rules/saves and navigation behavior on paired inputs',()=>{
  assert.equal(base.SAVE_KEY,candidate.SAVE_KEY);
  for(let mask=0;mask<32;mask++) {
    const ids=base.JOBS.filter((_,i)=>mask&(1<<i)).map(j=>j.id);
    const saves=[base,candidate].map(m=>{const save={heist:m.newHeist('fixture',1)}; for(const id of ids)m.markJob(save,id,2);return save;});
    assert.deepEqual(saves[0],saves[1]);
    assert.deepEqual(base.readiness(saves[0].heist),candidate.readiness(saves[1].heist));
    for(let size=1;size<=5;size++){assert.deepEqual(base.finaleSetup(ids,size),candidate.finaleSetup(ids,size));assert.equal(base.share(450,size,1),candidate.share(450,size,1));}
  }
  for(let x=-16;x<=16;x+=1)for(let z=-4;z<=85;z+=1)for(const door of [false,true])assert.equal(base.walkable(x,z,door),candidate.walkable(x,z,door));
});
console.log(JSON.stringify({originalGapMM:oldGap*1000,candidateGapMM:newGap*1000,randomCalls:[a.calls,b.calls],
oldTriangles:a.book.geometry.index.count/3,newTriangles:b.book.geometry.index.count/3,
oldAttributeBytes:Object.values(a.book.geometry.attributes).reduce((s,v)=>s+v.array.byteLength,a.book.geometry.index.array.byteLength),
candidateAttributeBytes:Object.values(b.book.geometry.attributes).reduce((s,v)=>s+v.array.byteLength,b.book.geometry.index.array.byteLength)},null,2));
