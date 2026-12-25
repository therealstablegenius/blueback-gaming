// CPU-only regression on the actual built modules, no browser/GPU result implied.
// npm run build:casino && node --test deploy/test-sky-run-launch-light.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-casino/casino-floor/three.module.js';
import { LaunchWorkLight } from '../dist-casino/casino-floor/paraglider-asset.js';
import { readFileSync } from 'node:fs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function setup(){
  const scene=new THREE.Scene(), lamp=new LaunchWorkLight(scene);
  return {scene,lamp};
}
test('one bounded inverse-square light, three mesh components, no shadow pass',()=>{
  const {lamp,scene}=setup();
  assert.equal(lamp.group.parent,scene);
  assert.equal(lamp.group.children.filter(x=>x.isMesh).length,3);
  assert.equal(lamp.group.children.filter(x=>x.isLight).length,1);
  assert.equal(lamp.light.distance,22); assert.equal(lamp.light.decay,2);
  assert.equal(lamp.light.castShadow,false);
  assert.equal(lamp.group.visible,false); assert.equal(lamp.light.intensity,0);
});
test('anchored beside the original running line for all headings; resamples streamed terrain',()=>{
  const {lamp}=setup();
  for (const hdg of [0,Math.PI/2,Math.PI,-Math.PI/2,.73]){
    const from={x:1234,z:-5678,hdg}, player={x:from.x,z:from.z};
    lamp.place(from);
    const dx=lamp.group.position.x-from.x,dz=lamp.group.position.z-from.z;
    close(dx*Math.cos(hdg)+dz*Math.sin(hdg),4.8);
    close(dx*Math.sin(hdg)-dz*Math.cos(hdg),-3);
    lamp.update(0,'fly',player,()=>245); close(lamp.group.position.y,245);
    lamp.update(0,'fly',{x:player.x+1,z:player.z+1},()=>249);
    close(lamp.group.position.x,from.x+dx); close(lamp.group.position.z,from.z+dz);
    close(lamp.group.position.y,249);
  }
});
test('night only, smooth twilight; pause preserved; menu, end, and distant world unaffected',()=>{
  const {lamp}=setup(), p={x:0,z:0}, ground=()=>10;
  lamp.update(0,'fly',p,ground); assert.equal(lamp.group.visible,false);
  lamp.place({...p,hdg:0});
  for(const [day,cd] of [[0,190],[.08,190],[.24,95],[.4,0],[1,0]]){
    lamp.update(day,'fly',p,ground); close(lamp.light.intensity,cd);
    assert.equal(lamp.group.visible,cd>0);
  }
  lamp.update(0,'paused',p,ground); close(lamp.light.intensity,190);
  for(const phase of ['menu','end']){lamp.update(0,phase,p,ground); assert.equal(lamp.group.visible,false); assert.equal(lamp.light.intensity,0);}
  lamp.update(0,'fly',{x:100,z:0},ground); assert.equal(lamp.group.visible,false); assert.equal(lamp.light.intensity,0);
});
test('actual launch integration and geometric illuminance estimate (not a rendered measurement)',()=>{
  const {lamp}=setup(), p={x:0,z:0};
  lamp.place({...p,hdg:0}); lamp.update(0,'fly',p,()=>0);
  const d2=4.8**2+3**2+(2.65-1.4)**2;
  // Match Three r170 point-light cutoff: inverse-square * smooth distance cutoff.
  const estimated=lamp.light.intensity/d2*(1-(Math.sqrt(d2)/lamp.light.distance)**4)**2;
  assert.ok(estimated>5 && estimated<6);
  console.log('normal-facing, unoccluded pilot-height reference illuminance estimate (lux):',estimated.toFixed(3));
  const source=readFileSync('dist-casino/casino-floor/paramotor.js','utf8');
  assert.match(source,/launchWorkLight\.place\(from\)/);
  assert.match(source,/launchWorkLight\.update\(kcSky\.state\.daylight, st\.phase, p, ground\)/);
  assert.match(source,/const launchWorkLight = new LaunchWorkLight\(scene\)/);
});
