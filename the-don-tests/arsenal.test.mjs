import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,readLoadout,writeLoadout,utilityStatus,useUtility,utilityAvailability,utilityGuide,vehicleOperationHref} from '../public/the-don/arsenal.js';
import {FLEET} from '../public/the-don/mobility-core.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,triggerShield,START,EXIT} from '../public/the-don/game-core.js';
test('catalog covers all twelve domains; identities unique, playable utilities have bounded charges and cooldowns',()=>{
  assert.equal(ARSENAL.length,58);
  assert.equal(new Set(ARSENAL.map(a=>a.id)).size,ARSENAL.length);
  for(const domain of ['Infantry','Protection','Reconnaissance','Espionage','Communications','Medical','Rescue','Land','Air','Sea','Engineering','Logistics'])assert.ok(ARSENAL.some(a=>a.domain===domain),domain);
  assert.equal(UTILITY.length,18);
  for(const a of UTILITY){assert.ok(a.charges>0&&a.charges<=3);assert.ok(a.cooldown>=8&&a.cooldown<=24);assert.equal(itemFor(a.id),a)}
  assert.equal(ARSENAL.filter(a=>a.ready==='baseline').length,2);
});
test('loadouts are local, role-specific, validated, and recover from invalid/blocked storage',()=>{
  const data={};const st={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};
  assert.deepEqual(readLoadout(st),{don:'harbor',ally:'mender'});
  assert.equal(writeLoadout(st,{don:'iris',ally:'cairn'}),true);assert.deepEqual(readLoadout(st),{don:'iris',ally:'mender'});
  assert.equal(writeLoadout({setItem(){throw Error()}},{}),false);
  assert.deepEqual(readLoadout({getItem(){throw Error()}}),{don:'harbor',ally:'mender'});
});
test('each chapter and both roles accept every playable utility and preserve baseline mission state',()=>{
  for(const e of EPISODES)for(const role of ['don','ally'])for(const a of UTILITY){
    const s=createRun(e,role,'runner',a.id);assert.equal(s.inventory.id,a.id);assert.equal(s.inventory.charges,a.charges);
    assert.equal(s.progress,0);assert.equal(s.shield,100);assert.equal(s.mode,role);
  }
  assert.equal(createRun(EPISODES[0],'don','runner','not-in-catalog').inventory.id,'harbor');
});
test('mender affects nearest injured eligible player or ally only and retry never spends or resurrects',()=>{
 const s=createRun(EPISODES[0],'ally','runner','mender');
 assert.equal(useUtility(s).ok,false);assert.equal(s.inventory.charges,3);
 s.player.hp=82;s.ally.hp=42;assert.ok(useUtility(s).ok);assert.equal(s.ally.hp,67);assert.equal(s.player.hp,82);
 assert.equal(useUtility(s).ok,false);assert.equal(s.inventory.charges,2);
 s.time=20;s.ally.hp=0;s.player.hp=98;assert.ok(useUtility(s).ok);assert.equal(s.ally.hp,0);assert.equal(s.player.hp,100);
 s.time=40;s.ally.hp=23;s.ally.x=30;assert.equal(useUtility(s).ok,false);
});
test('relay, decoy and barrier are bounded and cannot stack with the baseline field',()=>{
 const relay=createRun(EPISODES[0],'don','runner','whisper');
 assert.equal(useUtility(relay).ok,false);relay.shield=93;assert.ok(useUtility(relay).ok);assert.equal(relay.shield,100);
 for(const id of ['echo','harbor']){const s=createRun(EPISODES[0],'ally','runner',id);triggerShield(s);assert.equal(useUtility(s).ok,false);s.shieldActive=0;assert.ok(useUtility(s).ok);assert.ok(s.shieldActive>0&&s.shieldActive<=3);assert.equal(s.inventory.charges,1);assert.equal(useUtility(s).ok,false)}
});
test('guides are fictional, expire in simulation time, consume finite charges, and cannot activate after completion',()=>{
 for(const id of ['iris','glimpse','lifeline']){
  const s=createRun(EPISODES[0],'ally','runner',id);assert.ok(useUtility(s).ok);assert.ok(utilityGuide(s));assert.equal(utilityStatus(s).charges,2);
  s.drones=[];s.spawnCd=1e9;for(let i=0;i<201;i++)step(s,.04);assert.equal(utilityGuide(s),'');
  s.time=100;assert.ok(useUtility(s).ok);s.time=200;assert.ok(useUtility(s).ok);
  s.time=300;assert.equal(useUtility(s).ok,false);s.status='complete';assert.equal(useUtility(s).ok,false);
 }
});
test('Glyph Key matches three fictional symbols across all episodes and both roles without advancing objectives',()=>{
 for(const e of EPISODES)for(const role of ['don','ally']){
  const s=createRun(e,role,'runner','glyph'),initial=s.progress;
  assert.ok(useUtility(s).ok);assert.equal(s.inventory.charges,1);
  assert.equal(utilityStatus(s).glyph.matched,0);
  assert.equal(useUtility(s).ok,false);assert.equal(s.inventory.charges,1);
  for(let round=0;round<3;round++){
   // Dial advances only on simulation time. Each successive target is distinct.
   for(let i=0;i<12;i++){
    const g=utilityStatus(s).glyph;
    if(g.dial===g.target)break;
    s.time+=.5;
   }
   assert.equal(utilityStatus(s).glyph.dial,utilityStatus(s).glyph.target);
   assert.match(utilityGuide(s),/MATCH NOW/);assert.ok(useUtility(s).ok);
   assert.equal(s.inventory.charges,1);
  }
  assert.equal(s.score,100);assert.equal(s.progress,initial);assert.equal(s.extraction,false);
  assert.equal(utilityStatus(s).glyph,null);assert.equal(useUtility(s).ok,false);assert.equal(s.score,100);
  s.time=24;assert.ok(useUtility(s).ok);assert.equal(s.inventory.charges,0);
  for(let round=0;round<3;round++){
   while(utilityStatus(s).glyph.dial!==utilityStatus(s).glyph.target)s.time+=.5;
   assert.ok(useUtility(s).ok);
  }
  assert.equal(s.score,200);assert.equal(s.inventory.charges,0);assert.equal(useUtility(s).ok,false);
 }
});
test('Glyph Key rejects expiration and inactive mission and only spends a starting charge',()=>{
 const s=createRun(EPISODES[8],'ally','runner','glyph');
 assert.ok(useUtility(s).ok);s.time=1.5;assert.ok(useUtility(s).ok);
 s.time=21;assert.equal(utilityStatus(s).glyph,null);assert.match(utilityGuide(s),/expired/);
 assert.equal(useUtility(s).ok,false);assert.equal(s.score,0);assert.equal(s.inventory.charges,1);
 s.time=24;assert.ok(useUtility(s).ok);assert.equal(s.inventory.charges,0);
 s.status='complete';s.time=25.5;assert.equal(useUtility(s).ok,false);assert.equal(s.score,0);
});

test('Supply Loom delivers at each existing arena landmark once across nine episodes and both roles',()=>{
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const s=createRun(ep,role,'runner','supply'),base={progress:s.progress,extraction:s.extraction,shield:s.shield,hp:s.player.hp,beacon:s.beacon.hp,objects:JSON.stringify(s.objects)};
  assert.deepEqual(utilityStatus(s).supply,{delivered:0,total:2,target:'staging',name:'Staging pad',inRange:true,range:0,direction:'here'});
  assert.match(utilityGuide(s),/0\/2.*Staging pad.*In reach/);
  assert.ok(useUtility(s).ok);assert.equal(s.score,75);assert.equal(s.inventory.charges,1);
  assert.equal(utilityStatus(s).supply.target,'evacuation');assert.match(utilityGuide(s),/1\/2.*Evacuation gate/);
  Object.assign(s.player,EXIT);assert.equal(useUtility(s).ok,false); // cooldown at a different landmark
  s.time=10;Object.assign(s.player,START);assert.equal(useUtility(s).ok,false);
  Object.assign(s.player,{x:EXIT.x+5.01,z:EXIT.z});assert.equal(useUtility(s).ok,false);assert.equal(s.inventory.charges,1);
  Object.assign(s.player,{x:EXIT.x+5,z:EXIT.z});assert.ok(useUtility(s).ok);
  assert.equal(s.score,150);assert.equal(s.inventory.charges,0);assert.equal(utilityStatus(s).supply.delivered,2);
  assert.match(utilityGuide(s),/2\/2.*Complete/);s.time=100;assert.equal(useUtility(s).ok,false);
  assert.deepEqual({progress:s.progress,extraction:s.extraction,shield:s.shield,hp:s.player.hp,beacon:s.beacon.hp,objects:JSON.stringify(s.objects)},base);
 }
});
test('Supply Loom rejects distant or non-playing deliveries, supports either order, and resets on new runs',()=>{
 const s=createRun(EPISODES[6],'ally','runner','supply');
 Object.assign(s.player,{x:0,z:0});assert.equal(useUtility(s).ok,false);assert.equal(s.inventory.nextAt,0);assert.equal(s.inventory.charges,2);
 Object.assign(s.player,EXIT);s.status='failed';assert.equal(useUtility(s).ok,false);s.status='playing';
 assert.ok(useUtility(s).ok);assert.deepEqual(s.inventory.deliveries,['evacuation']);
 s.status='paused';const frozen=utilityStatus(s);step(s,.08);assert.deepEqual(utilityStatus(s),frozen);
 s.status='playing';s.time=10;Object.assign(s.player,START);assert.ok(useUtility(s).ok);assert.deepEqual(s.inventory.deliveries,['evacuation','staging']);
 assert.equal(utilityStatus(createRun(EPISODES[6],'ally','runner','supply')).supply.delivered,0);
});

test('catalog is a one-to-one projection of all playable fleet IDs and preserves episode and role',()=>{
 const linked=ARSENAL.filter(item=>item.ready==='vehicle');
 assert.equal(linked.length,FLEET.length);
 assert.deepEqual(new Set(linked.map(item=>item.id)),new Set(FLEET.map(c=>c.id)));
 for(const craft of FLEET){
  assert.equal(itemFor(craft.id).name,craft.name);
  assert.ok(itemFor(craft.id).description);
  for(const ep of EPISODES)for(const role of ['don','ally']){
   const u=new URL(vehicleOperationHref(craft.id,role,ep.id),'https://example.invalid/the-don/index.html');
   assert.equal(u.pathname,'/the-don/mobility.html');
   assert.equal(u.searchParams.get('vehicle'),craft.id);
   assert.equal(u.searchParams.get('role'),role);
   assert.equal(u.searchParams.get('episode'),String(ep.id));
  }
 }
 assert.equal(vehicleOperationHref('not-a-vehicle','don',3),null);
 assert.equal(vehicleOperationHref('field-grid','ally',2),null);
 for(const ep of [0,10,null,NaN,2.5,'bad']){
  assert.equal(vehicleOperationHref('deepwatch','invalid',ep),'./mobility.html?vehicle=deepwatch&role=ally&episode=1');
 }
 assert.equal(ARSENAL.filter(item=>item.ready==='concept').length,5);
});

test('shared utility readiness is read-only, agrees with blocked activation, and changes with mission context',()=>{
 const deny=(s,code,reason)=>{
  const before=JSON.stringify(s);
  const a=utilityAvailability(s);
  assert.equal(a.available,false);assert.equal(a.code,code);assert.equal(a.reason,reason);
  assert.deepEqual(useUtility(s),{ok:false,reason});assert.equal(JSON.stringify(s),before);
 };
 const ready=(s,code='ready')=>{
  const before=JSON.stringify(s);assert.equal(utilityAvailability(s).available,true);
  assert.equal(utilityAvailability(s).code,code);assert.equal(JSON.stringify(s),before);
 };
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const run=id=>createRun(ep,role,'runner',id);
  const heal=run('mender');deny(heal,'no-injury','No injured teammate in reach.');
  heal.ally.hp=50;heal.ally.x=30;deny(heal,'no-injury','No injured teammate in reach.');
  heal.ally.x=3;heal.ally.z=33;ready(heal);assert.ok(useUtility(heal).ok);
  deny(heal,'cooldown','Utility on cooldown.');heal.time=20;ready(heal);
  const tie=run('mender');tie.player.hp=tie.ally.hp=60;ready(tie);assert.ok(useUtility(tie).ok);
  assert.equal(tie.player.hp,85);assert.equal(tie.ally.hp,60);
  const relay=run('whisper');deny(relay,'full-shield','Shield energy is already full.');
  relay.shield=65;ready(relay);assert.ok(useUtility(relay).ok);
  for(const id of ['echo','harbor']){
   const field=run(id);triggerShield(field);deny(field,'field-active','Protective field already active.');
   field.shieldActive=0;ready(field);assert.ok(useUtility(field).ok);
  }
  const supply=run('supply');Object.assign(supply.player,{x:0,z:0});
  deny(supply,'supply-range','Supply Loom: move to Staging pad.');
  Object.assign(supply.player,START);ready(supply);assert.ok(useUtility(supply).ok);
  const glyph=run('glyph');glyph.inventory.charges=1;ready(glyph);assert.ok(useUtility(glyph).ok);
  assert.equal(glyph.inventory.charges,0);ready(glyph,'matching');
  glyph.time=21;deny(glyph,'empty','No charges remaining this attempt.');
  for(const id of ['iris','glimpse','lifeline']){
   const s=run(id);ready(s);s.status='paused';deny(s,'inactive','Utility unavailable.');
   s.status='playing';s.inventory.charges=0;deny(s,'empty','No charges remaining this attempt.');
   s.inventory.charges=1;s.status='complete';deny(s,'inactive','Utility unavailable.');
  }
 }
 assert.equal(utilityAvailability(null).code,'inactive');
 assert.equal(utilityAvailability({status:'playing',inventory:{id:'invalid'}}).code,'inactive');
});

