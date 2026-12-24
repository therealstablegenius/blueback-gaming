import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
const source=await readFile(new URL('../axiom0-casino/floor/fleet-ocean.js',import.meta.url));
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
