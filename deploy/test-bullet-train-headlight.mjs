// CPU-only built-module regression: no GPU or visual result claimed.
// npm run build:casino && node --test deploy/test-bullet-train-headlight.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-casino/casino-floor/three.module.js';
import { TrainHeadlight } from '../dist-casino/casino-floor/bullet-cab.js';
import { readFileSync } from 'node:fs';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function setup(){
  const scene=new THREE.Scene(), lead=new THREE.Group();
  lead.position.set(1000,.15,-2000); scene.add(lead);
  const rig=new TrainHeadlight(scene); return {scene,lead,rig,l:rig.light};
}
test('one bounded inverse-square direct light replaces inactive point source',()=>{
  const {scene,l}=setup();
  assert.ok(l.isSpotLight); assert.equal(l.intensity,0);
  assert.equal(l.distance,260); assert.equal(l.decay,2); assert.equal(l.castShadow,false);
  assert.equal(scene.children.filter(o=>o.isLight).length,1);
  assert.equal(l.parent,scene); assert.equal(l.target.parent,scene);
});
test('forward rail aim in both directions and at arbitrary heading, even when lead is hidden',()=>{
  for(const heading of [0,Math.PI,Math.PI/2,-Math.PI/2,.73]){
    const {lead,rig,l}=setup(); lead.rotation.y=heading; lead.visible=false;
    rig.update(lead,0,true);
    const dx=Math.sin(heading),dz=Math.cos(heading);
    close(l.position.x,lead.position.x+dx*22.6);
    close(l.position.z,lead.position.z+dz*22.6);
    close(l.position.y,3.08);
    close(l.target.position.x,lead.position.x+dx*100);
    close(l.target.position.z,lead.position.z+dz*100);
    close(l.target.position.y,1.69);
    assert.equal(l.visible,true);
  }
});
test('day/dusk/night smooth intensity, zero outside active run, stable objects',()=>{
  const {scene,lead,rig,l}=setup(); const target=l.target;
  for(const [day,cd] of [[1,4000],[.75,11250],[.5,33000],[.25,69250],[0,120000],[-1,120000],[2,4000]]){
    rig.update(lead,day,true); close(l.intensity,cd);
  }
  rig.update(lead,0,false); assert.equal(l.intensity,0);
  lead.position.x+=500; rig.update(lead,0,true);
  close(l.position.x,lead.position.x);
  assert.equal(l.target,target);
  assert.equal(scene.children.filter(o=>o.isLight).length,1);
});
test('built game updates the independent light after camera visibility, no active light in menu/crash',()=>{
  const s=readFileSync(new URL('../dist-casino/casino-floor/bullet-train.js',import.meta.url),'utf8');
  assert.match(s,/const headlight = new TrainHeadlight\(scene\)/);
  assert.match(s,/cars\[0\]\.visible = !cab\.group\.visible;\s*headlight\.update\(lead, kcSky\.state\.daylight, st\.phase === 'run' && !st\.derail\)/);
  assert.doesNotMatch(s,/train\.userData\.head/);
});
