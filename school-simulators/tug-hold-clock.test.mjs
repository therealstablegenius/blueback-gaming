import test from 'node:test';
import assert from 'node:assert/strict';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {TugHoldClock,createRun,moveObject} from '../axiom0-casino/floor/practice3d-core.js';
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const move=(run,dir)=>moveObject(run,'vehicle',dir,dir.endsWith('Turn')?.16:.35,LABS.tugboat);
for(const hz of [15,30,60,90,120,144])test(`identical one-second hold at ${hz} synthetic Hz`,()=>{
 for(const dir of ['forward','leftTurn']){
  const clock=new TugHoldClock(),run=createRun(LABS.tugboat);let ticks=0;
  const start=structuredClone(run.objects.vehicle);
  clock.press('key:test',dir,0);
  for(let n=1;n<=hz;n++)ticks+=clock.advance(n*1000/hz,d=>move(run,d));
  assert.equal(ticks,10);assert.equal(run.collisions,0);
  if(dir==='forward')near(Math.hypot(run.objects.vehicle.x-start.x,run.objects.vehicle.z-start.z),3.5);
  else near(Math.abs(run.objects.vehicle.heading-start.heading),1.6);
 }
});
test('two aliases keep one direction active until the last release; no repeat double-step',()=>{
 const c=new TugHoldClock();let seen=[];
 assert(c.press('key:KeyA','left',0));assert(c.press('key:ArrowLeft','left',10));
 assert(!c.press('key:KeyA','left',20));c.release('key:KeyA',55);
 c.advance(100,d=>seen.push(d));assert.deepEqual(seen,['left']);
 c.release('key:ArrowLeft',105);c.advance(900,d=>seen.push(d));assert.deepEqual(seen,['left']);
});
test('independent pointer releases preserve same-direction hold',()=>{
 const c=new TugHoldClock();let seen=[];
 c.press('pointer:1','forward',0);c.press('pointer:2','forward',5);
 c.release('pointer:1',75);c.advance(100,d=>seen.push(d));assert.deepEqual(seen,['forward']);
 c.release('pointer:2',101);assert.equal(c.advance(1000,d=>seen.push(d)),0);
});
test('long frame stall max two increments, no delayed backlog',()=>{
 const c=new TugHoldClock();let steps=0;c.press('key:KeyW','forward',0);
 assert.equal(c.advance(10000,()=>steps++),2);assert.equal(c.advance(10001,()=>steps++),0);
 assert.equal(c.advance(10100,()=>steps++),1);assert.equal(steps,3);
});
test('idle, reset, hidden/blur and lost context cancellation cannot replay held input',()=>{
 const c=new TugHoldClock();c.press('key:KeyW','forward',0);c.advance(50,()=>assert.fail());
 c.clear();assert.equal(c.advance(5000,()=>assert.fail()),0);
 c.press('key:KeyW','forward',5001);assert.equal(c.advance(5100,()=>assert.fail()),0);
 assert.equal(c.advance(5101,()=>{}),1);
});
test('direction change rebases partial cadence without transferring old input',()=>{
 const c=new TugHoldClock();let seen=[];c.press('key:KeyW','forward',0);
 c.advance(80,d=>seen.push(d));c.release('key:KeyW',81);c.press('key:KeyQ','leftTurn',82);
 c.advance(100,d=>seen.push(d));assert.deepEqual(seen,[]);c.advance(182,d=>seen.push(d));
 assert.deepEqual(seen,['leftTurn']);
});
