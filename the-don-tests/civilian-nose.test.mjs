import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig} from '../public/the-don/character-rig.js';
const pieces=u=>u.head.children.filter(o=>o.isMesh&&o!==u.headSkin&&Math.abs(o.position.x)<=.06&&o.position.y>=-.085&&o.position.y<=.115&&o.position.z>.23);
const metrics=meshes=>({meshes:meshes.length,vertices:meshes.reduce((s,o)=>s+o.geometry.attributes.position.count,0),triangles:meshes.reduce((s,o)=>s+o.geometry.index.count/3,0)});
function depth(u,x,y,meshes){
  const ray=new T.Raycaster(u.head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
  const hit=ray.intersectObjects(meshes,false)[0];
  return hit&&{object:hit.object,z:u.head.worldToLocal(hit.point.clone()).z};
}
function base(x,y){
  const v=(y-.02)/.34,jaw=1-.13*Math.max(0,-v-.25);
  return .247*(1+.045*Math.max(0,-v))*Math.sqrt(Math.max(0,1-v*v-(x/(.275*jaw))**2));
}
test('civilian nose is a continuous indexed skin sculpt and reduces the combined skin/nose draw and triangle budget',t=>{
  const r=buildCharacterRig(false,true),u=r.userData;
  updateCharacterRig(r,{x:0,z:0,hp:100,heading:0},0,true);r.updateMatrixWorld(true);
  const parts=pieces(u),meshes=[u.headSkin,...parts],budget=metrics(meshes);
  let separate=0,miss=0,maxStep=0,peak=0;
  const z=new Map();
  for(let i=0;i<=28;i++)for(let j=0;j<=40;j++){
    const x=(i-14)*.005,y=-.095+j*.005,h=depth(u,x,y,meshes);
    if(!h){miss++;continue;}
    if(h.object!==u.headSkin)separate++;
    peak=Math.max(peak,h.z-base(x,y));
    for(const k of [`${i-1},${j}`,`${i},${j-1}`])if(z.has(k))maxStep=Math.max(maxStep,Math.abs(h.z-z.get(k)));
    z.set(`${i},${j}`,h.z);
  }
  const relief=(x,y)=>depth(u,x,y,meshes).z-base(x,y);
  const features={bridge:relief(0,.055),tip:relief(0,-.035),leftWing:relief(-.047,-.05),rightWing:relief(.047,-.05),leftRecess:relief(-.037,-.076),rightRecess:relief(.037,-.076)};
  t.diagnostic(JSON.stringify({budget,parts:parts.length,rayCount:z.size,miss,separate,peak,maxStep,features}));
  assert.equal(parts.length,0);assert.equal(separate,0);assert.equal(miss,0);
  assert.ok(budget.triangles<2880&&budget.vertices<1709&&budget.meshes===1);
  assert.ok(features.bridge>.02&&features.tip>.055&&features.tip<.10);
  assert.ok(features.leftWing>.025&&features.rightWing>.025);
  assert.ok(features.leftWing-features.leftRecess>.014&&features.rightWing-features.rightRecess>.014);
  assert.ok(Math.abs(features.leftWing-features.rightWing)<.004&&maxStep<.018);
  assert.equal(u.headSkin.material.roughness,.73);assert.equal(u.headSkin.material.metalness,0);
  assert.ok([...u.headSkin.geometry.attributes.position.array,...u.headSkin.geometry.attributes.normal.array].every(Number.isFinite));
});
test('refined civilian nasal patch is conforming and preserves surrounding scalp vertices',t=>{
  const u=buildCharacterRig(false,true).userData,geo=u.headSkin.geometry,p=geo.attributes.position;
  const edges=new Map();let minArea=Infinity,faces=0;
  const vec=i=>new T.Vector3().fromBufferAttribute(p,i);
  for(let i=0;i<geo.index.count;i+=3){
    const [a,b,c]=[geo.index.getX(i),geo.index.getX(i+1),geo.index.getX(i+2)];
    if([a,b,c].every(n=>p.getZ(n)>.13&&Math.abs(p.getX(n))<.17&&p.getY(n)>-.19&&p.getY(n)<.19)){
      const area=vec(b).sub(vec(a)).cross(vec(c).sub(vec(a))).length()/2;
      minArea=Math.min(minArea,area);faces++;
      for(const [x,y] of [[a,b],[b,c],[c,a]]){const key=[Math.min(x,y),Math.max(x,y)].join(':');const q=edges.get(key)||[];q.push(x<y?1:-1);edges.set(key,q);}
    }
  }
  let interior=0;
  for(const [k,q] of edges){
    const [a,b]=k.split(':').map(Number);
    if([a,b].every(n=>Math.abs(p.getX(n))<.105&&p.getY(n)>-.13&&p.getY(n)<.10&&p.getZ(n)>.18)){
      interior++;assert.deepEqual(q.sort(),[-1,1],`nonconforming interior edge ${k}`);
    }
  }
  t.diagnostic(JSON.stringify({vertices:p.count,faces,interior,minArea}));
  assert.ok(faces>300&&interior>200&&minArea>1e-8);
  // All original 825 vertices outside the bounded nasal region are exact.
  const old=new T.SphereGeometry(1,32,24).attributes.position;
  let fixed=0;
  for(let i=0;i<old.count;i++){
    const x=old.getX(i),y=old.getY(i),z=old.getZ(i),jaw=1-.13*Math.max(0,-y-.25);
    const ref=new T.Vector3(Math.fround(x*.275*jaw),Math.fround(Math.max(-.94,y)*.34),Math.fround(z*.247*(1+.045*Math.max(0,-y))));
    if(Math.abs(ref.x)>=.12||ref.y+.02<=-.135||ref.y+.02>=.16||ref.z<=.14){
      fixed++;assert.ok(vec(i).toArray().every((v,j)=>v===ref.getComponent(j)));
    }
  }
  assert.ok(fixed>750);
  t.diagnostic(JSON.stringify({exactUnchangedBaseVertices:fixed}));
});
