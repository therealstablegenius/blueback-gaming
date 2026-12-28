import test from 'node:test';
import assert from 'node:assert/strict';
import {STATION, MEASURE, POLICY, ATTRIBUTION, qualifyRichmondLevel, richmondContextAt, createRichmondContextCache} from './thames-richmond-level.mjs';
const base='http://environment.data.gov.uk/flood-monitoring/';
const at=Date.parse('2026-01-02T03:00:00Z');
const ms=60000;
function packet(t=at-5*ms,value=-0.4) {
  const dt=new Date(t).toISOString().replace('.000','');
  return {meta:{publisher:'Environment Agency',licence:'http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',documentation:base+'doc/reference',version:'0.9'},items:{'@id':base+'id/measures/'+MEASURE,station:base+'id/stations/'+STATION,stationReference:STATION,notation:MEASURE,parameter:'level',qualifier:'Tidal Level',period:900,valueType:'instantaneous',unitName:'mAOD',unit:'http://qudt.org/1.1/vocab/unit#Meter',datumType:base+'def/core/datumAOD',latestReading:{'@id':base+'data/readings/'+MEASURE+'/'+dt.replace(/:/g,'-'),measure:base+'id/measures/'+MEASURE,date:dt.slice(0,10),dateTime:dt,value}}};
}
const q=(x,receipt=at)=>qualifyRichmondLevel(JSON.stringify(x),receipt);
const mutated=(change)=>{const x=packet();change(x);return x;};
const reject=(x,reason)=>assert.deepEqual(q(x),{accepted:false,reason});
test('valid signed stage, datum, original UTC and attribution; never water mesh or navigation',()=>{
  const a=q(packet()); assert.equal(a.accepted,true);
  assert.deepEqual(richmondContextAt(a,at),{state:'OBSERVED_CONTEXT',source:'ENVIRONMENT_AGENCY',scope:'RICHMOND_FIXED_GAUGE',attribution:ATTRIBUTION,observedAt:'2026-01-02T02:55:00.000Z',ageMs:5*ms,levelMAOD:-0.4,unit:'mAOD',datum:'ORDNANCE_SURVEY_DATUM',sceneWaterLevel:false,navigationUse:false});
});
test('zero is valid, not missing',()=>assert.equal(q(packet(at,0)).levelMAOD,0));
test('missing receipt clock, invalid JSON, oversized UTF8 bytes',()=>{
  assert.equal(qualifyRichmondLevel('{}',NaN).reason,'receipt-clock');
  assert.equal(qualifyRichmondLevel('{',at).reason,'json');
  assert.equal(qualifyRichmondLevel('é'.repeat(33000),at).reason,'body-bound');
});
test('array, missing meta or item',()=>{for(const x of [[],{items:{}},{meta:{},items:[]}])reject(x,'envelope');});
for (const [name,change,reason] of [
  ['wrong publisher',x=>x.meta.publisher='Other','source-license-version'],
  ['changed license',x=>x.meta.licence='https://example.test','source-license-version'],
  ['unknown version',x=>x.meta.version='1.0','source-license-version'],
  ['unexpected station',x=>x.items.stationReference='other','station-measure'],
  ['unexpected measure URL',x=>x.items['@id']='https://example.test','station-measure'],
  ['wrong station URI',x=>x.items.station=base+'id/stations/9999','station-measure'],
  ['wrong datum URL',x=>x.items.datumType=base+'def/core/datumASD','units-datum-kind'],
  ['stage vs tide',x=>x.items.qualifier='Stage','units-datum-kind'],
  ['unit mismatch',x=>x.items.unitName='mASD','units-datum-kind'],
  ['period mismatch',x=>x.items.period=60,'units-datum-kind'],
  ['averaged value',x=>x.items.valueType='mean','units-datum-kind'],
  ['reading from another station',x=>x.items.latestReading.measure=base+'id/measures/other','reading-measure'],
  ['no reading',x=>delete x.items.latestReading,'reading-measure'],
  ['missing original timestamp',x=>delete x.items.latestReading.dateTime,'observation-time'],
  ['unqualified local time',x=>x.items.latestReading.dateTime='2026-01-02T02:55:00','observation-time'],
  ['inconsistent date',x=>x.items.latestReading.date='2026-01-03','observation-time'],
  ['inconsistent reading URI',x=>x.items.latestReading['@id']+='wrong','observation-time'],
  ['invalid calendar date',x=>x.items.latestReading.dateTime='2026-02-30T02:55:00Z','observation-time'],
  ['missing (NaN omitted by API)',x=>delete x.items.latestReading.value,'missing-nonfinite-level'],
  ['null level',x=>x.items.latestReading.value=null,'missing-nonfinite-level'],
  ['numeric text',x=>x.items.latestReading.value='0.4','missing-nonfinite-level'],
])test(name,()=>reject(mutated(change),reason));
test('future and exact 45 min source boundaries',()=>{
  reject(packet(at+1*ms),'future-observation');
  assert.equal(q(packet(at-44*ms-59000)).accepted,true);
  reject(packet(at-POLICY.sourceMaxAgeMs),'stale-observation');
});
test('source and receipt expiry measured independently, no stale numeric value',()=>{
  const a=q(packet(at-25*ms)); assert.equal(richmondContextAt(a,at+20*ms-1).state,'OBSERVED_CONTEXT');
  const stale=richmondContextAt(a,at+20*ms);assert.equal(stale.reason,'source-age');assert.equal('levelMAOD' in stale,false);
  const b=q(packet(at));assert.equal(richmondContextAt(b,at+30*ms-1).state,'OBSERVED_CONTEXT');assert.equal(richmondContextAt(b,at+30*ms).reason,'receipt-age');
});
test('reject forged receipt and rolled-back clock',()=>{
  const a=q(packet());assert.equal(richmondContextAt({...a},at).state,'UNAVAILABLE');assert.equal(richmondContextAt(a,at-1).reason,'clock-rollback');
});
test('cache starts unavailable; failed refresh and duplicate do not extend TTL',()=>{
  const c=createRichmondContextCache(),p=packet(at);
  assert.equal(c.read(at).state,'UNAVAILABLE');assert.equal(c.ingest(JSON.stringify(p),at).accepted,true);
  assert.equal(c.ingest('{}',at+15*ms).accepted,false);
  assert.equal(c.ingest(JSON.stringify(p),at+20*ms).reason,'duplicate-observation');
  assert.equal(c.read(at+30*ms).reason,'receipt-age');
});
test('out of order observation, receipt rollback, same-time revision held; newer can recover',()=>{
  const c=createRichmondContextCache();
  c.ingest(JSON.stringify(packet(at-10*ms,1)),at);
  assert.equal(c.ingest(JSON.stringify(packet(at-11*ms,2)),at+ms).reason,'out-of-order-observation');
  assert.equal(c.ingest(JSON.stringify(packet(at-9*ms,2)),at-1).reason,'receipt-rollback');
  assert.equal(c.ingest(JSON.stringify(packet(at-10*ms,2)),at+ms).reason,'same-time-revision');
  assert.equal(c.read(at+ms).levelMAOD,1);
  assert.equal(c.read(at+35*ms).state,'STALE');
  assert.equal(c.ingest(JSON.stringify(packet(at+35*ms,2)),at+35*ms).accepted,true);
  assert.equal(c.read(at+35*ms).levelMAOD,2);
});
test('HTTPS URI form accepted; arbitrary provider URLs rejected',()=>{
  const raw=JSON.stringify(packet()).replaceAll('http://','https://');
  assert.equal(qualifyRichmondLevel(raw,at).accepted,true);
  assert.equal(qualifyRichmondLevel(raw.replace('https://environment.data.gov.uk/flood-monitoring/id/measures/','https://example.test/'),at).reason,'station-measure');
});
test('archived public 2026-12-28 evidence qualifies at historical receipt, expires without a new observation', async()=>{
  const {readFile}=await import('node:fs/promises');
  const sample=await readFile(new URL('../docs/mobility/evidence/thames-richmond-observation-20261228.json',import.meta.url),'utf8');
  const receipt=Date.parse('2026-12-28T09:03:49Z'), a=qualifyRichmondLevel(sample,receipt);
  assert.equal(a.accepted,true);
  assert.equal(richmondContextAt(a,receipt).ageMs,1129000);
  assert.equal(richmondContextAt(a,receipt).levelMAOD,1.222);
  assert.equal(richmondContextAt(a,Date.parse('2026-12-28T09:30:00Z')).reason,'source-age');
});
