// CPU-only Three.js scene-graph regression. Run npm run build:casino first.
// No renderer or browser: asserts light budget, fixtures and mode/elevation logic.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-casino/casino-floor/three.module.js';
import {createEstateCourtyardLighting} from '../dist-casino/casino-floor/estate-world.js';
const modes=['menu','house','flight'];
function fixture(){
  const scene=new THREE.Scene(),estates={};
  for(let i=0;i<4;i++){
    const root=new THREE.Group();root.position.set(i*1000,42+i*8,-i*500);
    estates['e'+i]={root,blocks:[[-37,-9,37,10]],spawn:{x:0,z:75}};
    scene.add(root);
  }
  const api=createEstateCourtyardLighting(scene,estates);
  const pool=scene.getObjectByName('estate-courtyard-light-pool');
  return {scene,estates,pool,lights:pool.children,
    frame({daylight=0,mode='estate',estateId='e0',x=0,y=2,z=80}={}){
      const b=estates[estateId], pos=new THREE.Vector3(x,y,z);
      if(b)pos.add(b.root.position);
      api.update({daylight,mode,estateId,cameraPosition:pos});
    }};
}
test('four instanced physical posts per estate; stable material, original blockers/spawn',()=>{
  const f=fixture();
  for(const {root,blocks,spawn} of Object.values(f.estates)){
    const fixtures=root.getObjectByName('estate-courtyard-fixtures');
    assert.equal(fixtures.children.length,4);
    const translation=new THREE.Vector3(),mat=new THREE.Matrix4();
    for(const mesh of fixtures.children){
      assert.ok(mesh.isInstancedMesh);assert.equal(mesh.count,4);
      assert.ok(mesh.boundingSphere.radius>0);assert.equal(mesh.castShadow,false);
      for(let i=0;i<4;i++){
        mesh.getMatrixAt(i,mat);translation.setFromMatrixPosition(mat);
        assert.ok(Math.abs(translation.x)>4); // outside original 8m lane
        assert.ok(translation.y>0);
      }
    }
    assert.deepEqual(blocks,[[-37,-9,37,10]]);assert.deepEqual(spawn,{x:0,z:75});
  }
});
test('at spawn two bounded, inverse-square, shadowless warm sources',()=>{
  const f=fixture();assert.equal(f.pool.visible,false);f.frame();
  assert.equal(f.pool.visible,true);assert.equal(f.lights.length,2);
  for(let i=0;i<2;i++){
    const l=f.lights[i];assert.ok(l.isPointLight);assert.equal(l.intensity,700);
    assert.equal(l.decay,2);assert.equal(l.distance,30);assert.equal(l.castShadow,false);
    assert.deepEqual(l.position.toArray(),[(i?1:-1)*6.2,45.6,76]);
  }
  assert.ok(f.scene.getObjectsByProperty('isPointLight',true).length===2);
});
test('daylight, indoor, flight, menu, invalid estate and distant view disable pool',()=>{
  const f=fixture();f.frame();assert.equal(f.pool.visible,true);
  f.frame({daylight:1});assert.equal(f.pool.visible,false);
  f.frame({daylight:NaN});assert.equal(f.pool.visible,false);
  for(const mode of modes){f.frame({mode});assert.equal(f.pool.visible,false);}
  f.frame({estateId:'missing'});assert.equal(f.pool.visible,false);
  f.frame({z:150});assert.equal(f.pool.visible,false);
  f.estates.e0.root.visible=false;f.frame();assert.equal(f.pool.visible,false);
});
test('twilight intensity and emissive lens follow day/night smoothly without flash',()=>{
  const f=fixture();const lens=f.estates.e0.root.getObjectByName('estate-courtyard-fixtures').children[2].material;
  f.frame({daylight:1});assert.equal(lens.emissiveIntensity,0);
  f.frame({daylight:.14});assert.equal(f.lights[0].intensity,350);assert.equal(lens.emissiveIntensity,.675);
  f.frame({daylight:0});assert.equal(f.lights[0].intensity,700);assert.equal(lens.emissiveIntensity,1.35);
  f.frame({daylight:1});assert.equal(f.pool.visible,false);assert.equal(lens.emissiveIntensity,0);
});
test('select nearer portico pair and follow terrain pad changes / estate transfers',()=>{
  const f=fixture();f.frame({estateId:'e2',z:25});
  assert.equal(f.pool.visible,true);
  assert.deepEqual(f.lights.map(l=>l.position.toArray()),[[1986,61.6,-977],[2014,61.6,-977]]);
  f.estates.e2.root.position.y=91;f.frame({estateId:'e2',z:25});
  assert.deepEqual(f.lights.map(l=>l.position.y),[94.6,94.6]);
  f.frame({estateId:'e3',z:75});assert.equal(f.pool.visible,true);
  assert.deepEqual(f.lights.map(l=>l.position.z),[-1424,-1424]);
  assert.equal(f.scene.getObjectsByProperty('isPointLight',true).length,2);
});
