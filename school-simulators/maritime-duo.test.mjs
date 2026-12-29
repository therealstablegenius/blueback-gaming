import test from 'node:test';
import assert from 'node:assert/strict';
import {DT,SHIPS,createRun,step,selectShip,dock,canDock,obstruction,exportRun} from './maritime-duo/maritime-duo-core.js';
const advance=(r,input,n,dt=DT)=>{for(let i=0;i<n;i++)step(r,input,dt);};
function berth(r){let p=r.ships[r.active];for(let i=0;i<1500&&p.z>-9;i++)assert(step(r,{thrust:1}));assert(p.z<=-9);advance(r,{brake:true},90);assert(canDock(r));assert(dock(r));}
test('both actual control routes are reachable, independent and repeatable',()=>{function run(){const r=createRun();assert(!dock(r));berth(r);assert(!r.completed);assert(selectShip(r,'cruise'));berth(r);assert(r.completed);assert.equal(r.contacts,0);return exportRun(r);}assert.deepEqual(run(),run());});
test('cargo and cruise inertial profiles differ; no moving bridge switch',()=>{const a=createRun(),b=createRun();assert(selectShip(b,'cruise'));advance(a,{thrust:1},120);advance(b,{thrust:1},120);assert(a.ships.cargo.speed>b.ships.cruise.speed);assert(!selectShip(a,'cruise'));assert.equal(a.ships.cruise.z,12);});
test('quay, buoy and second hull use full oriented footprint',()=>{const r=createRun(),other=r.ships.cruise;assert.equal(obstruction({x:-10,z:6.7,yaw:0},'cargo',other),'Marker 1');assert.equal(obstruction({x:-13.8,z:0,yaw:0},'cargo',other),'Quay');assert.equal(obstruction({x:2.5,z:12,yaw:Math.PI/2},'cargo',other),'Cruise hull');assert.equal(obstruction({x:-6,z:8,yaw:0},'cargo',other),null);});
test('rejected move preserves position at swept buoy and recovers by reverse',()=>{const r=createRun(),p=r.ships.cargo;Object.assign(p,{x:-10,z:7.0,yaw:0});let i=0;while(i++<180&&r.contacts===0){const before={...p};if(!step(r,{thrust:1})){assert.equal(p.x,before.x);assert.equal(p.z,before.z);assert.equal(p.yaw,before.yaw);}}assert.equal(r.contacts,1);assert.equal(r.lastContact,'Marker 1');const z=p.z;advance(r,{thrust:-1},20);assert(p.z>z);});
test('turn contact at quay is rejected and heading remains finite',()=>{const r=createRun(),p=r.ships.cargo;Object.assign(p,{x:-13,z:0,yaw:0});for(let i=0;i<300&&r.contacts===0;i++){const y=p.yaw;if(!step(r,{steer:1}))assert.equal(p.yaw,y);}assert.equal(r.lastContact,'Quay');assert(Number.isFinite(p.yaw));});
test('no berth credit while moving, misaligned or in wrong berth',()=>{const r=createRun(),p=r.ships.cargo;Object.assign(p,{z:-10,speed:.2});assert(!dock(r));Object.assign(p,{speed:0,yaw:.3});assert(!dock(r));Object.assign(p,{yaw:0,x:6});assert(!dock(r));Object.assign(p,{x:-6});assert(dock(r));assert(!dock(r));});
test('invalid inputs and oversized steps cannot poison state',()=>{const r=createRun(),before=exportRun(r);assert(!step(r,{thrust:1},8));assert.deepEqual(exportRun(r),before);step(r,{thrust:NaN,steer:Infinity});assert(Number.isFinite(r.ships.cargo.yaw));assert.equal(r.ships.cargo.z,12);assert(!selectShip(r,'unknown'));});
test('60 to 120 Hz straight speed/distance refinement and bounded numerical state',()=>{const a=createRun(),b=createRun();advance(a,{thrust:1},240);advance(b,{thrust:1},480,DT/2);const p=a.ships.cargo,q=b.ships.cargo,expected=SHIPS.cargo.thrust/SHIPS.cargo.drag*(1-Math.exp(-4*SHIPS.cargo.drag));assert(Math.abs(p.speed-expected)<1e-12);assert(Math.abs(p.z-q.z)<.001);assert(Math.abs(p.speed-q.speed)<1e-12);console.log('refinement distance delta',Math.abs(p.z-q.z));});


test('export snapshots cannot alias live replay events or ship state',()=>{
 const r=createRun();assert(selectShip(r,'cruise'));advance(r,{thrust:1},60);const baseline=exportRun(r),detached=exportRun(r);
 detached.events[0].detail='untrusted export edit';detached.events[0].tick=999;detached.ships.cruise.z=999;detached.events.length=0;
 assert.deepEqual(exportRun(r),baseline);assert.equal(baseline.events[0].detail,'cruise');
});
