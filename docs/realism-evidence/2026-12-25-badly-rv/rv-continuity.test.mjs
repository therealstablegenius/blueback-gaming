import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const BASE='2107d95d5afb36428eef2f0621f906ab2480c80c';
const GAME='axiom0-casino/floor/badly-broken.js';
const source=()=>process.env.BADLY_BASELINE?readFileSync(process.env.BADLY_BASELINE,'utf8'):execFileSync('git',['show',BASE+':'+GAME],{encoding:'utf8'});
const candidate=()=>readFileSync(process.env.BADLY_CANDIDATE||GAME,'utf8');
const data=JSON.parse(readFileSync(process.env.BADLY_RESULTS||fileURLToPath(new URL('browser-results.json',import.meta.url)),'utf8'));
const sample=(v,d)=>data.find(x=>x.version===v&&x.device===d);
test('only four hero-coach factory calls change, preserving every other source character',()=>{
 let expect=source();
 for(const [old,next,count] of [
 ['const van = N.rv({ lit: false })','const van = N.chaseRV({ lit: false })',2],
 ['const car = s ? N.rv()','const car = s ? N.chaseRV()',1],
 ['preview() { const v = N.rv()','preview() { const v = N.chaseRV()',1],
 ]){assert.equal(expect.split(old).length-1,count);expect=expect.replaceAll(old,next);}
 assert.equal(candidate(),expect);
 assert.equal((candidate().match(/N\.rv\(/g)||[]).length,1);
});
for(const device of ['desktop','touch']){
 test(device+' paired wheel envelope, axle placement and rotation evidence',()=>{
  const b=sample('before',device).metric,a=sample('after',device).metric;
  assert.equal(b.rays,1404);assert.equal(a.rays,b.rays);
  assert.equal(b.occupied,1256);assert.equal(a.occupied,0);
  assert.equal(a.axles.length,4);
  assert.deepEqual(a.axles.map(x=>x[2]),b.axles.map(x=>x[2]));
  assert.ok(Math.abs(a.axles[2][2]-a.axles[0][2]-4.8)<1e-9);
  assert.ok(Math.abs(a.axles[1][0]-a.axles[0][0]-2.09)<1e-9);
  assert.ok(a.wheelFloor.every(y=>Math.abs(y)<1e-6));
  assert.ok(b.wheelFloor.every(y=>y<-.005));
  assert.deepEqual(a.rotation,[-1,-1,-1,-1]);assert.deepEqual(a.lights,b.lights);
 });
 test(device+' quality-tier budgets and controlled real-page continuity',()=>{
  const b=sample('before',device),a=sample('after',device);
  for(const r of [b,a]){
   assert.equal(r.pass,true);assert.deepEqual(r.errors,[]);
   assert.equal(r.warning,true);assert.equal(r.save,'2');assert.equal(r.released,true);
   assert.ok(r.travelM>1);assert.ok(r.horseGoal.startsWith('The landing'));
   assert.equal(r.metric.LOW,device==='touch');assert.equal(r.metric.STILL,true);
  }
  assert.deepEqual(a.choice,b.choice);assert.equal(a.levee.line,b.levee.line);
  assert.equal(a.metric.meshes,26);assert.ok(a.metric.triangles<=(device==='touch'?3500:6800));
  assert.ok(a.metric.bytes<=(device==='touch'?220000:352000));
  assert.equal(a.metric.textures.length,device==='touch'?1:3);
  assert.ok(a.metric.previewRender.calls<b.metric.previewRender.calls);
  assert.equal(b.levee.render.calls-a.levee.render.calls,34);
 });
}
