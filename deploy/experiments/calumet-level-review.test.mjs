import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyCalumetLevel as qualify, REQUEST_URL, MAX_AGE_MS} from './calumet-level-review.mjs';

const observed=Date.parse('2026-12-29T12:00:00Z');
const receipt=observed+120000;
const fixture=()=>({
  status:200,redirected:false,requestUrl:REQUEST_URL,responseUrl:REQUEST_URL,receivedAtMs:receipt,
  body:{metadata:{id:'9087044',name:'Calumet Harbor',lat:'41.728',lon:'-87.539'},data:[
    {t:'2026-12-29 12:00',v:'176.521',s:'0.007',f:'0,0,0,0',q:'p'}
  ]}
});
const get=(mut=()=>{},now=receipt)=>{const x=fixture();mut(x);return qualify(x,now)};
function rejects(mut,reason,now=receipt){
  const r=get(mut,now);assert.equal(r.status,'UNAVAILABLE');assert.equal(r.reason,reason);
  assert.equal(r.publicDisplayEligible,false);assert.equal(r.heightM,null);
}
const row=x=>x.body.data[0];

test('a screened preliminary observation retains original time, datum and explicit non-live qualification',()=>{
  const r=get();assert.equal(r.status,'FRESH_REVIEW');assert.equal(r.heightM,176.521);
  assert.equal(r.sampleSigmaM,.007);assert.equal(r.quality,'PRELIMINARY');assert.equal(r.dataClass,'FIXED_STATION_OBSERVATION');
  assert.equal(r.publicDisplayEligible,false);assert.equal(r.originalAgeMs,120000);assert.equal(r.deliveryAgeMs,120000);
  assert.equal(r.observationTimeUtc,'2026-12-29T12:00:00.000Z');assert.equal(r.verticalDatum,'IGLD 1985 (dynamic height)');
  assert.equal(r.expiresAtMs,observed+MAX_AGE_MS);
  assert.ok(!('lat' in r)&&!('lon' in r)&&!('depthM' in r)&&!('waterSurfaceY' in r));
});
test('explicit verified classification, not assumed',()=>assert.equal(get(x=>row(x).q='v').quality,'VERIFIED'));
test('query order not material',()=>assert.equal(get(x=>{let u=new URL(x.responseUrl);u.searchParams.sort();x.responseUrl=u.href}).status,'FRESH_REVIEW'));
test('one ms before expiry accepted; expiry at boundary and beyond unavailable',()=>{
  assert.equal(get(()=>{},observed+MAX_AGE_MS-1).status,'FRESH_REVIEW');
  rejects(()=>{},'SOURCE_EXPIRED',observed+MAX_AGE_MS);
  rejects(()=>{},'SOURCE_EXPIRED',observed+MAX_AGE_MS+1);
});
test('fresh receipt cannot launder old source observation',()=>rejects(x=>x.receivedAtMs=observed+MAX_AGE_MS,'SOURCE_EXPIRED',observed+MAX_AGE_MS));
test('cache reads retain original receipt and update delivery age',()=>{
  const r=get(()=>{},receipt+60000);assert.equal(r.originalAgeMs,120000);assert.equal(r.deliveryAgeMs,180000);
});
test('no clock coercion or future receipt',()=>{
  rejects(x=>x.receivedAtMs=String(receipt),'RECEIPT_CLOCK');
  rejects(x=>x.receivedAtMs=receipt+1,'RECEIPT_CLOCK');
  rejects(()=>{},'RECEIPT_CLOCK',NaN);
});
test('source time cannot be after receipt even if before delivery',()=>rejects(x=>row(x).t='2026-12-29 12:06','OBSERVATION_CLOCK',receipt+600000));
test('invalid day including JavaScript rollover',()=>rejects(x=>row(x).t='2026-02-30 12:00','OBSERVATION_CLOCK'));
test('non-six-minute timestamp',()=>rejects(x=>row(x).t='2026-12-29 12:01','OBSERVATION_CLOCK'));
test('ambiguous or local or numeric timestamp rejected',()=>{
  for(const t of ['2026-12-29T12:00:00Z','2026-12-29 12:00 CST','2026-12-29 24:00',observed]) rejects(x=>row(x).t=t,'OBSERVATION_CLOCK');
});
test('non-200 and missing redirect status',()=>{
  for(const code of [429,302,503,'200']) rejects(x=>x.status=code,'TRANSPORT_OR_DATUM_UNVERIFIED');
  rejects(x=>delete x.redirected,'TRANSPORT_OR_DATUM_UNVERIFIED');
  rejects(x=>x.redirected=true,'TRANSPORT_OR_DATUM_UNVERIFIED');
});
test('rejects alternate datum for request and response',()=>{
  for(const k of ['requestUrl','responseUrl'])for(const d of ['LWD','NAVD','MSL','STND']) rejects(x=>x[k]=x[k].replace('IGLD',d),'TRANSPORT_OR_DATUM_UNVERIFIED');
});
test('wrong unit or timezone cannot be screened',()=>{
  rejects(x=>x.requestUrl=x.requestUrl.replace('metric','english'),'TRANSPORT_OR_DATUM_UNVERIFIED');
  rejects(x=>x.responseUrl=x.responseUrl.replace('gmt','lst_ldt'),'TRANSPORT_OR_DATUM_UNVERIFIED');
});
test('no forecast, historic query, other station or unexpected query parameters',()=>{
 for(const [a,b] of [['water_level','predictions'],['date=latest','date=recent'],['9087044','9087031']]) rejects(x=>x.responseUrl=x.responseUrl.replace(a,b),'TRANSPORT_OR_DATUM_UNVERIFIED');
 rejects(x=>x.responseUrl+='&datum=IGLD','TRANSPORT_OR_DATUM_UNVERIFIED');
 rejects(x=>x.requestUrl+='&api_key=fixture','TRANSPORT_OR_DATUM_UNVERIFIED');
});
test('rejects other host, redirect destination and URL credentials',()=>{
  rejects(x=>x.responseUrl=x.responseUrl.replace('.noaa.gov','.example.invalid'),'TRANSPORT_OR_DATUM_UNVERIFIED');
  rejects(x=>x.requestUrl=x.requestUrl.replace('https://','http://'),'TRANSPORT_OR_DATUM_UNVERIFIED');
  rejects(x=>x.requestUrl=x.requestUrl.replace('https://','https://fictional@'),'TRANSPORT_OR_DATUM_UNVERIFIED');
  rejects(x=>x.responseUrl+='#other','TRANSPORT_OR_DATUM_UNVERIFIED');
});
test('missing transport provenance',()=>rejects(x=>delete x.responseUrl,'TRANSPORT_OR_DATUM_UNVERIFIED'));
test('requires trusted exact station identifier',()=>{
  rejects(x=>x.body.metadata.id='9087031','STATION_OR_SINGLE_ROW');
  rejects(x=>x.body.metadata.id=9087044,'STATION_OR_SINGLE_ROW');
  rejects(x=>delete x.body.metadata,'STATION_OR_SINGLE_ROW');
});
test('no stale-row fallback or duplicate rows',()=>{
  rejects(x=>x.body.data=[],'STATION_OR_SINGLE_ROW');
  rejects(x=>x.body.data.push({...row(x)}),'STATION_OR_SINGLE_ROW');
  rejects(x=>x.body.data=[null],'STATION_OR_SINGLE_ROW');
});
test('error or prediction envelope unavailable',()=>{
  rejects(x=>x.body.error={message:'synthetic unavailable'},'STATION_OR_SINGLE_ROW');
  rejects(x=>x.body.predictions=[],'STATION_OR_SINGLE_ROW');
});
test('missing, inferred, flagged or malformed quality never accepted',()=>{
  for(const f of [undefined,'1,0,0,0','0,1,0,0','0,0,1,0','0,0,0,1','0,0,0','0,0,0,0,0','00,0,0,0',0]) rejects(x=>row(x).f=f,'QUALITY_REVIEW');
  rejects(x=>{row(x).q='v';row(x).f='1,0,0,0'},'QUALITY_REVIEW');
});
test('quality must be explicit preliminary or verified',()=>{for(const q of [undefined,'P','verified',0,''])rejects(x=>row(x).q=q,'QUALITY_REVIEW')});
test('numeric strings and plausible engineering screening range only',()=>{
  for(const v of [null,176.521,'',' 176.521','NaN','Infinity','5e2','176.5m','577.5','0','169.999','185.001']) rejects(x=>row(x).v=v,'VALUE_REVIEW');
  assert.equal(get(x=>row(x).v='170').heightM,170);assert.equal(get(x=>row(x).v='185').heightM,185);
});
test('sigma provided, finite and nonnegative; not measurement accuracy',()=>{
  for(const s of [undefined,-.1,'-0.1','NaN','Infinity','0.01 m',''])rejects(x=>row(x).s=s,'VALUE_REVIEW');
  assert.equal(get(x=>row(x).s='0').sampleSigmaM,0);
});
test('fixed UTC timestamp roundtrip is unaffected by process local zone',()=>{
  assert.equal(get().observationTimeUtc,new Date(observed).toISOString());
  assert.equal(get().receivedAtUtc,'2026-12-29T12:02:00.000Z');
});
test('deterministic pure result and no alteration of raw fixture',()=>{
  const x=fixture();const before=JSON.stringify(x);
  assert.deepEqual(qualify(x,receipt),qualify(x,receipt));assert.equal(JSON.stringify(x),before);
});
test('no public or operational authority for any accepted case',()=>{
 for(let ms=receipt;ms<observed+MAX_AGE_MS;ms+=5001){const r=get(()=>{},ms);assert.equal(r.publicDisplayEligible,false);assert.ok(r.purpose.includes('not for navigation'));assert.equal(r.heightM,176.521)}
});
