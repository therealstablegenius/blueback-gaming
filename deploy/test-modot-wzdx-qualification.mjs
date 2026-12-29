import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE as S,qualifyModot as q,utcNs} from './modot-wzdx-qualification.mjs';
const now='2026-12-28T12:04:32.0000000Z';
const feedTime='2026-12-28T12:04:28.2105604Z';
const sourceTime='2026-12-28T12:04:28.2105597Z';
const registry=()=>({state:'missouri',issuingorganization:'Missouri DOT',feedname:'modot',url:{url:S.url},format:'json',active:true,datafeed_frequency_update:'3m',version:'4.1',needapikey:false});
const trans=()=>({url:S.url,httpStatus:200,contentType:'application/json',bytes:1000,receivedAt:now});
const event=(id='fictional',roads=['70','IS 70'])=>({id,type:'Feature',geometry:{type:'LineString',coordinates:[[-93,39],[-93.1,39.1]]},properties:{
 start_date:'2026-12-28T11:00:00.0000000Z',end_date:'2026-12-28T13:00:00.0000000Z',is_start_date_verified:false,is_end_date_verified:false,is_start_position_verified:false,is_end_position_verified:false,vehicle_impact:'some-lanes-closed',
 core_details:{event_type:'work-zone',data_source_id:S.sourceId,road_names:roads,direction:'eastbound',description:'fictional fixture only'}}});
const feed=(features=[event()])=>({type:'FeatureCollection',feed_info:{publisher:S.publisher,version:S.version,license:S.license,update_date:feedTime,update_frequency:180,data_sources:[{data_source_id:S.sourceId,organization_name:S.publisher,update_frequency:180,update_date:sourceTime}]},features});
const check=(f=feed(),t=trans(),r=registry())=>q(f,t,r);
const rejected=(f,t,r,reason)=>{const o=check(f,t,r);assert.equal(o.status,'UNAVAILABLE');assert.equal(o.reason,reason);assert.equal(o.productionAdmitted,false);assert.equal(o.verifiedActiveWorkZones,0);assert(!Object.hasOwn(o,'statewide'));};
test('nanosecond source order and exact time',()=>{assert.equal(utcNs(feedTime)-utcNs(sourceTime),700n);assert.equal(utcNs('2026-12-28T12:04:32Z'),utcNs(now));});
for(const invalid of ['2026-02-30T12:00:00Z','2026-12-28T24:00:00Z','2026-12-28T12:00:00+00:00','2026-12-28 12:00:00Z','2026-12-28T12:00:00.1234567890Z','2026-12-28T12:00:60Z','',null])test('reject time '+invalid,()=>assert.equal(utcNs(invalid),null));
test('fresh header does not qualify estimated event',()=>{let o=check();assert.equal(o.status,'QUALIFIED_CATALOG_ONLY');assert.equal(o.feedAgeMs,3789.4396);assert.equal(o.directI70.records,1);assert.equal(o.directI70.windowIncludesReceipt,1);assert.equal(o.directI70.estimatedOrIncompleteDates,1);assert.equal(o.directI70.unverifiedPositions,1);assert.equal(o.directI70.missingEventUpdate,1);assert.equal(o.directI70.allMetadataGates,0);assert.equal(o.productionAdmitted,false);assert.equal(o.routeGeometryAdmitted,false);assert.equal(o.cacheAdmitted,false);assert.equal(o.verifiedActiveWorkZones,0);assert.equal(o.observedPositions,0);assert(!JSON.stringify(o).includes('fictional fixture'));});
test('exact road member, not substring or bare number',()=>{const o=check(feed([event('a',['IS 70']),event('b',['70']),event('c',['RP IS70E TO EXIT']),event('d',['IS 270']),event('e',['is 70'])]));assert.equal(o.statewide.records,5);assert.equal(o.directI70.records,1);});
for(const [name,mutate,reason] of [
 ['publisher',f=>f.feed_info.publisher='other','SOURCE_OR_RIGHTS_CHANGED'],
 ['license',f=>delete f.feed_info.license,'SOURCE_OR_RIGHTS_CHANGED'],
 ['version',f=>f.feed_info.version='4.2','SOURCE_OR_RIGHTS_CHANGED'],
 ['source',f=>f.feed_info.data_sources[0].data_source_id='other','SOURCE_IDENTITY_CHANGED'],
 ['source late',f=>f.feed_info.data_sources[0].update_date=now,'STALE_OR_FUTURE_HEADER'],
 ['stale boundary',f=>{f.feed_info.update_date='2026-12-28T11:54:32Z';f.feed_info.data_sources[0].update_date=f.feed_info.update_date},'STALE_OR_FUTURE_HEADER'],
 ['future header',f=>f.feed_info.update_date='2026-12-28T12:04:32.0000001Z','STALE_OR_FUTURE_HEADER'],
 ['false flag missing',f=>delete f.features[0].properties.is_start_date_verified,'EVENT_PROFILE'],
 ['flag string',f=>f.features[0].properties.is_start_position_verified='false','EVENT_PROFILE'],
 ['malformed time window',f=>f.features[0].properties.end_date='broken','EVENT_WINDOW_INVALID'],
 ['bad geometry',f=>f.features[0].geometry.coordinates[0][0]=181,'GEOMETRY_PROFILE'],
 ['nonfinite',f=>f.features[0].geometry.coordinates[0][1]=NaN,'GEOMETRY_PROFILE'],
 ['duplicate record',f=>f.features.push(event()),'EVENT_PROFILE'],
 ['unknown impact',f=>f.features[0].properties.vehicle_impact='invented','EVENT_PROFILE'],
 ['source mismatch',f=>f.features[0].properties.core_details.data_source_id='different','EVENT_PROFILE']
])test('reject '+name,()=>{let f=feed();mutate(f);rejected(f,trans(),registry(),reason)});
test('registry required and source pinned',()=>{let r=registry();r.needapikey=true;rejected(feed(),trans(),r,'REGISTRY_PROFILE_CHANGED');});
test('redirected url and oversized metadata rejected',()=>{for(let t of [{...trans(),url:S.url+'?different'},{...trans(),bytes:S.maxBytes+1},{...trans(),httpStatus:429}])rejected(feed(),t,registry(),'TRANSPORT_UNREVIEWED');});
test('invalid receipt never substitutes wall clock',()=>rejected(feed(),{...trans(),receivedAt:null},registry(),'RECEIPT_INVALID'));
test('empty feed means empty catalog, not proof of no roadworks',()=>{let o=check(feed([]));assert.equal(o.statewide.records,0);assert.equal(o.verifiedActiveWorkZones,0);assert.equal(o.productionAdmitted,false);});
test('future and expired windows separately counted',()=>{let a=event('a'),b=event('b');a.properties.start_date='2026-12-28T12:05:00Z';b.properties.end_date=now;let o=check(feed([a,b]));assert.equal(o.directI70.futureWindow,1);assert.equal(o.directI70.endedWindow,1);});
test('fresh event update without flags is insufficient',()=>{let f=feed();f.features[0].properties.core_details.update_date=sourceTime;let o=check(f);assert.equal(o.directI70.freshEventUpdate,1);assert.equal(o.directI70.allMetadataGates,0);});
test('metadata completeness never promotes live verified or production',()=>{let f=feed(),p=f.features[0].properties;for(let k of ['is_start_date_verified','is_end_date_verified','is_start_position_verified','is_end_position_verified'])p[k]=true;p.core_details.update_date=sourceTime;let o=check(f);assert.equal(o.directI70.allMetadataGates,1);assert.equal(o.verifiedActiveWorkZones,0);assert.equal(o.productionAdmitted,false);});
test('stale, future, malformed and absent event updates separated',()=>{let f=feed([event('a'),event('b'),event('c'),event('d')]);f.features[0].properties.core_details.update_date='2026-12-28T11:54:32Z';f.features[1].properties.core_details.update_date=now;f.features[2].properties.core_details.update_date='not timestamp';let o=check(f);assert.equal(o.directI70.staleEventUpdate,1);assert.equal(o.directI70.invalidOrFutureEventUpdate,2);assert.equal(o.directI70.missingEventUpdate,1);});
test('feed receipt or property-level timestamp cannot backfill core lineage',()=>{let f=feed();f.features[0].properties.update_date=sourceTime;let o=check(f);assert.equal(o.directI70.missingEventUpdate,1);assert.equal(o.directI70.allMetadataGates,0);});
test('output never emits source event IDs, descriptions or geometry',()=>{let raw=JSON.stringify(check());assert(!raw.includes('fictional'));assert(!raw.includes('-93'));assert(!raw.includes('coordinates'));});

test('zero-length and reversed windows quarantined, never active',()=>{let a=event('a'),b=event('b');a.properties.end_date=a.properties.start_date;b.properties.end_date='2026-12-28T10:00:00Z';for(const f of [a,b]){let p=f.properties;for(const k of ['is_start_date_verified','is_end_date_verified','is_start_position_verified','is_end_position_verified'])p[k]=true;p.core_details.update_date=sourceTime;}let o=check(feed([a,b]));assert.equal(o.directI70.invalidWindow,2);assert.equal(o.directI70.windowIncludesReceipt,0);assert.equal(o.directI70.futureWindow,0);assert.equal(o.directI70.endedWindow,0);assert.equal(o.directI70.allMetadataGates,0);assert.equal(o.verifiedActiveWorkZones,0);});
