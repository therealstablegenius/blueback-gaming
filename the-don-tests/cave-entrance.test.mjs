import {test} from 'node:test';
import assert from 'node:assert/strict';
import {caveEntrance,nearCave} from '../public/the-don/cave-entrance.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,START,SIZE,distance} from '../public/the-don/game-core.js';
test('all nine playable arenas have reachable, separately named fictional cave entrances',()=>{
 const names=new Set();
 for(const ep of EPISODES){
  const e=caveEntrance(ep.id);
  names.add(e.sector.name);
  assert.ok(Math.abs(e.x)<SIZE&&Math.abs(e.z)<SIZE);
  assert.ok(!nearCave(START,e));
  assert.ok(nearCave({x:e.x,z:e.z},e));
  assert.equal(nearCave({x:e.x+e.radius+.1,z:e.z},e),false);
  for(const role of ['ally','don']){
   const s=createRun(ep,role);
   for(const o of s.objects)assert.ok(distance(e,o)>e.radius);
   assert.equal(s.obstacles.some(o=>Math.abs(e.x-o.x)<o.w/2&&Math.abs(e.z-o.z)<o.d/2),false);
  }
 }
 assert.equal(names.size,9);
});
