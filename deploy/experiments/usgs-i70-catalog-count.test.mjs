import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DAY_MS,REVIEW_MS,MAX_RESPONSE_MS,SCOPE,completedDayPlan,reviewCatalogCount} from './usgs-i70-catalog-count.mjs';

const AT=Date.UTC(2026,11,29,11,1),NOW=AT+2000;
const packet=(over={})=>{const url=completedDayPlan(AT).url;return {requestUrl:url,responseUrl:url,status:200,contentType:'text/plain; charset=UTF-8',requestAt:AT,receivedAt:AT+1000,body:'3\n',...over}};
const deny=(p,now=NOW,status)=>{const r=reviewCatalogCount(p,now);assert.notEqual(r.status,'REVIEW_ONLY');if(status)assert.equal(r.status,status);assert(!Object.hasOwn(r,'count'));assert.equal(r.publicDisplayEligible,false);assert.equal(r.gameplayEligible,false);assert.equal(r.pollEligible,false);assert.equal(r.safetyClearanceEligible,false);};
test('fixed complete UTC day, exact source endpoint and geography',()=>{
 const p=completedDayPlan(AT),[target,query]=p.url.split('?'),pairs=query.split('&').map(v=>v.split('=').map(decodeURIComponent));
 assert.equal(p.start,'2026-12-28T00:00:00.000Z');assert.equal(p.endInclusive,'2026-12-28T23:59:59.999Z');assert.equal(p.endExclusive,'2026-12-29T00:00:00.000Z');
 assert.equal(target,'https://earthquake.usgs.gov/fdsnws/event/1/count');assert.equal(pairs.length,9);
 assert.deepEqual(Object.fromEntries(pairs),{format:'text',starttime:p.start,endtime:p.endInclusive,minlatitude:'37',maxlatitude:'41',minlongitude:'-96',maxlongitude:'-89',minmagnitude:'2.5',eventtype:'earthquake'});
 assert.equal(Date.parse(p.endInclusive)-Date.parse(p.start),DAY_MS-1);
 assert.equal(Object.isFrozen(SCOPE),true);
});
test('leap year, month/year rollover and DST-independent completed windows',()=>{
 for(let year=2024;year<=2030;year++)for(let month=0;month<12;month++)for(let day=1;day<=28;day++){
  const t=Date.UTC(year,month,day,0,0,0,0),p=completedDayPlan(t),q=completedDayPlan(t+DAY_MS-1);
  assert.equal(Date.parse(p.start),t-DAY_MS);assert.equal(Date.parse(p.endInclusive),t-1);assert.deepEqual(p,q);
 }
 assert.equal(completedDayPlan(Date.UTC(2024,2,1)).start,'2024-02-29T00:00:00.000Z');
});
test('invalid plan time rejected',()=>{
 for(const x of [NaN,Infinity,-1,0,AT+.5,String(AT),null,undefined,Date.UTC(2100,0,1)])assert.equal(completedDayPlan(x),null);
});
test('canonical count syntax accepted, receipt age not observation age',()=>{
 const r=reviewCatalogCount(packet(),NOW);
 assert.equal(r.status,'REVIEW_ONLY');assert.equal(r.count,3);assert.equal(r.sourceGeneratedAt,null);assert.equal(r.observationTime,null);
 assert.equal(r.receiptAgeMs,1000);assert.equal(r.receiptAt,new Date(AT+1000).toISOString());assert.equal(r.classification,'CATALOG_AGGREGATE');
 assert.equal(r.utcStart,'2026-12-28T00:00:00.000Z');assert.equal(r.utcEndInclusive,'2026-12-28T23:59:59.999Z');
 for(const k of ['publicDisplayEligible','pollEligible','gameplayEligible','safetyClearanceEligible'])assert.equal(r[k],false);
 assert(!Object.hasOwn(r,'body')&&!Object.hasOwn(r,'requestUrl'));assert(Object.isFrozen(r));
});
test('zero response is a catalog count, not a no-earthquake or safety assertion',()=>{
 for(const body of ['0','0\n','0\r\n']){
  const r=reviewCatalogCount(packet({body}),NOW);assert.equal(r.count,0);assert.equal(r.safetyClearanceEligible,false);
  assert(r.meaning.includes('Zero is not an all-clear'));
 }
});
test('positive canonical integer and deliberately bounded count',()=>{
 for(const [body,n] of [['1',1],['99\r\n',99],['100000',100000]]){
  assert.equal(reviewCatalogCount(packet({body}),NOW).count,n);
 }
 for(const body of ['100001','999999','1000000'])deny(packet({body}),NOW,'INVALID_COUNT');
});
test('no implicit numeric coercion or permissive parse',()=>{
 for(const body of [3,null,undefined,{},[],NaN,'',' ','-1','+1','01','1.0','1e2','0x2','1,000','3 events','1\n2','1\n\n','1\r','1\u2028',' 1','1 ','<html>0</html>','{"count":0}'])deny(packet({body}),NOW,'INVALID_COUNT');
});
test('HTTP errors and non-text responses are unavailable, never zero',()=>{
 for(const status of [0,204,301,304,400,403,404,429,500,'200'])deny(packet({status,body:'0'}),NOW,'UNAVAILABLE');
 for(const contentType of ['application/json','text/html','text/plain; charset=utf-16','text/plain; unknown=bad',null])deny(packet({contentType}),NOW,'UNAVAILABLE');
});
test('strict capture fields: no raw event records or extra fields',()=>{
 for(const p of [null,[],{},3,{...packet(),eventIds:[]},{...packet(),coordinates:[]},{...packet(),sourceTime:AT}] )deny(p,NOW,'INVALID_CAPTURE');
 const p=packet();delete p.body;deny(p,NOW,'INVALID_CAPTURE');
});
test('wrong route, scope, threshold, date, format or extra parameter rejected',()=>{
 const url=packet().requestUrl;
 for(const x of [url.replace('/count','/query'),url.replace('minmagnitude=2.5','minmagnitude=0'),url.replace('maxlongitude=-89','maxlongitude=-80'),url.replace('eventtype=earthquake','eventtype=explosion'),url.replace('format=text','format=geojson'),url.replace('2026-12-28','2026-12-27'),url+'&limit=1',url.replace('earthquake.usgs.gov','example.com')]){
  deny(packet({requestUrl:x}),NOW,'SCOPE_MISMATCH');deny(packet({responseUrl:x}),NOW,'SCOPE_MISMATCH');
 }
});
test('redirects and arbitrary successful body not accepted',()=>{
 deny(packet({responseUrl:'https://example.com/fdsnws/event/1/count',body:'0'}),NOW,'SCOPE_MISMATCH');
});
test('invalid request/receipt/now and clock reversal fail closed',()=>{
 for(const p of [packet({requestAt:NaN}),packet({receivedAt:AT-1}),packet({receivedAt:NOW+1}),packet({receivedAt:String(AT)}),packet({requestAt:Infinity}),packet({requestAt:AT+.5})])deny(p,NOW,'INVALID_TIMING');
 for(const now of [NaN,Infinity,NOW+.1,String(NOW),AT-1])deny(packet(),now,'INVALID_TIMING');
});
test('bounded response latency, exact threshold accepted',()=>{
 const good=packet({receivedAt:AT+MAX_RESPONSE_MS});assert.equal(reviewCatalogCount(good,AT+MAX_RESPONSE_MS).status,'REVIEW_ONLY');
 deny(packet({receivedAt:AT+MAX_RESPONSE_MS+1}),AT+MAX_RESPONSE_MS+1,'INVALID_TIMING');
});
test('receipt review age cutoff strict, no cached restamp',()=>{
 const p=packet();assert.equal(reviewCatalogCount(p,p.receivedAt+REVIEW_MS-1).status,'REVIEW_ONLY');
 deny(p,p.receivedAt+REVIEW_MS,'REVIEW_EXPIRED');deny(p,p.receivedAt+REVIEW_MS+1,'REVIEW_EXPIRED');
 assert.equal(reviewCatalogCount(p,NOW).reviewExpiresAt,new Date(p.receivedAt+REVIEW_MS).toISOString());
});
test('UTC midnight rollover expires previous day even within receipt TTL',()=>{
 const t=Date.UTC(2026,11,30)-2000,url=completedDayPlan(t).url;
 const p=packet({requestAt:t,receivedAt:t+1000,requestUrl:url,responseUrl:url});
 assert.equal(reviewCatalogCount(p,t+1000).reviewExpiresAt,'2026-12-30T00:00:00.000Z');
 assert.equal(reviewCatalogCount(p,t+1999).status,'REVIEW_ONLY');deny(p,t+2000,'REVIEW_EXPIRED');
});
test('packet crossing midnight cannot label prior day as current review',()=>{
 const t=Date.UTC(2026,11,30)-1000,url=completedDayPlan(t).url;
 deny(packet({requestAt:t,receivedAt:t+2000,requestUrl:url,responseUrl:url}),t+2000,'REVIEW_EXPIRED');
});
test('same-day revised count is not a safety trend or live observation',()=>{
 const a=reviewCatalogCount(packet({body:'7'}),NOW),b=reviewCatalogCount(packet({body:'2'}),NOW);
 assert.equal(a.count,7);assert.equal(b.count,2);for(const r of [a,b]){assert.equal(r.observationTime,null);assert.equal(r.publicDisplayEligible,false);assert.equal(r.gameplayEligible,false);}
});
test('disposition deterministic and original input not modified',()=>{
 const p=Object.freeze(packet()),before=JSON.stringify(p);
 assert.deepEqual(reviewCatalogCount(p,NOW),reviewCatalogCount(p,NOW));assert.equal(JSON.stringify(p),before);
});
