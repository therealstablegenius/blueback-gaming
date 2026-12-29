import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Use the built casino-floor staging directory containing the exact pinned three,
// or a source snapshot with its own r170 three.module.js.
const floor = resolve(process.env.ESTATES_FLOOR || 'dist-casino/casino-floor');
const load = p => import(pathToFileURL(resolve(floor,p)));
const THREE = await load('three.module.js');
const { buildWaterTrough, TROUGH_SPEC, buildField, buildTractor } = await load('estate-farm-world.js');
const { doCheck, farmOf } = await load('estate-farm.js');
const close = (a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const cast = (mesh, origin, dir) => {
  mesh.updateMatrixWorld(true);
  const hit = new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...dir)).intersectObject(mesh,false)[0];
  assert.ok(hit,'ray missed');return hit.point;
};
const tris = mesh => mesh.geometry.index.count / 3;
for (const low of [false,true]) {
  const group = buildWaterTrough({low});
  const [shell,water] = group.children;
  test(`${low?'mobile':'high'} exterior metric envelope and ground contact`,()=>{
    assert.equal(group.children.length,2);
    const bounds=new THREE.Box3().setFromObject(group);
    close(bounds.min.x,-2);close(bounds.max.x,2);close(bounds.min.y,0);close(bounds.max.y,.8);close(bounds.min.z,-.6);close(bounds.max.z,.6);
    assert.equal(shell.castShadow,true);assert.equal(water.receiveShadow,true);
  });
  test(`${low?'mobile':'high'} hollow sealed basin, water freeboard and wall containment`,()=>{
    close(cast(shell,[0,2,0],[0,-1,0]).y,.09); // old solid block would hit .8
    close(cast(water,[0,2,0],[0,-1,0]).y,TROUGH_SPEC.waterY);
    close(TROUGH_SPEC.height-TROUGH_SPEC.waterY,.1);
    const zHit=cast(shell,[0,.7,0],[0,0,1]).z;
    const wBox=water.geometry.boundingBox;
    assert.ok(wBox.max.z-zHit > 0 && wBox.max.z-zHit < .0021,'water seam overlap');
    assert.ok(zHit>0 && zHit<.6);
    close(cast(shell,[0,-1,0],[0,1,0]).y,0);
  });
  test(`${low?'mobile':'high'} closed manifold shell, finite nondegenerate geometry, PBR and tier budget`,()=>{
    const g=shell.geometry, p=g.attributes.position, n=g.attributes.normal, edges=new Map();
    for(let i=0;i<p.count;i++) assert.ok([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite));
    for(let j=0;j<g.index.count;j+=3){
      const a=g.index.getX(j),b=g.index.getX(j+1),c=g.index.getX(j+2);
      const v=i=>new THREE.Vector3().fromBufferAttribute(p,i);
      assert.ok(v(b).sub(v(a)).cross(v(c).sub(v(a))).lengthSq()>1e-14,'degenerate triangle');
      for(const [u,w] of [[a,b],[b,c],[c,a]]){const key=[u,w].sort((a,b)=>a-b).join(':');edges.set(key,(edges.get(key)||0)+1);}
    }
    assert.ok([...edges.values()].every(x=>x===2),'open/nonmanifold shell edge');
    assert.ok(tris(shell)+tris(water)<= (low?500:1000));
    assert.equal(shell.material.isMeshStandardMaterial,true);
    assert.equal(water.material.metalness,0);
    assert.ok(water.material.roughness<shell.material.roughness);
    console.log(JSON.stringify({tier:low?'mobile':'high',triangles:tris(shell)+tris(water),uniqueEdges:edges.size,drawBatches:2,freeboardM:.1}));
  });
}
test('existing field/tractor builders remain usable',()=>{
  assert.equal(typeof buildField().userData.paint,'function');
  const t=buildTractor();assert.equal(t.userData.wheels.length,4);t.userData.setTool('plow');assert.ok(t.userData.tools.plow.visible&&!t.userData.tools.plant.visible);
});
test('existing horse care idempotence and local play-credit preservation',()=>{
  const save={afk:250},time=Date.UTC(2026,11,28,15);
  const first=doCheck(save,'kc','horses',time);assert.equal(first.already,false);
  const content=farmOf(save,'kc',time).content;
  assert.equal(doCheck(save,'kc','horses',time).already,true);assert.equal(farmOf(save,'kc',time).content,content);
  assert.equal(save.afk,250);
});
