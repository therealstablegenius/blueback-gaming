import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyTokyoStations as qualify} from './tokyo-gbfs-station-review.mjs';
const seconds=1798362300,now=seconds*1000;
const env=(stations,last_updated=seconds-10)=>({version:'2.3',ttl:60,last_updated,data:{stations}});
const info=(station_id,lat=35.7,lon=139.75)=>({station_id,lat,lon,name:'Fictional public station'});
const stat=(station_id,extras={})=>({station_id,last_reported:seconds-15,
  num_bikes_available:4,num_docks_available:7,is_installed:true,is_renting:true,is_returning:true,...extras});
const fixture=()=>[env([info('a'),info('b'),info('c',35.8),info('d')]),env([stat('a'),
  stat('b',{is_renting:false}),stat('c',{num_bikes_available:99}),stat('d',{is_installed:false})])];
const check=(modify,reason)=>{const [a,b]=fixture();modify(a,b);const out=qualify(a,b,now);
  assert.equal(out.status,'UNAVAILABLE');assert.equal(out.reason,reason);assert.equal(out.totals,null);assert.equal(out.publicDisplayEligible,false);};
test('fixed region and station opening flags govern aggregate offered stock',()=>{
  const out=qualify(...fixture(),now);assert.deepEqual(out.totals,{stationsInScope:3,reported:3,closed:1,rentalOpen:1,returnOpen:2,bikesOffered:4,docksOffered:14});
  assert.equal(out.oldestReportMs,(seconds-15)*1000);assert.equal(out.ageMs,15000);assert.equal(out.publicDisplayEligible,false);
  assert.equal(out.classification,'STATION_STATUS_REVIEW');
});
test('publisher clock cannot make stale station report current',()=>check((a,b)=>b.data.stations[0].last_reported=seconds-301,'STATION_REPORT_AGE'));
test('stale, future and mistyped feed timestamp fail closed',()=>{
  for(const n of [seconds-301,seconds+1,String(seconds)])check((a,b)=>b.last_updated=n,'STATION_STATUS');
});
test('a station report later than publisher time is rejected',()=>check((a,b)=>b.data.stations[0].last_reported=seconds-9,'STATION_REPORT_AGE'));
test('stale roster and no fixed region do not imply zero stock',()=>{
  check(a=>a.last_updated=seconds-86401,'STATION_INFORMATION');
  check(a=>a.data.stations.forEach(s=>s.lat=35.8),'EMPTY_SCOPE');
});
test('incomplete region, unknown stations and duplicated rows are not totals',()=>{
  check((a,b)=>b.data.stations.pop(),'INCOMPLETE_SCOPE');
  check((a,b)=>b.data.stations.push(stat('e')),'STATION_STATUS_ID');
  check((a,b)=>b.data.stations.push(stat('a')),'STATION_STATUS_ID');
  check(a=>a.data.stations.push(info('a')),'STATION_ROSTER');
});
test('numeric strings, missing flags, null or impossible counts do not coerce',()=>{
  for(const value of [null,'4',-1,Infinity,10001])check((a,b)=>b.data.stations[0].num_bikes_available=value,'STATION_FIELDS');
  check((a,b)=>delete b.data.stations[0].is_renting,'STATION_FIELDS');
  check((a,b)=>b.data.stations[0].is_installed=1,'STATION_FIELDS');
});
test('same region no offered bikes is distinguishable from unavailable',()=>{
  const [a,b]=fixture();for(const s of b.data.stations)s.num_bikes_available=0;
  const out=qualify(a,b,now);assert.equal(out.status,'FRESH_REVIEW');assert.equal(out.totals.bikesOffered,0);
});
test('no vehicle, free bike, history, schedule or unknown version envelope accepted',()=>{
  for(const key of ['vehicles','bikes','trips','predictions'])check((a,b)=>b.data[key]=[],'STATION_STATUS');
  check((a,b)=>b.version='3.0','STATION_STATUS');
});
test('output carries only aggregate values and no raw IDs, positions or payload fields',()=>{
  const [a,b]=fixture();a.data.stations[0].station_id=b.data.stations[0].station_id='SENSITIVE_IDENTIFIER_FIXTURE';
  b.data.stations[0].vehicle_id='VEHICLE_FIXTURE';b.data.stations[0].rider='PERSON_FIXTURE';
  const out=qualify(a,b,now);assert.equal(out.status,'FRESH_REVIEW');
  assert.doesNotMatch(JSON.stringify(out),/SENSITIVE|VEHICLE|PERSON|station_id|latitude|longitude|35\.7|139\.75/);
});
test('upper bound and clock rollback prevent unsafe aggregation',()=>{
  check((a,b)=>b.data.stations=Array(10001).fill(stat('a')),'STATION_STATUS');
  assert.equal(qualify(...fixture(),NaN).reason,'CLOCK');
  assert.equal(qualify(...fixture(),now-20000).reason,'STATION_INFORMATION');
});
test('cached raw snapshots must be requalified using actual delivery clock',()=>{
  const [a,b]=fixture();
  assert.equal(qualify(a,b,now+285000).status,'FRESH_REVIEW');
  const expired=qualify(a,b,now+286000);
  assert.equal(expired.reason,'STATION_REPORT_AGE');assert.equal(expired.totals,null);
  assert.equal(qualify(a,b,now+291000).reason,'STATION_STATUS');
});
