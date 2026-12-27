/** Exact shop function from the before and candidate source, rendered with pinned Three r170.
 * Run from repo root: node --test docs/realism-evidence/2026-12-26-ledger-gas-go/check.mjs
 * Set BASE_SOURCE to a file produced by git show <parent>:axiom0-casino/floor/stl-landmarks.js.
 * Label sprites are deliberately replaced with inert objects; no browser or navigation asserted.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { CITIES } from '../../../axiom0-casino/floor/truth-ave-city.js';
import { makeGeodesic } from '../../../axiom0-casino/floor/truth-ave-core.js';
import { localCityWays } from '../../../axiom0-casino/floor/local-city-streets.js';
import { siteRedirect } from '../../../src/site-assets.ts';
const PATH='axiom0-casino/floor/stl-landmarks.js';
const base=process.env.BASE_SOURCE?readFileSync(process.env.BASE_SOURCE,'utf8'):execFileSync('git',['show','c54cb4338a5fbcc3d0813129f242d8aa22d1b2a6:'+PATH],{encoding:'utf8'});
const next=readFileSync(PATH,'utf8');
const extract = s => s.slice(s.indexOf('export function shop('),s.indexOf('/** Builds every St. Louis set piece.')).replace('export function','function');
const labelSprite = text => { const o=new THREE.Object3D();o.name=text;return o; };
function compile(s) { return new Function('THREE','labelSprite',extract(s)+'\nreturn shop;')(THREE,labelSprite); }
const before=compile(base), after=compile(next);
const atlasSource=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
const boxFn=new Function('THREE', 'return function'+atlasSource.slice(atlasSource.indexOf('  _box(x, y, z,' )+6,atlasSource.indexOf('\n  _buildLandmarks()')).trimEnd())(THREE);
function scene(fn,p,f) { const atlas={worldGroup:new THREE.Group(), colliders:[], keepClear:[],addCollider(c){this.colliders.push(c)},_box:boxFn};fn(atlas,p,f);atlas.worldGroup.updateMatrixWorld(true);return atlas; }
const vec = (x,y,z)=>new THREE.Vector3(x,y,z);
const instances=(mesh)=>{const a=[];for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){const m=new THREE.Matrix4();if(mesh.isInstancedMesh)mesh.getMatrixAt(i,m);m.premultiply(mesh.matrixWorld);a.push({mesh,m});}return a;};
function box(i) { return new THREE.Box3().setFromBufferAttribute(i.mesh.geometry.attributes.position).applyMatrix4(i.m); }
function boxes(a,name) { return instances(a.worldGroup.getObjectByName('gas-go-'+name)).map(box); }
const c=(b)=>b.getCenter(vec(0,0,0));
const size=b=>b.getSize(vec(0,0,0));
const near=(a,b,eps=.001)=>assert.ok(Math.abs(a-b)<=eps,`${a} vs ${b}`);
const overlap=(a,b,axis)=>Math.min(a.max[axis],b.max[axis])-Math.max(a.min[axis],b.min[axis]);
const gasCities=['stl','como','jc'];
function site(id) {const city=CITIES[id], f=city.set.shops.find(f=>f.kind==='gas');assert.ok(f);return {f,p:makeGeodesic(city.anchor).toMeters(f.lat,f.lon)};}
function summary(a) {const meshes=a.worldGroup.children.filter(m=>m.isMesh);return {draws:meshes.length,triangles:meshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1),0),textures:meshes.filter(m=>m.material.map).length};}
function sign(a){return a.worldGroup.children.map(m=>({name:m.name,position:m.position.toArray(),rotation:m.rotation.toArray(),scale:m.scale.toArray(),geometry:m.geometry?.parameters,material:m.material&&[m.material.color.getHex(),m.material.roughness,m.material.metalness,m.material.emissive?.getHex(),m.material.emissiveIntensity]}));}
const metrics=[];
test('three exact routed ledger profiles, one fictional gas shop each; keep real route and source road clearance',()=>{
 const expected={stl:'/st-louis',como:'/columbia',jc:'/jefferson-city'};
 for(const id of gasCities){const city=CITIES[id], {f,p}=site(id);assert.equal(city.set.shops.filter(s=>s.kind==='gas').length,1);assert.equal(siteRedirect(expected[id]),'/casino-floor/truth-ave.html?city='+id); assert.equal(f.name,"HOWARD'S GAS & GO");assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z));}
 const {p}=site('jc'), geo=makeGeodesic(CITIES.jc.anchor);
 const distances=localCityWays.jc.flatMap(([,name,pts])=>pts.slice(1).map((b,i)=>{const a=pts[i],A=geo.toMeters(a[1],a[0]),B=geo.toMeters(b[1],b[0]),dx=B.x-A.x,dz=B.z-A.z,t=Math.max(0,Math.min(1,((p.x-A.x)*dx+(p.z-A.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-A.x-t*dx,p.z-A.z-t*dz);}));
 assert.ok(Math.min(...distances)>=11);
});
test('only original gas branch changed; every other authored shop is identical including London',()=>{
 const start="  } else if (f.kind === 'gas')",end="  } else if (f.kind === 'liquorlaw')";
 const withoutGas=s=>s.slice(0,s.indexOf(start))+s.slice(s.indexOf(end));
 assert.equal(withoutGas(base).trim(),withoutGas(next).trim());let count=0;
 for(const city of Object.values(CITIES))for(const f of [...(city.set?.food??[]),...(city.set?.shops??[])]) if(f.kind!=='gas'){
  const p=makeGeodesic(city.anchor).toMeters(f.lat,f.lon), a=scene(before,p,f), b=scene(after,p,f);assert.deepEqual(sign(a),sign(b));assert.deepEqual(a.colliders,b.colliders);assert.deepEqual(a.keepClear,b.keepClear);count++;
 }
 console.log('non-gas shop parity:',count);
});
test('original island/face/nozzle contacts, no footprint or collision changes, bounded geometry on every station',()=>{
 for(const id of gasCities){
  const {f,p}=site(id), a=scene(before,p,f), b=scene(after,p,f);
  assert.deepEqual(a.colliders,b.colliders);assert.deepEqual(a.keepClear,b.keepClear);
  const body=boxes(b,'cabinet'), island=boxes(b,'island'), steel=boxes(b,'steel'), panels=boxes(b,'panel'), displays=boxes(b,'display');
  assert.equal(body.length,2);assert.equal(island.length,2);assert.equal(panels.length,4);assert.equal(displays.length,4);
  for(let i=0;i<2;i++){const B=body[i],I=island[i],S=steel[2*i];near(B.min.y,.14);near(I.max.y,.14);near(I.min.y,-.02);near(size(B).x,.8);near(size(B).y,1.6);near(size(B).z,.6);assert.ok(overlap(S,B,'y')>.10);assert.ok(overlap(S,I,'y')>.019);
   for(let j=2*i;j<2*i+2;j++){const P=panels[j],D=displays[j];assert.ok(overlap(B,P,'z')>.019);assert.ok(overlap(P,D,'z')>.007);assert.ok(overlap(P,D,'x')>.43);assert.ok(overlap(P,D,'y')>.21);}
  }
  const hoses=b.worldGroup.children.filter(m=>m.name==='gas-go-hose');assert.equal(hoses.length,2);
  for(let i=0;i<2;i++){const h=hoses[i],g=h.geometry, pos=g.attributes.position, B=body[i], N=steel[2*i+1];
   for(let r=0;r<7;r++){const v0=vec(0,0,0).fromBufferAttribute(pos,r).applyMatrix4(h.matrixWorld),v1=vec(0,0,0).fromBufferAttribute(pos,pos.count-7+r).applyMatrix4(h.matrixWorld);assert.ok(B.clone().expandByScalar(.001).containsPoint(v0),'hose start embedded');assert.ok(N.clone().expandByScalar(.001).containsPoint(v1),'hose end embedded');}
  }
  for(const m of b.worldGroup.children.filter(m=>m.name.startsWith('gas-go-')))for(const inst of instances(m)){const B=box(inst);assert.ok(B.min.x>=p.x-7&&B.max.x<=p.x+7);assert.ok(B.min.z>=p.z+6&&B.max.z<=p.z+13);assert.ok(B.min.y>=-.021&&B.max.y<5.1);assert.ok(Number.isFinite(B.min.x));}
  const old=summary(a),n=summary(b);assert.equal(n.textures,old.textures);assert.ok(n.triangles-old.triangles<=640);assert.ok(n.draws-old.draws<=5);
  metrics.push({id,baseline:old,candidate:n,oldFaces:0,newFaces:panels.length,oldIslands:0,newIslands:island.length,hoseEndpointVerticesVerified:28});
 }
 console.log(JSON.stringify(metrics,null,2));
});
test('materials and quality compatibility: primitive Three standard materials only, no textures or new APIs',()=>{
 const {f,p}=site('stl'),a=scene(after,p,f);
 for(const name of ['island','cabinet','steel','panel','display']){const m=a.worldGroup.getObjectByName('gas-go-'+name);assert.ok(m.isInstancedMesh&&m.material.isMeshStandardMaterial);assert.ok(m.material.roughness>=0&&m.material.roughness<=1);assert.ok(m.material.metalness>=0&&m.material.metalness<=1);assert.equal(m.material.map,null);}
});
// Optional matched CPU geometry image; no WebGL, no text-sprite render or gameplay claims.
if(process.env.RENDER_PAIR){
 const p={x:0,z:0},f=site('stl').f,cam=new THREE.PerspectiveCamera(49,560/360,.1,100);
 cam.position.set(11,3.6,21);cam.lookAt(0,2.2,5.5);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 const L=vec(.4,.9,.65).normalize();
 function project(atlas,shift){
  const tris=[];
  for(const mesh of atlas.worldGroup.children.filter(m=>m.isMesh))for(const {m} of instances(mesh)){
   const g=mesh.geometry, pos=g.attributes.position, idx=g.index;
   for(let k=0;k<(idx?.count??pos.count);k+=3){
    const pts=[0,1,2].map(j=>vec(0,0,0).fromBufferAttribute(pos,idx?idx.getX(k+j):k+j).applyMatrix4(m));
    const normal=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    if(normal.dot(cam.position.clone().sub(pts[0]))<=0)continue;
    const proj=pts.map(v=>v.clone().project(cam));const depth=proj.reduce((n,v)=>n+v.z,0)/3;
    const color=mesh.material.color.clone().multiplyScalar(.42+.58*Math.max(0,normal.dot(L)));
    tris.push({depth, color:'#'+color.getHexString(), xy:proj.map(v=>[(shift+(v.x+1)*280).toFixed(1),(45+(1-v.y)*180).toFixed(1)].join(',')).join(' ')});
   }
  }
  return tris.sort((a,b)=>b.depth-a.depth).map(t=>'<polygon points="'+t.xy+'" fill="'+t.color+'" stroke="'+t.color+'" stroke-width=".25"/>').join('');
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 440" width="1120" height="440"><rect width="1120" height="440" fill="#202b37"/><rect x="0" y="45" width="560" height="360" fill="#56606b"/><rect x="560" y="45" width="560" height="360" fill="#56606b"/><g fill="#fff" font-family="Arial,sans-serif" font-size="20"><text x="18" y="30">Before — blank pump cabinets</text><text x="578" y="30">Reserve — attached pump components</text></g><clipPath id="left"><rect x="0" y="45" width="560" height="360"/></clipPath><clipPath id="right"><rect x="560" y="45" width="560" height="360"/></clipPath><g clip-path="url(#left)">'+project(scene(before,p,f),0)+'</g><g clip-path="url(#right)">'+project(scene(after,p,f),560)+'</g><path d="M560 45V405" stroke="#e8edf5"/><text x="18" y="430" fill="#fff" font-size="14" font-family="Arial,sans-serif">Identical perspective, original mesh projection only — not a gameplay screenshot or real location.</text></svg>';
 writeFileSync(process.env.RENDER_PAIR,svg);
}
