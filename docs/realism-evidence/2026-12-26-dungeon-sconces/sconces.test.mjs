// Source-slice geometry regression using repository-pinned Three 0.170.0.
// Run: DUNGEON_BASELINE=before/dungeon-chamber.js DUNGEON_CANDIDATE=after/dungeon-chamber.js THREE_MODULE=before/three.module.js node --test evidence/sconces.test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const THREE=await import(pathToFileURL(resolve(process.env.THREE_MODULE||'node_modules/three/build/three.module.js')));
const parent=readFileSync(process.env.DUNGEON_BASELINE,'utf8'), candidate=readFileSync(process.env.DUNGEON_CANDIDATE||'axiom0-casino/floor/dungeon-chamber.js','utf8');
function geometry(src,high){
 const start=src.indexOf('// Merge static stone architecture'), end=src.indexOf('const portcullis');
 const beginTorches=src.indexOf('const torches ='), endTorches=src.indexOf('const rack =');
 assert.ok(start>=0&&end>start&&beginTorches>end&&endTorches>beginTorches);
 return new Function('THREE','high',`
 const scene=new THREE.Scene(),boxGeo=new THREE.BoxGeometry(1,1,1);
 const mat=()=>new THREE.MeshBasicMaterial(),stoneMat=mat(),floorMat=mat(),trimMat=mat(),ironMat=mat(),darkWoodMat=mat();
 ${src.slice(start,end)}
 ${src.slice(beginTorches,endTorches)}
 scene.updateMatrixWorld(true);return {scene,ironMat,stoneMat,torches};`)(THREE, high);
}
const boxBounds=(p,offset,count)=>{const b=new THREE.Box3();for(let i=offset;i<offset+count;i++)b.expandByPoint(new THREE.Vector3().fromBufferAttribute(p,i));return b;};
const absBounds=(b,side)=>side>0?[b.min.x,b.max.x]:[-b.max.x,-b.min.x];
const approx=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
for (const high of [true,false]) {
 test(`mount geometry ${high?'high':'default/low'}: wall, arm, collar, stem and movement envelope`,()=>{
  const b=geometry(parent,high),a=geometry(candidate,high);
  const baseline=b.scene.children.find(m=>m.material===b.ironMat), mount=a.scene.children.find(m=>m.material===a.ironMat);
  assert.equal(baseline,undefined);assert.ok(mount);
  const p=mount.geometry.attributes.position,ringVerts=(high?16*8:12*6)*6, block=72+ringVerts;
  assert.equal(a.torches.length,6);assert.equal(p.count,block*6);
  const results=[];
  for(let i=0;i<6;i++){
   const light=a.torches[i].light, old=b.torches[i].light, stem=light.parent.children[0];
   const oldStem=old.parent.children[0], side=Math.sign(stem.parent.position.x);
   assert.deepEqual(stem.matrixWorld.elements,oldStem.matrixWorld.elements);
   assert.deepEqual(light.matrixWorld.elements,old.matrixWorld.elements);
   assert.equal(light.intensity,old.intensity);
   const gap=8.6-absBounds(new THREE.Box3().setFromObject(stem,true),side)[1];
   assert.ok(gap>.4);
   const off=i*block, plate=boxBounds(p,off,36),arm=boxBounds(p,off+36,36),ring=boxBounds(p,off+72,ringVerts);
   const [plateIn,plateOut]=absBounds(plate,side),[armIn,armOut]=absBounds(arm,side),[ringIn,ringOut]=absBounds(ring,side);
   approx(plateOut-8.6,.02);approx(armOut-plateIn,.02);
   assert.ok(ringOut-armIn>.007&&ringOut-armIn<.022);
   assert.ok(ringIn>7.8);
   // Every torus vertex must lie on the authored circular cross section in the
   // original stem's local frame. This checks the actual baked orientation.
   const inv=stem.matrixWorld.clone().invert();
   let minR=Infinity,maxR=0,maxSectionError=0;
   for(let j=off+72;j<off+block;j++){
    const v=new THREE.Vector3().fromBufferAttribute(p,j).applyMatrix4(inv), radial=Math.hypot(v.x,v.z);
    minR=Math.min(minR,radial);maxR=Math.max(maxR,radial);
    maxSectionError=Math.max(maxSectionError,Math.abs(Math.hypot(radial-.047,v.y+.18)-.014));
   }
   assert.ok(maxSectionError<2e-6);
   assert.ok(minR<.036&&maxR>.060);
   const shaftRadius=.03+.02*(.325-.18)/.65;
   results.push({gapMillimetres:gap*1000,plateWallOverlapMm:(plateOut-8.6)*1000,armPlateOverlapMm:(armOut-plateIn)*1000,armCollarAabbOverlapMm:(ringOut-armIn)*1000,shaftRadiusMm:shaftRadius*1000,collarMinRadiusMm:minR*1000,collarMaxRadiusMm:maxR*1000,maxSectionErrorMm:maxSectionError*1000});
  }
  const oldStatic=b.scene.children.filter(m=>m.isMesh);
  const newStatic=a.scene.children.filter(m=>m.isMesh&&m!==mount);
  assert.equal(oldStatic.length,newStatic.length);
  for(let i=0;i<oldStatic.length;i++) for(const attr of ['position','normal','uv']) assert.deepEqual(oldStatic[i].geometry.attributes[attr].array,newStatic[i].geometry.attributes[attr].array);
  console.log(JSON.stringify({tier:high?'high':'default/low',newTriangles:p.count/3,newAttributeBytes:Object.values(mount.geometry.attributes).reduce((s,a)=>s+a.array.byteLength,0),results}));
 });
}
test('unrelated source unchanged including input, character, quest, controls and lights',()=>{
 const strip=s=>s.replace(/\/\/ Six original wall sconces\.[\s\S]*?collarGeo\.dispose\(\);\n/,'').replace('torchRows.forEach((z) => torchSides.forEach((x) => {','[-14, -6, 2].forEach((z) => [-8, 8].forEach((x) => {').replace('st.rotation.z = torchAngle(x);','st.rotation.z = x < 0 ? -0.35 : 0.35;');
 assert.equal(strip(candidate),parent);
});
