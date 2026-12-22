import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-casino/casino-floor/three.module.js';
import {createCathedralCave,SECTIONS} from '../dist-casino/casino-floor/cave-world.js';
function make(low=false){const scene=new THREE.Scene();return {scene,cave:createCathedralCave(scene,{seed:7,rings:56,sides:24,low,reducedMotion:true})};}
test('all authored sections maintain finite path, constrain, floor and water data',()=>{
 const {cave}=make();
 assert.equal(cave.sections,SECTIONS);assert.equal(cave.length,900);assert.equal(cave.samples.length,57);
 for(let i=0;i<=56;i++){const s=cave.samples[i],p=cave.teleport(i/56),c=cave.constrain(p);assert.ok([p.x,p.y,p.z,c.p.x,c.p.y,c.p.z,cave.floorAt(c.p,c.i),cave.waterLevelAt(c.i)].every(Number.isFinite));assert.ok(s.rx>0&&s.ry>0);assert.ok(Math.abs(s.T.dot(s.N))<1e-6);}
});
test('segmented wall contains the exact original number of facets, and identical adjacent boundaries',()=>{
 const {cave}=make(),rock=cave.group.children.filter(o=>o.isMesh&&o.material?.map&&o.material?.bumpMap);
 assert.equal(rock.length,2);assert.equal(rock.reduce((n,o)=>n+o.geometry.index.count/3,0),56*24*2);
 for(let i=0;i<rock.length;i++){
 const a=rock[i].geometry;for(const v of a.attributes.position.array)assert.ok(Number.isFinite(v));
 for(const v of a.attributes.normal.array)assert.ok(Number.isFinite(v));
 for(const v of a.attributes.uv.array)assert.ok(Number.isFinite(v));
 assert.ok(a.boundingSphere.radius>0);if(i){const prev=rock[i-1].geometry;for(const k of ['position','normal','uv']){const aa=a.attributes[k],bb=prev.attributes[k],size=(24+1)*aa.itemSize;assert.deepEqual(aa.array.slice(0,size),bb.array.slice(-size));}}
 }
});
test('original maps are deterministic, correct color spaces, scaled by device tier',()=>{
 const A=make(),B=make(),L=make(true);const mat=x=>x.cave.group.children.find(o=>o.material?.bumpMap).material;
 const a=mat(A),b=mat(B),l=mat(L);assert.equal(a.map.colorSpace,THREE.SRGBColorSpace);assert.equal(a.bumpMap.colorSpace,THREE.NoColorSpace);assert.equal(a.roughnessMap,a.bumpMap);
 assert.equal(a.map.image.width,512);assert.equal(l.map.image.width,256);assert.deepEqual(a.map.image.data,b.map.image.data);assert.equal(a.map.generateMipmaps,true);
});
test('light count fixed for all stops; reduced motion holds water time',()=>{
 for(const low of [false,true]){
 const {cave}=make(low),points=cave.group.children.filter(o=>o.isPointLight),spots=cave.group.children.filter(o=>o.isSpotLight);
 assert.equal(points.length,low?2:3);assert.equal(spots.length,1);
 const water=cave.group.children.find(o=>o.material?.uniforms?.time);assert.ok(water);cave.update(1);assert.equal(water.material.uniforms.time.value,0);
 for(let i=0;i<=10;i++){cave.prepareView(cave.teleport(i/10));for(const l of [...points,...spots])assert.ok([l.position.x,l.position.y,l.position.z,l.intensity,l.distance].every(Number.isFinite));}
 }
});
test('ordinary mode advances water time without changing collision or stop positions',()=>{
 const scene=new THREE.Scene(),c=createCathedralCave(scene,{seed:7,rings:56,sides:24});
 const s=c.teleport(.55).clone(),water=c.group.children.find(o=>o.material?.uniforms?.time);c.update(.25);assert.equal(water.material.uniforms.time.value,.25);assert.deepEqual(c.teleport(.55).toArray(),s.toArray());
});
