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
 if(g.kind==='place'){if(t.support)assert(moveObject(r,o.id,'up',t.support.top,spec).ok);assert(moveTo(r,o.id,t.x,t.z,spec).ok);}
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

test('Evidence workshop: low motion and edge overhang cannot earn credit; contact is dimensionally aligned',()=>{
 const spec=LABS.metacognition,r=createRun(spec),o=r.objects.observation,t=r.objects.evidence;r.selected=o.id;
 assert(!moveTo(r,o.id,t.x,t.z,spec).ok);
 assert.equal(r.step,0);assert(!completeGoal(r,spec).ok);
 // Lift, then stop just outside a fully-supported footprint.
 assert(moveObject(r,o.id,'up',.54,spec).ok);
 assert(moveTo(r,o.id,t.x+.9,t.z,spec).ok);assert(!completeGoal(r,spec).ok);
 assert(moveTo(r,o.id,t.x+.65,t.z,spec).ok);
 assert(moveObject(r,o.id,'leftTurn',Math.PI/4,spec).ok);
 assert(!completeGoal(r,spec).ok,'rotated corner overhang is not fully supported');
 assert(moveTo(r,o.id,t.x+.3,t.z,spec).ok);
 assert(moveObject(r,o.id,'up',.54,spec).ok);
 assert(!completeGoal(r,spec).ok,'airborne block cannot earn placement');
 assert(moveObject(r,o.id,'down',1,spec).ok);
 assert.equal(o.y,t.support.top);
 const x=o.x;assert(completeGoal(r,spec).ok);
 assert.equal(o.x,x);assert.equal(o.y,t.support.top);assert.equal(o.placed,true);assert.equal(r.step,1);
 assert(!moveObject(r,o.id,'up',.54,spec).ok);
});
test('Evidence workshop rejects low swept board crossing and leaves the non-board records workshop unchanged',()=>{
 const spec=LABS.metacognition,r=createRun(spec),o=r.objects.observation,t=r.objects.evidence;
 assert(moveTo(r,o.id,t.x,t.z+4,spec).ok);const initial={x:o.x,z:o.z};
 assert(!moveObject(r,o.id,'north',8,spec).ok);assert.deepEqual({x:o.x,z:o.z},initial);
 assert(moveObject(r,o.id,'up',.54,spec).ok);assert(moveObject(r,o.id,'north',8,spec).ok);
 const other=LABS.corrections,q=createRun(other),g=other.goals[0];q.selected=g.object;const dst=q.objects[g.target];
 assert(moveTo(q,g.object,dst.x,dst.z,other).ok);assert(completeGoal(q,other).ok);
 assert.equal(q.objects[g.object].y,dst.y+.35);
});

test('Operations blocks cannot pass through other resources by drag, button, or vertical descent',()=>{
 const s=LABS.metacognition_ops;
 const replay=()=>{
  const r=createRun(s);r.selected='team';
  assert(!moveTo(r,'team',3,4,s).ok);assert(!moveObject(r,'team','right',9,s).ok);
  assert.equal(r.objects.team.x,-6);assert.equal(r.distance,0);
  assert(moveObject(r,'team','up',.95,s).ok);assert(moveTo(r,'team',0,4,s).ok);
  assert(!moveObject(r,'team','down',.1,s).ok);
  assert(moveTo(r,'team',-5.65,-4,s).ok);assert(moveObject(r,'team','down',.95,s).ok);
  assert(!completeGoal(r,s).ok);assert.equal(r.step,0);
  assert(moveTo(r,'team',-7,-4,s).ok);assert(completeGoal(r,s).ok);
  assert.equal(r.objects.team.y,.54);assert(!moveTo(r,'team',0,0,s).ok);
  assert(moveObject(r,'reserve','up',.54,s).ok);
  assert(!moveTo(r,'reserve',-7,-4,s).ok);
  assert.equal(r.actions.length,1);return r;
 };
 assert.deepEqual(replay(),replay());
});
