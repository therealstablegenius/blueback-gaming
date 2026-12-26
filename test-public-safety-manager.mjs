import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PUBLIC_SAFETY_SOURCES,PublicSafetyCallManager}=await import('data:text/javascript;base64,'+(await readFile(new URL('./axiom0-casino/floor/public-safety-manager.js',import.meta.url))).toString('base64'));
test('police fire and EMS all have external listening sources, not live incident feeds',()=>{
 for(const service of ['POLICE','FIRE','EMS']){
  const row=PUBLIC_SAFETY_SOURCES.find(x=>x.service===service&&x.kind==='EXTERNAL_AUDIO');assert.ok(row);assert.match(row.url,/^https:\/\/status\.broadcastify\.com\/listen\/feed\//);
 }
 assert.ok(PUBLIC_SAFETY_SOURCES.every(x=>['EXTERNAL_AUDIO','STATIC_GIS','HISTORICAL','OFFICIAL_RESOURCE'].includes(x.kind)));
});
test('catalog separates agency links, static station GIS, historical police calls and unlicensed audio',()=>{
 for(const service of ['POLICE','FIRE','EMS'])assert.ok(PUBLIC_SAFETY_SOURCES.some(x=>x.service===service&&x.kind==='OFFICIAL_RESOURCE'));
 const stations=PUBLIC_SAFETY_SOURCES.find(x=>x.kind==='STATIC_GIS');
 assert.equal(stations.service,'FIRE');assert.equal(stations.sourceTag,'HISTORICAL');assert.equal(stations.sourceVintage,'2026-11-02');assert.equal(stations.updateFrequency,'AS_NEEDED');
 const calls=PUBLIC_SAFETY_SOURCES.find(x=>x.kind==='HISTORICAL');
 assert.equal(calls.service,'POLICE');assert.match(calls.note,/not EMS demand/);assert.equal(calls.sourceVintage,'2026-12-07');assert.equal(calls.updateFrequency,'MONTHLY');
 for(const source of PUBLIC_SAFETY_SOURCES){
  assert.equal(source.access,'LINK_ONLY');assert.ok(source.license);
  if(source.kind==='STATIC_GIS'||source.kind==='HISTORICAL'){
   assert.equal(source.sourceVintageKind,'PUBLISHER_DATA_LAST_UPDATED');assert.equal(source.metadataEvidence,'INDEXED_PUBLIC_CATALOG');
  }else assert.equal(source.sourceVintage,null);
  assert.notEqual(source.sourceTag,'AUTHORIZED_LIVE');
  assert.equal(source.reviewedAt,source.kind==='EXTERNAL_AUDIO'?null:'2026-12-26');
 }
});
test('SIM calls progress deterministically, reject arbitrary service and do not expose GPS',()=>{
 const q=new PublicSafetyCallManager();assert.equal(q.add('LIVE'),null);
 for(const service of ['POLICE','FIRE','EMS']){const c=q.add(service);assert.equal(c.source,'SIM');assert.equal(c.status,'QUEUED');assert.ok(!Object.hasOwn(c,'lat')&&!Object.hasOwn(c,'address'));}
 assert.equal(q.advance().status,'ASSIGNED_SIM');assert.equal(q.advance().status,'COMPLETE_SIM');assert.equal(q.advance().service,'FIRE');
 q.reset();assert.deepEqual(q.snapshot(),[]);assert.equal(q.advance(),null);
});

test('direct EMS oversight link is separate from fire and city data terms remain link-only',()=>{
 const ems=PUBLIC_SAFETY_SOURCES.find(x=>x.service==='EMS'&&x.kind==='OFFICIAL_RESOURCE');
 const fire=PUBLIC_SAFETY_SOURCES.find(x=>x.service==='FIRE'&&x.kind==='OFFICIAL_RESOURCE');
 assert.notEqual(ems.url,fire.url);assert.match(ems.url,/emergency-medical-services-ems$/);
 for(const s of PUBLIC_SAFETY_SOURCES){
  if(s.kind==='STATIC_GIS'||s.kind==='HISTORICAL'){
   assert.equal(s.termsUrl,'https://data.kcmo.org/terms');assert.equal(s.termsReviewedAt,'2026-12-26');assert.match(s.license,/dataset-specific reuse not verified/);assert.equal(s.access,'LINK_ONLY');
  }else{assert.ok(!s.termsUrl);assert.ok(!s.termsReviewedAt);}
 }
});
