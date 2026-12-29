import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {initial,latch,power,indexChair,liftChair,viewCrown,selectRow,sweep,zone} from './barber-chair-core.js';
import {createBarberScene,clipPose} from './barber-chair-model.js';
const EPS=1e-7;
const near=(a,b)=>assert(Math.abs(a-b)<EPS,`${a} != ${b}`);
// Independent vertex oracle, rather than the candidate's Box3 construction.
function vertices(mesh){
 const geom=mesh.geometry.attributes.position,b=new T.Box3(),v=new T.Vector3();
 for(let i=0;i<geom.count;i++)b.expandByPoint(v.fromBufferAttribute(geom,i).applyMatrix4(mesh.matrixWorld));
 return b;
}
function toolBounds(model){
 const b=new T.Box3();
 for(const mesh of model.clip.children)if(mesh.visible)b.union(vertices(mesh));
 return b;
}
const trayMesh=m=>m.tray??m.root.children.find(x=>x.geometry?.parameters?.width===.66);
function checkContact(m){
 m.root.updateMatrixWorld(true);
 const tray=vertices(trayMesh(m)),tool=toolBounds(m);
 assert(!m.ring.visible);
 near(tool.min.y,tray.max.y);
 assert(tool.min.x>=tray.min.x-EPS&&tool.max.x<=tray.max.x+EPS);
 assert(tool.min.z>=tray.min.z-EPS&&tool.max.z<=tray.max.z+EPS);
 near((tool.min.x+tool.max.x)/2,(tray.min.x+tray.max.x)/2);
 near((tool.min.z+tool.max.z)/2,(tray.min.z+tray.max.z)/2);
 return {tray,tool};
}
test('actual visible clip vertices are seated and centered, not penetrating tray',()=>{
 for(const low of [false,true]){
  const m=createBarberScene(T,{low});m.sync(initial());const {tray,tool}=checkContact(m);
  console.log(JSON.stringify({low,trayTop:tray.max.y,toolBottom:tool.min.y,xMargins:[tool.min.x-tray.min.x,tray.max.x-tool.max.x],zMargins:[tool.min.z-tray.min.z,tray.max.z-tool.max.z]}));
  m.dispose();m.dispose();
 }
});
test('handle rest is on the tray, touches handle, does not penetrate head or other tool geometry',()=>{
 for(const low of [false,true]){
  const m=createBarberScene(T,{low});m.sync(initial());const {tray}=checkContact(m);
  const pad=vertices(m.restPad),body=vertices(m.clip.children[0]);
  near(pad.min.y,tray.max.y);near(pad.max.y,body.min.y);
  assert(pad.min.x>body.min.x&&pad.max.x<body.max.x);
  assert(pad.min.x>=tray.min.x&&pad.max.x<=tray.max.x);
  assert(pad.min.z>=tray.min.z&&pad.max.z<=tray.max.z);
  assert(pad.min.z<body.min.z&&pad.max.z>body.max.z);
  for(const mesh of m.clip.children.slice(1).filter(c=>c.visible)){
   const b=vertices(mesh);
   const overlap=['x','y','z'].every(k=>Math.min(b.max[k],pad.max[k])-Math.max(b.min[k],pad.min[k])>EPS);
   assert(!overlap,'rest overlaps another visible part');
  }
  m.dispose();
 }
});
test('all park transitions and grades keep fixed tray/support contact, state unchanged by sync',()=>{
 let cases=0;
 for(const low of [false,true]){
  const m=createBarberScene(T,{low}),s=initial();latch(s);
  const park=(grade)=>{const before=JSON.stringify(s);m.sync(s,grade);checkContact(m);assert.equal(JSON.stringify(s),before);cases++;};
  for(let grade=1;grade<=3;grade++){
   for(let i=0;i<5;i++){
    for(const action of [()=>power(s,false),()=>indexChair(s,i%4),()=>liftChair(s,i),()=>viewCrown(s,i===4),()=>selectRow(s,i%4)]){
     power(s,true);m.sync(s,grade);assert(m.ring.visible);action();park(grade);
    }
   }
  }m.dispose();
 }
 assert.equal(cases,150);
});
test('all engaged indexed/lifted grade poses preserved; original contact state unaffected',()=>{
 for(const low of [false,true]){
  const m=createBarberScene(T,{low}),s=initial();latch(s);
  for(let z=0;z<5;z++){if(z===4)viewCrown(s,true);else indexChair(s,z);liftChair(s,z);selectRow(s,z%4);
   for(let g=1;g<=3;g++){power(s,false);sweep(s,0,g);power(s,true);sweep(s,5,g);const before=JSON.stringify(s);
    const pose=clipPose(T,zone(s),s.position,s.row,g);m.sync(s,g);m.root.updateMatrixWorld(true);
    const expected=m.pivot.localToWorld(pose.position),q=m.pivot.quaternion.clone().multiply(pose.quaternion);
    assert(m.clip.position.distanceTo(expected)<1e-10);assert(m.clip.quaternion.angleTo(q)<EPS);
    assert(m.ring.visible);assert.equal(JSON.stringify(s),before);
   }
  }m.dispose();
 }
});
test('negative controls catch low tray pose and displaced handle rest',()=>{
 const m=createBarberScene(T);m.sync(initial());checkContact(m);
 // Parent pose: existing defect reproduced against same independent geometry.
 m.clip.position.set(1.55,1.22,.43);m.root.updateMatrixWorld(true);
 const tray=vertices(m.tray),tool=toolBounds(m);
 near(tray.max.y-tool.min.y,.07);assert(tool.min.x<tray.min.x-EPS);
 assert.throws(()=>checkContact(m));m.sync(initial());checkContact(m);
 m.restPad.position.y-=.02;m.root.updateMatrixWorld(true);
 assert(Math.abs(vertices(m.restPad).max.y-vertices(m.clip.children[0]).min.y)>.019);
 m.dispose();
});
