import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';

// Source tree does not contain generated floor/three.module.js. Use the exact
// locked dependency for Node, leaving the browser's original import unchanged.
const dir=mkdtempSync(join(tmpdir(),'truth-family-'));
const src=readFileSync(new URL('./axiom0-casino/floor/city-life.js',import.meta.url),'utf8');
writeFileSync(join(dir,'core.mjs'),readFileSync(new URL('./axiom0-casino/floor/city-life-core.js',import.meta.url),'utf8'));
writeFileSync(join(dir,'city.mjs'),src.replace('./three.module.js',import.meta.resolve('three')).replace('./city-life-core.js','./core.mjs'));
const {CityLife}=await import(pathToFileURL(join(dir,'city.mjs')));
rmSync(dir,{recursive:true,force:true});

function setup(people, pets=[], road={x1:-200,z1:0,x2:200,z2:0,width:8}) {
  const scene=new THREE.Scene(), life=new CityLife(scene,{roadSegments:[road]},{apartments:2});
  const group={family:'Fixture',household:'H1',people,pets};
  const w=life._spawn(group,0,0); assert.ok(w);
  Object.assign(w.userData,{t:.4,dir:1,speed:1.4,phase:0});
  life.walkers=[w]; life.hour=18; life.target=1; life.snap={lit:1,households:2,home:3,asleep:0,work:0,school:0}; life._place(w);
  return {scene,life,w,road};
}
const adult={name:'Adult',role:'adult',age:35}, elder={name:'Grandparent',role:'grandparent',age:75}, child={name:'Child',role:'child',age:8};
// Actual deformed shoe vertices, not just the IK target. Bone 3/6 = each ankle.
function sole(g, joint) {
  const m=g.userData.walkRig.mesh, P=m.geometry.attributes.position, J=m.geometry.attributes.skinIndex;
  const v=new THREE.Vector3(), points=[];
  let lowest=Infinity;
  for(let i=0;i<P.count;i++) if(J.getX(i)===joint) lowest=Math.min(lowest,P.getY(i));
  for(let i=0;i<P.count;i++) if(J.getX(i)===joint && P.getY(i)<lowest+.0001) {
    m.applyBoneTransform(i,v.fromBufferAttribute(P,i)); m.localToWorld(v); points.push(v.clone());
  }
  assert.ok(points.length>0);
  return {y:Math.min(...points.map(p=>p.y)), x:points.reduce((a,p)=>a+p.x,0)/points.length,z:points.reduce((a,p)=>a+p.z,0)/points.length};
}
test('each family member has an 11-bone skinned rig, one mesh, shared appearance geometry; child scale is age-sensitive',()=>{
  const {life,w}=setup([adult,elder,child,{...child,age:15}]);
  for(const f of w.children) {
    assert.equal(f.children.length,1);
    assert.ok(f.children[0].isSkinnedMesh);
    assert.equal(f.children[0].skeleton.bones.length,11);
    assert.ok(f.children[0].geometry.attributes.position.count>0);
  }
  assert.equal(w.children[0].scale.x,1); assert.equal(w.children[1].scale.x,.92);
  assert.ok(w.children[2].scale.x<w.children[3].scale.x);
  assert.equal(life._person(adult,0).children[0].geometry,life._person(adult,0).children[0].geometry);
});
test('adult, elder and child remain grounded, swing feet clear the road and planted feet do not slide in a straight walk',()=>{
  const {scene,life,w}=setup([adult,elder,child]);
  let minY=Infinity,maxY=-Infinity, maxDrift=0, support=0, intervals=0; const prev=new Map();
  for(let frame=0;frame<480;frame++){
    life.update(1/120,w.position.x,w.position.z,18); scene.updateMatrixWorld(true);
    assert.equal(w.position.y,0);
    for(let j=0;j<3;j++){
      const f=w.children[j], feet=[sole(f,3),sole(f,6)];
      assert.ok(Math.min(...feet.map(p=>p.y))<=.001, 'at least one sole on the ground');
      for(let i=0;i<2;i++){
        const p=feet[i], key=j*2+i, q=prev.get(key);
        minY=Math.min(minY,p.y); maxY=Math.max(maxY,p.y);
        if(p.y<.00001){support++;if(q && q.y<.00001){maxDrift=Math.max(maxDrift,Math.hypot(p.x-q.x,p.z-q.z));intervals++;}}
        prev.set(key,p);
      }
    }
  }
  console.log(JSON.stringify({frames:480,people:3,soleSamples:2880,minY,maxY,support,intervals,maxDrift}));
  assert.ok(minY>=-.001,'no sole penetration'); assert.ok(maxY>.075,'visible swing clearance'); assert.ok(intervals>900);
  // Includes a few samples immediately near stance/swing boundaries, allow 1 mm.
  assert.ok(maxDrift<.001,'continuous planted intervals hold to within 1 mm');
});
test('party faces its actual motion in both directions and the city schedule/route are unchanged',()=>{
  for (const road of [{x1:-200,z1:0,x2:200,z2:0,width:8},{x1:0,z1:-200,x2:0,z2:200,width:8},{x1:-150,z1:-150,x2:150,z2:150,width:8}]){
    const {scene,life,w}=setup([adult],[{name:'Biscuit',type:'dog'}],road);
    for(const dir of [-1,1]){
      w.userData.dir=dir;life._place(w);scene.updateMatrixWorld(true);
      const heading=new THREE.Vector3(0,0,1).transformDirection(w.children[0].matrixWorld);
      const expected=new THREE.Vector3((road.x2-road.x1)*dir,0,(road.z2-road.z1)*dir).normalize();
      assert.ok(heading.dot(expected)>.999999999);
      const p=w.position.clone(), speed=w.userData.speed;
      life.update(.05,p.x,p.z,18);
      assert.ok(Math.abs(w.position.distanceTo(p)-speed*.05)<1e-9);
      assert.equal(w.children[1].userData.pet.name,'Biscuit');
      assert.match(life.near.text,/Fixture family out/);
    }
  }
});
test('hour rebuild and out-of-range eviction dispose only per-person skeletons, not shared body geometry',()=>{
  const {life,w}=setup([adult]);
  const m=w.children[0].children[0], other=life._person(adult,'H1'.length).children[0];
  assert.equal(m.geometry,other.geometry);
  let disposed=0, geomDisposed=0;
  m.skeleton.dispose=()=>disposed++;m.geometry.addEventListener('dispose',()=>geomDisposed++);
  life.update(0,2000,2000,18);
  assert.equal(life.walkers.length,0);assert.equal(disposed,1);assert.equal(geomDisposed,0);
  const rebuilt=setup([adult]), before=rebuilt.w.children[0].children[0];
  let hourDisposed=0;before.skeleton.dispose=()=>hourDisposed++;
  rebuilt.life._spawn=()=>null; // isolate the hourly eviction from replenishment
  rebuilt.life.update(0,0,0,19);
  assert.equal(rebuilt.life.hour,19);assert.equal(rebuilt.life.walkers.length,0);assert.equal(hourDisposed,1);
});

test('canonical Truth Ave relay still imports, constructs and updates the exact CityLife module shipped by the floor builder',()=>{
  const entry=readFileSync(new URL('./axiom0-casino/floor/truth-ave.js',import.meta.url),'utf8');
  const build=readFileSync(new URL('./deploy/build-casino.mjs',import.meta.url),'utf8');
  assert.match(entry,/import\s*\{\s*CityLife\s*\}\s*from\s*'\.\/city-life\.js'/);
  assert.match(entry,/new CityLife\(scene, atlas/);
  assert.match(entry,/cityLife\.update\(dt, pp\.x, pp\.z/);
  assert.match(build,/'city-life\.js'/);
  assert.match(build,/'city-life-core\.js'/);
});
