// CPU-only geometry/material and optional exact-original parity checks.
// Run after npm run build:casino; optional CAVE_BASELINE=1 uses local
// dist-casino/casino-floor/cave-world-baseline.mjs (copied from original).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-casino/casino-floor/three.module.js';
import { createCathedralCave } from '../dist-casino/casino-floor/cave-world.js';
const setup=(factory,low,reducedMotion=false)=>factory(new THREE.Scene(),{seed:7,low,reducedMotion});
const spires=(c,low)=>c.group.children.filter(x=>x.isInstancedMesh&&x.geometry.attributes.position.count===7*((low?7:11)+1));
const count=(a)=>a.reduce((n,x)=>n+x.count,0);
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
for(const low of [false,true])test(`closed, smooth, banded dripstone ${low?'low':'high'}; shared instance/material budget`,()=>{
  const c=setup(createCathedralCave,low),a=spires(c,low),g=a[0].geometry,m=a[0].material,sides=low?7:11,n=g.attributes.normal;
  assert.equal(count(a),520);assert.ok(a.every(o=>o.geometry===g&&o.material===m));
  assert.equal(g.attributes.position.count,7*(sides+1));assert.equal(g.attributes.uv.count,n.count);assert.equal(g.attributes.color.count,n.count);
  assert.equal(g.index.count/3,12*sides+sides-2);
  let min=1,max=0;
  for(let i=0;i<n.count;i++){
    close(Math.hypot(n.getX(i),n.getY(i),n.getZ(i)),1);
    const r=g.attributes.color.getX(i);min=Math.min(min,r);max=Math.max(max,r);
  }
  assert.ok(min>.35&&max<1&&max-min>.25);
  for(let i=0;i<7;i++){
    const f=i*(sides+1),l=f+sides;
    for(const attr of [g.attributes.position,n,g.attributes.color]){close(attr.getX(f),attr.getX(l));close(attr.getY(f),attr.getY(l));close(attr.getZ(f),attr.getZ(l));}
    close(g.attributes.uv.getX(f),0);close(g.attributes.uv.getX(l),1);
  }
  const tip=6*(sides+1),ids=g.index.array;
  for(let k=12*sides*3;k<ids.length;k+=3){
    assert.ok(ids[k]>=tip&&ids[k+1]>=tip&&ids[k+2]>=tip);
    const a=new THREE.Vector3().fromBufferAttribute(g.attributes.position,ids[k]);
    const b=new THREE.Vector3().fromBufferAttribute(g.attributes.position,ids[k+1]);
    const d=new THREE.Vector3().fromBufferAttribute(g.attributes.position,ids[k+2]);
    assert.ok(b.sub(a).cross(d.sub(a)).y>0,'tip winding points up');
  }
  assert.equal(m.vertexColors,true);assert.equal(m.metalness,0);
  const rock=c.group.children.find(o=>o.isMesh&&o.material.map);
  if(low){assert.equal(m.bumpMap,null);assert.equal(m.roughnessMap,null);}
  else {assert.equal(m.bumpMap,rock.material.bumpMap);assert.equal(m.roughnessMap,rock.material.roughnessMap);assert.equal(m.bumpMap.colorSpace,THREE.NoColorSpace);}
  console.log(low?'low':'high','clusters',a.length,'instances',count(a),'triangles/instance',g.index.count/3,'color range',min.toFixed(3),max.toFixed(3));
});
test('reduced motion retains static water; normal mode advances same shader clock',()=>{
  for(const quiet of [false,true]){
    const cave=setup(createCathedralCave,true,quiet),water=cave.group.children.find(x=>x.material?.isShaderMaterial);
    cave.update(.75);close(water.material.uniforms.time.value,quiet?0:.75);
  }
});
if(process.env.CAVE_BASELINE==='1'){
  const {createCathedralCave:original}=await import('../dist-casino/casino-floor/cave-world-baseline.mjs');
  for(const low of [false,true])test(`exact original parity, ${low?'low':'high'}`,()=>{
    const before=setup(original,low),after=setup(createCathedralCave,low),a=spires(before,low),b=spires(after,low);
    assert.equal(before.group.children.length,after.group.children.length);assert.equal(a.length,b.length);assert.equal(count(a),count(b));
    assert.equal(a[0].geometry.attributes.position.count,b[0].geometry.attributes.position.count);
    for(let i=0;i<a.length;i++){
      assert.deepEqual(a[i].instanceMatrix.array,b[i].instanceMatrix.array);
      assert.deepEqual(a[i].instanceColor.array,b[i].instanceColor.array);
    }
    const oldMeshes=before.group.children.filter(o=>o.isMesh&&!a.includes(o)),newMeshes=after.group.children.filter(o=>o.isMesh&&!b.includes(o));
    assert.equal(oldMeshes.length,newMeshes.length);
    for(let i=0;i<oldMeshes.length;i++){
      assert.deepEqual(oldMeshes[i].geometry.attributes.position.array,newMeshes[i].geometry.attributes.position.array);
      if(oldMeshes[i].geometry.index)assert.deepEqual(oldMeshes[i].geometry.index.array,newMeshes[i].geometry.index.array);
    }
    for(const t of [.01,.02,.20,.38,.55,.75,.86,.99]){
      const p=before.teleport(t),q=after.teleport(t);assert.deepEqual(p.toArray(),q.toArray());
      const qa=before.constrain(p),qb=after.constrain(q);assert.equal(qa.i,qb.i);assert.deepEqual(qa.p.toArray(),qb.p.toArray());
      close(before.floorAt(p,qa.i),after.floorAt(q,qb.i));close(before.waterLevelAt(qa.i),after.waterLevelAt(qb.i));
      before.prepareView(p);after.prepareView(q);
      const lights=c=>c.group.children.filter(o=>o.isLight).map(o=>[o.position.toArray(),o.intensity,o.distance,o.color.getHex()]);
      assert.deepEqual(lights(before),lights(after));
    }
    console.log('before → after',low?'low':'high','triangles/instance',a[0].geometry.index.count/3,'→',b[0].geometry.index.count/3,'instances',count(a),'groups',a.length,'scene children',before.group.children.length);
  });
}
