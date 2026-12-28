import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,BERTH_GUIDE,BASIN,createRun,selectShip,step,berthStatus,canDock,dock,obstruction,exportRun} from './maritime-duo/maritime-duo-core.js';
const stage=(id,modify)=>{const r=createRun();if(id==='cruise')assert(selectShip(r,id));Object.assign(r.ships[id],{x:SHIPS[id].x,z:BASIN.berthZ},modify);return r;};
const action=(r,input,count)=>{for(let k=0;k<count;k++)assert(step(r,input));};
test('both original false-pass poses held without any state mutation',()=>{
 for(const id of ['cargo','cruise'])for(const sign of [-1,1]){
  const r=stage(id,{x:SHIPS[id].x+sign*.6,yaw:sign*.19}),s=berthStatus(r),before=exportRun(r);
  assert.equal(obstruction(r.ships[id],id,r.ships[id==='cargo'?'cruise':'cargo']),null);
  assert(!s.ready);assert.equal(s.reason,'Hull envelope crosses inner guide');assert(s.clearance<0);
  assert(!dock(r));assert.deepEqual(exportRun(r),before);
 }
});
test('aligned and rotated interior states have signed clearances and export evidence',()=>{
 for(const id of ['cargo','cruise'])for(const yaw of [-.10,0,.1,2*Math.PI]){
  const r=stage(id,{yaw}),s=berthStatus(r);assert(s.ready);assert(s.clearance>0);assert(dock(r));
  assert.equal(r.events.at(-1).detail,id);assert.deepEqual(r.events.at(-1).berth,{clearance:s.clearance,edgeX:s.edgeX,edgeZ:s.edgeZ,heading:s.heading});
 }
});
test('stripe inner edge, not centerline, is the allowed boundary',()=>{
 for(const id of ['cargo','cruise']){
  const g=BERTH_GUIDE[id],s=SHIPS[id],limit=(g.width-g.stripe-s.beam)/2;
  const at=stage(id,{x:g.x+limit}),inside=stage(id,{x:g.x+limit-1e-5}),outside=stage(id,{x:g.x+limit+1e-5});
  assert(Math.abs(berthStatus(at).edgeX)<1e-9);assert(!canDock(at));assert(canDock(inside));assert(!canDock(outside));
  const zlimit=(g.length-g.stripe-s.length)/2;
  assert(canDock(stage(id,{z:g.z+zlimit-1e-5})));assert(!canDock(stage(id,{z:g.z+zlimit+1e-5})));
 }
});
test('all previous motion and center constraints still apply',()=>{
 for(const id of ['cargo','cruise'])for(const bad of [{speed:.121},{yawRate:.081},{yaw:.201},{x:SHIPS[id].x+.651},{z:BASIN.berthZ+2.001},{yaw:NaN},{x:Infinity},{speed:NaN}]){
  const r=stage(id,bad);assert(!canDock(r));assert(!dock(r));
 }
});
test('inactive bridge, previous berth and nearby other hull cannot award credit',()=>{
 const r=stage('cargo',{});assert(!canDock(r,'cruise'));assert(!canDock(r,'toString'));
 Object.assign(r.ships.cruise,{x:-6,z:-10,yaw:0});assert.equal(berthStatus(r).reason,'Hull contact');assert(!dock(r));
 Object.assign(r.ships.cruise,{x:6,z:12});assert(dock(r));assert(!dock(r));assert(selectShip(r,'cruise'));assert(!canDock(r));
});
test('actual fixed-step action route reaches wrong fit; held without teleport then reset correct routes',()=>{
 const r=createRun();
 action(r,{thrust:1},680);action(r,{brake:true},120);action(r,{steer:-1},36);action(r,{brake:true},120);action(r,{thrust:1},170);action(r,{brake:true},120);
 const before=exportRun(r);assert.equal(r.contacts,0);assert.equal(berthStatus(r).reason,'Hull envelope crosses inner guide');assert(!dock(r));assert.deepEqual(exportRun(r),before);
 const fresh=createRun();for(const id of ['cargo','cruise']){
  if(id==='cruise')assert(selectShip(fresh,id));let p=fresh.ships[id];
  for(let k=0;k<1500&&p.z>-9;k++)assert(step(fresh,{thrust:1}));action(fresh,{brake:true},90);assert(dock(fresh));}
 assert(fresh.completed);assert.equal(fresh.contacts,0);
});
test('independent transformed OBB and original tapered mesh vertices fit all accepted sampled poses',()=>{
 let seed=113,count=0;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
 for(const id of ['cargo','cruise']){
  const s=SHIPS[id],g=BERTH_GUIDE[id],b=s.beam,l=s.length;let accepted=0;
  // Copied only the original Blueback procedural vertex dimensions to independently
  // check the rendered shape and the visible rectangular clearance border.
  const vertices=[[-b*.4,l*.5],[b*.4,l*.5],[b*.5,l*.30],[b*.5,-l*.22],[b*.30,-l*.39],[0,-l*.5],[-b*.30,-l*.39],[-b*.5,-l*.22],[-b*.5,l*.30],[-b/2,l/2],[b/2,l/2],[-b/2,-l/2],[b/2,-l/2]];
  for(let k=0;k<1000;k++){const r=stage(id,{x:g.x+(rand()-.5)*1.3,z:g.z+(rand()-.5)*4,yaw:(rand()-.5)*.4});const p=r.ships[id];if(!canDock(r))continue;accepted++;
   for(const [x,z] of vertices){
    const X=p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),Z=p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw);
    assert(Math.abs(X-g.x)<(g.width-g.stripe)/2+1e-9);assert(Math.abs(Z-g.z)<(g.length-g.stripe)/2+1e-9);
   }
  } assert(accepted>300);count+=accepted;
 } console.log('Seeded accepted poses checked:',count);
});
