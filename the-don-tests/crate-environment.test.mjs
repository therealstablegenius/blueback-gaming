import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCrate,createCrateFactory,CRATE_TIERS} from '../public/the-don/environment-crate.js';
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
test('crate contacts arena via two skids and preserves the nominal cargo envelope in every tier',t=>{
 for(const tier of Object.keys(CRATE_TIERS)){
  const root=buildCrate({x:31,z:-12,tier}),meta=root.userData.crate;
  assert.equal(root.children.length,tier==='high'?2:1);
  const bounds=new T.Box3().setFromObject(root,true),size=bounds.getSize(new T.Vector3());
  near(bounds.min.y,-.075);near(bounds.max.y,1.29);
  near(size.x,1.4);near(size.z,1.3);near(size.y,1.365);
  const skids=meta.members.filter(m=>m.kind==='skid');
  assert.equal(skids.length,2);
  for(const m of skids){near(m.at[1]-m.size[1]/2,-.075);near(m.at[1]+m.size[1]/2,.095);}
  for(const m of meta.members.filter(m=>m.kind!=='skid'))assert.ok(m.at[1]-m.size[1]/2>=.09-1e-8);
  const triangles=root.children.reduce((a,m)=>a+m.geometry.attributes.position.count/3,0);
  assert.ok(triangles<=(tier==='high'?750:tier==='medium'?550:500));
  t.diagnostic(JSON.stringify({tier,triangles,meshes:root.children.length,members:meta.members.length,nominalSize:size.toArray(),ground:bounds.min.y,grain:meta.grain}));
 }
});
test('coherent timber materials, separated boards, finite geometry and deterministic directional texture',()=>{
 for(const tier of Object.keys(CRATE_TIERS)){
  const root=buildCrate({x:0,z:0,tier}),again=buildCrate({x:0,z:0,tier}),cfg=CRATE_TIERS[tier];
  const m=root.children[0],g=m.geometry,meta=root.userData.crate;
  assert.equal(m.material.roughness,.86);assert.equal(m.material.metalness,0);
  assert.equal(m.material.map.image.width,cfg.grain);assert.equal(m.material.map.colorSpace,T.SRGBColorSpace);
  assert.deepEqual(m.material.map.image.data,again.children[0].material.map.image.data);
  assert.deepEqual(g.attributes.position.array,again.children[0].geometry.attributes.position.array);
  for(const mesh of root.children){
   for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
   const p=mesh.geometry.attributes.position;
   for(let i=0;i<p.count;i+=3){
    const [a,b,c]=[i,i+1,i+2].map(k=>new T.Vector3().fromBufferAttribute(p,k));
    assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-7);
   }
  }
  for(const kind of ['front-board','side-board','lid-board']){
   const parts=meta.members.filter(m=>m.kind===kind);assert.equal(parts.length,cfg.boards*(kind==='lid-board'?1:2));
   assert.ok(parts.every(m=>m.size.every(x=>x>0)));
  }
  assert.equal(meta.members.filter(x=>x.kind==='fastener').length,cfg.fasteners?12:0);
 }
});

test('one arena shares crate geometry and grain, with independent transforms; the next arena owns new resources',()=>{
 for(const tier of Object.keys(CRATE_TIERS)){
  const factory=createCrateFactory({tier}),a=factory({x:1,z:2}),b=factory({x:3,z:4}),next=createCrateFactory({tier})({x:5,z:6});
  assert.notEqual(a,b);assert.deepEqual(a.position.toArray(),[1,0,2]);assert.deepEqual(b.position.toArray(),[3,0,4]);
  a.position.x=99;assert.equal(b.position.x,3);
  assert.notEqual(a.userData.crate,b.userData.crate);
  for(let i=0;i<a.children.length;i++){
   assert.notEqual(a.children[i],b.children[i]);
   assert.equal(a.children[i].geometry,b.children[i].geometry);
   assert.equal(a.children[i].material,b.children[i].material);
   assert.notEqual(a.children[i].geometry,next.children[i].geometry);
  }
  assert.equal(a.children[0].material.map,b.children[0].material.map);
  assert.notEqual(a.children[0].material.map,next.children[0].material.map);
 }
});
