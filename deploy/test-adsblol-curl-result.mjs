import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyCurlResult,REVIEW_WRITE_OUT} from './adsblol-curl-result.mjs';
import {MAX_DECODED_BYTES} from './adsblol-decoded-response.mjs';
const now=1798391000000;
const service={verified:true,publicPassenger:true,currentlyDue:true,operatorCallsign:'ZZZ123'};
const sep=REVIEW_WRITE_OUT.split('%{http_code}')[0];
const header={'content-type':['application/json']};
const body=JSON.stringify({now,total:0,ac:[]});
const frame=(opts={})=>Buffer.from((opts.body??body)+sep+(opts.status??200)+'\n'+(opts.redirects??0)+'\n'+(opts.wire??body.length)+'\n'+(opts.rawHeaders??JSON.stringify(opts.headers??header,null,2)));
const run=(stdout,exitCode=0)=>qualifyCurlResult({stdout,exitCode,service,now});
test('pretty multi-line curl headers are handled, unlike last-line extraction',()=>{
 const actual=run(frame());
 assert.equal(actual.ledgerAction,'close');assert.equal(actual.report.state,'NO_RECORDS');
 assert.equal(actual.report.eligibleToDisplay,0);
});
test('malformed or missing status holds pending; no rate-limit assumption',()=>{
 for(const bytes of [Buffer.from(body),frame({status:'000'}),frame({status:'garbage'}),frame({wire:'bad'})])assert.equal(run(bytes).ledgerAction,'hold');
});
test('429 records backoff with bounded Retry-After, even if process failed',()=>{
 const result=run(frame({status:429,headers:{'retry-after':['120']}}),23);
 assert.equal(result.ledgerAction,'backoff');assert.equal(result.retryAfter,'120');
 const malformed=run(frame({status:429,rawHeaders:'bad'}));
 assert.equal(malformed.ledgerAction,'backoff');assert.equal(malformed.retryAfter,undefined);
 const duplicate=run(frame({status:429,headers:{'retry-after':['10','20']}}));
 assert.equal(duplicate.ledgerAction,'backoff');assert.equal(duplicate.retryAfter,undefined);
});
test('redirect, non-200, partial/failed transfer, wire and body ceilings fail closed',()=>{
 for(const [bytes,exit] of [[frame({redirects:1}),0],[frame({status:301}),0],[frame(),23],[frame({wire:MAX_DECODED_BYTES+1}),0],[frame({body:' '.repeat(MAX_DECODED_BYTES+1)}),0]]){
  const r=run(bytes,exit);assert.equal(r.ledgerAction,'close');assert.equal(r.report.state,'TRANSPORT_REJECTED');assert.equal(r.report.published,0);
 }
});
test('media type and encoding must be explicit and unambiguous',()=>{
 for(const headers of [{'content-type':['text/html']},{'content-type':['application/json','text/html']},{...header,'content-encoding':['gzip']},{...header,'content-encoding':['identity','gzip']}]){
  assert.notEqual(run(frame({headers})).report.state,'NO_RECORDS');
 }
 assert.equal(run(frame({headers:{...header,'content-encoding':['identity']}})).report.state,'NO_RECORDS');
});
test('body cannot forge final metadata, and complete output is bounded',()=>{
 const r=run(frame({body:body+sep+'200\n0\n1\n{}'}));
 assert.equal(r.report.state,'RESPONSE_REJECTED');assert.equal(r.report.published,0);
 assert.equal(run(Buffer.alloc(MAX_DECODED_BYTES+8193)).ledgerAction,'hold');
});
test('arbitrary error and provider header text cannot appear in result',()=>{
 const r=run(frame({status:429,body:'PRIVATE_PAYLOAD',headers:{'retry-after':['PRIVATE_HEADER']}}));
 assert.equal(r.ledgerAction,'backoff');
 assert.doesNotMatch(JSON.stringify(r),/PRIVATE|ZZZ123/);
});
