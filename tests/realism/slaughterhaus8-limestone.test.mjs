import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const temp=mkdtempSync(join(tmpdir(),'blueback-cave-'));
const require=createRequire(import.meta.url);
copyFileSync(join(dirname(require.resolve('three')), 'three.module.js'),join(temp,'three.module.js'));
copyFileSync(fileURLToPath(new URL('../../axiom0-casino/floor/slaughterhaus-8-cave.js',import.meta.url)),join(temp,'slaughterhaus-8-cave.js'));
const {writeFileSync}=await import('node:fs'); writeFileSync(join(temp,'package.json'),'{"type":"module"}');
process.on('exit',()=>rmSync(temp,{recursive:true,force:true}));
const THREE=await import(pathToFileURL(join(temp,'three.module.js')));
const {buildLimestoneLining,limestoneSample,limestoneTier,LIMESTONE_TILE}=await import(pathToFileURL(join(temp,'slaughterhaus-8-cave.js')));
const size={w:22,d:34,h:6}, tiers=['mobile','medium','high'];
const count=(g)=>g.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
const maxTri={mobile:5000,medium:11000,high:24000};
test('quality resolves existing touch/low override, adult desktop medium and opt-in high',()=>{
  assert.equal(limestoneTier(true,'high'),'mobile');
  assert.equal(limestoneTier(false,'auto'),'medium');
  assert.equal(limestoneTier(false,'ultra'),'high');
});
test('four inward-facing walls preserve the original playable envelope, grounded floor and ceiling',()=>{
 for(const tier of tiers){
  const group=buildLimestoneLining(size,tier); group.updateMatrixWorld(true);
  assert.equal(group.children.length,4);
  const center=new THREE.Vector3(); const v=new THREE.Vector3(); const n=new THREE.Vector3();
  for(const mesh of group.children){
   const p=mesh.geometry.attributes.position, no=mesh.geometry.attributes.normal;
   let lo=Infinity,hi=-Infinity,gap=Infinity,range=[Infinity,-Infinity],minInward=1;
   for(let i=0;i<p.count;i++){
    const z=p.getZ(i); assert.ok(z>=0.0139&&z<=0.247, z);
    v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
    lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);
    gap=Math.min(gap,mesh.name.endsWith('north')||mesh.name.endsWith('south')?Math.abs(v.z)-(size.d/2-0.5):Math.abs(v.x)-(size.w/2-0.5));
    const distance = Math.abs(no.getX(i)) + Math.abs(no.getY(i)); assert.ok(Number.isFinite(distance));
    n.fromBufferAttribute(no,i).transformDirection(mesh.matrixWorld);
    const towards=center.clone().setY(v.y).sub(v).normalize();
    minInward=Math.min(minInward,n.dot(towards));
    range[0]=Math.min(range[0],z);range[1]=Math.max(range[1],z);
   }
   assert.ok(gap>=0.15,'walking clearance '+gap);
   assert.equal(lo,0); assert.equal(hi,6); assert.ok(range[1]-range[0]>.13,range.join(','));
   assert.ok(minInward>0,'front-face normals face into room');
   assert.equal(mesh.material.roughness,.89); assert.equal(mesh.material.metalness,0); assert.equal(mesh.material.vertexColors,true);
   assert.ok(mesh.geometry.attributes.color.array.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
   console.log(tier,mesh.name,'gap',gap.toFixed(4),'relief',range.map(x=>x.toFixed(4)).join('–'));
  }
  console.log(tier,'triangles',count(group)); assert.ok(count(group)<=maxTri[tier]);
 }
});
test('tight deterministic tiers and shared PBR material; no external map dependency',()=>{
 const all=tiers.map(t=>buildLimestoneLining(size,t));
 assert.ok(count(all[0])<count(all[1])&&count(all[1])<count(all[2]));
 const again=buildLimestoneLining(size,'medium');
 assert.deepEqual(all[1].children[0].geometry.attributes.position.array,again.children[0].geometry.attributes.position.array);
 assert.ok(all.every(g=>g.children.every(m=>m.material===all[0].children[0].material)));
 const mat=all[0].children[0].material;
 for (const texture of [mat.map,mat.normalMap,mat.roughnessMap]){
  assert.equal(texture.image.width,128);assert.equal(texture.image.height,128);
  assert.equal(texture.image.data.byteLength,65536);
  assert.equal(texture.wrapS,THREE.RepeatWrapping);assert.equal(texture.wrapT,THREE.RepeatWrapping);
  assert.ok(texture.generateMipmaps);assert.ok(texture.image.data.some((v,i)=>i%4===0&&v!==texture.image.data[0]));
 }
 assert.equal(mat.map.colorSpace,THREE.SRGBColorSpace);assert.equal(mat.normalMap.colorSpace,THREE.NoColorSpace);
 assert.equal(mat.roughnessMap.colorSpace,THREE.NoColorSpace);
 const first=all[0].children[0].geometry;
 assert.ok(Math.abs((first.attributes.uv.getX(first.attributes.uv.count-1)-first.attributes.uv.getX(0))*LIMESTONE_TILE.metres-(size.w-.2))<1e-5);
 console.log('original tile base bytes:',mat.map.image.data.byteLength+mat.normalMap.image.data.byteLength+mat.roughnessMap.image.data.byteLength);
 const a=limestoneSample(0,0.61,22,6,0); const b=limestoneSample(0,0.83,22,6,0);
 assert.ok(a.relief<b.relief); assert.throws(()=>buildLimestoneLining({...size,w:NaN}));
});
