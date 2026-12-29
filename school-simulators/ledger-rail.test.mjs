import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist-school-preview/casino-floor/three.module.js';
import * as C from '../dist-school-preview/casino-floor/ledger-room-core.js';
import {TRACK,buildRailAssembly,attachSliderShoe} from '../dist-school-preview/casino-floor/ledger-rail-support.js';
import {model} from '../dist-school-preview/casino-floor/practice3d-models.js';
const m=Object.fromEntries(['dark','rail','metal','accent'].map(k=>[k,new T.MeshStandardMaterial()]));
const eps=1e-6,close=(a,b)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`);
const bounds=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)};
const fits=(a,b)=>a.min.x>=b.min.x-eps&&a.max.x<=b.max.x+eps&&a.min.z>=b.min.z-eps&&a.max.z<=b.max.z+eps;
const disjoint=(a,b)=>a.max.x<=b.min.x+eps||a.min.x>=b.max.x-eps||a.max.y<=b.min.y+eps||a.min.y>=b.max.y-eps||a.max.z<=b.min.z+eps||a.min.z>=b.max.z-eps;
function fixture(id){
 const rail=buildRailAssembly(id,m),item=new T.Group(),body=new T.Mesh(new T.BoxGeometry(C.MODEL.cartridgeWidth,TRACK.bodyH,C.MODEL.cartridgeDepth),m.dark);
 item.add(body);const shoe=attachSliderShoe(item,m.rail);return {rail,item,body,shoe};
}
test('actual Three world bounds: baseline air gap replaced by bounded slider shoe',()=>{
 for(const id of ['A','B']){
  const {rail,item,body,shoe}=fixture(id),p=C.position(id,0);item.position.set(p.x,p.y,p.z);
  const b=bounds(body),s=bounds(shoe),g=bounds(rail.guides[0]);
  close(b.min.y-g.max.y,.0075);close(s.max.y,b.min.y);close(s.min.y,g.max.y);
  assert.ok(fits(s,b)&&fits(s,g));assert.equal(shoe.material,m.rail);
  assert.equal(shoe.userData.action,undefined);
 }
});
test('shoe continuous seat at every sample and exact 60 Hz point, both mirrored legs/corner/reader',()=>{
 let poses=0;
 for(const id of ['A','B']){
  const {rail,item,body,shoe}=fixture(id),guides=rail.guides.map(bounds);
  const samples=[...Array.from({length:1001},(_,i)=>C.distance*i/1000),...Array.from({length:115},(_,i)=>i*C.MODEL.dt*C.MODEL.speed),C.MODEL.rackZ-C.MODEL.dockZ];
  for(const d of samples){const p=C.position(id,d);
   const expectedX=(id==='A'?1:-1)*(2.15-Math.max(0,Math.min(2.85,d)-1.35));
   const expectedZ=.12-Math.min(1.35,d);
   close(p.x,expectedX);close(p.z,expectedZ);item.position.set(p.x,p.y,p.z);
   const s=bounds(shoe),bodyB=bounds(body);
   assert.ok(guides.some(g=>fits(s,g)&&Math.abs(s.min.y-g.max.y)<=eps),`unsupported ${id} at ${d}`);
   close(s.max.y,bodyB.min.y);poses++;
  }
 }
 assert.equal(poses,2234);
});
test('all six original-material supports connect ground to deck underside, no solid penetration',()=>{
 for(const id of ['A','B']){
  const {rail}=fixture(id),tops=[...rail.decks,rail.reader].map(bounds),post=rail.posts.map(bounds);
  assert.equal(rail.posts.length,3);assert.equal(rail.group.children.length,8);
  for(const [i,b] of post.entries()){
   close(b.min.y,0);close(b.max.y,.95);
   assert.ok(tops.some(t=>fits(b,t)&&Math.abs(t.min.y-b.max.y)<=eps),`post ${id} ${i}`);
   assert.ok(tops.every(t=>disjoint(b,t)));assert.equal(rail.posts[i].material,m.accent);
  }
 }
});
test('supports clear reused rack mesh and original audit desk, peers remain separated',()=>{
 const all=[];
 for(const id of ['A','B']){
  const {rail}=fixture(id),rack=model({model:'server'});rack.position.set(C.position(id,0).x,0,.70);
  const desk=new T.Mesh(new T.BoxGeometry(2.15,.86,.65),m.dark);desk.position.set(0,.43,-1.77);
  const deskTop=new T.Mesh(new T.BoxGeometry(2.15,.10,.67),m.metal);deskTop.position.set(0,.89,-1.77);
  for(const post of rail.posts){const b=bounds(post);assert.ok(disjoint(b,bounds(rack))&&disjoint(b,bounds(desk))&&disjoint(b,bounds(deskTop)));all.push(b);}
 }
 for(const a of all.slice(0,3))for(const b of all.slice(3))assert.ok(disjoint(a,b));
});
test('renderer and isolated school allowlist actually wire shared mesh builder and original transfer hit only',()=>{
 const room=readFileSync('school-simulators/ledger/ledger-room.js','utf8');
 assert.match(room,/scene\.add\(buildRailAssembly\(id,\{dark,rail,metal,accent\}\)\.group\)/);
 assert.match(room,/attachSliderShoe\(item,rail\);\s*scene\.add\(item\);cartridge\[id\]=item;hits\.push\(body\)/);
 assert.match(room,/C\.position\(id,s\.rail\[id\]\)/);
 assert.match(readFileSync('school-simulators/build.mjs','utf8'),/'ledger-rail-support\.js'/);
 assert.ok(!room.includes("hits.push(shoe)"));
});
