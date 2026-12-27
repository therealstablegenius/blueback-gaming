import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../../axiom0-casino/floor/three.module.js';
import {buildMedicalBed,BED_SIZE} from '../../axiom0-casino/floor/alone-medical-bed.js';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const get=(g,n)=>g.getObjectByName('alone-bed-'+n);
const boxOf=(m,i)=>{
  const mx=new THREE.Matrix4();m.getMatrixAt(i,mx);
  m.geometry.computeBoundingBox();
  return m.geometry.boundingBox.clone().applyMatrix4(mx);
};
const triangles=m=>(m.geometry.index?.count||m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
test('all tiers stay inside prior footprint and have four genuinely grounded wheels',()=>{
  for(const tier of ['mobile','medium','high']){
    let g=buildMedicalBed(tier);
    assert.equal(g.userData.tier,tier);
    g.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(g); near(b.min.y,0);
    assert.ok(b.min.x>=-BED_SIZE.length/2&&b.max.x<=BED_SIZE.length/2);
    assert.ok(b.min.z>=-BED_SIZE.width/2&&b.max.z<=BED_SIZE.width/2);
    const w=get(g,'wheels');assert.equal(w.count,4);
    for(let i=0;i<w.count;i++){const wb=boxOf(w,i);near(wb.min.y,0);near(wb.max.y,2*BED_SIZE.wheelRadius);}
    const mattress=get(g,'mattress'), pill=get(g,'pillow'), blanket=get(g,'blanket');
    const mb=new THREE.Box3().setFromObject(mattress);
    near(mb.min.y,.65);near(mb.max.y,.8);
    for(const obj of [pill,blanket])near(new THREE.Box3().setFromObject(obj).min.y,mb.max.y);
    const platform=boxOf(get(g,'enamel'),3);
    // Last original upper deck batch instance, exact y=.65.
    near(platform.max.y,.65);
    assert.ok(platform.min.x<=mb.min.x&&platform.max.x>=mb.max.x&&platform.min.z<=mb.min.z&&platform.max.z>=mb.max.z);
    const positions = [...g.children].map(m=>m.geometry.attributes.position.array);
    assert.ok(positions.every(a=>Array.from(a).every(Number.isFinite)));
    assert.equal(g.children.length,8);
  }
});
test('tiered geometry and procedural PBR textures have bounded cost and stage-safe material reuse',()=>{
  const counts=[];
  for(const [tier,sz] of [['mobile',32],['medium',64],['high',128]]){
    const g=buildMedicalBed(tier), again=buildMedicalBed(tier);
    counts.push(g.children.reduce((s,m)=>s+triangles(m),0));
    assert.equal(get(g,'mattress').material.map.image.width,sz);
    assert.equal(get(g,'mattress').material.normalMap.colorSpace,THREE.NoColorSpace);
    assert.equal(get(g,'mattress').material.map.colorSpace,THREE.SRGBColorSpace);
    for(const m of g.children){assert.ok(m.material.roughness>=0&&m.material.roughness<=1);assert.ok(m.material.metalness>=0&&m.material.metalness<=1);}
    assert.equal(get(g,'mattress').material,get(again,'mattress').material);
    assert.notEqual(get(g,'mattress').geometry,get(again,'mattress').geometry);
  }
  assert.ok(counts[0]<counts[1]&&counts[1]<counts[2]&&counts[2]<9000,counts);
  console.log('tier triangles:',counts.join(', '));
});
test('only ALONE clinic dispatch opts into the new module; original placeholder remains for other games',()=>{
  const engine=readFileSync('axiom0-casino/floor/story-engine.js','utf8');
  assert.match(engine,/P === 'clinic' && config\.id === 'alone' && config\.medicalBed/);
  assert.match(engine,/else box\(2, 0\.6, 0\.9, std\(0xe8e8e8\), -3, 0\.5, back \+ 0\.5, g0\)/);
  assert.match(readFileSync('axiom0-casino/floor/alone.js','utf8'),/medicalBed: \(\) => buildMedicalBed/);
  assert.match(readFileSync('deploy/build-casino.mjs','utf8'),/'alone-medical-bed\.js'/);
});
