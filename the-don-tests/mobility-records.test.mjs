import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,reliefInfo} from '../public/the-don/mobility-core.js';
import {GARDEN_KEY,readGarden,recordMobility} from '../public/the-don/garden-profile.js';
import {createMobilityRecords} from '../public/the-don/mobility-records.js';
import {fleetSelection,orderedFleet} from '../public/the-don/mobility-hangar.js';

const fixture=()=>{
 const bag=new Map(),calls=[];
 const storage={getItem:key=>bag.get(key)??null,setItem:(key,value)=>{calls.push(key);bag.set(key,value)}};
 return {bag,calls,storage};
};
test('vehicle records match the established scoring contract for all 33 craft, including zero-ring records',()=>{
 const a=fixture(),b=fixture(),records=createMobilityRecords(()=>a.storage);
 for(const c of FLEET){
  for(const [gates,support] of [[0,5],[3,4],[2,1],[5,9],[-2,-4]]){
   const expected=recordMobility(b.storage,c.id,gates,support),actual=records.complete(c.id,gates,support);
   assert.deepEqual(actual.profile,expected);assert.equal(actual.persistent,true);
   assert.deepEqual(readGarden(a.storage),expected);
  }
 }
 assert.equal(Object.keys(records.read().profile.courses).length,33);
 assert.equal(Object.keys(records.read().profile.support).length,FLEET.filter(c=>reliefInfo(c.id)).length);
 assert.ok(a.calls.every(key=>key===GARDEN_KEY));
 const prior=a.calls.length;records.read();records.complete('zephyr',0);assert.equal(a.calls.length,prior);
});

test('denied storage getter preserves debrief, replay highs, zero values and hangar ordering in this session only',()=>{
 const records=createMobilityRecords(()=>{throw Error('SecurityError')});
 assert.equal(records.read().persistent,false);
 assert.deepEqual(records.complete('zephyr',0).profile.courses,{zephyr:0});
 const first=records.complete('cairn',4,3);
 assert.equal(first.persistent,false);assert.equal(first.profile.support.cairn,3);
 first.profile.courses.cairn=99;
 const best=records.complete('cairn',1,0);
 assert.deepEqual(best.profile.courses,{zephyr:0,cairn:4});
 assert.deepEqual(best.profile.support,{cairn:3});
 const card=fleetSelection(FLEET.find(c=>c.id==='cairn'),best.profile,best.persistent);
 assert.match(card.record,/local save unavailable/);assert.ok(card.record.endsWith('4/5 rings · 3/5 support'));
 const untried=orderedFleet({order:'untried',profile:records.read().profile});
 assert.deepEqual(untried.slice(-2).map(c=>c.id),['zephyr','cairn']);
 assert.deepEqual(createMobilityRecords(()=>null).read().profile.courses,{});
});

test('quota failure retains local and session bests without replacing other Garden progress; recovery merges latest data',()=>{
 const a=fixture();
 a.storage.setItem(GARDEN_KEY,JSON.stringify({courses:{zephyr:2},visited:['mess'],meals:3,morale:90,lastMeal:'pasta'}));
 let denied=true;
 const guarded={getItem:a.storage.getItem,setItem:(key,value)=>{if(denied)throw Error('QuotaExceededError');a.storage.setItem(key,value)}};
 const records=createMobilityRecords(()=>guarded);
 assert.equal(records.read().persistent,true);
 const failed=records.complete('cairn',3,2);assert.equal(failed.persistent,false);
 assert.equal(failed.profile.courses.zephyr,2);assert.equal(failed.profile.courses.cairn,3);
 assert.equal(readGarden(a.storage).courses.cairn,undefined);
 assert.equal(records.read().persistent,false);
 // Unrelated Garden progress changes separately while storage is constrained.
 a.storage.setItem(GARDEN_KEY,JSON.stringify({courses:{zephyr:4},visited:['clinic'],meals:5,morale:98,lastMeal:'fruit',commendations:['cipher']}));
 denied=false;
 const recovered=records.complete('zephyr',1);
 assert.equal(recovered.persistent,true);assert.deepEqual(recovered.profile,readGarden(a.storage));
 assert.deepEqual(recovered.profile.courses,{zephyr:4,cairn:3});assert.deepEqual(recovered.profile.support,{cairn:2});
 assert.deepEqual(recovered.profile.visited,['clinic']);assert.equal(recovered.profile.meals,5);
 assert.equal(recovered.profile.lastMeal,'fruit');assert.equal(recovered.profile.morale,98);assert.deepEqual(recovered.profile.commendations,['cipher']);
 assert.equal(records.read().persistent,true);
});
test('read denial and malformed Garden data never trigger a destructive replacement',()=>{
 for(const raw of ['','{malformed','null','[]','7']){
  const a=fixture();a.bag.set(GARDEN_KEY,raw);
  const records=createMobilityRecords(()=>a.storage),result=records.complete('deepwatch',5);
  assert.equal(result.persistent,false);assert.equal(result.profile.courses.deepwatch,5);
  assert.equal(a.bag.get(GARDEN_KEY),raw);assert.equal(a.calls.length,0);
 }
 let writes=0,allowed=false;
 const a=fixture(),guarded={getItem:key=>{if(!allowed)throw Error('blocked read');return a.storage.getItem(key)},setItem:(key,value)=>{writes++;a.storage.setItem(key,value)}};
 const records=createMobilityRecords(()=>guarded);
 assert.equal(records.complete('mosaic',5,4).persistent,false);assert.equal(writes,0);
 allowed=true;
 assert.equal(records.complete('silt',2,2).persistent,true);assert.equal(writes,1);
 assert.deepEqual(readGarden(a.storage).courses,{mosaic:5,silt:2});
 assert.deepEqual(readGarden(a.storage).support,{mosaic:4,silt:2});
});

test('temporary storage read failure retains the last readable fleet bests, but never writes the cached snapshot',()=>{
 const a=fixture();
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{zephyr:0,cairn:4},support:{cairn:3},visited:['clinic'],meals:5}));
 let accessible=true;
 const guarded={getItem:key=>{if(!accessible)throw Error('SecurityError');return a.storage.getItem(key)},setItem:a.storage.setItem};
 const records=createMobilityRecords(()=>guarded);
 assert.equal(records.read().persistent,true);
 accessible=false;
 const interrupted=records.read();
 assert.equal(interrupted.persistent,false);
 assert.deepEqual(interrupted.profile.courses,{zephyr:0,cairn:4});
 assert.deepEqual(interrupted.profile.support,{cairn:3});
 // Last-known scores remain visible alongside newly earned session records.
 interrupted.profile.courses.cairn=99;
 const result=records.complete('silt',2,1);
 assert.deepEqual(result.profile.courses,{zephyr:0,cairn:4,silt:2});
 assert.deepEqual(result.profile.support,{cairn:3,silt:1});
 assert.equal(result.persistent,false);
 assert.equal(a.calls.length,0);
 assert.equal(orderedFleet({profile:result.profile,progress:'untried'}).some(c=>c.id==='zephyr'),false);
 // A fresh read takes precedence; do not resurrect a record removed by another
 // session or replace unrelated Garden progress with the stale snapshot.
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{zephyr:5},visited:['mess'],meals:8,lastMeal:'fruit'}));
 accessible=true;
 const recovered=records.complete('silt',1,0);
 assert.deepEqual(recovered.profile.courses,{zephyr:5,silt:2});
 assert.deepEqual(recovered.profile.support,{silt:1});
 assert.deepEqual(recovered.profile.visited,['mess']);
 assert.equal(recovered.profile.meals,8);
 assert.equal(recovered.persistent,true);
 assert.equal(a.calls.length,1);
 assert.deepEqual(readGarden(a.storage),recovered.profile);
});

test('malformed storage after a valid read keeps last-known scores without overwriting raw bytes',()=>{
 const a=fixture();
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{deepwatch:4}}));
 const records=createMobilityRecords(()=>a.storage);
 assert.equal(records.read().profile.courses.deepwatch,4);
 for(const raw of ['','{malformed','null','[]','7']){
  a.bag.set(GARDEN_KEY,raw);
  const result=records.complete('zephyr',2);
  assert.deepEqual(result.profile.courses,{zephyr:2,deepwatch:4});
  assert.equal(result.persistent,false);
  assert.equal(a.bag.get(GARDEN_KEY),raw);
  assert.equal(a.calls.length,0);
 }
});

test('explicit retry recovers pending bests without playing again and preserves latest Garden fields',()=>{
 const a=fixture();
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{zephyr:2},visited:['clinic'],meals:1}));
 let blocked=true;
 const storage={getItem:a.storage.getItem,setItem:(key,value)=>{if(blocked)throw Error('QuotaExceededError');a.storage.setItem(key,value)}};
 const records=createMobilityRecords(()=>storage);
 assert.equal(records.complete('cairn',4,3).persistent,false);
 assert.equal(records.complete('deepwatch',0).persistent,false);
 assert.equal(records.retry().persistent,false);
 assert.equal(a.calls.length,0);
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{zephyr:5,cairn:2},support:{cairn:1},visited:['mess'],meals:8,lastMeal:'fruit',defense:{harbor:6}}));
 blocked=false;
 assert.equal(records.read().persistent,false,'ordinary hangar browsing remains read-only');
 assert.equal(a.calls.length,0);
 const recovered=records.retry();
 assert.equal(recovered.persistent,true);
 assert.deepEqual(recovered.profile.courses,{zephyr:5,cairn:4,deepwatch:0});
 assert.deepEqual(recovered.profile.support,{cairn:3});
 assert.deepEqual(recovered.profile.visited,['mess']);
 assert.equal(recovered.profile.meals,8);
 assert.equal(recovered.profile.lastMeal,'fruit');
 assert.deepEqual(recovered.profile.defense,{harbor:6});
 assert.deepEqual(readGarden(a.storage),recovered.profile);
 assert.equal(a.calls.length,1);
 assert.equal(records.retry().persistent,true);
 assert.equal(a.calls.length,1,'already saved bests are not rewritten');
});

test('explicit retry cannot write cached scores over an unreadable or malformed Garden',()=>{
 const a=fixture();let access=true;
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{zephyr:4}}));
 const storage={getItem:key=>{if(!access)throw Error('Denied');return a.storage.getItem(key)},setItem:a.storage.setItem};
 const records=createMobilityRecords(()=>storage);
 records.read();access=false;
 records.complete('cairn',3,2);
 assert.equal(records.retry().persistent,false);
 assert.equal(records.retry().profile.courses.zephyr,4);
 assert.equal(a.calls.length,0);
 access=true;a.bag.set(GARDEN_KEY,'{bad');
 assert.equal(records.retry().persistent,false);assert.equal(a.bag.get(GARDEN_KEY),'{bad');assert.equal(a.calls.length,0);
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{deepwatch:5},meals:7}));
 const result=records.retry();
 assert.equal(result.persistent,true);assert.deepEqual(result.profile.courses,{deepwatch:5,cairn:3});
 assert.equal(result.profile.meals,7);assert.equal(a.calls.length,1);
});

test('acknowledged bests remain visible during denial but are not restored after a fresh Garden reset',()=>{
 const a=fixture();let readable=true;
 const storage={getItem:key=>{if(!readable)throw Error('Denied');return a.storage.getItem(key)},setItem:a.storage.setItem};
 const records=createMobilityRecords(()=>storage);
 const saved=records.complete('cairn',4,3);
 assert.equal(saved.persistent,true);
 assert.deepEqual(saved.profile.courses,{cairn:4});
 saved.profile.courses.cairn=99;
 readable=false;
 assert.deepEqual(records.read().profile.courses,{cairn:4});
 assert.deepEqual(records.read().profile.support,{cairn:3});
 assert.equal(records.read().persistent,false);
 a.bag.set(GARDEN_KEY,JSON.stringify({visited:['mess'],meals:9}));
 readable=true;
 assert.deepEqual(records.read().profile.courses,{});
 assert.equal(a.calls.length,1);
 const replay=records.complete('zephyr',2);
 assert.deepEqual(replay.profile.courses,{zephyr:2});
 assert.deepEqual(replay.profile.support,{});
 assert.deepEqual(replay.profile.visited,['mess']);
 assert.equal(replay.profile.meals,9);
 assert.deepEqual(readGarden(a.storage),replay.profile);
});

test('a fresh read acknowledges independently persisted craft while retaining other pending records',()=>{
 const a=fixture();let blocked=true;
 const storage={getItem:a.storage.getItem,setItem:(key,value)=>{if(blocked)throw Error('Quota');a.storage.setItem(key,value)}};
 const records=createMobilityRecords(()=>storage);
 records.complete('zephyr',0);
 records.complete('silt',3,2);
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{zephyr:0},visited:['clinic']}));
 const observed=records.read();
 assert.equal(observed.persistent,false);
 assert.deepEqual(observed.profile.courses,{zephyr:0,silt:3});
 assert.equal(a.calls.length,0);
 a.bag.set(GARDEN_KEY,JSON.stringify({visited:['mess'],meals:4}));
 blocked=false;
 const recovered=records.retry();
 assert.deepEqual(recovered.profile.courses,{silt:3});
 assert.deepEqual(recovered.profile.support,{silt:2});
 assert.deepEqual(recovered.profile.visited,['mess']);
 assert.equal(recovered.profile.meals,4);
 assert.equal(a.calls.length,1);
});

test('unacknowledged relief support retains its paired ring record until both are confirmed',()=>{
 const a=fixture();let blocked=true;
 const storage={getItem:a.storage.getItem,setItem:(key,value)=>{if(blocked)throw Error('Quota');a.storage.setItem(key,value)}};
 const records=createMobilityRecords(()=>storage);
 records.complete('cairn',4,3);
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{cairn:4}}));
 assert.equal(records.read().persistent,false);
 a.bag.set(GARDEN_KEY,JSON.stringify({meals:3}));
 blocked=false;
 const recovered=records.retry();
 assert.deepEqual(recovered.profile.courses,{cairn:4});
 assert.deepEqual(recovered.profile.support,{cairn:3});
 assert.equal(recovered.profile.meals,3);
 a.bag.set(GARDEN_KEY,JSON.stringify({meals:5}));
 const after=records.retry();
 assert.deepEqual(after.profile.courses,{});
 assert.deepEqual(after.profile.support,{});
 assert.equal(a.calls.length,1);
});

test('every vehicle class acknowledges its saved best; replay after a reset preserves only the new attempt',()=>{
 for(const craft of FLEET){
  const a=fixture(),records=createMobilityRecords(()=>a.storage);
  const relief=Boolean(reliefInfo(craft.id));
  const initial=records.complete(craft.id,5,4);
  assert.equal(initial.profile.courses[craft.id],5);
  if(relief)assert.equal(initial.profile.support[craft.id],4);
  a.bag.set(GARDEN_KEY,JSON.stringify({morale:83,meals:1}));
  const fresh=records.complete(craft.id,1,1);
  assert.deepEqual(fresh.profile.courses,{[craft.id]:1});
  assert.deepEqual(fresh.profile.support,relief?{[craft.id]:1}:{});
  assert.equal(fresh.profile.morale,83);
  assert.equal(fresh.profile.meals,1);
  assert.equal(a.calls.length,2);
 }
});


test('saving a course best preserves newer Garden fields, unknown craft IDs and unrelated raw values',()=>{
 const a=fixture(),raw={courses:{zephyr:2,newCraft:7,deepwatch:4.75},support:{newCraft:6},
  visited:['mess','future-garden'],meals:5,futureProfile:{version:3,flags:['keep']}};
 a.bag.set(GARDEN_KEY,JSON.stringify(raw));
 const records=createMobilityRecords(()=>a.storage);
 const result=records.complete('cairn',4,3);
 assert.equal(result.persistent,true);
 assert.deepEqual(result.profile.courses,{zephyr:2,cairn:4,deepwatch:4});
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...raw,courses:{...raw.courses,cairn:4},support:{...raw.support,cairn:3}});
 assert.equal(a.calls.length,1);
});

test('retry patches only pending scores into the latest raw Garden record',()=>{
 const a=fixture();let denied=true;
 const storage={getItem:a.storage.getItem,setItem:(key,value)=>{if(denied)throw Error('Quota');a.storage.setItem(key,value)}};
 a.bag.set(GARDEN_KEY,JSON.stringify({futureProfile:{generation:1},courses:{futureCraft:2}}));
 const records=createMobilityRecords(()=>storage);
 assert.equal(records.complete('silt',3,2).persistent,false);
 const latest={futureProfile:{generation:2},courses:{futureCraft:9,zephyr:5,silt:4},support:{futureCraft:8,silt:1},visited:['future-garden']};
 a.bag.set(GARDEN_KEY,JSON.stringify(latest));denied=false;
 const result=records.retry();
 assert.equal(result.persistent,true);
 assert.deepEqual(result.profile.courses,{zephyr:5,silt:4});
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...latest,support:{...latest.support,silt:2}});
 assert.equal(a.calls.length,1);
 records.retry();assert.equal(a.calls.length,1);
});

test('malformed affected group prevents a partial relief save; correction enables retry',()=>{
 for(const invalid of [null,[],7,'future-shape']){
  const a=fixture(),raw={courses:{zephyr:2},support:invalid,extension:{keep:true}};
  a.bag.set(GARDEN_KEY,JSON.stringify(raw));
  const records=createMobilityRecords(()=>a.storage);
  const result=records.complete('cairn',4,3);
  assert.equal(result.persistent,false);assert.equal(result.profile.courses.cairn,4);assert.equal(result.profile.support.cairn,3);
  assert.equal(a.bag.get(GARDEN_KEY),JSON.stringify(raw));assert.equal(a.calls.length,0);
  const repaired={...raw,support:{newCraft:6}};
  a.bag.set(GARDEN_KEY,JSON.stringify(repaired));
  assert.equal(records.retry().persistent,true);
  assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...repaired,courses:{...repaired.courses,cairn:4},support:{...repaired.support,cairn:3}});
  assert.equal(a.calls.length,1);
 }
});

test('unaffected opaque group is not rewritten by a non-relief course record',()=>{
 const a=fixture(),raw={support:['future-format'],futureProfile:{keep:true}};
 a.bag.set(GARDEN_KEY,JSON.stringify(raw));
 const records=createMobilityRecords(()=>a.storage);
 assert.equal(records.complete('zephyr',0).persistent,true);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...raw,courses:{zephyr:0}});
 assert.equal(a.calls.length,1);
});

test('a detected Garden change before saving rebuilds from the latest raw record',()=>{
 const a=fixture();const initial={courses:{zephyr:2},futureProfile:{generation:1},meals:1};
 const latest={courses:{zephyr:5,newCraft:8},support:{newCraft:7},futureProfile:{generation:2},meals:9,visited:['clinic']};
 a.bag.set(GARDEN_KEY,JSON.stringify(initial));let reads=0;
 const storage={getItem:key=>{if(++reads===2)a.bag.set(key,JSON.stringify(latest));return a.storage.getItem(key)},setItem:a.storage.setItem};
 const records=createMobilityRecords(()=>storage),result=records.complete('cairn',4,3);
 assert.equal(result.persistent,true);assert.equal(reads,5);
 assert.deepEqual(result.profile.courses,{zephyr:5,cairn:4});
 assert.deepEqual(result.profile.support,{cairn:3});assert.equal(result.profile.meals,9);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...latest,courses:{...latest.courses,cairn:4},support:{...latest.support,cairn:3}});
 assert.equal(a.calls.length,1);
});

test('a concurrent save that already contains both relief bests needs no redundant write',()=>{
 const a=fixture();let reads=0;
 const latest={courses:{silt:4},support:{silt:3},futureProfile:{keep:true}};
 const storage={getItem:key=>{if(++reads===2)a.bag.set(key,JSON.stringify(latest));return a.storage.getItem(key)},setItem:a.storage.setItem};
 const result=createMobilityRecords(()=>storage).complete('silt',3,2);
 assert.equal(result.persistent,true);assert.deepEqual(result.profile.courses,{silt:4});
 assert.deepEqual(result.profile.support,{silt:3});assert.equal(a.calls.length,0);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),latest);
});

test('continuous detected conflicts stop after a bounded retry and keep the pending score pair',()=>{
 const a=fixture();let reads=0,churn=true;
 const storage={getItem:key=>{reads++;if(churn)a.bag.set(key,JSON.stringify({futureProfile:{generation:reads},meals:reads}));return a.storage.getItem(key)},setItem:a.storage.setItem};
 const records=createMobilityRecords(()=>storage),result=records.complete('cairn',4,3);
 assert.equal(result.persistent,false);assert.equal(reads,5);assert.equal(a.calls.length,0);
 assert.deepEqual(result.profile.courses,{cairn:4});assert.deepEqual(result.profile.support,{cairn:3});
 assert.equal(result.profile.meals,5);
 const latest=JSON.parse(a.bag.get(GARDEN_KEY));
 churn=false;const recovered=records.retry();
 assert.equal(recovered.persistent,true);assert.equal(a.calls.length,1);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...latest,courses:{cairn:4},support:{cairn:3}});
});

test('storage denied at the preflight cannot write the stale record; explicit retry recovers',()=>{
 const a=fixture();let reads=0;
 const initial={courses:{zephyr:1},futureProfile:{keep:true}};
 a.bag.set(GARDEN_KEY,JSON.stringify(initial));
 const storage={getItem:key=>{if(++reads===2)throw Error('SecurityError');return a.storage.getItem(key)},setItem:a.storage.setItem};
 const records=createMobilityRecords(()=>storage),failed=records.complete('deepwatch',0);
 assert.equal(failed.persistent,false);assert.deepEqual(failed.profile.courses,{zephyr:1,deepwatch:0});
 assert.equal(a.calls.length,0);assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),initial);
 const recovered=records.retry();
 assert.equal(recovered.persistent,true);assert.equal(a.calls.length,1);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...initial,courses:{zephyr:1,deepwatch:0}});
});

test('a non-throwing discarded write never reports a confirmed vehicle save',()=>{
 const a=fixture();let discard=true,writes=0;
 const baseline={courses:{zephyr:2},futureProfile:{keep:true}};
 a.bag.set(GARDEN_KEY,JSON.stringify(baseline));
 const storage={getItem:a.storage.getItem,setItem:(key,value)=>{writes++;if(!discard)a.storage.setItem(key,value)}};
 const records=createMobilityRecords(()=>storage);
 const result=records.complete('deepwatch',0);
 assert.equal(result.persistent,false);
 assert.deepEqual(result.profile.courses,{zephyr:2,deepwatch:0});
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),baseline);
 assert.equal(writes,1,'readback does not automatically repeat a write');
 assert.equal(records.read().persistent,false);
 discard=false;
 assert.equal(records.retry().persistent,true);
 assert.equal(writes,2);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...baseline,courses:{zephyr:2,deepwatch:0}});
});

test('post-write competing relief update preserves latest Garden fields and pending score pair',()=>{
 const a=fixture();let replace=true,writes=0;
 const latest={courses:{cairn:4,zephyr:5},support:{cairn:1,newCraft:8},meals:8,visited:['clinic'],futureProfile:{generation:3}};
 const storage={getItem:a.storage.getItem,setItem:(key,value)=>{
  writes++;a.storage.setItem(key,value);
  if(replace)a.bag.set(key,JSON.stringify(latest));
 }};
 const records=createMobilityRecords(()=>storage),result=records.complete('cairn',4,3);
 assert.equal(result.persistent,false);
 assert.deepEqual(result.profile.courses,{cairn:4,zephyr:5});
 assert.deepEqual(result.profile.support,{cairn:3});
 assert.equal(result.profile.meals,8);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),latest);
 assert.equal(writes,1);
 replace=false;
 const recovered=records.retry();
 assert.equal(recovered.persistent,true);
 assert.equal(writes,2);
 assert.deepEqual(JSON.parse(a.bag.get(GARDEN_KEY)),{...latest,support:{...latest.support,cairn:3}});
});

test('a newer equal-or-better post-write receipt is acknowledged without stale UI or redundant writes',()=>{
 const a=fixture();let writes=0;
 const latest={courses:{silt:5},support:{silt:4},visited:['mess'],meals:9,futureProfile:{generation:4}};
 const storage={getItem:a.storage.getItem,setItem:(key,value)=>{writes++;a.storage.setItem(key,value);a.bag.set(key,JSON.stringify(latest))}};
 const records=createMobilityRecords(()=>storage),result=records.complete('silt',4,3);
 assert.equal(result.persistent,true);
 assert.deepEqual(result.profile.courses,{silt:5});
 assert.deepEqual(result.profile.support,{silt:4});
 assert.equal(result.profile.meals,9);
 assert.equal(writes,1);
 assert.equal(records.retry().persistent,true);
 assert.equal(writes,1);
 a.bag.set(GARDEN_KEY,JSON.stringify({meals:10}));
 assert.deepEqual(records.retry().profile.courses,{});
 assert.deepEqual(records.read().profile.support,{});
 assert.equal(writes,1,'confirmed scores are not restored after a later reset');
});

test('denied post-write read leaves receipt unconfirmed; a later read acknowledges without replay',()=>{
 const a=fixture();let denied=false;
 a.bag.set(GARDEN_KEY,JSON.stringify({courses:{zephyr:3},meals:2}));
 const storage={getItem:key=>{if(denied)throw Error('SecurityError');return a.storage.getItem(key)},setItem:(key,value)=>{a.storage.setItem(key,value);denied=true}};
 const records=createMobilityRecords(()=>storage),result=records.complete('apricot',4,3);
 assert.equal(result.persistent,false);
 assert.deepEqual(result.profile.courses,{zephyr:3,apricot:4});
 assert.deepEqual(result.profile.support,{apricot:3});
 assert.equal(a.calls.length,1);
 denied=false;
 const confirmed=records.retry();
 assert.equal(confirmed.persistent,true);
 assert.deepEqual(confirmed.profile,readGarden(a.storage));
 assert.equal(a.calls.length,1,'readback recovery must not rewrite a persisted score');
 a.bag.set(GARDEN_KEY,JSON.stringify({meals:3}));
 assert.deepEqual(records.read().profile.courses,{});
 assert.deepEqual(records.retry().profile.support,{});
 assert.equal(a.calls.length,1);
});
