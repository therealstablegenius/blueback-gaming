import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { buildImpala } from '../../public/genine/impala.js';
import { ROAD_Y } from '../../public/genine/road-surface.js';

// The authored model builds three tiny procedural maps. No GPU is needed to
// verify its real Three.js vertex bounds; only canvas painting is stubbed.
const noop=()=>{};
const gradient={addColorStop:noop};
const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},
  {get:(obj,key)=>obj[key]??noop});
function model(){
  const saved=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{return buildImpala(T);}
  finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;}
}
test('all four assembled tyres meet the stage and road datum; no tire hover or penetration at rest',()=>{
  const {car}=model();
  const wheels=car.children.filter(o=>o.isGroup);
  assert.equal(wheels.length,4);
  for(const floor of [0,ROAD_Y]){
    car.position.y=floor;
    car.updateMatrixWorld(true);
    for(const w of wheels){
      const b=new T.Box3().setFromObject(w,true);
      assert.ok(Math.abs(b.min.y-floor)<1e-6, 'tire gap '+(b.min.y-floor));
      assert.ok(Math.abs((b.max.y-b.min.y)-.706)<1e-6);
    }
  }
});
test('rolling angle matches the authored nominal tyre radius on the existing centerline distance; brake leaves the geometry intact',()=>{
  const {car,update}=model();
  const wheels=car.children.filter(o=>o.isGroup);
  const radius=(new T.Box3().setFromObject(wheels[0],true).getSize(new T.Vector3()).y)/2;
  for(const z of [0,1,10,100,457])for(const braking of [false,true]){
    update({z,phase:'drive',braking});
    for(const w of wheels)assert.ok(Math.abs(w.rotation.x*radius-z)<1e-4);
  }
});
