import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as THREE from 'three';
// Use the actual production classifier and material hooks, even though the
// floor directory is inside a CommonJS package and ships browser ES modules.
const asModule=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const floor=new URL('../axiom0-casino/floor/',import.meta.url);
const snow=asModule(await readFile(new URL('i70-snow.js',floor),'utf8'));
const ground=await import(asModule((await readFile(new URL('kc-ground.js',floor),'utf8')).replace("'./i70-snow.js'",JSON.stringify(snow))));
const candidate=await readFile(new URL('diesel.js',floor),'utf8');
const baseline=await readFile(process.env.DIESEL_BASELINE_FILE,'utf8');
const change='\n// The printed game board is a navigation aid, not terrain; keep its labels readable in snow.\nboardDecal.userData.snow = false;';
const line=s=>s.slice(s.indexOf('const boardDecal ='),s.indexOf('scene.add(boardDecal);')+'scene.add(boardDecal);'.length);
const build=s=>{
 const scene=new THREE.Scene(),boardTex=new THREE.Texture();
 const board=new Function('THREE','scene','boardTex',line(s)+';return boardDecal;')(THREE,scene,boardTex);
 const land=new THREE.Mesh(new THREE.PlaneGeometry(12000,12000),new THREE.MeshStandardMaterial());
 const road=new THREE.Mesh(new THREE.PlaneGeometry(600,24),new THREE.MeshStandardMaterial());
 scene.add(land,road);scene.updateMatrixWorld(true);
 return {scene,board,boardTex,land,road};
};
const patched=m=>m.customProgramCacheKey().includes('|kc-ground-');
test('only snow opt-out changes production game source',()=>assert.equal(candidate.replace(change,''),baseline));
test('printed board retains dimensions, placement, material and texture',()=>{
 const a=build(baseline),b=build(candidate);
 assert.deepEqual(b.board.geometry.parameters,a.board.geometry.parameters);
 assert.deepEqual(b.board.position.toArray(),a.board.position.toArray());
 assert.deepEqual(b.board.rotation.toArray(),a.board.rotation.toArray());
 assert.equal(b.board.material.roughness,a.board.material.roughness);
 assert.equal(b.board.material.map,b.boardTex);
 assert.equal(b.board.receiveShadow,true);
});
test('real ground scanner still shades surrounding terrain and roads, not printed board',()=>{
 for(const [s,expected] of [[baseline,true],[candidate,false]]){
  const {scene,board,land,road}=build(s);
  const api=ground.createGround(THREE,{roots:[scene]});
  api.set(ground.groundOf('snow'));api.update(.016);
  assert.equal(api.cover.value,.85);
  assert.equal(patched(board.material),expected);
  assert.equal(patched(land.material),true);
  assert.equal(patched(road.material),true);
  assert.equal(api.worn,expected?3:2);
 }
});
test('fresh dry world retains unmodified shader programs',()=>{
 for(const s of [baseline,candidate]){
  const {scene,board,land,road}=build(s),api=ground.createGround(THREE,{roots:[scene]});
  api.set(ground.groundOf('dry'));api.update(.016);
  assert.equal(api.worn,0);
  for(const m of [board,land,road])assert.equal(patched(m.material),false);
 }
});
