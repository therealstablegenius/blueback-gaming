import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
const source=await readFile(process.env.FLEET_MODEL_SOURCE || new URL('../axiom0-casino/floor/fleet-ocean.js',import.meta.url));
const {createFleetLinerGeometry,createFleetLiners,createFleetOcean,fleetRipplePixels}=await import('data:text/javascript;base64,'+source.toString('base64'));
const g=createFleetLinerGeometry(THREE), p=g.attributes.position, n=g.attributes.normal;
assert.ok(p.count>500&&p.count<6000);
assert.ok(g.index.count/3<4000);
assert.ok([...p.array,...n.array,...g.attributes.color.array].every(Number.isFinite));
assert.deepEqual([g.boundingBox.min.x,g.boundingBox.max.x].map(x=>+x.toFixed(1)),[-13.1,14]);
const v=i=>new THREE.Vector3().fromBufferAttribute(p,i);
for(let i=0;i<g.index.count;i+=3){
 const [a,b,c]=[0,1,2].map(k=>v(g.index.array[i+k]));
 assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-6,'degenerate triangle '+i/3);
}
const tex=fleetRipplePixels();assert.equal(tex.length,65536);assert.deepEqual(tex,fleetRipplePixels());
assert.ok(new Set(tex.filter((_,i)=>i%4===0)).size>50);assert.ok(tex.every((v,i)=>i%4!==3||v===255));
for(const compact of [false,true]){
 const list=createFleetLiners(THREE,compact),{water,sky}=createFleetOcean(THREE,{value:0},compact);
 assert.equal(list.length,3);assert.ok(list.every(s=>s.children[0].geometry===list[0].children[0].geometry&&s.children[0].material===list[0].children[0].material));
 assert.equal(water.geometry.index.count/3,compact?1568:4608);
 assert.equal(water.material.uniforms.ripple.value.image.data.length,65536);
 assert.equal(sky.material.side,THREE.BackSide);
 console.log(JSON.stringify({compact,shipTriangles:g.index.count/3,shipVertices:p.count,waterTriangles:water.geometry.index.count/3,skyTriangles:sky.geometry.index.count/3,textureBytes:tex.length}));
}


// Probe actual triangle intersections of each lower deck and the overlying
// deckhouse underside, in local model space, for every shared liner/tier.
// A downward-facing underside higher than its supporting roof is a visible gap.
const interfaces=[
  {name:'hull/first',roof:[2.90,3.35],base:[2.88,3.37],xs:[-8,-5,-2,0,2,5,8],zs:[-.8,-.4,0,.4,.8]},
  {name:'first/second',roof:[4.369,4.371],base:[4.35,4.47],xs:[-7,-5,-2,0,2,5,7],zs:[-.8,-.4,0,.4,.8]},
  {name:'second/third',roof:[5.429,5.431],base:[5.41,5.53],xs:[-6,-4,-2,0,2,4,6],zs:[-.8,-.4,0,.4,.8]},
  {name:'third/fourth',roof:[6.449,6.451],base:[6.43,6.55],xs:[-5,-3,-1,0,1,3,5],zs:[-.8,-.4,0,.4,.8]},
  {name:'fourth/bridge',roof:[7.419,7.421],base:[7.40,7.48],xs:[4,4.5,5,5.5,6],zs:[-.6,-.3,0,.3,.6]},
];
const result={probes:0,unsupported:0,maxGap:0,minOverlap:Infinity,interfaces:{}};
for(const compact of [false,true]){
  const liners=createFleetLiners(THREE,compact);
  for(const liner of liners){
    const m=liner.children[0];
    m.material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
    liner.updateMatrixWorld(true);
    for(const i of interfaces) for(const x of i.xs)for(const z of i.zs){
      const origin=m.localToWorld(new THREE.Vector3(x,15,z));
      const ray=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0));
      const hits=ray.intersectObject(m,false).map(h=>({y:m.worldToLocal(h.point.clone()).y,ny:h.face.normal.y}));
      const roof=hits.find(h=>h.ny>.8&&h.y>=i.roof[0]-1e-6&&h.y<=i.roof[1]+1e-6);
      const base=hits.find(h=>h.ny<-.8&&h.y>=i.base[0]-1e-6&&h.y<=i.base[1]+1e-6);
      assert.ok(roof&&base,`missing actual roof/base triangles ${i.name} ${x},${z}`);
      const gap=base.y-roof.y, q=result.interfaces[i.name]??={probes:0,unsupported:0,maxGap:0,minOverlap:Infinity};
      for(const t of [result,q]){
        t.probes++;if(gap>1e-3)t.unsupported++;
        t.maxGap=Math.max(t.maxGap,gap);
        t.minOverlap=Math.min(t.minOverlap,-gap);
      }
    }
  }
}
console.log(JSON.stringify(result));
assert.equal(result.probes,990);
assert.equal(result.unsupported,0,'visible deckhouse separation > 1 mm');
assert.ok(result.minOverlap>=.01499,'support must embed 15 mm (float tolerance)');
