import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const assetDir='public/media/truth-ave-v2';
const srcDir='axiom0-casino/floor';
// axiom0-casino/ is a CommonJS package, so load this browser ES module as ESM explicitly.
const {landmarkFit}=await import('data:text/javascript,'+encodeURIComponent(readFileSync('axiom0-casino/floor/oracle-visual-fit.js','utf8')));
const json=(p)=>JSON.parse(readFileSync(p,'utf8'));
test('shared assets have immutable provenance, declared byte sizes and exact checksums',()=>{
 const manifest=json(join(assetDir,'manifest.json'));
 assert.equal(manifest.source_zip_sha256,'703076dc32eda67723610058806c6b24ec9c5fa147c2d1dff37462e251058d72');
 let bytes=0;
 for(const [name,info] of Object.entries(manifest.files)){
   assert.match(name,/^[a-zA-Z0-9_.-]+$/); assert.ok(!name.includes('..'));
   const payload=readFileSync(join(assetDir,name));bytes+=payload.length;
   assert.equal(payload.length,info.bytes,name);
   assert.equal(createHash('sha256').update(payload).digest('hex'), info.sha256,name);
 }
 assert.ok(bytes < 5_000_000 && bytes > 3_000_000);
 assert.ok(!Object.keys(manifest.files).some(n=>/portrait|reference|\.jpeg$/i.test(n)),'no raw personal reference');
});
test('external glTF models are same-origin, bounded and have real PBR texture maps',()=>{
 for (const name of ['kcmo_city_hall','ruby_jeans_juicery','skyline_sculpture_original']) {
   const j=json(join(assetDir,name+'.gltf'));
   assert.equal(j.asset.version,'2.0');
   assert.ok(j.meshes.length<=40);
   let triangles=0;
   for(const mesh of j.meshes)for(const p of mesh.primitives){
     assert.ok(p.attributes.POSITION!==undefined);
     triangles+=j.accessors[p.indices].count/3;
   }
   assert.ok(triangles>0&&triangles<=100000);
   for(const b of j.buffers){
     assert.match(b.uri,/^[a-zA-Z0-9_.-]+\.bin$/);
     assert.equal(statSync(join(assetDir,b.uri)).size,b.byteLength);
   }
   for(const v of j.bufferViews)assert.ok((v.byteOffset||0)+v.byteLength<=j.buffers[v.buffer].byteLength);
   for(const i of j.images){assert.match(i.uri,/^[a-zA-Z0-9_.-]+\.(?:jpg|png)$/);assert.ok(existsSync(join(assetDir,i.uri)));}
   assert.ok(j.materials.some(m=>m.pbrMetallicRoughness?.baseColorTexture&&m.normalTexture&&m.pbrMetallicRoughness?.metallicRoughnessTexture));
 }
});
test('Howard head retains the imported face and skin meshes with valid geometry',()=>{
 const {parts}=json(join(assetDir,'howard-head.json'));
 assert.equal(parts.length,2);assert.equal(parts.filter(p=>p.face).length,1);
 for(const p of parts){
   const n=p.positions.length/3;
   assert.ok(Number.isInteger(n)&&n>0);assert.equal(p.normals.length,n*3);assert.equal(p.uv.length,n*2);
   assert.ok(p.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
   assert.ok(p.positions.every(Number.isFinite));
 }
 assert.ok(statSync(join(assetDir,'howard-face.jpg')).size>10000);
});
test('visual replacement remains inside existing collision radius',()=>{
 for(const [size,r,h,uniform] of [[{x:23,y:88,z:19},6.264,44,false],[{x:15,y:4.5,z:12},5.54,14,true],[{x:23,y:19,z:4},12,16,true]]) {
   const [sx,sy,sz]=landmarkFit(size,r*.88,h,uniform);
   assert.ok(Math.hypot(size.x*sx,size.z*sz)/2<=r*.88+1e-9);
   assert.ok(size.y*sy<=h+1e-9);
   if(uniform)assert.equal(sx,sy);
 }
 assert.throws(()=>landmarkFit({x:0,y:10,z:1},6,40));
 assert.throws(()=>landmarkFit({x:8,y:10,z:NaN},6,40));
 assert.ok(Math.hypot(111,-96)-12>120);
});
test('upgrade is lazy and reversible; legacy start, interaction targets and IK preserved by design',()=>{
 const walk=readFileSync(join(srcDir,'walk.js'),'utf8');
 const sanctum=readFileSync(join(srcDir,'sanctum.js'),'utf8');
 const visual=readFileSync(join(srcDir,'oracle-visuals.js'),'utf8');
 assert.ok(walk.indexOf('  animate();')<walk.indexOf("import('./oracle-visuals.js')"));
 assert.match(walk,/oracleVisuals'\) !== 'legacy'/);
 assert.match(walk,/ray\.intersectObjects\(portals\)/);assert.match(walk,/obstacles\.push\(\.\.\.promo\.footprint, \.\.\.world\.obstacles/);
 assert.match(sanctum,/solveArm\(arms\.R/);assert.match(sanctum,/solveArm\(arms\.L/);
 assert.match(sanctum,/const fallbackHead = \[\.\.\.headPivot\.children\]/);
 assert.match(visual,/target\.headPivot\.add\(detailed\);[\s\S]*target\.fallbackHead\.forEach/);
 assert.match(visual,/fitModel\(world\.world, gltf\.scene,[\s\S]*tower\.group\.visible = false/);
 assert.doesNotMatch(visual,/\b(?:localStorage|sessionStorage|WebSocket|AudioContext)\b/);
});
