import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_URL, MAX_BYTES, reviewSeismicContext as review } from './usgs-seismic-context.mjs';
const t = Date.UTC(2026,11,27,11,5);
const f = (id='fictional-a', overrides={}, coordinates=[-149,61,12]) => ({
  type:'Feature', id, properties:{type:'earthquake', net:'us', mag:3, status:'reviewed',
    time:t-3600000, updated:t-1000, ...overrides}, geometry:{type:'Point', coordinates},
});
const frame = (...features) => ({type:'FeatureCollection', metadata:{url:SOURCE_URL,status:200,
  generated:t,count:features.length},features});
const run = (data=frame(), now=t, finalUrl=SOURCE_URL) => review({body:JSON.stringify(data),now,finalUrl});
test('fixed region, reviewed/automatic and other networks separately, no raw coordinates or IDs',()=>{
  const r=run(frame(f(),f('fictional-b',{mag:4,status:'automatic'},[140,35,5]),
    f('fictional-c',{net:'ak'}),f('fictional-d',{},[0,0,1])));
  assert.equal(r.state,'FRESH_REVIEW');
  assert.deepEqual(r.regions.map(x=>[x.preferredUSNetworkCount,x.excludedOtherNetworks,x.reviewedCount,x.automaticCount,x.maxMagnitude]),[[1,1,1,0,3],[1,0,0,1,4]]);
  assert.equal(r.publicDisplayEligible,false);
  assert.equal(r.regions[0].newestEventAt,new Date(t-3600000).toISOString());
  assert.ok(!JSON.stringify(r).includes('fictional'));
  assert.ok(!JSON.stringify(r).includes('-149'));
});
test('quiet subset not a safety claim',()=>{const r=run();assert.equal(r.regions[0].preferredUSNetworkCount,0);assert.equal(r.regions[0].newestEventAt,null);assert.equal(r.regions[0].maxMagnitude,null);assert.match(r.caveat,/not completeness/);});
test('exact freshness cutoffs and no stale values',()=>{
  assert.equal(run(frame(f()),t+900000).state,'FRESH_REVIEW');
  assert.equal(run(frame(f()),t+900001).state,'DELAYED_REVIEW');
  assert.equal(run(frame(f()),t+3600000).state,'DELAYED_REVIEW');
  assert.equal(run(frame(f()),t+3600001).regions,null);
});
test('source URL pin and metadata URL pin',()=>{assert.equal(run(frame(),t,'https://example.org').state,'SOURCE_MISMATCH');const d=frame();d.metadata.url='https://example.org';assert.equal(run(d).state,'INVALID_FEED');});
test('future generation and invalid clock',()=>{assert.equal(run(frame(),t-1).state,'INVALID_FEED');assert.equal(run(frame(),NaN).state,'INVALID_CLOCK');});
test('missing/bogus count, HTTP metadata and type',()=>{for(const patch of [{count:1},{count:1001},{count:-1},{status:503}]){const d=frame();Object.assign(d.metadata,patch);assert.equal(run(d).state,'INVALID_FEED');}});
test('invalid and overlarge body bounds including multibyte',()=>{for(const body of [null,'a'.repeat(MAX_BYTES+1),'é'.repeat(MAX_BYTES/2+1)])assert.equal(review({body,finalUrl:SOURCE_URL,now:t}).state,'INVALID_SIZE');assert.equal(review({body:'{',finalUrl:SOURCE_URL,now:t}).state,'INVALID_JSON');});
test('duplicate IDs fail closed',()=>assert.equal(run(frame(f(),f())).state,'INVALID_RECORD'));
test('reject malformed point, nonfinite and swapped out-of-bounds',()=>{for(const coords of [[-149,61],[150,100,1],[-181,61,1],[null,61,1]])assert.equal(run(frame(f('x',{},coords))).state,'INVALID_RECORD');});
test('event origin controls day range and rejects future origin or update',()=>{for(const p of [{time:t-86400001},{time:t+1},{updated:t+1},{updated:t-3600001}])assert.equal(run(frame(f('x',p))).state,'INVALID_RECORD');assert.equal(run(frame(f('x',{time:t-86400000}))).state,'FRESH_REVIEW');});
test('reject unrecognized quality status, missing magnitude, out-of-range magnitude',()=>{for(const p of [{status:'deleted'},{mag:null},{mag:2.49},{mag:11},{net:null}])assert.equal(run(frame(f('x',p))).state,'INVALID_RECORD');});
test('non-earthquake catalog items not counted and boundary inclusive',()=>{const r=run(frame(f('x',{type:'quarry blast'}),f('y',{},[-152,59,3])));assert.equal(r.regions[0].preferredUSNetworkCount,1);});
test('failure diagnostic discloses reason but no record details',()=>{const r=run(frame(f('fictional-private',{status:'unknown'})));assert.equal(r.reason,'REVIEW_STATUS');assert.equal(r.regions,null);assert.equal(r.generatedAt,new Date(t).toISOString());assert.ok(!JSON.stringify(r).includes('fictional-private'));});
