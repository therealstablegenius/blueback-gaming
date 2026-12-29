import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPECTED_LINES,MIN_REFRESH_MS,MAX_RECEIPT_AGE_MS,MAX_TRANSPORT_AGE_S,SOURCE,qualify,present} from './london-tube-status-candidate.mjs';
const NOW=Date.parse('2026-12-29T01:05:00Z'), iso=x=>new Date(x).toISOString();
const period=(opts={})=>({fromDate:iso(NOW-120000),toDate:iso(NOW+90000),isNow:true,...opts});
const good=()=>({statusSeverity:10,statusSeverityDescription:'Good Service',validityPeriods:[]});
const delay=(opts={})=>({statusSeverity:9,statusSeverityDescription:'Minor Delays',validityPeriods:[period()],...opts});
const line=(id,statuses=[good()],extra={})=>({id,modeName:'tube',lineStatuses:statuses,...extra});
const all=()=>EXPECTED_LINES.map(id=>line(id));
const checkCounts=(s,values)=>{assert.equal(s.status,'RECEIPT_ONLY_REPORT');assert.deepEqual(s.counts,values);
  assert.equal(Object.values(s.counts).reduce((a,b)=>a+b,0),11);assert.equal(s.sourceObservedAt,null);assert.equal(s.source,SOURCE);};
const counts=(g=0,d=0,p=0,u=0,m=0)=>({reportedGood:g,reportedDisrupted:d,plannedOrInfo:p,unknown:u,missing:m});

test('all eleven explicit reports counted once; no source observation timestamp inferred',()=>{
  const s=qualify(all(),NOW,0);checkCounts(s,counts(11));assert.equal(s.validUntil,NOW+120000);
  assert.equal(MIN_REFRESH_MS,60000);assert.equal(MAX_RECEIPT_AGE_MS,120000);assert.equal(MAX_TRANSPORT_AGE_S,60);
  assert(Object.isFrozen(s));assert(Object.isFrozen(s.counts));assert.equal(s.attribution,'Powered by TfL (Transport for London) Open Data');
});
test('overlapping current statuses or good entry count once as disrupted',()=>{
  const data=all();data[0]=line(EXPECTED_LINES[0],[good(),delay(),delay()]);const s=qualify(data,NOW,0);
  checkCounts(s,counts(10,1));assert.equal(s.validUntil,NOW+90000);
});
test('planned or information status never counts as realtime disruption or all clear',()=>{
  const data=all();data[0]=line(EXPECTED_LINES[0],[good(),delay({validityPeriods:[period({isNow:false,fromDate:iso(NOW+100000),toDate:iso(NOW+120000)})]})]);
  data[1]=line(EXPECTED_LINES[1],[delay({validityPeriods:[period({isNow:false})]})]);
  checkCounts(qualify(data,NOW,0),counts(9,0,2));
});
test('unknown realtime flag or inconsistent future/expired interval cannot count as current',()=>{
  const data=all();data[0]=line(EXPECTED_LINES[0],[delay({validityPeriods:[period({isNow:undefined})]})]);
  data[1]=line(EXPECTED_LINES[1],[delay({validityPeriods:[period({fromDate:iso(NOW+1)})]})]);
  data[2]=line(EXPECTED_LINES[2],[delay({validityPeriods:[period({toDate:iso(NOW)})]})]);
  checkCounts(qualify(data,NOW,0),counts(8,0,0,3));
});
test('invalid dates, missing zone, malformed intervals and unsupported labels are unknown',()=>{
  const data=all();
  for(const [i,p] of ['2026-02-30T01:05:00Z','2026-12-29T01:04:00','2026-12-29T24:00:00Z','2026-12-29T01:04:00+24:00'].entries())
    data[i]=line(EXPECTED_LINES[i],[delay({validityPeriods:[period({fromDate:p})]})]);
  data[4]=line(EXPECTED_LINES[4],[delay({statusSeverityDescription:'Unknown status'})]);
  data[5]=line(EXPECTED_LINES[5],[delay({validityPeriods:[]})]);
  checkCounts(qualify(data,NOW,0),counts(5,0,0,6));
});
test('duplicate, missing, wrong mode and nested line mismatch cannot become good',()=>{
  const data=all();data[0]=line(EXPECTED_LINES[0],[good()],{modeName:'bus'});
  data[1]=line(EXPECTED_LINES[1],[{...good(),lineId:EXPECTED_LINES[2]}]);
  data.push(data[2]);data.splice(3,1);data.push(line('foreign-line'));
  const s=qualify(data,NOW,0);checkCounts(s,counts(7,0,0,3,1));assert.equal(s.ignored,1);
});
test('empty, oversized, entirely invalid data are unavailable and never zero-delay claims',()=>{
  for(const data of [[],null,{},Array(33).fill(line('central')),[line('central',[])],
    [line('central',Array(17).fill(good()))], [line('central',[delay({validityPeriods:Array(17).fill(period())})])]])
    assert.equal(qualify(data,NOW,0).counts,null);
});
test('trusted original receipt and conservative transport Age required',()=>{
  for(const a of [undefined,null,-1,0.5,61,Infinity,'0'])
    assert.equal(qualify(all(),NOW,a).reason,'UNKNOWN_TRANSPORT_FRESHNESS');
  for(const at of [null,'2026-12-29',NaN,-1,Infinity])assert.equal(qualify(all(),at,0).counts,null);
  assert.equal(qualify(all(),NOW,60).validUntil,NOW+60000);
});
test('transport cache origin must fall inside real-time interval; cannot backdate status',()=>{
  const data=all();data[0]=line(EXPECTED_LINES[0],[delay({validityPeriods:[period({fromDate:iso(NOW-5000)})]})]);
  checkCounts(qualify(data,NOW,10),counts(10,0,0,1));
});
test('cached time remains original, expires at exact edge and drops all counters',()=>{
  const s=qualify(all(),NOW,30);
  assert.equal(present(s,NOW+89999),s);assert.equal(present(s,NOW+90000).counts,null);
  assert.equal(present(s,NOW+90001).reason,'EXPIRED_RECEIPT_OR_INTERVAL');
  assert.equal(present(s,NOW-1).reason,'UNVERIFIED_RECEIPT');assert.equal(present({...s},NOW).counts,null);
});
test('shortest realtime or planned validity stops reuse, not merely receipt TTL',()=>{
  const data=all();data[0]=line(EXPECTED_LINES[0],[delay({validityPeriods:[period({toDate:iso(NOW+3000)})]})]);
  let s=qualify(data,NOW,0);assert.equal(present(s,NOW+2999),s);assert.equal(present(s,NOW+3000).counts,null);
  data[0]=line(EXPECTED_LINES[0],[delay({validityPeriods:[period({isNow:false,toDate:iso(NOW+2000)})]})]);
  s=qualify(data,NOW,0);assert.equal(present(s,NOW+2000).counts,null);
});
test('explicit good without status time is receipt only; no timestamps invented from metadata',()=>{
  const data=[line('central',[{...good(),created:iso(NOW-1000000),modified:iso(NOW)}],{modified:iso(NOW)})];
  const s=qualify(data,NOW,0);checkCounts(s,counts(1,0,0,0,10));assert.equal(s.sourceObservedAt,null);
});
test('private or incident detail, raw coordinates, keys and line names never leave qualification',()=>{
  const poison='PRIVATE_SENTINEL_MUST_NOT_ESCAPE';
  const data=[line('central',[delay({reason:poison,id:123,disruption:{description:poison,affectedStops:[{lat:123,lon:42,name:poison}],additionalInfo:poison}})],{name:poison,app_key:poison,routeSections:[poison]})];
  const s=qualify(data,NOW,0),out=JSON.stringify(s);checkCounts(s,counts(0,1,0,0,10));
  for(const x of [poison,'affectedStops','reason','lat','lon','app_key','central'])assert(!out.includes('"'+x+'"'));
});
test('timezone offsets are accepted only with explicit valid calendar/time and period',()=>{
  const d=[line('victoria',[delay({validityPeriods:[period({fromDate:'2026-12-29T02:03:00+01:00',toDate:'2026-12-28T19:06:00-06:00'})]})])];
  checkCounts(qualify(d,NOW,0),counts(0,1,0,0,10));
});
test('deterministic 500 seeded mixed reports maintain nonnegative exact partition and immutable output',()=>{
  let seed=13;for(let run=0;run<500;run++){
    const data=[];for(const id of EXPECTED_LINES){seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      switch(seed%6){case 0:data.push(line(id));break;case 1:data.push(line(id,[delay()]));break;
      case 2:data.push(line(id,[delay({validityPeriods:[period({isNow:false})]})]));break;
      case 3:data.push(line(id,[]));break;case 4:data.push(line(id),line(id));break;}
    }
    const a=qualify(data,NOW,0),b=qualify(data.slice().reverse(),NOW,0);assert.deepEqual(a,b);
    if(a.counts){assert.equal(Object.values(a.counts).reduce((x,y)=>x+y,0),11);
      assert(Object.values(a.counts).every(n=>Number.isInteger(n)&&n>=0));assert(Object.isFrozen(a.counts));}
  }
});
