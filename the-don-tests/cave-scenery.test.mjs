import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {CAVES} from '../public/the-don/mobility-core.js';
import {createCaveScenery} from '../public/the-don/mobility-render.js';
test('nine original cave palettes preserve 230 scenery transforms in 20 shared geometry batches',()=>{
 for(const c of CAVES){
  const root=createCaveScenery(c.color),matrix=new T.Matrix4(),pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
  assert.deepEqual(root.userData.stats,{instances:230,batches:20});
  assert.equal(new Set(root.children.map(m=>m.geometry)).size,3);
  assert.equal(new Set(root.children.map(m=>m.material)).size,3);
  for(const [i,m] of root.children.entries()){
   assert.ok(m.isInstancedMesh&&m.material.isMeshStandardMaterial);
   assert.ok(m.boundingBox&&!m.boundingBox.isEmpty()&&Number.isFinite(m.boundingSphere.radius));
   assert.equal(m.count,[6,18,18,4][i%4]);
   for(let k=0;k<m.count;k++){
    m.getMatrixAt(k,matrix);assert.ok(matrix.elements.every(Number.isFinite));matrix.decompose(pos,rot,scale);
    assert.ok([pos.x,pos.y,pos.z,scale.x,scale.y,scale.z].every(Number.isFinite));
    assert.ok(scale.x>0&&scale.y>0&&scale.z>0);
    const section=Math.floor(i/4)*2;assert.ok(pos.z>=-(section+1)*58-33&&pos.z<=-section*58-26);
   }
   if(i%4===0)assert.equal(m.material.color.getHex(),c.color);
  }
  const first=root.children[0];first.getMatrixAt(0,matrix);matrix.decompose(pos,rot,scale);
  assert.deepEqual(pos.toArray(),[-63,20,-26]);for(const [actual,want] of scale.toArray().map((v,i)=>[v,[24,29,35][i]]))assert.ok(Math.abs(actual-want)<1e-4);
  first.getMatrixAt(2,matrix);matrix.decompose(pos,rot,scale);assert.deepEqual(pos.toArray(),[0,41,-26]);
 }
});
