import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyHourlyUv as qualify,REQUEST_URL,RECEIPT_TTL_MS,HORIZON_MS} from './kc-uv-forecast-review.mjs';
const ms=s=>Date.parse(s);
const receipt=ms('2026-12-29T13:02:00Z');
const fixture=()=>({status:200,redirected:false,requestUrl:REQUEST_URL,responseUrl:REQUEST_URL,receivedAtMs:receipt,body:[
 {ORDER:1,ZIP:64106,DATE_TIME:'DEC/29/2026 07 AM',UV_VALUE:0},
 {ORDER:2,ZIP:'64106',DATE_TIME:'DEC/29/2026 08 AM',UV_VALUE:1},
 {ORDER:3,ZIP:64106,DATE_TIME:'DEC/29/2026 09 AM',UV_VALUE:2}
]});
const get=(mut=()=>{},now=receipt)=>{const x=fixture();mut(x);return qualify(x,now)};
function reject(mut,reason,now=receipt){const r=get(mut,now);assert.equal(r.status,'UNAVAILABLE');assert.equal(r.reason,reason);assert.equal(r.uvIndex,null);assert.equal(r.forecastValidAtUtc,null);assert.equal(r.providerIssueTimeUtc,null);assert.equal(r.publicDisplayEligible,false);}
test('forecast target is not observation or source issue time; fixed next slot only',()=>{
 const r=get();assert.equal(r.status,'FORECAST_REVIEW_ONLY');assert.equal(r.dataClass,'FORECAST');assert.equal(r.forecastValidAtUtc,'2026-12-29T14:00:00.000Z');assert.equal(r.uvIndex,1);
 assert.equal(r.providerIssueTimeUtc,null);assert.equal(r.sourceFreshness,'UNVERIFIED_NO_ISSUANCE_TIMESTAMP');assert.equal(r.receivedAtUtc,'2026-12-29T13:02:00.000Z');assert.equal(r.receiptAgeMs,0);assert.equal(r.publicDisplayEligible,false);
 assert.ok(!('observedAt' in r)&&!('latitude' in r)&&!('longitude' in r));
});
test('exact current timestamp admissible; expired target not relabelled',()=>{
 const now=ms('2026-12-29T14:00:00Z');assert.equal(get(()=>{},now).forecastValidAtUtc,'2026-12-29T14:00:00.000Z');
 assert.equal(get(()=>{},now+1).forecastValidAtUtc,'2026-12-29T15:00:00.000Z');
});
test('zero value valid; no unsupported 11+ truncation within fixture range',()=>{
 assert.equal(get(x=>x.body[1].UV_VALUE=0).uvIndex,0);assert.equal(get(x=>x.body[1].UV_VALUE=12).uvIndex,12);
});
test('source freshness never raises authority even when just received',()=>{
 const r=get(x=>{x.body[1].ISSUED_AT='2026-12-29T13:02:00Z';x.body[1].fresh=true});
 assert.equal(r.providerIssueTimeUtc,null);assert.equal(r.publicDisplayEligible,false);assert.equal(r.sourceFreshness,'UNVERIFIED_NO_ISSUANCE_TIMESTAMP');
});
test('cache receipt TTL strict at boundary; original receipt preserved',()=>{
 const r=get(()=>{},receipt+RECEIPT_TTL_MS-1);assert.equal(r.receiptAgeMs,RECEIPT_TTL_MS-1);assert.equal(r.receiptExpiresAtMs,receipt+RECEIPT_TTL_MS);
 reject(()=>{},'RECEIPT_EXPIRED',receipt+RECEIPT_TTL_MS);reject(()=>{},'RECEIPT_EXPIRED',receipt+RECEIPT_TTL_MS+1);
});
test('clock invalid, coerced and future receipt rejected',()=>{
 reject(x=>x.receivedAtMs=String(receipt),'RECEIPT_CLOCK');reject(x=>x.receivedAtMs=receipt+1,'RECEIPT_CLOCK');reject(()=>{},'RECEIPT_CLOCK',NaN);
});
test('non-200 or redirect or missing trusted provenance fails closed',()=>{
 for(const code of [429,302,503,'200'])reject(x=>x.status=code,'TRANSPORT_OR_SCOPE');reject(x=>x.redirected=true,'TRANSPORT_OR_SCOPE');reject(x=>delete x.redirected,'TRANSPORT_OR_SCOPE');reject(x=>delete x.responseUrl,'TRANSPORT_OR_SCOPE');
});
test('no arbitrary region, format, host, request or query',()=>{
 for(const field of ['requestUrl','responseUrl'])for(const val of [REQUEST_URL.replace('64106','64130'),REQUEST_URL.replace('HOURLY','DAILY'),REQUEST_URL.replace('https:','http:'),REQUEST_URL+'?key=fixture',REQUEST_URL.replace('.epa.gov','.example.invalid')])reject(x=>x[field]=val,'TRANSPORT_OR_SCOPE');
});
test('bounded nonempty row array; no daily/observation envelope',()=>{
 for(const body of [[],{},null,{data:fixture().body},Array(25).fill(fixture().body[0])])reject(x=>x.body=body,'ROW_COUNT');
});
test('each row exact fixed ZIP; a valid row cannot hide mixed region',()=>{
 for(const z of [64130,'64106-0000',undefined,null,' 64106'])reject(x=>x.body[2].ZIP=z,'ROW_SCOPE');reject(x=>x.body[2]=null,'ROW_SCOPE');
});
test('strict sequence field, no sorting invalid source',()=>{
 for(const o of [1,0,-1,1.5,'2',undefined])reject(x=>x.body[1].ORDER=o,'ORDER');reject(x=>x.body.reverse(),'ORDER');
});
test('reject duplicated or descending local forecast target times',()=>{
 reject(x=>x.body[1].DATE_TIME=x.body[0].DATE_TIME,'FORECAST_CLOCK_OR_ORDER');
 reject(x=>x.body[1].DATE_TIME='DEC/29/2026 06 AM','FORECAST_CLOCK_OR_ORDER');
});
test('same date only; retroactive previous-day date and future-day date invalid',()=>{
 reject(x=>x.body[0].DATE_TIME='DEC/28/2026 07 AM','FORECAST_CLOCK_OR_ORDER');reject(x=>x.body[2].DATE_TIME='DEC/30/2026 09 AM','FORECAST_CLOCK_OR_ORDER');
});
test('reject impossible dates and ambiguous formats',()=>{
 for(const t of ['DEC/32/2026 08 AM','FEB/30/2026 08 AM','DEC/29/2026 00 AM','DEC/29/2026 13 PM','12/29/2026 08 AM','2026-12-29T14:00:00Z','DEC/29/2026 08 AM CST',undefined])reject(x=>x.body[1].DATE_TIME=t,'FORECAST_CLOCK_OR_ORDER');
});
test('invalid numeric index never coerced or clamped',()=>{
 for(const v of [undefined,null,'1',-1,1.5,Infinity,NaN,31])reject(x=>x.body[1].UV_VALUE=v,'VALUE');
});
test('do not use past-only row or target beyond 6 hours',()=>{
 reject(x=>x.body=x.body.slice(0,1),'NO_FUTURE_SLOT');reject(x=>{x.body=[{...x.body[0],DATE_TIME:'DEC/29/2026 02 PM'}]},'NO_FUTURE_SLOT');
 const now=ms('2026-12-29T13:00:00Z');const r=get(x=>{x.receivedAtMs=now;x.body=[{...x.body[0],DATE_TIME:'DEC/29/2026 01 PM'}]},now);assert.equal(ms(r.forecastValidAtUtc)-now,HORIZON_MS);
});
function one(t,received,now=received){return get(x=>{x.receivedAtMs=ms(received);x.body=[{ORDER:1,ZIP:64106,DATE_TIME:t,UV_VALUE:0}]},ms(now))}
test('DST summer and winter use correct explicit civil conversion',()=>{
 assert.equal(one('JUL/01/2026 08 AM','2026-07-01T12:30:00Z').forecastValidAtUtc,'2026-07-01T13:00:00.000Z');
 assert.equal(one('DEC/29/2026 08 AM','2026-12-29T13:30:00Z').forecastValidAtUtc,'2026-12-29T14:00:00.000Z');
});
test('fall-back repeated local hour and spring-forward nonexistent hour fail closed',()=>{
 assert.equal(one('NOV/01/2026 01 AM','2026-11-01T05:30:00Z').reason,'FORECAST_CLOCK_OR_ORDER');
 assert.equal(one('MAR/08/2026 02 AM','2026-03-08T07:30:00Z').reason,'FORECAST_CLOCK_OR_ORDER');
});
test('12 AM and 12 PM handled without process TZ',()=>{
 assert.equal(one('DEC/29/2026 12 AM','2026-12-29T06:00:00Z').forecastValidAtUtc,'2026-12-29T06:00:00.000Z');
 assert.equal(one('DEC/29/2026 12 PM','2026-12-29T17:30:00Z').forecastValidAtUtc,'2026-12-29T18:00:00.000Z');
});
test('local midnight rollover expires even when receipt TTL remains',()=>{
 assert.equal(one('DEC/29/2026 11 PM','2026-12-30T05:40:00Z','2026-12-30T06:01:00Z').reason,'LOCAL_DATE_ROLLOVER');
});
test('no mutation; deterministic repeated classification',()=>{
 const f=fixture(),snap=JSON.stringify(f);assert.deepEqual(qualify(f,receipt),qualify(f,receipt));assert.equal(JSON.stringify(f),snap);
});
