// Read-only model invariant tests (no backend/RNG/payment dependencies).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {buildRouletteWheel} from '../graphics/roulette-wheel.js';
const wheel=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const TAU=2*Math.PI;
function fixture(compact,number){
 const group=new T.Group(),materials=new Map(),art=[];
 const mesh=(g,m,x,y,z,parent=group)=>{assert.ok(g?.attributes.position);const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o};
 const metal=new T.MeshStandardMaterial({metalness:.92,roughness:.23}),ivory=new T.MeshStandardMaterial();
 const pbrArt=(key,draw,roughness)=>{
  const mat=new T.MeshStandardMaterial({roughness});materials.set(key,mat);
  if(key.startsWith('roulette-lacquer')){
   let rad=0,fill,angle;
   draw({translate(){},save(){},restore(){},rotate(a){rad=a},beginPath(){},moveTo(){},arc(x,y,r,a,b){angle=b-a},closePath(){},fill(){fill=this.fillStyle},fillText(v,x,y){art.push({number:Number(v),rad,fill,angle,x,y})}});
  }
  return mat;
 };
 const rotor=buildRouletteWheel({mesh,group,pbrArt,art:pbrArt,metal,ivory,wheel,number,compact});
 let tris=0,draws=0;
 group.traverse(o=>{if(!o.isMesh)return;draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  for(const x of o.geometry.attributes.position.array)assert.ok(Number.isFinite(x));
 });
 return {group,rotor,art,tris,draws};
}
test('all 37 sectors are equal, unique, correctly colored and tied to the same settled projection angle',()=>{
 const {art}=fixture(false,0);
 assert.deepEqual(art.map(a=>a.number),wheel);
 assert.equal(new Set(art.map(a=>a.number)).size,37);
 for(let i=0;i<37;i++){
  const a=art[i];assert.ok(Math.abs(a.rad-i*TAU/37)<1e-12);
  assert.ok(Math.abs(a.angle-TAU/37)<1e-12);
  assert.equal(a.fill,i===0?'#0b4b2a':i%2?'#861728':'#0c1015');
  // Canvas clockwise angle maps to -Z rotation; legacy endAngle brings its
  // sector to twelve o'clock at settle, without changing the sequence.
  assert.ok(Math.abs(Math.cos(Math.PI/2-a.rad+i*TAU/37))<1e-12);
 }
});
test('both geometry tiers remain finite, batched and lower-cost; preview has no result marker',()=>{
 const full=fixture(false,32),compact=fixture(true,32),preview=fixture(true,null);
 assert.ok(compact.tris<full.tris*.65);
 assert.ok(full.draws<=7);assert.equal(compact.draws,full.draws);
 assert.equal(preview.draws,compact.draws-1);
 assert.equal(full.rotor.parent,full.group);
 const marker=full.group.children.find(o=>o.geometry?.type==='SphereGeometry');
 assert.ok(marker);assert.equal(marker.position.x,0);assert.equal(marker.position.y,.625);
});
