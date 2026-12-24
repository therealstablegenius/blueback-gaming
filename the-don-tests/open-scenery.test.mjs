import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {createOpenScenery} from '../public/the-don/mobility-render.js';

test('open-route scenery retains every original static transform in bounded shared batches',()=>{
 const specs={air:[46,5],personal:[46,5],surface:[56,6],ground:[30,3],sub:[54,8]};
 for(const [kind,[count,batches]] of Object.entries(specs)){
  const root=createOpenScenery(kind);
  assert.deepEqual(root.userData.stats,{instances:count,batches});
  const byType={};const materials=new Set(),geometries=new Set();
  for(const mesh of root.children){
   assert.ok(mesh.isInstancedMesh);assert.ok(mesh.material.isMeshStandardMaterial);
   assert.ok(mesh.boundingSphere.radius>0 && Number.isFinite(mesh.boundingSphere.radius));
   materials.add(mesh.material);geometries.add(mesh.geometry);
   const key=mesh.name.replace(/-\d+$/,'');byType[key]??=[];
   for(let i=0;i<mesh.count;i++){const m=new T.Matrix4();mesh.getMatrixAt(i,m);assert.ok(m.elements.every(Number.isFinite));byType[key].push(m.elements.map(x=>Math.round(x*100)/100))}
  }
  const expected=(x,y,z,sx,sy,sz)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(),new T.Vector3(sx,sy,sz)).elements.map(x=>Math.round(x*100)/100);
  if(kind==='sub'){
   assert.deepEqual(byType.reef,Array.from({length:40},(_,i)=>expected(i*47%220-110,-59,-18-i*16,5+i%6,4+i%5,6)));
   assert.deepEqual(byType['reef-light'],Array.from({length:40},(_,i)=>i).filter(i=>i%3===0).map(i=>expected(i*47%220-110,-49-i%7,-18-i*16,.5,.5,.5)));
   assert.equal(geometries.size,1);assert.equal(materials.size,2);
  }else{
   assert.deepEqual(byType.hills,Array.from({length:30},(_,i)=>{
    const h=kind==='surface'?8+i%5:15+(i*13)%45,r=18+i%6*4;
    return expected((i%2?1:-1)*(125+i*37%160),h*.5,-i*29,r,h,r);
   }));
   if(kind==='surface')assert.deepEqual(byType.ripples,Array.from({length:26},(_,i)=>expected(i*23%140-70,.01,-i*25,12,.04,.2)));
   if(['air','personal'].includes(kind))assert.deepEqual(byType.clouds,Array.from({length:16},(_,i)=>expected(i*47%320-160,104+i*17%35,-i*39-35,14+i%4*6,4,8)));
   assert.equal(geometries.size,kind==='ground'?1:2);
   assert.equal(materials.size,kind==='ground'?1:2);
  }
 }
});
