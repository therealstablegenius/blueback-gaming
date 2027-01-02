import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.env.ESTATES_ROOT||'.'), floor=resolve(root,'axiom0-casino/floor');
const T=await import(pathToFileURL(resolve(floor,'three.module.js')));
const {buildTractor,buildField}=await import(pathToFileURL(resolve(floor,'estate-farm-world.js')));
const farm=await import(pathToFileURL(resolve(floor,'estate-farm.js')));
const source=readFileSync(resolve(floor,'estates.js'),'utf8');
const start=source.indexOf('function driveTractor('), end=source.indexOf('// the county Mounted Police',start);
assert.ok(start>=0&&end>start);
const clamp=T.MathUtils.clamp, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const expected=process.env.EXPECT==='after';
const radii=[1,1,.55,.55], tolerance=1e-9;
const eq=(a,b,e=tolerance)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
function make(job=null) {
  const g=buildTractor(), t={g,x:0,z:0,yaw:0,v:0,job,note:0,b:{e:{x:0,z:0,id:'kc'}}}, st={tractor:t,t:0}, me={camYaw:0,camPitch:0}, camera=new T.PerspectiveCamera();
  const save={},calls=[];
  const args={st,me,camera,clamp,wrap,ground:()=>0,cellAt:farm.cellAt,farmSave:fn=>fn(save),workCell:(...a)=>{calls.push(a.slice(1));return farm.workCell(...a)},paintField:()=>farm.farmOf(save,'kc'),nextWork:farm.nextWork,toast:()=>{},FIELD:farm.FIELD,TOOL:{plow:'plow',plant:'plant',harvest:'harvest'}};
  const names=Object.keys(args);const run=new Function(...names,source.slice(start,end)+';return driveTractor;')(...Object.values(args));
  return {g,t,st,me,camera,save,calls,run};
}
function axleHub(g,w) {
  if(w.children.length)return w.children[0];
  return g.children.find(x=>x!==w&&x.isMesh&&x.geometry.type==='CylinderGeometry'&&x.position.equals(w.position));
}
function cycle(v,controls,dt=1/60) {
  const before=v.t.g.userData.wheels.map(w=>w.rotation.x),z=v.t.z;
  for(const [f,r,run,n] of controls)for(let i=0;i<n;i++){v.st.t+=dt;v.run(dt,f,r,run);}
  return {distance:v.t.z-z, angles:v.t.g.userData.wheels.map((w,i)=>w.rotation.x-before[i])};
}
test('authored geometry, neutral hubs, model origin, tools, field and mesh budgets',()=>{
 const g=buildTractor(), wheels=g.userData.wheels; assert.equal(wheels.length,4);
 for(let i=0;i<4;i++){
   const w=wheels[i],h=axleHub(g,w);assert.ok(h);eq(w.position.y,radii[i]);eq(w.geometry.parameters.radiusTop,radii[i]);if(expected)eq(w.userData.rollRadius,radii[i]);
   eq(w.getWorldPosition(new T.Vector3()).distanceTo(h.getWorldPosition(new T.Vector3())),0);
   eq(w.getWorldQuaternion(new T.Quaternion()).angleTo(h.getWorldQuaternion(new T.Quaternion())),0,1e-7);
 }
 let meshes=0,triangles=0;g.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 console.log('asset',JSON.stringify({meshes,triangles,three:T.REVISION}));
 for(const name of ['plow','plant','harvest',null]){g.userData.setTool(name);assert.deepEqual(Object.entries(g.userData.tools).filter(([k,t])=>t.visible).map(([k])=>k),name?[name]:[])}
 const field=buildField();field.userData.paint({stage:'planted',cells:[]});assert.equal(field.children[1].visible,true);
});
test('positive signed rolling and exact per-wheel distance (baseline mismatch expected)',()=>{
 const v=make(),m=cycle(v,[[1,0,false,240]]);assert.ok(m.distance>0);
 const residual=m.angles.map((a,i)=>a*radii[i]-m.distance);
 console.log('forward',JSON.stringify({distance:m.distance,angles:m.angles,residual}));
 for(let i=0;i<4;i++)eq(residual[i],expected?0:m.distance*(radii[i]/.8-1));
});
test('reverse signed rolling, stationary zero, and no direction discontinuity',()=>{
 const v=make(),idle=cycle(v,[[0,0,false,20]]);eq(idle.distance,0);assert.deepEqual(idle.angles,[0,0,0,0]);
 const a=cycle(v,[[-1,0,false,180]]);assert.ok(a.distance<0);a.angles.forEach((x,i)=>eq(x, a.distance/(expected?radii[i]:.8)));
 const b=cycle(v,[[1,0,true,360]]);assert.ok(b.distance>0);b.angles.forEach((x,i)=>eq(x,b.distance/(expected?radii[i]:.8)));
});
test('hub follows the axle through forward, reverse, and steering',()=>{
 const v=make();cycle(v,[[1,0,false,31],[1,1,false,43],[-1,-1,false,89]]);
 for(const w of v.g.userData.wheels){
  const h=axleHub(v.g,w);
  const delta=w.getWorldQuaternion(new T.Quaternion()).angleTo(h.getWorldQuaternion(new T.Quaternion()));
  if(expected)eq(delta,0,1e-7);else assert.ok(delta>0.05);
  eq(w.getWorldPosition(new T.Vector3()).distanceTo(h.getWorldPosition(new T.Vector3())),0);
 }
});
test('actual faceted tire geometry keeps axle aligned; nominal ground clearance is unchanged',()=>{
 const g=buildTractor();
 for(const [i,w] of g.userData.wheels.entries()){
  const a=w.geometry.attributes.position,local=new T.Vector3(),axis=new T.Vector3(0,1,0),q=new T.Quaternion();
  let min=Infinity,max=-Infinity;
  for(let k=0;k<=360;k++){w.rotation.x=k*Math.PI/180;w.updateMatrixWorld(true);w.getWorldQuaternion(q);
   eq(axis.clone().applyQuaternion(q).distanceTo(new T.Vector3(-1,0,0)),0,1e-7);
   let y=Infinity;for(let j=0;j<a.count;j++)y=Math.min(y,local.fromBufferAttribute(a,j).applyMatrix4(w.matrixWorld).y);
   min=Math.min(min,y);max=Math.max(max,y);
  }
  assert.ok(min>-2e-7);eq(max,radii[i]*(1-Math.cos(Math.PI/18)),2e-7);
  console.log('contact',JSON.stringify({i,min,max}));
 }
});
test('identical steering, camera and model trajectories can be compared by receipt',()=>{
 const v=make();cycle(v,[[1,0,true,120],[1,.75,false,90],[-1,-.5,false,180],[0,0,false,45]]);
 const row={x:v.t.x,z:v.t.z,yaw:v.t.yaw,v:v.t.v,me:v.me,camera:v.camera.position.toArray()};console.log('trajectory',JSON.stringify(row));assert.ok(Object.values(row).every(x=>typeof x!=='number'||Number.isFinite(x)));
 assert.equal(v.g.position.x,v.me.x);assert.equal(v.g.position.z,v.me.z);
});
test('actual implement works the same existing field cell; duplicate passes are idempotent',()=>{
 const v=make('plow');v.t.x=-310;v.t.z=10;v.t.v=2;
 v.g.userData.setTool('plow');
 cycle(v,[[1,0,false,60]]);
 assert.ok(v.calls.length>0);const f=farm.farmOf(v.save,'kc');
 assert.equal(f.field.stage,'fallow');assert.equal(f.field.cells.length,1);
 assert.equal(v.save.afk,undefined);assert.equal(v.g.userData.tools.plow.visible,true);
 console.log('field-work',JSON.stringify({cells:f.field.cells,stage:f.field.stage,tool:v.t.job,calls:v.calls.length}));
});
