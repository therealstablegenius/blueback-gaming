// CPU-only regression against the actual shipping Three.js particle block.
// Does not initialize WebGL or measure rendering performance.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
const text=readFileSync(process.env.OZARK_SOURCE||new URL('../axiom0-casino/floor/ozark-dive.js',import.meta.url),'utf8');
const init=text.split('/* ---------------- particles: marine snow, bubbles, silt ---------------- */')[1].split('/* ---------------- post-processing')[0];
const update=text.split('  skyDome.position.copy(camera.position); skyDome.visible = !under; ridgeGroup.visible=!under||depth<1;')[1].split('  life.update(dt, pos);')[0];
assert.ok(init.includes('snowGeo')&&update.includes('snow.visible'));
function fixture(){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),motion={matches:false},st={t:42};
 let seed=12345;
 const rnd=(l,h)=>l+(h-l)*((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 // Stub only cave queries to test all particle lifecycle branches deterministically.
 let top=false;
 const p=new Function('THREE','scene','camera','motion','st','rnd','inCave','caveSDF',
  init+'\nreturn {snow,snowPos,snowGeo,bubbles,bubPos,bubV,bubGeo,siltCloud,siltPos,siltLife,siltGeo,step(under,dt){'+update+'}};')(
  THREE,scene,camera,motion,st,rnd,()=>top,()=>top?1:-1);
 return {...p,camera,motion,top(value){top=value;},versions(){return [p.snowGeo,p.bubGeo,p.siltGeo].map(g=>g.attributes.position.version);},visible(){return [p.snow,p.bubbles,p.siltCloud].map(x=>x.visible);}};
}
test('all three moving position buffers use dynamic usage and never rely on static culling spheres',()=>{
 const z=fixture();
 for(const g of [z.snowGeo,z.bubGeo,z.siltGeo])assert.equal(g.attributes.position.usage,THREE.DynamicDrawUsage);
 assert.ok([z.snow,z.bubbles,z.siltCloud].every(x=>!x.frustumCulled));
 assert.deepEqual([z.snowGeo,z.bubGeo,z.siltGeo].map(g=>g.attributes.position.count),[1600,240,400]);
});
test('surface idle does not upload empty pools or draw particles',()=>{
 const z=fixture(),v=z.versions();
 z.camera.position.set(37,.2,241);for(let i=0;i<4;i++)z.step(false,1/60);
 assert.deepEqual(z.versions(),v);assert.deepEqual(z.visible(),[false,false,false]);
});
test('arbitrary camera relocation wraps all 1600 particles into a 30m camera-centered cube in one step',()=>{
 const z=fixture();
 for(const coords of [[30,-6,100],[0,-121,-480],[-842,-200,919],[0,-1,0]]){
  z.camera.position.set(...coords);z.step(true,1/60);
  for(let i=0;i<z.snowPos.length;i++)assert.ok(Math.abs(z.snowPos[i]-coords[i%3])<=15.0001);
  assert.equal(z.snow.visible,true);
 }
});
test('reduced motion stationary marine snow and empty pools skip unchanged uploads',()=>{
 const z=fixture();z.camera.position.set(0,-121,-480);z.motion.matches=true;z.step(true,1/60);
 const v=z.versions(),old=z.snowPos.slice();for(let i=0;i<20;i++)z.step(true,1/60);
 assert.deepEqual(z.versions(),v);assert.deepEqual(z.snowPos,old);
});
test('spawned, naturally expired and re-used bubble and silt slots update only while needed',()=>{
 const z=fixture(),v=z.versions();z.camera.position.set(0,-6,100);
 z.bubPos.set([0,-.03,100],0);z.bubV[0]=1;
 z.siltPos.set([0,-6,100],0);z.siltLife[0]=.03;
 z.step(true,1/60);assert.deepEqual(z.visible(),[true,true,true]);
 assert.deepEqual(z.versions(),v.map(x=>x+1));
 z.step(true,1/60);assert.deepEqual(z.visible(),[true,false,false]);
 assert.equal(z.bubPos[0],9999);assert.equal(z.siltPos[0],9999);
 const expired=z.versions();z.step(true,1/60);assert.deepEqual(z.versions().slice(1),expired.slice(1));
 z.bubPos.set([0,-30,100],0);z.siltPos.set([0,-30,100],0);z.siltLife[0]=8;
 z.step(true,1/60);assert.deepEqual(z.visible(),[true,true,true]);
 z.top(true);z.step(true,1/60);assert.deepEqual(z.visible(),[true,false,true]);
});
