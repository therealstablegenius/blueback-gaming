/* Run: node --test tests/test-holler-westport-lamp.mjs [with repo runtime present] */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../public/the-holler/vendor/three.module.js';
import {routeAt,totalLength,routeStations} from '../public/the-holler/westport.js';
import {LAMP,lampTransform,lampSource,buildWestportLamps} from '../public/the-holler/westport-lamp.js';
const placements=[];
for(let d=8;d<totalLength;d+=21){
  const {point,dir,heading}=routeAt(d),side=Math.floor(d/21)%2?1:-1;
  const p=point.clone().addScaledVector(new T.Vector3(-dir.z,0,dir.x),side*5.5);
  placements.push({x:p.x,z:p.z,heading,side,lit:d<135,point});
}
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({a,b,e}));
const fixture=coarse=>{
  const root=new T.Group(),lights=[];
  const batches=buildWestportLamps(root,placements,(...args)=>{if(lights.length<6)lights.push(args)},coarse);
  return {root,batches,lights,triangles:batches.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0)};
};
test('existing route station count and projected distance',()=>{
  assert.equal(routeStations.length,4);near(totalLength,296.47,.08);
  assert.equal(placements.length,14);assert.equal(placements.filter(p=>p.lit).length,7);
});
test('every alternating fixture projects its 1.8288m arm toward the route',()=>{
  for(const p of placements){
    const q=lampSource(p),old=new T.Vector3(p.x,0,p.z);
    near(Math.hypot(q.x-p.x,q.z-p.z),LAMP.reach);
    near(q.y,LAMP.height-LAMP.sourceOffset);
    q.y=0;near(q.distanceTo(p.point),old.distanceTo(p.point)-LAMP.reach);
  }
});
test('nominal KCMO dimensional reference and proper rigid transforms',()=>{
  near(LAMP.height,27.5*.3048);near(LAMP.reach,6*.3048);
  for(const p of placements)near(lampTransform(p).determinant(),1);
});
for(const coarse of [false,true]){
  test(`ground base, lens, finite correctly sized geometry and normal lengths (${coarse?'touch':'desktop'})`,()=>{
    const {batches,triangles}=fixture(coarse);
    assert.equal(batches.length,2);
    const [body,lens]=batches.map(b=>b.geometry);
    near(body.boundingBox.min.y,LAMP.baseBottom);
    near(lens.boundingBox.min.y,LAMP.height);
    assert.ok(body.boundingBox.max.y<LAMP.height+.27);
    assert.ok(triangles<(coarse?5000:10000),triangles);
    for(const g of [body,lens]){
      const pos=g.attributes.position,n=g.attributes.normal;
      assert.equal(pos.count,n.count);
      for(let i=0;i<pos.count;i++){
        assert.ok(Number.isFinite(pos.getX(i))&&Number.isFinite(pos.getY(i))&&Number.isFinite(pos.getZ(i)));
        near(Math.hypot(n.getX(i),n.getY(i),n.getZ(i)),1,1e-4);
      }
    }
  });
}
test('preserves six-light cap and aligns emitting source with modeled lenses',()=>{
  const {lights}=fixture(false);assert.equal(lights.length,6);
  const lit=placements.filter(p=>p.lit);
  lights.forEach(([x,y,z,color,intensity,range],i)=>{
    const s=lampSource(lit[i]);near(x,s.x);near(y,s.y);near(z,s.z);
    assert.equal(color,0xc5cfb9);assert.equal(range,19);
    near(intensity/(y*y),140/(6.2*6.2));
  });
});
test('mobile reduction and scene-owned material/geometry lifecycle',()=>{
  const high=fixture(false),low=fixture(true);
  assert.ok(low.triangles<high.triangles*.6);
  for(const f of [high,low])for(const m of f.batches){
    let disposed=0;m.geometry.addEventListener('dispose',()=>disposed++);m.material.addEventListener('dispose',()=>disposed++);
    m.geometry.dispose();m.material.dispose();assert.equal(disposed,2);
  }
  console.log(JSON.stringify({poles:placements.length,oldMeshCalls:placements.length*3,afterMeshCalls:2,highTriangles:high.triangles,touchTriangles:low.triangles}));
});
test('empty placements create no geometries or lights',()=>{
 const root=new T.Group();assert.deepEqual(buildWestportLamps(root,[],()=>assert.fail()),[]);assert.equal(root.children.length,0);
});
