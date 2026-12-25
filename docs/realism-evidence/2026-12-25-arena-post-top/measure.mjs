import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
const [baseDir, candidateDir] = process.argv.slice(2);
if (!baseDir || !candidateDir) throw Error('usage: node measure.mjs BASE_FLOOR CANDIDATE_FLOOR');
const THREE = await import(pathToFileURL(resolve(baseDir,'three.module.js')));
assert.equal(THREE.REVISION,'170');
const base=readFileSync(resolve(baseDir,'killa-city.js'),'utf8'), candidate=readFileSync(resolve(candidateDir,'killa-city.js'),'utf8');
const marker='  // streetlights: sodium heads (emissive) + a few real lights\n';
const end='  if (wantStreet) {';
const block=s=>s.slice(s.indexOf(marker)+marker.length,s.indexOf(end,s.indexOf(marker)));
const def=candidate.slice(candidate.indexOf('/* Original post-top street fixtures.'),candidate.indexOf('let street = null;'));
assert.ok(def.includes('export function buildArenaStreetlights'));
const source=s=> (s===candidate ? def.replace('export function','function'):'')+'\nreturn (scene,LOW)=>{'+block(s)+'; return lamps;};';
const build=s=>new Function('THREE',source(s))(THREE);
const mat=new THREE.Matrix4(), bounds=(g)=>{g.computeBoundingBox();return g.boundingBox.clone();};
const tri=g=>(g.index?g.index.count:g.attributes.position.count)/3;
function inspect(s,low) {
 const scene=new THREE.Scene(), lamps=build(s)(scene,low), meshes=scene.children.filter(m=>m.isMesh), lights=scene.children.filter(m=>m.isPointLight).map(l=>({position:l.position.toArray(), color:l.color.getHex(), intensity:l.intensity, distance:l.distance, decay:l.decay}));
 const all = new THREE.Box3().setFromObject(scene);
 return {scene,lamps,meshes, lights, totals:{meshCalls:meshes.length, triangles:meshes.reduce((n,m)=>n+tri(m.geometry)*(m.isInstancedMesh?m.count:1),0),bounds:[all.min.toArray(),all.max.toArray()]}};
}
const B=[inspect(base,false),inspect(base,true)], C=[inspect(candidate,false),inspect(candidate,true)];
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<=e, a+' != '+b);
test('exact original client parity outside lamp section and helper',()=>{
 assert.equal(candidate.replace(def,'').replace(block(candidate),block(base)),base);
});
test('all lamp placements and point-light settings retained across high/low',()=>{
 for(let i=0;i<2;i++){assert.deepEqual(C[i].lamps,B[i].lamps);assert.deepEqual(C[i].lights,B[i].lights);assert.equal(C[i].lights.length,i?4:8);}
});
test('all post bases contact ground and all housings overlap the post neck',()=>{
 for(const c of C){
  const post=c.meshes.find(m=>m.name.endsWith('-post')),housing=c.meshes.find(m=>m.name.endsWith('-housing'));
  const bp=bounds(post.geometry),bh=bounds(housing.geometry);
  near(bp.min.y,0);assert.ok(bp.max.y>bh.min.y && bp.max.y<bh.max.y);
  assert.ok(bh.min.x<bp.max.x && bh.max.x>bp.min.x && bh.min.z<bp.max.z && bh.max.z>bp.min.z);
  for(let i=0;i<c.lamps.length;i++){const [x,z]=c.lamps[i];for (const mesh of [post,housing]) {mesh.getMatrixAt(i,mat);near(mat.elements[12],x);near(mat.elements[13],0);near(mat.elements[14],z);}}
 }
});
test('lens fronts visible below metal cases and backs seat into housing, while clear of post',()=>{
 for(const c of C){
  const lens=c.meshes.find(m=>m.name.endsWith('-lens')),post=c.meshes.find(m=>m.name.endsWith('-post')),housing=c.meshes.find(m=>m.name.endsWith('-housing'));
  const bl=bounds(lens.geometry),bh=bounds(housing.geometry);
  assert.ok(bl.min.y<bh.min.y&&bl.max.y>bh.min.y);
  assert.ok(.185+bl.max.x<bh.max.x && -.185+bl.min.x>bh.min.x);
  assert.ok(.185+bl.min.x> .08);assert.ok(-.185+bl.max.x<-.08);
  assert.ok(lens.material.emissiveIntensity===8 && housing.material.emissiveIntensity===1 && housing.material.emissive.getHex()===0);
  assert.equal(lens.count,16);
 }
});
test('stationary horizontal envelope unchanged to 1 mm, height does not increase, no shadow or texture',()=>{
 for(let i=0;i<2;i++){
  const b=B[i],c=C[i];
  for(let j=0;j<2;j++)for(let axes of [0,2])near(b.totals.bounds[j][axes],c.totals.bounds[j][axes],.001);
  near(b.totals.bounds[0][1],c.totals.bounds[0][1]);assert.ok(c.totals.bounds[1][1]<=b.totals.bounds[1][1]+.001);
  for (const m of c.meshes){assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));assert.ok(!m.castShadow&&!m.receiveShadow&&!m.material.map && !m.material.normalMap);}
 }
});
test('3 batches and quality budget',()=>{
 for (let i=0;i<2;i++){assert.equal(B[i].totals.meshCalls,16);assert.equal(C[i].totals.meshCalls,3);assert.ok(C[i].totals.triangles<3600);}
 assert.ok(C[1].totals.triangles<C[0].totals.triangles);
});
for(let i=0;i<2;i++){
 const c=C[i], b=B[i];console.log(JSON.stringify({tier:i?'low':'high',base:b.totals,candidate:c.totals,components:c.meshes.map(m=>({name:m.name,triPer:tri(m.geometry),count:m.count,bounds:[bounds(m.geometry).min.toArray(),bounds(m.geometry).max.toArray()],roughness:m.material.roughness,metalness:m.material.metalness})),lightCount:c.lights.length}));
}
