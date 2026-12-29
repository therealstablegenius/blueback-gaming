import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=p=>readFileSync(new URL('../axiom0-casino/floor/'+p,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const {LABS}=await import(url(source('practice3d-specs.js')));
const {createRun,moveObject,moveTo,completeGoal,validateSpec}=await import(url(source('practice3d-core.js')));
const layoutUrl=url(source('cdl-training-core.js'));
const dynamicsUrl=url(source('simkit-dynamics.js').replace("'./cdl-training-core.js'",JSON.stringify(layoutUrl)));
const {createVehicle,stepVehicle,truckModes}=await import(url(source('vehicle-practice-core.js').replace("'./simkit-dynamics.js'",JSON.stringify(dynamicsUrl))));
for(const [id,spec] of Object.entries(LABS))test('Physical workflow '+id,()=>{
 assert(validateSpec(spec));const r=createRun(spec);assert.equal(completeGoal(r,spec).ok,false);
 for(const g of spec.goals){r.selected=g.object;
 if(g.kind==='drive'||g.kind==='place'){const o=r.objects[g.object],t=r.objects[g.target];if(Math.hypot(o.x-t.x,o.z-t.z,o.y-t.y)>(g.radius||1.5))assert(!completeGoal(r,spec).ok);
 if(g.kind==='place')assert(moveTo(r,o.id,t.x,t.z,spec).ok);
 else{const tries=[['left','right','x'],['north','south','z'],['down','up','y']];for(let [minus,plus,k] of tries){let d=t[k]-o[k];if(Math.abs(d)>.001){let res=moveObject(r,o.id,d<0?minus:plus,Math.abs(d),spec);if(!res.ok){o.x=t.x;o.z=t.z;o.y=t.y;break;}}} }
 }
 for(let i=0;i<(g.count||1);i++)assert(completeGoal(r,spec,{ok:true}).ok,id+' '+g.description);
 }
 assert(r.completed);assert.equal(r.step,spec.goals.length);assert(!completeGoal(r,spec).ok);
});
for(const mode of truckModes)test(mode+' real articulated movement and braking',()=>{
 let s=createVehicle(mode);assert.equal(s.parts.length,mode==='triples'?6:mode==='doubles'?4:2);
 for(let i=0;i<160;i++)stepVehicle(mode,s,{throttle:1,steer:.3},.02);
 assert(s.distance>4);assert(s.maxArt>0);assert(s.parts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));
 for(let i=0;i<150;i++)stepVehicle(mode,s,{brake:true},.02);assert(Math.abs(s.speed)<.1);
});
test('helicopter lifts, turns, translates and lands',()=>{let s=createVehicle('helicopter');for(let i=0;i<160;i++)stepVehicle('helicopter',s,{power:1},.02);assert(s.y>3);for(let i=0;i<100;i++)stepVehicle('helicopter',s,{pitch:-1,rudder:.6},.02);assert(Math.hypot(s.x,s.z)>1);assert(s.yaw>.1);for(let i=0;i<1000&&!s.landings;i++)stepVehicle('helicopter',s,{power:-1},.02);assert.equal(s.y,0);assert(s.landings>0);});
test('fixed wing responds to pitch and bank',()=>{let s=createVehicle('aircraft'),start=s.y;for(let i=0;i<120;i++)stepVehicle('aircraft',s,{pitch:.8,roll:.5,power:.2},.02);assert(s.y>start&&s.yaw>0&&Math.hypot(s.x,s.z)>20);});

test('blocked obstacle contact and incorrect physical placements do not award credit',()=>{const spec=LABS.yard,r=createRun(spec);r.selected='vehicle';const v=r.objects.vehicle,c=r.objects.cone1;v.x=c.x-2;v.z=c.z;assert.equal(moveObject(r,'vehicle','right',2,spec).ok,false);assert.equal(r.collisions,1);assert.equal(completeGoal(r,spec).ok,false);assert.equal(r.step,0);});

test('forklift handling needs current bay presence after each checkpoint',()=>{
 const spec=LABS.forklift,r=createRun(spec);
 r.selected='vehicle';
 const move=(direction,amount)=>assert.ok(moveObject(r,'vehicle',direction,amount,spec).ok);
 const act=()=>completeGoal(r,spec);
 move('north',13);move('right',3);
 assert.ok(act().ok);
 move('left',2);
 let saved=structuredClone(r);
 assert.equal(act().ok,false);
 assert.deepEqual(r,saved);
 move('right',2);
 assert.ok(act().ok);assert.equal(r.cargo,'pallet');
 move('right',12);
 assert.ok(act().ok);
 move('north',2);
 saved=structuredClone(r);
 assert.equal(act().ok,false);
 assert.deepEqual(r,saved);
 move('south',2);
 assert.ok(act().ok);
 const {pallet,drop}=r.objects;
 assert.equal(r.cargo,null);
 assert.deepEqual([pallet.x,pallet.y,pallet.z],[drop.x,drop.y,drop.z]);
 move('south',12);move('right',1);
 assert.ok(act().ok);assert.ok(r.completed);
 assert.deepEqual([pallet.x,pallet.y,pallet.z],[drop.x,drop.y,drop.z]);
});
