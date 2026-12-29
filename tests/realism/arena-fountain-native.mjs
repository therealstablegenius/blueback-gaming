import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as THREE from 'three';

const path='axiom0-casino/floor/killa-city.js', base='26e9d8355c2e000f3901b760a326d3f97c985150';
const before=execFileSync('git',['show',base+':'+path],{encoding:'utf8'});
const after=readFileSync(path,'utf8');
const extract=s=>{
  const a=s.indexOf('  // City of Fountains:'),b=s.indexOf('  // streetlights: sodium',a);
  assert.ok(a>=0&&b>a); return s.slice(a,b);
};
assert.equal(before.replace(extract(before),''),after.replace(extract(after),''),'all unrelated code identical');
const capture=(s,LOW,enabled)=>{
  const scene=new THREE.Scene(), colliders=[], signs=[], swaps=[], FOUNTAIN={x:-16,z:34};
  const window={};
  const sign=(...args)=>signs.push(args);
  const paseoFountain=(sc,x,z,r,hide)=>{swaps.push({sc,x,z,r,hide});return Promise.resolve(true);};
  new Function('THREE','LOW','FOUNTAIN','scene','colliders','sign','kitOn','paseoFountain','window',extract(s))(THREE,LOW,FOUNTAIN,scene,colliders,sign,()=>enabled,paseoFountain,window);
  scene.updateMatrixWorld(true);
  return {scene,colliders,signs,swaps};
};
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-5,msg+': '+a+' vs '+b);
const hit=(meshes,dx,dz)=>{
  const r=new THREE.Raycaster(new THREE.Vector3(-16+dx,8,34+dz),new THREE.Vector3(0,-1,0));
  const h=r.intersectObjects(meshes,false)[0];
  assert.ok(h,'ray must intersect'); return h;
};
const rows=[];
for (const low of [false,true]) for (const enabled of [false,true]) {
  const a=capture(before,low,enabled),b=capture(after,low,enabled);
  const [oldBasin,oldWater,oldJet]=a.scene.children, [body,water,jet]=b.scene.children;
  assert.equal(a.scene.children.length,3); assert.equal(b.scene.children.length,3);
  assert.deepEqual(a.colliders,b.colliders); assert.deepEqual(a.signs,b.signs);
  assert.deepEqual(water.position.toArray(),oldWater.position.toArray());
  assert.deepEqual(jet.position.toArray(),oldJet.position.toArray());
  assert.equal(body.material.roughness,oldBasin.material.roughness);
  assert.equal(body.material.color.getHex(),oldBasin.material.color.getHex());
  const pts=body.geometry.attributes.position;
  for(let i=0;i<pts.count;i++) assert.ok(Number.isFinite(pts.getX(i))&&Number.isFinite(pts.getY(i))&&Number.isFinite(pts.getZ(i)));
  const box=new THREE.Box3().setFromObject(body);
  near(box.min.y,0,'ground contact'); near(box.max.y,.9,'rim unchanged');
  near(box.max.x+16,3.4,'outer radius'); near(box.max.z-34,3.4,'outer radius');
  for (const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1.5,1.5]]) {
    const old=hit([oldBasin,oldWater],dx,dz),next=hit([body,water],dx,dz);
    assert.equal(old.object,oldBasin); near(old.point.y,.9,'old water hidden by stone');
    assert.equal(next.object,water); near(next.point.y,.82,'new water exposed');
    near(hit([body],dx,dz).point.y,.2,'recessed floor');
  }
  for(const [dx,dz] of [[3.05,0],[-3.05,0],[0,3.05],[0,-3.05]])near(hit([body,water],dx,dz).point.y,.9,'retained rim');
  assert.equal(body.geometry.type,'LatheGeometry');
  const oldTriangles=oldBasin.geometry.index.count/3,newTriangles=body.geometry.index.count/3;
  assert.equal(oldTriangles,128);assert.equal(newTriangles,low?256:512);
  assert.equal(a.swaps.length,enabled?1:0);assert.equal(b.swaps.length,enabled?1:0);
  if(enabled){assert.deepEqual(b.swaps[0].hide,b.scene.children);assert.deepEqual([b.swaps[0].x,b.swaps[0].z,b.swaps[0].r],[-16,34,3.2]);}
  rows.push({low,enabled,oldTriangles,newTriangles,centerSamples:6,rimSamples:4,floorM:0.2,waterM:0.82,rimM:0.9,bodyMeshes:1});
}
console.log(JSON.stringify({rows},null,2));
