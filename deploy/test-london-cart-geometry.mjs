import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, symlink, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'london-cart-'));
const base=resolve(process.env.BB_DIST,'casino-floor');
const source=resolve(process.env.BB_AFTER);
const variant=process.env.CITY_ID||'ldn';
globalThis.location={search:'?city='+variant};
for(const f of ['three.module.js','truth-ave-atlas.js','truth-ave-city.js','london-nightmare-core.js'])
  await symlink(join(base,f),join(dir,f));
await copyFile(source,join(dir,'london-nightmare.js'));
const {NightmareWorld}=await import(pathToFileURL(join(dir,'london-nightmare.js')));
const THREE=await import(pathToFileURL(join(base,'three.module.js')));
const {CITY}=await import(pathToFileURL(join(base,'truth-ave-city.js')));
globalThis.document={createElement(){return {getContext(){return {measureText:()=>({width:340}),fillRect(){},strokeRect(){},fillText(){}};}};}};
const create=()=>{
 const world=Object.create(NightmareWorld.prototype);
 world.scene=new THREE.Scene();world.light=new THREE.PointLight();world.run={active:{s:{kind:'cart',x:0,z:0},nodes:[],foes:[]},fold:{southZ:0}};
 world.build();
 return world;
};
const checkClose=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const meshes=w=>w.prop.children.filter(o=>o.userData.cartChassis);
function boxes(mesh){
 const m=new THREE.Matrix4(),v=new THREE.Vector3();
 return Array.from({length:mesh.count},(_,i)=>{
  mesh.getMatrixAt(i,m);const box=new THREE.Box3();const attr=mesh.geometry.attributes.position;
  for(let j=0;j<attr.count;j++)box.expandByPoint(v.fromBufferAttribute(attr,j).applyMatrix4(m));
  return box;
 });
}
test('original cart body, canopy, uprights and vendor transforms preserved',()=>{
 const w=create(); assert.equal(CITY.id,variant);
 const original=w.prop.children.filter(o=>!o.userData.cartChassis);
 assert.equal(original.length,9);
 assert.deepEqual(original[0].position.toArray(),[0,1,0]);assert.deepEqual(original[0].scale.toArray(),[3,1.2,1.6]);
 assert.deepEqual(original[1].position.toArray(),[0,3,0]);assert.deepEqual(original[1].scale.toArray(),[3.4,.16,2]);
 w.clear();
});
test('four tires on floor; wheel dimensions and canopy footprint',()=>{
 const w=create();if(variant!=='ldn'){assert.equal(meshes(w).length,0);w.clear();return;}
 const tires=w.prop.getObjectByName('london-cart-tires'); assert.equal(tires.count,4);
 for(const b of boxes(tires)){checkClose(b.min.y,0);checkClose(b.max.y,.6);assert.ok(b.min.x>=-1.7&&b.max.x<=1.7&&b.min.z>=-1&&b.max.z<=1);}
 assert.equal(tires.material.metalness,0);assert.equal(tires.material.roughness,.88);w.clear();
});
test('axles join both tires, hubs seated, frame bridges axle and original body',()=>{
 const w=create();if(variant!=='ldn'){assert.equal(meshes(w).length,0);w.clear();return;}
 const [tires,metal,frame]=meshes(w).map(boxes);assert.equal(metal.length,6);assert.equal(frame.length,2);
 for(const k of [0,1]){const ax=metal[k*3];assert.ok(ax.intersectsBox(tires[k*2])&&ax.intersectsBox(tires[k*2+1]));for(const rail of frame)assert.ok(ax.intersectsBox(rail));}
 for(const k of [0,1]){assert.ok(metal[k*3+1].intersectsBox(tires[k*2]));assert.ok(metal[k*3+2].intersectsBox(tires[k*2+1]));}
 const body=new THREE.Box3().setFromObject(w.prop.children[0],true);for(const rail of frame)assert.ok(body.intersectsBox(rail));
 w.clear();
});
test('static batch budget, repeated disposal, no shared geometry disposal',()=>{
 const w=create();let disposed=0;
 const batch=meshes(w);if(variant==='ldn'){
  assert.equal(batch.length,3);assert.equal(batch.reduce((a,m)=>a+m.count*m.geometry.index.count/3,0),584);
  batch.forEach(m=>m.addEventListener('dispose',()=>disposed++));
 }
 const old=w.stage;w.clear();assert.equal(old.parent,null);assert.equal(disposed,batch.length);
 w.build();assert.equal(meshes(w).length,batch.length);w.clear();
});
test.after(async()=>{await rm(dir,{recursive:true,force:true});});
