import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildImpala, IMPALA_AXLES, IMPALA_TRACKS, TIRE_RADIUS} from '../../public/genine/impala.js';

// Only canvas paint calls are stubbed in Node; actual Three r170 geometry and
// transforms are evaluated. WebGL shader/render and input are separate browser checks.
const ctx = {createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillRect(){},strokeRect(){},fillText(){}};
const descriptor=Object.getOwnPropertyDescriptor(globalThis,'document');
function model(){
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>ctx})}});
 try{return buildImpala(T);}finally{if(descriptor)Object.defineProperty(globalThis,'document',descriptor);else delete globalThis.document;}
}
const wheel=(car,side,axle)=>car.children.find(w=>w.userData.side===side&&w.userData.axle===axle);
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<=tol,`${x} vs ${y} (tolerance ${tol})`);
test('original coupe uses publication-referenced axle and tread dimensions',()=>{
 const {car}=model();
 for(const side of ['left','right'])near(wheel(car,side,'front').position.z-wheel(car,side,'rear').position.z,119*.0254);
 for(const [i,axle] of ['rear','front'].entries()){
  const left=wheel(car,'left',axle),right=wheel(car,'right',axle);
  near(right.position.x-left.position.x,IMPALA_TRACKS[i]);near(left.position.z,IMPALA_AXLES[i]);
  near(left.position.y,TIRE_RADIUS);near(right.position.y,TIRE_RADIUS);
 }
 near(IMPALA_TRACKS[0],62.4*.0254);near(IMPALA_TRACKS[1],62.5*.0254);
});
test('tire contact and rolling radius are consistent on the road datum',()=>{
 const {car,update}=model();car.position.y=.01;
 const wheels=['left','right'].flatMap(side=>['rear','front'].map(axle=>wheel(car,side,axle)));
 for(let t=0;t<72;t++){
  const z=t*2*Math.PI*TIRE_RADIUS/72;
  update({phase:'drive',z});car.updateMatrixWorld(true);
  for(const w of wheels){
   near(w.rotation.x*TIRE_RADIUS,z);
   const b=new T.Box3().setFromObject(w,true);
   // Facets of the existing 36-segment circumference may lift up to 1.35 mm.
   assert.ok(b.min.y>=.01-1e-6&&b.min.y<=.0114,`contact ${b.min.y}`);
  }
 }
 const previous=wheels.map(w=>w.rotation.x);update({phase:'paused',z:71*2*Math.PI*TIRE_RADIUS/72});
 assert.deepEqual(wheels.map(w=>w.rotation.x),previous);
});
