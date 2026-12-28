import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {buildRescueHelicopter,RESCUE_BUDGETS} from './axiom0-casino/floor/the-gay-area-rescue.js';

export function legacyFixture(){
 // Exact four mesh specifications and material classes from 507fb0c:
 // the page's unit sphere and cube are unchanged in this fixture.
 const root=new T.Group(), cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,12,8);
 function shape(x,y,z,w,h,d,color,geo=cube){
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color}));
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);root.add(mesh);return mesh;
 }
 shape(0,0,0,1.3,1.2,2.4,0xe59743,round);
 shape(0,.2,-1,1.25,1,1.6,0x203452,round);
 shape(0,0,3,.44,.45,4,0xe59743);
 const rotor=shape(0,1.5,0,9,.08,.25,0x242138);
 return {root,rotor};
}
export function stats(root){
 let triangles=0,draws=0,vertices=0;
 root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;vertices+=o.geometry.attributes.position.count;}});
 return {triangles,draws,vertices};
}
function ray(object,origin,direction){object.updateMatrixWorld(true);return new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction)).intersectObject(object,true)}
function close(a,b,e=1e-5){assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)}
function contact(root){
 const body=root.getObjectByName('fictional-rescue-airframe-dark');
 const alloy=root.getObjectByName('fictional-rescue-airframe-alloy');
 assert.ok(body&&alloy,'skid and brace materials must exist');
 let skids=0,braces=0,attachment=0;
 for(const x of [-.90,.90])for(const z of [-1.12,1.02]){
  const hit=ray(body,[x,-1.7,z],[0,1,0])[0];
  if(hit&&Math.abs(hit.point.y+1.46)<.011)skids++;
  const joint=ray(alloy,[x,-1.7,z],[0,1,0])[0];
  if(joint&&Math.abs(joint.point.y+1.38)<.01)braces++;
  // At the upper brace endpoint the cabin skin must extend further out.
  const shell=ray(root,[Math.sign(x)*1.4,-.53,z],[-Math.sign(x),0,0])
   .find(h=>h.object.name==='fictional-rescue-airframe-paint'||h.object.name==='fictional-rescue-airframe-white');
  if(shell&&Math.abs(shell.point.x)>Math.abs(x*.76))attachment++;
 }
 return {skids,braces,attachment};
}
function blades(rotor,dirs,radius,axis='y'){
 let count=0;rotor.updateWorldMatrix(true,true);
 for(let i=0;i<dirs;i++){
  const a=2*Math.PI*i/dirs;
  const origin=axis==='y'?[radius*Math.cos(a),2.5,radius*Math.sin(a)]:[1.5,rotor.position.y+radius*Math.cos(a),rotor.position.z+radius*Math.sin(a)];
  const d=axis==='y'?[0,-1,0]:[-1,0,0];
  if(ray(rotor,origin,d).length)count++;
 }
 return count;
}
const baseline=legacyFixture();
test('baseline measured: four meshes, two radial blade directions, zero skid/brace batches, no tail rotor',()=>{
 assert.equal(stats(baseline.root).draws,4);
 assert.equal(blades(baseline.rotor,4,3.4),2);
 assert.equal(baseline.root.getObjectByName('fictional-rescue-airframe-dark'),undefined);
 assert.equal(baseline.tailRotor,undefined);
});
for(const quality of Object.keys(RESCUE_BUDGETS)){
 test(`${quality}: geometry budget, finite unit normals and valid triangle indices`,()=>{
  const {root}=buildRescueHelicopter(T,{quality}),s=stats(root),q=RESCUE_BUDGETS[quality];
  assert.ok(s.triangles<=q.triangles&&s.draws<=q.draws);
  root.traverse(o=>{if(o.isMesh){
   const {position,normal}=o.geometry.attributes;
   assert.ok(o.material.isMeshStandardMaterial);
   assert.ok(o.material.metalness>=0&&o.material.metalness<=1&&o.material.roughness>=0&&o.material.roughness<=1);
   assert.ok([...position.array,...normal.array].every(Number.isFinite));
   for(let i=0;i<normal.count;i++)close(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i)),1,2e-5);
   assert.ok(o.geometry.index.array.every(i=>i<position.count));
  }});
 });
 test(`${quality}: four 9m disk radials, three tail rotor radials, independent pivots and nose orientation`,()=>{
  const {root,rotor,tailRotor}=buildRescueHelicopter(T,{quality});
  assert.equal(blades(rotor,4,3.4),4);assert.equal(blades(tailRotor,3,.53,'x'),3);
  const bound=new T.Box3().setFromObject(rotor);close(bound.min.x,-4.5);close(bound.max.x,4.5);
  close(rotor.position.y,1.5);close(tailRotor.position.z,4.76);
  rotor.rotation.y=Math.PI/4;tailRotor.rotation.x=.6;root.updateMatrixWorld(true);
  close(rotor.position.y,1.5);close(tailRotor.position.z,4.76);close(root.rotation.y,0);
  assert.ok(ray(root,[0,-.15,-3],[0,0,1]).some(x=>x.point.z<-2.35));
 });
 test(`${quality}: four skid rays, four attached braces, upper attachment embedded in actual skin`,()=>{
  const {root}=buildRescueHelicopter(T,{quality});
  assert.deepEqual(contact(root),{skids:4,braces:4,attachment:4});
 });
}
test('tier reduction keeps the same disk diameter, root and skid floor bound',()=>{
 const tiers=Object.keys(RESCUE_BUDGETS).map(quality=>buildRescueHelicopter(T,{quality}).root);
 const s=tiers.map(stats);assert.ok(s[0].triangles>s[1].triangles&&s[1].triangles>s[2].triangles);
 for(const root of tiers){const b=new T.Box3().setFromObject(root);close(b.min.y,-1.46);close(b.min.x,-4.5);close(b.max.x,4.5)}
});
test('game wiring keeps existing phase, air position, heading, speed, and media calls; build includes module',()=>{
 const src=readFileSync(new URL('./axiom0-casino/floor/the-gay-area.js',import.meta.url),'utf8');
 const build=readFileSync(new URL('./deploy/build-casino.mjs',import.meta.url),'utf8');
 assert.match(src,/buildRescueHelicopter\(T,\{quality:/);
 assert.match(src,/matchMedia\('\(pointer: coarse\)'\)\.matches\?'mobile'/);
 assert.match(src,/heli\.visible=air;heli\.position\.set\(s\.x,height,s\.z\);heli\.rotation\.y=-s\.a;rotor\.rotation\.y=clock\*32;tailRotor\.rotation\.x=clock\*58;/);
 assert.match(src,/const max=flying\(\)\?39:/);
 assert.match(src,/height=air\?42:/);
 assert.match(src,/screens\.start\(s\.c===3,s\.skip\)/);
 assert.match(src,/if\(\$\('opening-film'\)\)/);
 assert.match(build,/floorFiles\.push\([^\n]+the-gay-area-rescue\.js/);
});
