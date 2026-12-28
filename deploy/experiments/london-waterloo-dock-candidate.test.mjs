import test from 'node:test';
import assert from 'node:assert/strict';
import {qualify,readCached,URL,STATION} from './london-waterloo-dock-candidate.mjs';
const now=Date.parse('2026-12-28T21:00:00Z'),mod=now-60_000;
const iso=t=>new Date(t).toISOString();
const p=(key,value,modified=iso(mod),sourceSystemKey='BikePoints')=>({key,value,modified,sourceSystemKey});
function fixture(over={},e={}){return {url:URL,status:200,redirected:false,contentType:'application/json; charset=utf-8',
 receivedAtMs:now-1000,httpAgeSeconds:2,payload:{id:STATION,commonName:'Waterloo Station 3, Waterloo',placeType:'BikePoint',
  additionalProperties:[p('NbBikes','6'),p('NbDocks','15'),p('NbEmptyDocks','7'),p('Installed','true'),p('Locked','false')],...over},...e};}
function reject(e,reason,t=now){const q=qualify(e,t);assert.equal(q.view.status,'unavailable');assert.equal(q.view.reason,reason);assert.equal(q.receipt,null);assert.equal('availableBikes' in q.view,false);}
function withProps(f){const e=fixture();e.payload.additionalProperties=f(e.payload.additionalProperties);return e;}
const change=(key,x)=>withProps(a=>a.map(o=>o.key===key?{...o,...x}:o));
test('valid synthetic counts and gap, never a live label',()=>{let q=qualify(fixture(),now);assert.equal(q.view.status,'candidate-only');assert.equal(q.view.availableBikes,6);assert.equal(q.view.availableDocks,7);assert.equal(q.view.totalDocks,15);assert.equal(q.view.unaccountedDocks,2);assert.equal(q.view.metadataAgeSeconds,60);assert.equal(q.view.transportAgeSeconds,3);assert.equal(q.view.sourceClass,'station aggregate metadata');});
test('other explicitly documented spaces spelling accepted alone',()=>assert.equal(qualify(change('NbEmptyDocks',{key:'NbSpaces'}),now).view.availableDocks,7));
test('both alias spellings rejected rather than chosen',()=>reject(withProps(a=>[...a,p('NbSpaces','7')]),'ambiguous-property'));
test('duplicate count rejected even identical',()=>reject(withProps(a=>[...a,p('NbBikes','6')]),'ambiguous-property'));
test('station identity exact including name and type',()=>{for(const x of [{id:'BikePoints_1'},{commonName:'Other'},{placeType:'StopPoint'}])reject(fixture(x),'unverified-station');});
test('wrong transport URL, redirect, type, status, unknown age',()=>{for(const e of [{url:URL+'?x=1'},{redirected:true},{redirected:undefined},{contentType:'text/html'},{status:204},{status:429},{status:503}])reject(fixture({},e),'unverified-transport');for(const httpAgeSeconds of [undefined,-1,120,1.5])reject(fixture({},{httpAgeSeconds}),'unknown-or-stale-transport');});
test('transport aging counts both upstream and local time',()=>reject(fixture({},{receivedAtMs:now-60_000,httpAgeSeconds:61}),'unknown-or-stale-transport'));
test('future receipt rejected',()=>reject(fixture({},{receivedAtMs:now+1}),'unknown-or-stale-transport'));
test('missing keys and oversized payload rejected',()=>{reject(withProps(a=>a.slice(0,4)),'missing-required-property');reject(fixture({additionalProperties:Array(65).fill(p('Other','x'))}),'unverified-station');});
test('invalid or ambiguous provider source system rejected',()=>reject(change('NbBikes',{sourceSystemKey:'Other'}),'ambiguous-property'));
test('unknown, false-installed or locked status unavailable',()=>{for(const [k,v] of [['Installed','false'],['Locked','true'],['Locked',false],['Installed',undefined]])reject(change(k,{value:v}),'station-operation-unverified');});
test('zero available bikes is a valid explicit count',()=>assert.equal(qualify(change('NbBikes',{value:'0'}),now).view.availableBikes,0));
test('impossible total and malformed count values rejected',()=>{for(const value of ['-1',' 6','06','2.5','1e1','201',6,null])reject(change('NbBikes',{value}),'invalid-counts');reject(change('NbDocks',{value:'0'}),'invalid-counts');reject(change('NbBikes',{value:'9'}),'invalid-counts');});
test('current property metadata cannot masquerade as original observation',()=>{let q=qualify(fixture(),now).view;assert.equal(q.label.includes('not verified observation'),true);assert.equal('observedAt' in q,false);});
test('invalid, nonUTC and future property timestamps rejected',()=>{for(const modified of [null,'2026-02-30T20:59:00Z','2026-12-28T20:59:00','2026-12-28T14:59:00-06:00',iso(now+1)])reject(change('NbBikes',{modified}),'unverified-property-time');});
test('fractional ISO times normalized, original oldest metadata retained',()=>{let q=qualify(change('NbBikes',{modified:'2026-12-28T20:58:59.9Z'}),now);assert.equal(q.view.metadataModifiedAt,'2026-12-28T20:58:59.900Z');});
test('asynchronous source fields cannot form coherent count',()=>reject(change('NbBikes',{modified:iso(mod-120001)}),'incoherent-property-times'));
test('delayed and expired property metadata use explicit status',()=>{const mk=t=>withProps(a=>a.map(o=>({...o,modified:iso(t)})));let q=qualify(mk(now-240000),now);assert.equal(q.view.status,'delayed-metadata-candidate-only');reject(mk(now-600001),'stale-property-metadata');});
test('cache never restamps original receipt and expires on elapsed time',()=>{const q=qualify(fixture(),now),r=readCached(q.receipt,now+30_000);assert.equal(r.receivedAt,q.view.receivedAt);assert.equal(r.metadataAgeSeconds,90);assert.equal(r.transportAgeSeconds,33);assert.equal(readCached(q.receipt,now+118_000).status,'unavailable');});
test('cache source age expires even when transport is recent',()=>{let q=qualify(withProps(a=>a.map(o=>({...o,modified:iso(now-590000)}))),now);assert.equal(q.view.status,'delayed-metadata-candidate-only');assert.equal(readCached(q.receipt,now+11_000).status,'unavailable');});
test('malformed cache receipt fails closed without output counts',()=>{const q=qualify(fixture(),now);for(const over of [{schema:'other'},{bikes:-1},{docks:204},{spaces:15},{oldestModifiedMs:now+1},{httpAgeSeconds:-1}]){let r=readCached({...q.receipt,...over},now);assert.equal(r.status,'unavailable');assert.equal('availableBikes' in r,false);}});
test('payload and unexpected property do not survive qualification',()=>{const e=fixture({lat:51.5,lon:-.12,children:[{name:'PRIVATE_TEST'}]});e.payload.additionalProperties.push(p('Unknown','PRIVATE_TEST'));const q=qualify(e,now);const s=JSON.stringify(q);assert.equal(s.includes('PRIVATE_TEST'),false);assert.equal(s.includes('51.5'),false);assert.equal(s.includes('additionalProperties'),false);assert.equal(Object.isFrozen(q.receipt),true);});
test('invalid evaluation clock fails closed',()=>reject(fixture(),'invalid-envelope',Number.MAX_SAFE_INTEGER));
