import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyCurlResult,REVIEW_WRITE_OUT,MAX_METADATA_BYTES} from './adsblol-curl-result.mjs';
import {MAX_DECODED_BYTES} from './adsblol-decoded-response.mjs';
const now=1798391000000;
const service={verified:true,publicPassenger:true,currentlyDue:true,operatorCallsign:'ZZZ123'};
const marker=REVIEW_WRITE_OUT.replace('%{stderr}','').split('%{http_code}')[0];
const header={'content-type':['application/json']};
const body=JSON.stringify({now,total:0,ac:[]});
const frame=(opts={})=>{
 const stdout=Buffer.from(opts.body??body);
 return {stdout,stderr:Buffer.from(marker+(opts.status??200)+'\n'+(opts.redirects??0)+'\n'+(opts.wire??stdout.length)+'\n'+(opts.rawHeaders??JSON.stringify(opts.headers??header,null,2)))};
};
const run=(r,exitCode=0)=>qualifyCurlResult({...r,exitCode,service,now});
test('separate pretty multi-line curl headers accepted, body must stay separate',()=>{
 const actual=run(frame());
 assert.equal(actual.ledgerAction,'close');assert.equal(actual.report.state,'NO_RECORDS');
 assert.equal(actual.report.eligibleToDisplay,0);assert.ok(REVIEW_WRITE_OUT.startsWith('%{stderr}'));
});
test('malformed or absent metadata and unknown status hold, no rate-limit assumption',()=>{
 for(const bytes of [{stdout:Buffer.from(body)},frame({status:'000'}),frame({status:'garbage'}),frame({wire:'bad'}),frame({rawHeaders:'broken'}),{...frame(),stderr:Buffer.alloc(MAX_METADATA_BYTES+1)}])assert.equal(run(bytes).ledgerAction,'hold');
 assert.equal(qualifyCurlResult({...frame(),exitCode:null,service,now}).ledgerAction,'hold');
});
test('429 records backoff with bounded Retry-After even if process failed',()=>{
 const result=run(frame({status:429,headers:{'retry-after':['120']}}),23);
 assert.equal(result.ledgerAction,'backoff');assert.equal(result.retryAfter,'120');
 const malformed=run(frame({status:429,rawHeaders:'bad'}));
 assert.equal(malformed.ledgerAction,'backoff');assert.equal(malformed.retryAfter,undefined);
 const duplicate=run(frame({status:429,headers:{'retry-after':['10','20']}}));
 assert.equal(duplicate.ledgerAction,'backoff');assert.equal(duplicate.retryAfter,undefined);
});
test('redirects, non-200, failed transfer, wire/body ceilings and identity length mismatch rejected',()=>{
 for(const [bytes,exit] of [[frame({redirects:1}),0],[frame({status:301}),0],[frame(),23],[frame({wire:MAX_DECODED_BYTES+1}),0],[frame({body:' '.repeat(MAX_DECODED_BYTES+1)}),0],[frame({wire:body.length+1}),0]]){
  const r=run(bytes,exit);assert.equal(r.ledgerAction,'close');assert.equal(r.report.state,'TRANSPORT_REJECTED');assert.equal(r.report.published,0);
 }
});
test('media type and encoding must be explicit and unambiguous',()=>{
 for(const headers of [{'content-type':['text/html']},{'content-type':['application/json','text/html']},{...header,'content-encoding':['gzip']},{...header,'content-encoding':['identity','gzip']}]){
  assert.notEqual(run(frame({headers})).report.state,'NO_RECORDS');
 }
 assert.equal(run(frame({headers:{...header,'content-encoding':['identity']}})).report.state,'NO_RECORDS');
});
test('forged stdout status cannot clear ledger even if process output was truncated',()=>{
 const forged=Buffer.from(body+marker+'200\n0\n1\n{}');
 assert.equal(run({stdout:forged,stderr:Buffer.alloc(0)},23).ledgerAction,'hold');
 assert.equal(run(frame({body:forged})).report.state,'RESPONSE_REJECTED');
 const r=run({stdout:forged,stderr:frame({status:429,headers:{'retry-after':['45']}}).stderr},23);
 assert.equal(r.ledgerAction,'backoff');assert.equal(r.retryAfter,'45');
});
test('arbitrary response content and provider header text cannot surface',()=>{
 const r=run(frame({status:429,body:'PRIVATE_PAYLOAD',headers:{'retry-after':['PRIVATE_HEADER']}}));
 assert.equal(r.ledgerAction,'backoff');assert.doesNotMatch(JSON.stringify(r),/PRIVATE|ZZZ123/);
});
