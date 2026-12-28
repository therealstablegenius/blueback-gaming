import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE,qualifyNwsCountyAlerts as qualify,rfc3339Ms} from './nws-jackson-alert-qualification.mjs';
const NOW='2026-12-28T13:04:14Z', SENT='2026-12-28T12:00:00Z', LATER='2026-12-28T13:00:00Z';
const transport=(over={})=>({url:SOURCE.url,httpStatus:200,contentType:'application/geo+json',bytes:239,receivedAt:NOW,requestStartedAt:NOW,cacheControl:'public, max-age=5, s-maxage=5',date:'Mon, 28 Dec 2026 13:04:14 GMT',expires:'Mon, 28 Dec 2026 13:04:19 GMT',...over});
const feature=(id='fictional-alpha',over={})=>({type:'Feature',id:'https://api.weather.gov/alerts/'+id,geometry:{type:'Point',coordinates:[0,0]},properties:{id,sender:SOURCE.sender,scope:'Public',status:'Actual',messageType:'Alert',category:'Met',sent:SENT,effective:SENT,expires:'2026-12-28T15:00:00Z',onset:SENT,ends:'2026-12-28T14:00:00Z',geocode:{UGC:[SOURCE.zone]},affectedZones:[SOURCE.countyUri],references:[],headline:'Synthetic headline not emitted',...over}});
const collection=(features=[],over={})=>({type:'FeatureCollection',title:SOURCE.title,updated:'2026-12-28T13:01:57+00:00',features,...over});
const ref=(id='fictional-alpha',sent=SENT)=>({identifier:id,sender:SOURCE.sender,sent,'@id':'https://api.weather.gov/alerts/'+id});
const change=(type,refs=[ref()])=>feature('fictional-change',{messageType:type,sent:LATER,effective:LATER,references:refs});
function gate(r,status='UNAVAILABLE'){assert.equal(r.status,status);assert.equal(r.productionAdmitted,false);assert.equal(r.cacheAdmitted,false);assert.equal(r.geometryAdmitted,false);assert.equal(r.verifiedHazards,0);assert.equal(r.activeAlertsVerified,0);assert.equal(r.observedPositions,0);return r;}
function count(f){return gate(qualify(collection(f),transport()),'QUALIFIED_AGGREGATE_INDEX').statistics;}
test('synthetic empty response is an index, not an all-clear',()=>{const r=gate(qualify(collection(),transport()),'QUALIFIED_EMPTY_INDEX');assert.equal(r.statistics.records,0);assert.equal(r.collectionChangeAgeMs,137000);assert.equal(r.transport.ageHeaderSeconds,null);assert.equal(r.transport.diagnosticTransportLeaseUntil,'2026-12-28T13:04:19.000Z');});
test('an unchanged old collection is not a stale observation',()=>{const r=gate(qualify(collection([],{updated:'2026-12-01T00:00:00Z'}),transport()),'QUALIFIED_EMPTY_INDEX');assert.ok(r.collectionChangeAgeMs>86400000);});
test('initial public meteorological message counts only as metadata',()=>{const s=count([feature()]);assert.equal(s.initialMetadataOnly,1);assert.equal(s.messageWindowIncludesReceipt,1);assert.equal(s.expectedEventWindowIncludesReceipt,1);});
test('future expected onset is not currently in window',()=>{const s=count([feature('a',{onset:'2026-12-28T13:05:00Z'})]);assert.equal(s.expectedEventWindowFuture,1);assert.equal(s.initialMetadataOnly,0);});
test('future effective message is not currently in window',()=>{const s=count([feature('a',{effective:'2026-12-28T13:05:00Z'})]);assert.equal(s.messageWindowFuture,1);assert.equal(s.initialMetadataOnly,0);});
test('expiry exact boundary is expired',()=>{const s=count([feature('a',{expires:NOW})]);assert.equal(s.messageWindowExpired,1);assert.equal(s.initialMetadataOnly,0);});
test('expected event end exact boundary is ended',()=>{const s=count([feature('a',{ends:NOW})]);assert.equal(s.expectedEventWindowEnded,1);assert.equal(s.initialMetadataOnly,0);});
test('both inclusive start boundaries',()=>assert.equal(count([feature('a',{effective:NOW,onset:NOW})]).initialMetadataOnly,1));
test('unknown onset or end not inferred',()=>{for(const over of [{onset:null},{ends:null}]){const s=count([feature('a',over)]);assert.equal(s.expectedEventWindowUnknown,1);assert.equal(s.initialMetadataOnly,0);}});
test('nonactual and nonmeteorological messages cannot qualify',()=>{for(const over of [{status:'Test'},{status:'Exercise'},{status:'Draft'},{status:'System'},{category:'Transport'}])assert.equal(count([feature('a',over)]).initialMetadataOnly,0);});
test('scope requires both exact public county tags',()=>{for(const over of [{geocode:{UGC:['MOC047']}},{affectedZones:['https://api.weather.gov/zones/county/MOC047']},{affectedZones:['https://api.weather.gov/zones/forecast/MOZ095']}]){const s=count([feature('a',over)]);assert.equal(s.scopeUnverified,1);assert.equal(s.initialMetadataOnly,0);}});
test('update references suppress initial, regardless of ordering',()=>{for(const f of [[feature(),change('Update')],[change('Update'),feature()]]){const s=count(f);assert.equal(s.initialMetadataOnly,0);assert.equal(s.snapshotReferencedInitial,1);assert.equal(s.updates,1);}});
test('cancellation suppresses initial',()=>{const s=count([feature(),change('Cancel')]);assert.equal(s.initialMetadataOnly,0);assert.equal(s.cancellations,1);});
test('orphan update is not an initial message or ongoing hazard',()=>{const s=count([change('Update')]);assert.equal(s.initialMetadataOnly,0);assert.equal(s.updates,1);});
test('lineage timestamp mismatch',()=>gate(qualify(collection([feature(),change('Update',[ref('fictional-alpha','2026-12-28T12:01:00Z')])]),transport())));
test('duplicate message identity',()=>gate(qualify(collection([feature(),feature()]),transport())));
test('duplicate reference identity',()=>gate(qualify(collection([change('Update',[ref(),ref()])]),transport())));
test('conflicting reference times for absent identity',()=>gate(qualify(collection([change('Update'),feature('a',{sent:LATER,effective:LATER,references:[ref('fictional-alpha','2026-12-28T12:01:00Z')]})]),transport())));
test('update without references',()=>gate(qualify(collection([change('Update',[])]),transport())));
for(const [name,over] of Object.entries({
 'missing scope':{scope:undefined},'restricted scope':{scope:'Restricted'},'foreign sender':{sender:'fictional'},'missing onset':{onset:undefined},'unknown status':{status:'unknown'},'unknown message type':{messageType:'unknown'},'unknown category':{category:'unknown'},'future sent':{sent:NOW},'bad effective':{effective:'2026-12-28T11:00:00Z'},'bad expected window':{ends:SENT},'bad reference link':{references:[{...ref('other','2026-12-28T11:00:00Z'),'@id':'https://example.invalid'}]},'invalid UGC':{geocode:{UGC:['MOC0000']}},'invalid zone URI':{affectedZones:['http://example.invalid']}})){
 test(name,()=>gate(qualify(collection([feature('a',over)]),transport())));
}
for(const [name,over] of Object.entries({'wrong URL':{url:'https://api.weather.gov/alerts/active'},'non200':{httpStatus:429},'wrong type':{contentType:'text/html'},'over bytes':{bytes:SOURCE.maxBytes+1},'negative bytes':{bytes:-1},'offset receipt':{receivedAt:'2026-12-28T13:04:14+00:00'},'exact lease boundary':{receivedAt:'2026-12-28T13:04:19Z'},'age consumes lease':{age:'5'},'invalid age':{age:'-1'},'future date':{date:'Mon, 28 Dec 2026 13:04:15 GMT'},'expired Expires':{expires:'Mon, 28 Dec 2026 13:04:14 GMT'},'no-store':{cacheControl:'public, max-age=5, no-store'},'duplicate max age':{cacheControl:'public,max-age=5,max-age=5'},'unknown policy':{cacheControl:'private,max-age=5'},'long lease':{cacheControl:'public,max-age=301'}})){
 test(name,()=>gate(qualify(collection(),transport(over))));
}
test('actual observed six-second request exceeds five-second TTL',()=>gate(qualify(collection(),transport({requestStartedAt:'2026-12-28T13:04:08Z'}))));
test('missing or future request start is rejected',()=>{for(const start of [undefined,'2026-12-28T13:04:15Z'])gate(qualify(collection(),transport({requestStartedAt:start})));});
test('response delay reduces corrected lease including Age',()=>{const r=gate(qualify(collection(),transport({age:'2',requestStartedAt:'2026-12-28T13:04:13Z'})),'QUALIFIED_EMPTY_INDEX');assert.equal(r.transport.conservativeCorrectedAgeMs,3000);assert.equal(r.transport.diagnosticTransportLeaseUntil,'2026-12-28T13:04:16.000Z');});
test('age and shared minimum lease dominate',()=>{const r=gate(qualify(collection(),transport({age:'3',cacheControl:'public,max-age=50,s-maxage=5'})),'QUALIFIED_EMPTY_INDEX');assert.equal(r.transport.diagnosticTransportLeaseUntil,'2026-12-28T13:04:16.000Z');});
test('invalid collection title',()=>gate(qualify(collection([],{title:'Not county'}),transport())));
test('future collection update',()=>gate(qualify(collection([],{updated:'2026-12-28T13:04:15Z'}),transport())));
test('pagination never treated as complete',()=>gate(qualify(collection([],{pagination:{next:'example'}}),transport())));
test('collection feature bound',()=>gate(qualify(collection(Array(SOURCE.maxFeatures+1).fill(feature())),transport())));
test('reference bound',()=>gate(qualify(collection([change('Update',Array(SOURCE.maxList+1).fill(ref()))]),transport())));
test('RFC3339 rejects rollover and ambiguous values',()=>{for(const v of ['2026-02-29T00:00:00Z','2026-12-28T24:00:00Z','2026-12-28T13:04:60Z','2026-12-28T13:04:14-00:00','2026-12-28T13:04:14','2026-12-28T13:04:14.0001Z','2026-12-28T13:04:14+15:00'])assert.equal(rfc3339Ms(v),null);assert.equal(rfc3339Ms('2026-12-28T07:04:14-06:00'),Date.parse(NOW));});
test('output is aggregate only; no ids, coordinates, geometry, event text',()=>{const output=JSON.stringify(gate(qualify(collection([feature()]),transport()),'QUALIFIED_AGGREGATE_INDEX'));for(const v of ['fictional-alpha','Synthetic headline','"coordinates"','"geometry":','"sender"'])assert.ok(!output.includes(v));});
