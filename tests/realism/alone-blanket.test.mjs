import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../axiom0-casino/floor/three.module.js';
import {buildMedicalBed} from '../../axiom0-casino/floor/alone-medical-bed.js';

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const tiers=['mobile','medium','high'];
function geometry(tier) {
  const g=buildMedicalBed(tier);g.updateMatrixWorld(true);
  const blanket=g.getObjectByName('alone-bed-blanket');
  const mattress=g.getObjectByName('alone-bed-mattress');
  const b=new THREE.Box3().setFromObject(blanket);
  return {g,blanket,mattress,b};
}
function y(mesh,x,z,top=true) {
  const ray=new THREE.Raycaster(new THREE.Vector3(x,top?2:.79,z),new THREE.Vector3(0,top?-1:1,0));
  const result=ray.intersectObject(mesh,false)[0];
  assert.ok(result,`ray missed at ${x},${z}`);
  return result.point.y;
}
for(const tier of tiers) {
  test(`${tier}: cloth relief has two distinct raised folds, continuous support and stable footprint`,()=>{
    const {blanket,mattress,b}=geometry(tier);
    near(b.min.x,-.20,.001);near(b.max.x,.88,.001);
    near(b.min.z,-.41,.001);near(b.max.z,.41,.001);near(b.min.y,.80);
    // Measured vertical sections at identical world coordinates. Include the
    // edges of both folds and the shallow valley; baseline slab fails.
    const scan=[];
    for(let i=0;i<=80;i++)scan.push(y(blanket,.34,-.32+i*.008));
    const peakA=Math.max(...scan.slice(7,36));
    const peakB=Math.max(...scan.slice(42,73));
    const valley=Math.min(...scan.slice(34,45));
    const relief=Math.max(...scan)-Math.min(...scan);
    console.log(tier,JSON.stringify({peakA,peakB,valley,relief,bounds:[b.min.toArray(),b.max.toArray()]}));
    assert.ok(peakA-valley>.016&&peakB-valley>.011,'both folds have visible relief');
    assert.ok(relief>=.026&&relief<=.045,'plausible authored cover relief');
    assert.ok(b.max.y<.875,'below existing pillow upper bound');
    // Bottom surface has not been raised from the mattress across the central footprint.
    let maxGap=0, centerGap=0;
    for(const x of [-.1,.1,.34,.57,.78])for(const z of [-.30,-.15,0,.15,.30]){
      const gap=y(blanket,x,z,false)-y(mattress,x,z);
      assert.ok(gap>=-1e-5,'no cover penetration');maxGap=Math.max(maxGap,gap);
      if(Math.abs(z)<=.15&&x<=.57)centerGap=Math.max(centerGap,gap);
    }
    console.log(tier, {maxGap,centerGap});
    assert.ok(maxGap<.012&&centerGap<.005,'central underside remains supported');
  });
  test(`${tier}: finite unit normals, nondegenerate triangles and stable material budget`,()=>{
    const {blanket,g}=geometry(tier),geo=blanket.geometry,p=geo.attributes.position,n=geo.attributes.normal;
    for(let i=0;i<p.count;i++){
      assert.ok([p.getX(i),p.getY(i),p.getZ(i)].every(Number.isFinite));
      near(Math.hypot(n.getX(i),n.getY(i),n.getZ(i)),1,2e-6);
    }
    const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    for(let i=0;i<geo.index.count;i+=3){
      a.fromBufferAttribute(p,geo.index.getX(i));b.fromBufferAttribute(p,geo.index.getX(i+1));c.fromBufferAttribute(p,geo.index.getX(i+2));
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-16,'degenerate triangle');
    }
    assert.equal(g.children.length,8);
    assert.equal(blanket.material.roughness,.93);
    assert.equal(blanket.material.metalness,0);
    assert.equal(blanket.material.map.image.width,{mobile:32,medium:64,high:128}[tier]);
    const tri=g.children.reduce((s,m)=>s+m.geometry.index.count/3*(m.isInstancedMesh?m.count:1),0);
    assert.ok(tri<=({mobile:1800,medium:3400,high:6300}[tier]));
    console.log(tier,`${geo.index.count/3} blanket triangles, ${tri} total bed triangles`);
  });
}
