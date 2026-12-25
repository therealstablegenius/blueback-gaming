import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {ARSENAL} from '../public/the-don/arsenal.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';
import {frameDisplayModel} from '../public/the-don/arsenal-preview-frame.js';

function projection(model,camera){
 const p=new T.Vector3();let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,peak=0,count=0;
 model.root.updateMatrixWorld(true);
 model.root.traverseVisible(n=>{
  if(!n.isMesh)return;
  const a=n.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld).project(camera);
   assert.ok(Number.isFinite(p.x+p.y+p.z));
   assert.ok(Math.abs(p.z)<=1,'near/far clipping');
   peak=Math.max(peak,Math.abs(p.x),Math.abs(p.y));
   minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
   minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);count++;
  }
 });
 assert.ok(count>0);
 return {peak,fill:Math.max(maxX-minX,maxY-minY)/2,count};
}
test('all 58 original previews fit both quality tiers at all eight turns without clipping',()=>{
 assert.equal(ARSENAL.length,58);
 let combinations=0,vertices=0,minFill=1,peak=0;
 for(const item of ARSENAL){
  const model=createDisplayModel(item.id);assert.ok(model,item.id);
  try{
   for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,camera=frameDisplayModel(model,angle);
    const matrix=camera.matrixWorld.toArray(),projectionMatrix=camera.projectionMatrix.toArray();
    for(const low of [false,true]){
     model.pose(angle,low);
     const r=projection(model,camera);
     assert.ok(r.peak<=.840001,item.id+' at turn '+i+' must retain padding');
     assert.ok(r.fill>=.58,item.id+' must occupy a useful area');
     assert.deepEqual(camera.matrixWorld.toArray(),matrix);
     assert.deepEqual(camera.projectionMatrix.toArray(),projectionMatrix);
     combinations++;vertices+=r.count;minFill=Math.min(minFill,r.fill);peak=Math.max(peak,r.peak);
    }
   }
  }finally{model.dispose();}
 }
 assert.equal(combinations,928);
 console.log('catalog camera projection:',JSON.stringify({combinations,vertices,minFill,peak}));
});
test('camera fitting accommodates narrow and wide inspection aspects and rejects malformed geometry/aspect',()=>{
 const model=createDisplayModel('wren');
 try{
  for(const aspect of [.65,1,3]){
   const camera=frameDisplayModel(model,Math.PI/2,aspect);
   for(const low of [false,true]){model.pose(Math.PI/2,low);assert.ok(projection(model,camera).peak<=.840001);}
  }
  assert.throws(()=>frameDisplayModel(model,0,0),/aspect/);
  assert.throws(()=>frameDisplayModel({root:new T.Group(),pose(){}},0),/geometry/);
 }finally{model.dispose();}
});
