import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE, qualifyStLouisGage } from './stl-river-gage-qualification.mjs';
const clock = Date.parse('2026-01-02T01:33:20Z');
const transport = Object.freeze({url:SOURCE.url,status:200,contentType:'application/json; charset=utf-8',cacheControl:'no-cache, no-store, must-revalidate'});
// Deliberately fictional weather observation; public fixed gauge identity and schema only.
function fixture() {
  return {type:'FeatureCollection',numberReturned:1,links:[],
    timeStamp:'2026-01-02T01:33:19Z',features:[{type:'Feature',geometry:{type:'Point',coordinates:[-90.1797777777778,38.629]},
    properties:{time_series_id:SOURCE.series,monitoring_location_id:SOURCE.site,parameter_code:'00065',statistic_id:'00011',unit_of_measure:'ft',
    time:'2026-01-02T01:00:00+00:00',last_modified:'2026-01-02T01:04:09.609066+00:00',value:'2.75',approval_status:'Provisional',qualifier:null,method_category:'UNKWN'}}]};
}
const prop = p => p.features[0].properties;
function check(change,reason,when=clock,t=transport) {
  const p=fixture(); change(p);
  const r=qualifyStLouisGage(p,t,when);
  assert.equal(r.state,'UNAVAILABLE'); assert.equal(r.reason,reason);
  assert.equal(r.productionAdmitted,false);assert.equal(r.persist,false);
  assert.equal('heightFt' in r,false);assert.ok(Object.isFrozen(r));
}
test('valid fixed gauge, original source clock, exact units, no storage or activation',()=>{
  const r=qualifyStLouisGage(fixture(),transport,clock);
  assert.equal(r.state,'QUALIFIED_DIAGNOSTIC_ONLY'); assert.equal(r.sourceClass,'OBSERVED_STAGE');
  assert.equal(r.heightFt,2.75);assert.equal(r.ageMs,2000000);assert.equal(r.observedAt,'2026-01-02T01:00:00+00:00');
  assert.equal(r.datum,'LOCAL_GAGE_DATUM_UNRESOLVED');assert.equal(r.method,'UNKNOWN');assert.equal(r.approval,'Provisional');
  assert.equal(r.productionAdmitted,false);assert.equal(r.persist,false);assert.ok(Object.isFrozen(r));
  assert.equal('coordinates' in r,false);assert.equal('elevation' in r,false);
});
test('approved and signed zero/negative values are preserved (stage is relative)',()=>{
  for(const value of ['0','-1.23']){
    const f=fixture();prop(f).value=value;prop(f).approval_status='Approved';
    const r=qualifyStLouisGage(f,transport,clock);
    assert.equal(r.heightFt,Number(value));assert.equal(r.approval,'Approved');
  }
});
test('new receipt or last_modified cannot make 60-minute-old observation fresh',()=>{
  check(p=>{prop(p).time='2026-01-02T00:33:20Z';prop(p).last_modified='2026-01-02T01:33:19Z';},'STALE_OBSERVATION');
});
test('strict <60m boundary',()=>{
  const f=fixture();assert.equal(qualifyStLouisGage(f,transport,Date.parse('2026-01-02T01:59:59.999Z')).state,'QUALIFIED_DIAGNOSTIC_ONLY');
  check(()=>{},'STALE_OBSERVATION',Date.parse('2026-01-02T02:00:00Z'));
});
for(const [label,change,reason] of [
  ['different site',p=>prop(p).monitoring_location_id='USGS-00000000','SERIES_IDENTITY_MISMATCH'],
  ['different series',p=>prop(p).time_series_id='UNKNOWN','SERIES_IDENTITY_MISMATCH'],
  ['flow relabel',p=>prop(p).parameter_code='00060','SERIES_IDENTITY_MISMATCH'],
  ['daily statistic',p=>prop(p).statistic_id='00003','SERIES_IDENTITY_MISMATCH'],
  ['metres relabel',p=>prop(p).unit_of_measure='m','SERIES_IDENTITY_MISMATCH'],
  ['no data',p=>{p.features=[];p.numberReturned=0;},'AMBIGUOUS_OR_MISSING_SERIES'],
  ['duplicate candidates',p=>{p.features.push(structuredClone(p.features[0]));p.numberReturned=2;},'AMBIGUOUS_OR_MISSING_SERIES'],
  ['count mismatch',p=>p.numberReturned=2,'AMBIGUOUS_OR_MISSING_SERIES'],
  ['pagination',p=>p.links=[{rel:'next'}],'INCOMPLETE_COLLECTION'],
  ['malformed feature',p=>p.features[0]=null,'INVALID_FEATURE'],
  ['unknown approval',p=>prop(p).approval_status='','UNKNOWN_APPROVAL'],
  ['missing qualifier',p=>delete prop(p).qualifier,'QUALIFIER_REVIEW_REQUIRED'],
  ['ice qualifier',p=>prop(p).qualifier='ICE','QUALIFIER_REVIEW_REQUIRED'],
  ['estimated qualifier',p=>prop(p).qualifier='ESTIMATED','QUALIFIER_REVIEW_REQUIRED'],
  ['wrong fixed location',p=>p.features[0].geometry.coordinates=[-90,38],'FIXED_STATION_SCOPE_MISMATCH'],
  ['swapped point axes',p=>p.features[0].geometry.coordinates.reverse(),'FIXED_STATION_SCOPE_MISMATCH'],
  ['NaN coordinate',p=>p.features[0].geometry.coordinates[0]=NaN,'FIXED_STATION_SCOPE_MISMATCH'],
  ['missing source time',p=>delete prop(p).time,'INVALID_TIME_LINEAGE'],
  ['invalid calendar',p=>prop(p).time='2026-02-30T01:00:00Z','INVALID_TIME_LINEAGE'],
  ['offset not UTC',p=>prop(p).time='2026-01-02T01:00:00-06:00','INVALID_TIME_LINEAGE'],
  ['future/contradictory modified time',p=>prop(p).last_modified='2026-01-02T01:34:00Z','INVALID_TIME_LINEAGE'],
  ['restamped future',p=>{prop(p).time='2026-01-02T01:34:00Z';prop(p).last_modified='2026-01-02T01:34:00Z';},'INVALID_TIME_LINEAGE'],
  ['modified before sample',p=>prop(p).last_modified='2026-01-02T00:00:00Z','INVALID_TIME_LINEAGE'],
  ['missing decimal',p=>delete prop(p).value,'INVALID_OBSERVATION_VALUE'],
  ['nonfinite',p=>prop(p).value='Infinity','INVALID_OBSERVATION_VALUE'],
  ['undocumented scientific notation',p=>prop(p).value='0e9','INVALID_OBSERVATION_VALUE'],
  ['numeric type confusion',p=>prop(p).value=2.75,'INVALID_OBSERVATION_VALUE'],
])test(label,()=>check(change,reason));
for(const [label,change,reason] of [
  ['wrong endpoint', {url:'https://example.test'},'UNVERIFIED_TRANSPORT'],
  ['503', {status:503},'UNVERIFIED_TRANSPORT'],
  ['429', {status:429},'UNVERIFIED_TRANSPORT'],
  ['HTML', {contentType:'text/html'},'INVALID_CONTENT_TYPE'],
  ['cache policy missing',{cacheControl:undefined},'CACHE_POLICY_CHANGED_REVIEW_REQUIRED'],
  ['cache policy changed',{cacheControl:'public, max-age=30'},'CACHE_POLICY_CHANGED_REVIEW_REQUIRED'],
  ['no-store substring',{cacheControl:'x-no-store'},'CACHE_POLICY_CHANGED_REVIEW_REQUIRED'],
])test(label,()=>check(()=>{},reason,clock,{...transport,...change}));
test('invalid receipt',()=>check(()=>{},'INVALID_RECEIPT_CLOCK',NaN));
test('no mutation and no production path even on successful validation',()=>{
  const p=fixture(),b=structuredClone(p);
  const r=qualifyStLouisGage(p,transport,clock);
  assert.deepEqual(p,b); assert.equal(r.releaseBlock,'UPSTREAM_NO_STORE_AND_SHARED_ADMISSION_UNRESOLVED');
});
