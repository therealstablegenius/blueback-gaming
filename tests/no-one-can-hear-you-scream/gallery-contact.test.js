import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {makeWorld,disposeWorld} from '../src/world.js';
import {LEVELS} from '../src/levels.js';
import {objectivePositions} from '../src/systems/Adventure.js';
// No raster output in these native geometry checks; actual canvas/WebGL is tested separately.
globalThis.document={createElement:()=>({getContext:()=>({
 fillRect(){},strokeRect(){},fillText(){},set fillStyle(v){},set strokeStyle(v){},
 set lineWidth(v){},set font(v){},set textAlign(v){},set textBaseline(v){}
})})};
const epsilon=0.000002;
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<epsilon,`${actual} != ${expected}`);
const meshBounds=(m)=>new THREE.Box3().setFromObject(m);
const instBounds=(m,i)=>{
 const mat=new THREE.Matrix4();m.getMatrixAt(i,mat);m.geometry.computeBoundingBox();
 return m.geometry.boundingBox.clone().applyMatrix4(mat);
};
const gallery=()=>makeWorld(LEVELS[4],objectivePositions(4));
const name=(w,n)=>w.group.getObjectByName(n);
const named=(w,n)=>w.group.children.filter(o=>o.name===n);
const containsXZ=(a,b)=>b.min.x>=a.min.x-epsilon&&b.max.x<=a.max.x+epsilon&&b.min.z>=a.min.z-epsilon&&b.max.z<=a.max.z+epsilon;
const triangles=(m)=>m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3;
test('all nine original obstacle and marker layouts are retained; gallery has six exact solid envelopes',()=>{
 const w=gallery();
 const expected=[-8.5,8.5].flatMap(x=>[-12,-3,8].map(z=>({x,z,w:2.8,d:.7,h:2.6})));
 assert.deepEqual(w.obstacles.filter(o=>o.w===2.8&&o.d===.7),expected);
 assert.deepEqual(w.markers.map(m=>({x:m.position.x,z:m.position.z})),objectivePositions(4));
 disposeWorld(w);
});
test('96 body and lid instances rest on the actual 24 open shelf surfaces, with no overhang',()=>{
 const w=gallery(),b=name(w,'gallery-jar-bodies'),l=name(w,'gallery-jar-lids');
 assert.ok(b?.isInstancedMesh&&l?.isInstancedMesh,'gallery must use the original two shared batches');
 assert.equal(b.count,96);assert.equal(l.count,96);
 const shelves=named(w,'gallery-shelf').map(meshBounds);assert.equal(shelves.length,24);
 for(let i=0;i<96;i++){
  const body=instBounds(b,i),lid=instBounds(l,i),full=body.clone().union(lid);
  const support=shelves.filter(s=>containsXZ(s,full)&&Math.abs(s.max.y-body.min.y)<epsilon);
  assert.equal(support.length,1,`jar ${i} actual support`);
  close(body.max.y,lid.min.y);close(full.max.y-full.min.y,.232);
  close(body.max.x-body.min.x,.114);close(body.max.z-body.min.z,.114);
  assert.ok(full.max.y<2.5);
 }
 for(const s of shelves)assert.equal(Array.from({length:96},(_,i)=>instBounds(b,i)).filter(j=>containsXZ(s,j)&&Math.abs(s.max.y-j.min.y)<epsilon).length,4);
 disposeWorld(w);
});
test('open fronts/backs and side joints fit inside original footprint and batch resources are released',()=>{
 const w=gallery(),b=name(w,'gallery-jar-bodies'),l=name(w,'gallery-jar-lids');
 const backs=named(w,'gallery-back'),sides=named(w,'gallery-side'),tops=named(w,'gallery-top'),bases=named(w,'gallery-base');
 assert.equal(backs.length,6);assert.equal(sides.length,12);assert.equal(tops.length,6);assert.equal(bases.length,6);
 for(const o of w.obstacles.filter(o=>o.w===2.8&&o.d===.7)){
  const all=[...backs,...sides,...tops,...bases,...named(w,'gallery-shelf')].filter(m=>Math.abs(m.position.x-o.x)<1.41&&Math.abs(m.position.z-o.z)<.36);
  assert.equal(all.length,9);const bounds=new THREE.Box3();all.forEach(m=>bounds.union(meshBounds(m)));
  close(bounds.min.x,o.x-1.4);close(bounds.max.x,o.x+1.4);close(bounds.min.z,o.z-.35);close(bounds.max.z,o.z+.35);close(bounds.min.y,0);close(bounds.max.y,2.6);
  const back=all.find(m=>m.name==='gallery-back');const backbox=meshBounds(back);
  for(const side of all.filter(m=>m.name==='gallery-side'))close(meshBounds(side).min.z,backbox.max.z);
  for(const shelf of all.filter(m=>m.name==='gallery-shelf')){
   const box=meshBounds(shelf);close(box.min.z,backbox.max.z);close(box.min.x,o.x-1.3);close(box.max.x,o.x+1.3);
  }
 }
 const disposed=new Set();
 for(const [key,resource] of [['body-instance',b],['lid-instance',l],['body-geometry',b.geometry],['lid-geometry',l.geometry]])resource.addEventListener('dispose',()=>disposed.add(key));
 disposeWorld(w);assert.equal(disposed.size,4);
});
test('other eight existing worlds have no gallery assets; original render geometry budgets recorded',()=>{
 for(let idx=0;idx<9;idx++){
  const w=makeWorld(LEVELS[idx],objectivePositions(idx));let calls=0,tris=0;
  w.group.traverse(o=>{if(o.isMesh){calls++;tris+=triangles(o)*(o.isInstancedMesh?o.count:1);}});
  const isGallery=idx===4;
  if(!isGallery)assert.ok(!w.group.children.some(o=>o.name.startsWith('gallery-')));
  console.log('WORLD_METRICS '+JSON.stringify({chapter:idx+1,obstacles:w.obstacles,markers:w.markers.map(m=>m.position.toArray()),meshObjects:calls,triangles:tris}));
  if(isGallery){
   const b=name(w,'gallery-jar-bodies'),l=name(w,'gallery-jar-lids');
   if(b&&l)console.log('GALLERY_METRICS '+JSON.stringify({jars:b.count,supports:named(w,'gallery-shelf').length,bodyTriangles:triangles(b),lidTriangles:triangles(l),batches:2}));
   else{
    const jars=w.group.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===.16);
    const shelves=w.group.children.filter(o=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width===2.6&&o.geometry.parameters.height===.08);
    let unsupported=0,maxGap=0,maxOverhang=0,maxHeight=0;
    for(const j of jars){const box=meshBounds(j);const s=shelves.map(meshBounds).find(s=>box.min.x>s.min.x&&box.max.x<s.max.x&&Math.abs(box.min.y-s.max.y-.03)<epsilon&&box.min.z<s.max.z+.1&&box.max.z>s.min.z);
     assert.ok(s);if(!containsXZ(s,box)||Math.abs(box.min.y-s.max.y)>epsilon)unsupported++;
     maxGap=Math.max(maxGap,box.min.y-s.max.y);maxOverhang=Math.max(maxOverhang,box.max.z-s.max.z);maxHeight=Math.max(maxHeight,box.max.y);
    }
    console.log('GALLERY_METRICS '+JSON.stringify({jars:jars.length,supports:shelves.length,unsupported,maxGap,maxOverhang,maxHeight,diameter:.32,height:.36,bodyTriangles:triangles(jars[0]),batches:jars.length}));
   }
  }
  disposeWorld(w);
 }
});
