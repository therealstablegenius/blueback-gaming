// Local, original fictional model coordinates, not real cabinet dimensions.
// Uses actual r170 geometry, stock server model and rail assembly from built preview.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist-school-preview/casino-floor/three.module.js';
import * as C from '../dist-school-preview/casino-floor/ledger-room-core.js';
import {TRACK,buildRailAssembly,attachSliderShoe} from '../dist-school-preview/casino-floor/ledger-rail-support.js';
import {model} from '../dist-school-preview/casino-floor/practice3d-models.js';
const src=readFileSync('dist-school-preview/casino-floor/ledger-room.js','utf8');
const materials=Object.fromEntries(['dark','rail','metal','accent'].map(k=>[k,new T.MeshStandardMaterial()]));
const eps=1e-6, near=(a,b)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`);
const box=(g,w,h,d,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),materials.metal);o.position.set(x,y,z);g.add(o);return o};
const bound=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)};
const overlap=(a,b)=>['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>eps);
function placement(){
 const v=src.match(/const rackZ=(\.[0-9]+);/);
 if(v){
  assert.match(src,/r\.position\.set\(x,0,rackZ\)/);
  assert.match(src,/plate\(scene,\.75,\.27,x,2\.25,rackZ-\.45,/);
  assert.match(src,/x-\.36,\.38\+i\*\.29,rackZ-\.475,mat\(/);
  const z=Number(v[1]);return {z,label:z-.45,led:z-.475};
 }
 // Exact older syntax is supported only to reproduce the same test on the parent.
 assert.match(src,/r\.position\.set\(x,0,\.70\)/);
 assert.match(src,/plate\(scene,\.75,\.27,x,2\.25,\.25,/);
 assert.match(src,/x-\.36,\.38\+i\*\.29,\.225,mat\(/);
 return {z:.70,label:.25,led:.225};
}
function fixture(id,at=placement()){
 const p=C.position(id,0),rack=model({model:'server'});rack.position.set(p.x,0,at.z);
 rack.children.forEach(o=>{if(o.geometry?.parameters?.width===.15&&o.geometry?.parameters?.height===.07)o.visible=false});
 const rackSolids=rack.children.filter(o=>o.visible).map(bound);
 const lamps=new T.Group();for(let i=0;i<4;i++)box(lamps,.16,.09,.035,p.x-.36,.38+i*.29,at.led);
 const rail=buildRailAssembly(id,materials),item=new T.Group();
 box(item,C.MODEL.cartridgeWidth,TRACK.bodyH,C.MODEL.cartridgeDepth,0,0,0);
 for(let j=-1;j<=1;j++)box(item,.05,.035,.09,j*.10,.091,.11);
 attachSliderShoe(item,materials.rail);
 return {rack,rackSolids,lamps,rail,item};
}
function survey(at){
 let count=0,penetrating=0,deck=0,guide=0,lampHits=0,min=Infinity;
 for(const id of ['A','B']){
  const {rackSolids,lamps,rail,item}=fixture(id,at),lampBounds=lamps.children.map(bound);
  const samples=[...Array.from({length:1001},(_,i)=>C.distance*i/1000),...Array.from({length:115},(_,i)=>i*C.MODEL.dt*C.MODEL.speed),C.MODEL.rackZ-C.MODEL.dockZ];
  const front=Math.min(...rackSolids.map(b=>b.min.z));
  for(const d of samples){
   const p=C.position(id,d);item.position.set(p.x,p.y,p.z);
   const parts=item.children.map(bound);count++;
   min=Math.min(min,front-Math.max(...parts.map(b=>b.max.z)));
   if(parts.some(b=>rackSolids.some(a=>overlap(a,b))))penetrating++;
   if(parts.some(b=>lampBounds.some(a=>overlap(a,b))))lampHits++;
  }
  for(const d of rail.decks)if(rackSolids.some(a=>overlap(a,bound(d))))deck++;
  for(const g of rail.guides)if(rackSolids.some(a=>overlap(a,bound(g))))guide++;
  for(const fixed of [...rail.decks,...rail.guides,...rail.posts,rail.reader]){
   const b=bound(fixed);assert.ok(!lampBounds.some(a=>overlap(a,b)),'original lamps must clear rail solids');
  }
 }
 return {count,penetrating,deck,guide,lampHits,min};
}
test('negative controls reproduce the stock rack penetration and the incomplete +.045 move',()=>{
 const parent=survey({z:.70,label:.25,led:.225});
 const tangent=survey({z:.745,label:.295,led:.270});
 console.log('exact reconstructed original',JSON.stringify(parent),'incomplete move',JSON.stringify(tangent));
 assert.equal(parent.count,2234);assert.equal(parent.penetrating,36);assert.equal(parent.deck,2);assert.equal(parent.guide,2);
 near(parent.min,-.045);near(tangent.min,0);assert.ok(tangent.min<.004);
});
test('built rack clears full original cartridge including metal caps across both rails and the fixed track',()=>{
 const v=survey(placement());console.log('actual built rack',JSON.stringify(v));
 assert.equal(v.count,2234);assert.equal(v.penetrating,0);assert.equal(v.deck,0);assert.equal(v.guide,0);assert.equal(v.lampHits,0);near(v.min,.005);
});
test('all original rack-relative labels, lamps and floor contacts remain unchanged',()=>{
 const at=placement();near(at.label-at.z,-.45);near(at.led-at.z,-.475);near(at.z,.75);
 for(const id of ['A','B']){
  const {rack,rackSolids,lamps}=fixture(id,at);
  assert.equal(rackSolids.length,8);
  near(bound(rack).min.y,0);assert.equal(lamps.children.length,4);
  for(const o of lamps.children)near(o.position.z-rack.position.z,-.475);
 }
 // No alternate hidden interactive model or rewritten trajectory: actual served source stays wired.
 assert.match(src,/for\(let j=-1;j<=1;j\+\+\)box\(item,\.05,\.035,\.09,j\*\.10,\.091,\.11,metal\)/);
 assert.match(src,/attachSliderShoe\(item,rail\);\s*scene\.add\(item\);cartridge\[id\]=item;hits\.push\(body\)/);
 assert.match(src,/C\.position\(id,s\.rail\[id\]\)/);
});
