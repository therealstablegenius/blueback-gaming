import test from 'node:test';
import assert from 'node:assert/strict';
import {moonCycle,talons} from './axiom0-casino/floor/london-howl.js';
import {AxiomHyperGeodesicCore} from './axiom0-casino/floor/truth-ave-core.js';
import * as T from 'three';

test('howl requires an eligible sprint edge and cannot repeat on hold',()=>{
  const w=moonCycle();
  assert.equal(w.tick(.02,true,false),false);
  assert.equal(w.tick(.02,true,true),false);
  w.tick(.02,false,true);
  assert.equal(w.tick(.02,true,true),true);
  assert.equal(w.burst,4);
  for(let i=0;i<80;i++) assert.equal(w.tick(.05,true,true),false);
  assert.ok(w.burst<1e-8);
  assert.ok(w.pursuit);
  for(let i=0;i<121;i++) w.tick(.05,false,true);
  assert.equal(w.pursuit,false);
  assert.equal(w.tick(.05,true,true),false);
  for(let i=0;i<180;i++) assert.equal(w.tick(.05,true,true),false);
  w.tick(.05,false,true);
  assert.ok(w.tick(.05,true,true));
  assert.equal(moonCycle().burst,0);
});

test('talons reuse geometry, respond to aspect ratio and hide at rest',()=>{
  const camera=new T.PerspectiveCamera(75,16/9,.08,1600);
  const show=talons(T,camera,false), root=camera.children[0];
  assert.equal(root.visible,false);
  show(3);
  assert.equal(root.children.length,8);
  assert.equal(new Set(root.children.map(c=>c.geometry)).size,1);
  const landscape=root.scale.x;
  camera.aspect=.5; show(2);
  assert.ok(root.scale.x<landscape);
  show(0); assert.equal(root.visible,false);
});

test('sprint boost works in the movement solver without changing walking speed',()=>{
  function travel(boost,sprint){
    const core=new AxiomHyperGeodesicCore();
    core.setPosition(0,0);
    for(let i=0;i<90;i++){
      const base=core.sprintSpeed;
      core.sprintSpeed=base*boost;
      core.step(1/60,{forward:1,right:0,sprint});
      core.sprintSpeed=base;
    }
    return Math.abs(core.z);
  }
  assert.ok(travel(1.32,true)>1.2*travel(1,true));
  assert.equal(travel(1.32,false),travel(1,false));
});
