import test from 'node:test';
import assert from 'node:assert/strict';
import { createLifePilot } from './lifecycle.mjs';
import { createCalendarSession } from './decision-checkpoint.mjs';
import { readDailyRecap } from './daily-recap.mjs';
import { readPersonalRecap } from './personal-recap.mjs';
import { loadKcSources, pilotFromKc, freeSlotsFor } from './kc-fixture.mjs';

const p=createLifePilot([{id:0,age:40,freeSlots:[480,600]},{id:500,age:12,freeSlots:[480]}]);
const request=(extra={})=>({consent:true,worldId:'sim-personal',day:0,minute:15,
  residentId:0,grantRevision:1,availability:p.ids.map(residentId=>({residentId,freeSlots:[480,600]})),...extra});
const grant=(q,extra={})=>({v:1,purpose:'personal-recap',worldId:q.worldId,day:q.day,
  residentId:q.residentId,revision:q.grantRevision,state:'active',fromMinute:0,untilMinute:60,...extra});
const create=(q,pilot=p)=>createCalendarSession(pilot,{...q,minute:0});
const save=s=>s.exportCheckpoint({consent:true});
const apply=(s,residentId,action,extra={})=>s.apply({worldId:s.worldId,day:s.day,
  residentId,expectedRevision:s.read(residentId).revision,minute:0,action,...extra});
const denied={kind:'fictional-personal-recap',status:'hold',reason:'personal-recap-unavailable'};

test('personal-only recap fixes the observable two-resident aggregate disclosure',()=>{
  const q=request(), s=create(q), before=save(s), g=grant(q);
  const prior=readDailyRecap(p,before,q);
  assert.ok(apply(s,500,'accept').ok);
  const after=save(s), changed=readDailyRecap(p,after,q);
  assert.notDeepEqual(prior.cohort,changed.cohort); // original internal diagnostic reveals other status
  const a=readPersonalRecap(p,before,q,g), b=readPersonalRecap(p,after,q,g);
  assert.equal(a.status,'review-only'); assert.deepEqual(a,b);
  assert.deepEqual(a.resident,prior.resident);
  assert.deepEqual(Object.keys(a).sort(),['asOfMinute','attendance','day','fictional','kind','resident','status','worldId']);
  assert.ok(!JSON.stringify(a).includes('500')); assert.equal(save(s),after);
  for(const o of [a,a.resident,a.resident.calendar])assert.ok(Object.isFrozen(o));
});

test('explicit opt-in, current grant, exact purpose and scope are required before reading pilot/checkpoint',()=>{
  const q=request(), g=grant(q); let touched=0;
  const poison={get ids(){touched++;throw Error('private pilot');}};
  for(const [r,l] of [[{...q,consent:false},g],[{...q,consent:1},g],[q,null],[q,{}],
    [q,{...g,v:2}],[q,{...g,purpose:'cloud-save'}],[q,{...g,worldId:'sim-other'}],
    [q,{...g,residentId:500}],[q,{...g,day:1}],[q,{...g,state:'revoked'}],
    [q,{...g,revision:2}],[{...q,grantRevision:2},g],[q,{...g,extra:'private'}],
    [{...q,extra:'private'},g]])assert.deepEqual(readPersonalRecap(poison,'SECRET',r,l),denied);
  assert.equal(touched,0);
});

test('revocation and re-consent do not allow an older request against the supplied latest grant',()=>{
  const q=request(), s=create(q), raw=save(s), g=grant(q);
  assert.equal(readPersonalRecap(p,raw,q,g).status,'review-only');
  assert.deepEqual(readPersonalRecap(p,raw,q,{...g,revision:2,state:'revoked'}),denied);
  assert.deepEqual(readPersonalRecap(p,raw,{...q,grantRevision:2},{...g,revision:2,state:'revoked'}),denied);
  const renewed={...g,revision:3,state:'active',fromMinute:10};
  assert.deepEqual(readPersonalRecap(p,raw,q,renewed),denied);
  assert.equal(readPersonalRecap(p,raw,{...q,grantRevision:3},renewed).status,'review-only');
  // Not actual revocation storage: a forged or rolled-back grant source is out of scope.
});

test('half-open grant window and day-end validity reject backdating or expiration',()=>{
  const q=request(), s=create(q), raw=save(s), g=grant(q,{fromMinute:15,untilMinute:60});
  for(const minute of [0,14,60,61,1440,-1,15.5])
    assert.deepEqual(readPersonalRecap(p,raw,{...q,minute},g),denied);
  for(const minute of [15,59])
    assert.equal(readPersonalRecap(p,raw,{...q,minute},g).status,'review-only');
  assert.equal(readPersonalRecap(p,raw,{...q,minute:1439},{...g,untilMinute:1440}).status,'review-only');
  for(const [fromMinute,untilMinute] of [[-1,20],[0,1441],[20,15],[15,15],[15,NaN]])
    assert.deepEqual(readPersonalRecap(p,raw,q,{...g,fromMinute,untilMinute}),denied);
});

test('strict plain data records refuse getters, symbol keys, inherited grant state and coercion',()=>{
  const q=request(), g=grant(q);let reads=0;
  const accessor={...g,get state(){reads++;return 'active';}};
  const accessRequest={...q,get consent(){reads++;return true;}};
  const inherited=Object.assign(Object.create({state:'active'}),g);
  delete inherited.state;
  for(const [r,l] of [[q,accessor],[accessRequest,g],[q,inherited],[q,{...g,[Symbol('secret')]:1}],
    [q,{...g,revision:'1'}],[{...q,residentId:'0'},g],[{...q,worldId:'sim-'+ 'a'.repeat(25)},g]])
    assert.deepEqual(readPersonalRecap(p,'private',r,l),denied);
  assert.equal(reads,0);
});

test('validated consent never bypasses replay, fresh availability, resident membership or clock checks',()=>{
  const q=request(),s=create(q),g=grant(q),raw=save(s);
  assert.deepEqual(readPersonalRecap(p,raw,{...q,availability:[q.availability[0],{residentId:500,freeSlots:[600]}]},g),denied);
  for(const bad of ['private',p.exportCheckpoint(0,{consent:true}),JSON.stringify({...JSON.parse(raw),worldId:'sim-other'})])
    assert.deepEqual(readPersonalRecap(p,bad,q,g),denied);
  const missing={...q,residentId:42};
  assert.deepEqual(readPersonalRecap(p,raw,missing,grant(missing)),denied);
  const moved=createCalendarSession(p,{...q,minute:30});
  assert.deepEqual(readPersonalRecap(p,save(moved),q,g),denied);
  assert.equal(save(s),raw);
});

test('grant is not emitted, returned fields are allowlisted and a selected resident decision remains visible',()=>{
  const q=request(),s=create(q),g=grant(q,{revision:99,untilMinute:111}),r={...q,grantRevision:99};
  assert.ok(apply(s,0,'accept').ok);const raw=save(s),a=readPersonalRecap(p,raw,r,g),out=JSON.stringify(a);
  assert.equal(a.resident.calendar.status,'accepted');
  for(const key of ['cohort','grant','grantRevision','state','fromMinute','untilMinute','purpose','checkpoint','receipts','session','availability','events','decision'])
    assert.ok(!out.includes('"'+key+'"'),key);
  assert.ok(!out.includes('111'));assert.equal(save(s),raw);
});

test('max replay history stays bounded and no unrelated decision or grant is returned',t=>{
  const pilot=createLifePilot(Array.from({length:100},(_,i)=>({id:i*500,age:40,freeSlots:[480,600]})));
  const q=request({availability:pilot.ids.map(residentId=>({residentId,freeSlots:[480,600]}))});
  const s=create(q,pilot);
  for(const id of pilot.ids){
    assert.ok(apply(s,id,'accept').ok);
    for(let i=0;i<6;i++)assert.ok(apply(s,id,'reschedule',{startMinute:s.read(id).startMinute===480?600:480}).ok);
    assert.ok(apply(s,id,'cancel').ok);
  }
  const raw=save(s),started=performance.now(),r=readPersonalRecap(pilot,raw,q,grant(q)),elapsed=performance.now()-started;
  assert.equal(JSON.parse(raw).decisions.length,800);assert.equal(r.status,'review-only');
  assert.equal(r.resident.calendar.revision,8);assert.ok(!('cohort' in r));
  const bytes=Buffer.byteLength(JSON.stringify(r)); assert.ok(bytes<400);assert.equal(save(s),raw);
  t.diagnostic('800 decisions, checkpoint='+Buffer.byteLength(raw)+'B personal='+bytes+'B cpu_ms='+elapsed.toFixed(2));
});

test('existing fictional KC focal IDs preserve original world, save, grant and requested scope',async t=>{
  const kc=await loadKcSources(),pilot=pilotFromKc(kc),day=188;
  const world=new kc.mind.CitizenWorld(),worldBefore=JSON.stringify(world.toJSON());
  const q=request({worldId:'sim-kc-pilot',day,residentId:pilot.ids[0],availability:pilot.ids.map(residentId=>
    ({residentId,freeSlots:freeSlotsFor(kc.souls.soul(residentId),kc.souls.whereNow,day)}))});
  const g=grant(q), grantBefore=JSON.stringify(g), requestBefore=JSON.stringify(q), s=create(q,pilot), raw=save(s);
  const r=readPersonalRecap(pilot,raw,q,g);
  assert.equal(r.status,'review-only');assert.equal(r.resident.residentId,pilot.ids[0]);
  assert.equal(r.resident.age,pilot.residentDay(pilot.ids[0],day).age);assert.ok(!('cohort' in r));
  assert.equal(JSON.stringify(world.toJSON()),worldBefore);assert.equal(save(s),raw);
  assert.equal(JSON.stringify(g),grantBefore);assert.equal(JSON.stringify(q),requestBefore);
  t.diagnostic('canonical_fictional_ids='+pilot.ids.length+' personal='+Buffer.byteLength(JSON.stringify(r))+'B; no original world writes');
});
