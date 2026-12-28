import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { record, poses, profiles, starts } from './hha-depth-probe.mjs';

const base='74402c737b3d229c5400cc56a6031f1d62712f78',file='public/hells-half-acre/game.js';
const before=execFileSync('git',['show',base+':'+file],{encoding:'utf8'});
const after=readFileSync(file,'utf8');
const old='objs.sort((a,b)=>dist(p,b)-dist(p,a));';
const fixed="// Camera-facing billboards share the wall buffer's forward depth, not radial distance.\n objs.sort((a,b)=>(b.x-a.x)*dirx+(b.y-a.y)*diry);";
const membership=r=>r.columns.map(c=>c.slice().sort());
function invariant(b,a) {
  assert.equal(a.sceneCount,23);
  assert.deepEqual(a.wallDepth,b.wallDepth);
  assert.deepEqual(membership(a),membership(b));
}
test('runtime edit is exactly scoped to the billboard painter comparator',()=>{
  assert.equal(before.split(old).length,2);
  assert.equal(after,before.replace(old,fixed));
});
test('six authored portrait overlap poses: 524 incorrectly ordered columns become zero',()=>{
  let total=0;
  for(const pose of poses){
    const b=record(before,pose,320,591),a=record(after,pose,320,591);
    invariant(b,a);assert.ok(b.shared>0);assert.equal(b.inverted,b.shared);
    assert.equal(a.shared,b.shared);assert.equal(a.inverted,0);assert.equal(a.correct,a.shared);
    total+=b.inverted;
    console.log('portrait scene',b.scene,{shared:b.shared,before:b.inverted,after:a.inverted,depths:b.depths});
  }
  assert.equal(total,524);
});
test('all six same poses on landscape preserve visibility and wall occlusion',()=>{
  for(const pose of poses){const b=record(before,pose,800,504),a=record(after,pose,800,504);invariant(b,a);assert.equal(a.inverted,0);}
});
test('all 23 authored starts preserve wall depth and per-column sprite membership at both sizes',()=>{
  const bs=starts(before),as=starts(after);assert.equal(bs.length,23);assert.deepEqual(as,bs);
  for(const profile of profiles)for(const pose of bs)invariant(record(before,pose,profile.W,profile.H),record(after,pose,profile.W,profile.H));
});
test('test oracle detects original and reversed depth sort when overlap exists',()=>{
  const reversed=after.replace('objs.sort((a,b)=>(b.x-a.x)*dirx+(b.y-a.y)*diry);','objs.sort((a,b)=>(a.x-b.x)*dirx+(a.y-b.y)*diry);');
  assert.notEqual(reversed,after);
  for(const pose of poses){assert.ok(record(before,pose,320,591).inverted>0);assert.ok(record(reversed,pose,320,591).inverted>0);}
});
