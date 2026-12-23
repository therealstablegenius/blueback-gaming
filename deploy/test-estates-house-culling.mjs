// Run after npm run build:casino. Pure geometry test of conservative static
// basement-rack occlusion, independent of WebGL or any real player state.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {basementRackVisible,run,STAIR} from '../dist-casino/casino-floor/estate-house.js';
test('within basement and crossing the slab, racks always remain visible',()=>{
  for(const y of [-4,-.05,0,.02])for(const x of [-16,0,16])for(const z of [-8,0,8])
    assert.equal(basementRackVisible(x,y,z),true);
});
test('foyer in front of the staircase cannot see the basement cellar racks',()=>{
  assert.equal(basementRackVisible(0,1.65,7.6),false);
  assert.equal(basementRackVisible(12,1.65,-1.3),false);
});
test('every sampled ray capable of reaching the racks through the ground-floor hole disables culling',()=>{
  const h=run(0);let witnesses=0,culled=0;
  for(let x=-17;x<=17;x+=.75)for(let z=-8;z<=8;z+=.75)for(const y of [.03,.3,1.65,3.3,6.9,12.25]){
    const visible=basementRackVisible(x,y,z);if(!visible)culled++;
    for(const bx of [6,9,12,15,18])for(const by of [-5.4,-3.6,-1.8])for(const bz of [-8.7,-8.35,-8.0]){
      const t=y/(y-by),px=x+(bx-x)*t,pz=z+(bz-z)*t;
      if(px>=h.x0&&px<=h.x1&&pz>=STAIR.zTop&&pz<=STAIR.zBottom){witnesses++;assert.equal(visible,true);}
    }
  }
  assert.ok(witnesses>100&&culled>100);
});
