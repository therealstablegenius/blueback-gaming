import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {initial,latch,power,indexChair,liftChair,viewCrown,selectRow,sweep,summary,totals,zone,ROWS,COLS,PRESETS,swivelAngle,liftOffset} from './barber-chair-core.js';
import {createBarberScene,surface,angles,clipPose} from './barber-chair-model.js';
import {LABS} from '../../axiom0-casino/floor/practice3d-specs.js';
import {createRun,completeGoal} from '../../axiom0-casino/floor/practice3d-core.js';
test('baseline generic groom gets whole operation credit without physical contact',()=>{
 const spec=LABS.barber,r=createRun(spec);r.step=3;r.selected='chair';assert.equal(spec.goals[3].operation,'groom');
 assert.equal(completeGoal(r,spec).ok,true);assert.equal(r.step,4);
});
test('240 patches and latch required',()=>{let s=initial();assert.equal(s.values.flat().length,240);assert.equal(power(s,true),false);assert.equal(sweep(s,5,1).changed,0);assert.equal(s.values.flat().filter(n=>n<3).length,0);});
test('local contact, irreversible length and explicit reposition',()=>{
 const s=initial();latch(s);power(s,true);assert.equal(sweep(s,5,2).changed,1);
 assert.equal(s.values[0][0],2);assert.equal(s.values.flat().filter(n=>n<3).length,1);
 assert.equal(sweep(s,80,1).rejected,true);assert.equal(s.position,5);
 assert.equal(sweep(s,0,3).changed,0);assert.equal(s.values[0][0],2);power(s,false);sweep(s,100,1);assert.equal(s.values.flat().filter(n=>n<3).length,1);
});
test('chair lift, index, crown and band transitions park tool; invalid input unchanged',()=>{
 const s=initial();latch(s);for(const f of [()=>indexChair(s,1),()=>liftChair(s,4),()=>viewCrown(s,true),()=>selectRow(s,3)]){power(s,true);assert(f());assert(!s.enabled);}
 assert.equal(zone(s),4);assert.equal(s.height,4);assert.equal(s.row,3);assert.equal(swivelAngle(s),-Math.PI/2);assert.equal(liftOffset(s),.48);
 const b=JSON.stringify(s);assert.equal(indexChair(s,4),false);assert.equal(liftChair(s,-1),false);assert.equal(selectRow(s,9),false);assert(sweep(s,NaN,1).rejected);assert.equal(JSON.stringify(s),b);
});
test('all zones and bands reachable, sweep partition invariant for legal monotone increments',()=>{
 for(const preset of Object.keys(PRESETS)){
  const signatures=[];
  for(const step of [1,5,10,12]){
   let s=initial(preset);latch(s);
   for(let z=0;z<5;z++){if(z===4)viewCrown(s,true);else indexChair(s,z);
    for(let r=0;r<ROWS;r++){selectRow(s,r);sweep(s,0,PRESETS[preset][z]);power(s,true);for(let x=step;x<100;x+=step)sweep(s,x,PRESETS[preset][z]);sweep(s,100,PRESETS[preset][z]);power(s,false);}
   }assert.equal(totals(s).match,240);assert.equal(totals(s).short,0);signatures.push(JSON.stringify(s.values));
  }assert(signatures.every(x=>x===signatures[0]));
 }
});
test('2D rows distinct with no cross-band shortening',()=>{let s=initial();latch(s);selectRow(s,2);power(s,true);sweep(s,5,1);assert.equal(s.values[0][2*COLS],1);assert.equal(s.values.flat().filter(n=>n===1).length,1);assert.equal(summary(s).short,1);});
test('render geometry uses actual indexed frame, fixed chair base and continuous ram overlap',()=>{
 for(const low of [false,true]){
  const m=createBarberScene(T,{low});let s=initial();latch(s);
  assert.equal(m.hair.count,240*(low?2:4));const ramBox=new T.Box3(),oldBox=new T.Box3();
  for(let q=0;q<=4;q++){liftChair(s,q);indexChair(s,q%4);selectRow(s,q%4);m.sync(s);m.root.updateMatrixWorld(true);
   assert.equal(m.pivot.position.y,q*.12);assert.equal(m.pivot.rotation.y,-(q%4)*Math.PI/2);
   ramBox.setFromObject(m.ram);assert(ramBox.min.y<=.665+1e-9);assert(ramBox.max.y>=.665);
   if(q===0)oldBox.copy(ramBox);assert(Math.abs(ramBox.min.y-oldBox.min.y-q*.12)<1e-8);
   power(s,true);m.sync(s);const p=clipPose(T,zone(s),s.position,s.row).position;m.pivot.localToWorld(p);assert(m.clip.position.distanceTo(p)<1e-10);
  }m.dispose();m.dispose();
 }
});
test('all 240 contact anchors finite and normalized, tool offset in head-local 0.11 model units',()=>{
 let min=Infinity,max=0;
 for(let z=0;z<5;z++)for(let r=0;r<4;r++)for(let c=0;c<12;c++){
  const x=(c+.5)*100/12,[theta,phi]=angles(z,x/100,(r+.5)/4),a=surface(T,theta,phi),b=clipPose(T,z,x,r);
  const d=b.position.distanceTo(a.p);assert(Math.abs(a.normal.length()-1)<1e-12);assert(Math.abs(d-.11)<1e-12);
  min=Math.min(min,d);max=Math.max(max,d);assert(Math.abs(b.quaternion.length()-1)<1e-12);
 }console.log('240 head-local guard offsets, min/max',min,max);
});
test('only changed patch matrices are rewritten; chair change no hair updates',()=>{
 const m=createBarberScene(T);let s=initial();let writes=0;const original=m.hair.setMatrixAt.bind(m.hair);m.hair.setMatrixAt=(...args)=>{writes++;return original(...args);};
 m.sync(s);assert.equal(writes,960);writes=0;liftChair(s,3);indexChair(s,1);m.sync(s);assert.equal(writes,0);latch(s);power(s,true);sweep(s,5,1);m.sync(s);assert.equal(writes,4);m.dispose();
});
test('reset no progressive state or record',()=>{let s=initial();latch(s);power(s,true);sweep(s,5,1);let reset=initial();assert.equal(reset.values.flat().filter(x=>x<3).length,0);assert.equal(reset.cape,false);assert.equal(reset.enabled,false);});
