import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildPalm,PALM_TIERS} from '../public/the-don/environment-palm.js';
const triangleCount=m=>m.geometry.index.count/3;
const getV=(m,i)=>new T.Vector3().fromBufferAttribute(m.geometry.attributes.position,i);
test('original palm is grounded, wound outward and stems start inside the continuous trunk crown (both tiers)',t=>{
 for(const low of [false,true]){
  const tree=buildPalm({x:31.15,z:-11.4,low});
  const [trunk,crown]=tree.children,cfg=PALM_TIERS[low?'mobile':'high'],bounds=new T.Box3().setFromObject(tree,true);
  assert.equal(tree.children.length,2);assert.equal(tree.position.x,31.15);assert.equal(tree.position.z,-11.4);
  assert.ok(Math.abs(bounds.min.y+.075)<1e-6); // arena surface -0.06, 1.5 cm nominal embed
  assert.ok(bounds.max.y>5 && bounds.max.y<6.3);
  assert.equal(trunk.geometry.index.count/3,2*cfg.sides*(cfg.rings+1));
  const pos=trunk.geometry.attributes.position,idx=trunk.geometry.index;
  for(let i=0;i<idx.count;i+=3){
   const a=getV(trunk,idx.getX(i)),b=getV(trunk,idx.getX(i+1)),c=getV(trunk,idx.getX(i+2));
   const normal=b.clone().sub(a).cross(c.clone().sub(a));assert.ok(normal.length()>1e-7);
   if(i<cfg.rings*cfg.sides*6){
    const mid=a.clone().add(b).add(c).multiplyScalar(1/3),height=(mid.y+.075)/4.575;
    const outward=new T.Vector3(mid.x-.27*height*height,0,mid.z+.12*height*height);
    assert.ok(normal.dot(outward)>0);
   }
  }
  const tip=new T.Vector3(.27,4.5,-.12);
  assert.equal(tree.userData.palm.anchors.length,cfg.fronds);
  for(const p of tree.userData.palm.anchors)assert.ok(tip.distanceTo(new T.Vector3(...p))<.09);
  for(const m of [trunk,crown]){
   assert.equal(m.material.metalness,0);assert.ok(m.material.roughness>=.8);
   assert.equal(m.material.vertexColors,true);assert.equal(m.material.map,null);
   assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
  }
  const triangles=tree.children.reduce((a,m)=>a+triangleCount(m),0);
  assert.ok(triangles<=(low?1250:3000));assert.equal(pos.count,(cfg.rings+1)*cfg.sides+2);
  t.diagnostic(JSON.stringify({tier:low?'mobile':'high',triangles,meshCount:2,fronds:cfg.fronds,pairs:cfg.pairs,height:bounds.max.y,width:bounds.max.x-bounds.min.x,depth:bounds.max.z-bounds.min.z,ground:bounds.min.y}));
 }
});
test('foliage has attached paired leaflets, nondegenerate triangles and deterministic geometry; quality is scoped to palm',()=>{
 for(const low of [false,true]){
  const tree=buildPalm({x:31,z:-10,low}),again=buildPalm({x:31,z:-10,low});
  const g=tree.children[1].geometry,cfg=PALM_TIERS[low?'mobile':'high'],p=g.attributes.position;
  assert.deepEqual(p.array,again.children[1].geometry.attributes.position.array);
  assert.equal(tree.rotation.y,again.rotation.y);
  const stride=(cfg.segments+1)*2+cfg.pairs*2*5;
  assert.equal(p.count,cfg.fronds*stride);
  for(let f=0;f<cfg.fronds;f++){
   const off=f*stride;
   const anchor=getV(tree.children[1],off).add(getV(tree.children[1],off+1)).multiplyScalar(.5);
   assert.ok(anchor.distanceTo(new T.Vector3(...tree.userData.palm.anchors[f]))<1e-6);
   for(let j=0;j<cfg.pairs;j++){
    const i=off+(cfg.segments+1)*2+j*10;
    assert.ok(getV(tree.children[1],i).distanceTo(getV(tree.children[1],i+5))<1e-6);
    assert.ok(getV(tree.children[1],i).distanceTo(getV(tree.children[1],i+4))<.7);
   }
  }
  for(let i=0;i<g.index.count;i+=3){
   const a=getV(tree.children[1],g.index.getX(i)),b=getV(tree.children[1],g.index.getX(i+1)),c=getV(tree.children[1],g.index.getX(i+2));
   assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-7);
  }
 }
});
