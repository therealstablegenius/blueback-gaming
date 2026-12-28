// Reserve integration seam: actual arsenal runtime plus a read-only, optional
// production-core fixture. No character files or release branches are changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as arsenal from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import * as native from '../public/the-don/game-core.js';

const imported=process.env.THE_DON_PRODUCTION_CORE
 ? await import(pathToFileURL(resolve(process.env.THE_DON_PRODUCTION_CORE)).href)
 : null;
const cores=[['arsenal',native],...(imported?[['production fixture',imported]]:[])];
const withoutInventory=s=>Object.fromEntries(Object.entries(s).filter(([key])=>key!=='inventory'));
function attach(s,id){
 assert.equal(typeof arsenal.attachUtilityInventory,'function','explicit fresh-attempt inventory adapter');
 return arsenal.attachUtilityInventory(s,id);
}
for(const [label,core] of cores){
 test(label+': all 360 episode/role/utility combinations preserve the state contract',()=>{
  assert.equal(EPISODES.length,9);assert.equal(arsenal.UTILITY.length,20);
  for(const ep of EPISODES)for(const role of ['don','ally'])for(const item of arsenal.UTILITY){
   // The arsenal core already attaches inventory. The unmodified production
   // core does not. Exercise the adapter on the same freshly returned state.
   const state=core.createRun(ep,role,'runner',item.id);
   if(label==='arsenal')assert.equal(state.inventory?.id,item.id);
   else assert.equal(Object.hasOwn(state,'inventory'),false);
   delete state.inventory;
   const stateBefore=JSON.stringify(withoutInventory(state));
   const rng=state.rng,actor=state.ally,objects=state.objects;
   assert.equal(attach(state,item.id),true);
   assert.equal(JSON.stringify(withoutInventory(state)),stateBefore);
   assert.equal(state.rng,rng);assert.equal(state.ally,actor);assert.equal(state.objects,objects);
   assert.equal(state.inventory.id,item.id);
   const first=state.inventory;
   first.charges=Math.max(0,first.charges-1);first.nextAt=10;
   // Even at time zero a repeat setup or role change must not refill charges.
   assert.equal(attach(state,'iris'),false);assert.equal(state.inventory,first);
   const fit=arsenal.utilityChapterFit(item,ep);
   state.status='complete';
   const receipt=arsenal.utilityDebrief(state);
   assert.equal(receipt.compatible,fit.compatible);assert.equal(receipt.capacity,fit.capacity);
  }
 });
 test(label+': only a fresh playing attempt can receive an inventory',()=>{
  const state=core.createRun(EPISODES[0],'don');delete state.inventory;
  for(const [status,time] of [['paused',0],['failed',0],['complete',0],['playing',.1],['playing',NaN]]){
   state.status=status;state.time=time;
   assert.equal(attach(state,'iris'),false);assert.equal(Object.hasOwn(state,'inventory'),false);
  }
  state.status='playing';state.time=0;
  assert.equal(attach(state,'not-an-item'),true);
  assert.equal(state.inventory.id,arsenal.defaultUtility('don'));
  assert.equal(attach(null,'iris'),false);
  assert.equal(attach(12,'iris'),false);
  const fresh={status:'playing',time:0,mode:'ally',episode:EPISODES[0]};
  for(const invalid of [Object.freeze({...fresh}),{...fresh,mode:'invalid'},{...fresh,episode:null},
   {...fresh,inventory:undefined},Object.assign(Object.create({inventory:{id:'mender'}}),fresh)]){
   const keys=Object.keys(invalid);
   assert.equal(attach(invalid,'iris'),false);assert.deepEqual(Object.keys(invalid),keys);
  }
 });
 test(label+': rescue adapter preserves normal recovery progress and MedSling resets it only on success',()=>{
  for(const mode of ['don','ally']){
   const s=core.createRun(EPISODES[0],mode,'runner','medsling');
   if(!s.inventory)assert.equal(attach(s,'medsling'),true);
   s.ally.hp=0;s.ally.x=s.player.x+1;s.ally.z=s.player.z;
   s.drones=[];s.spawnCd=100;
   core.step(s,.08,{}); // production tracks partial progress without reviving
   if(label==='production fixture'){
    assert.equal(s.ally.hp,0);assert.ok(s.ally.reviveProgress>0);
   }else{
    // Existing arsenal baseline has legacy partial-health recovery.
    assert.ok(s.ally.hp>0);
    s.ally.hp=0;
   }
   const before=s.ally.reviveProgress;
   const saved=s.inventory;
   s.ally.x=s.player.x+6;
   assert.equal(arsenal.useUtility(s).ok,false);
   assert.equal(s.ally.reviveProgress,before);assert.equal(s.inventory,saved);
   s.ally.x=s.player.x+1;
   assert.equal(arsenal.useUtility(s).ok,true);
   assert.equal(s.ally.hp,20);
   if(Object.hasOwn(s.ally,'reviveProgress'))assert.equal(s.ally.reviveProgress,0);
   assert.equal(s.inventory.charges,1);
   assert.equal(s.inventory.receipt.recoveries,1);
   assert.equal(s.inventory.receipt.companionHealth,0);
   assert.equal(attach(s,'mender'),false);assert.equal(s.inventory,saved);
   core.step(s,.08,{});
   assert.equal(s.ally.hp,20);
  }
 });
}
