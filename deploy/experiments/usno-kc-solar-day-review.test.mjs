import test from 'node:test';
import assert from 'node:assert/strict';
import {KC_SOLAR,standardDate,fixedRequest,reviewKcSolarDay} from './usno-kc-solar-day-review.mjs';
const DAY='2026-12-28';
const at=(date=DAY,hh=12,mm=30,sec=0)=>Date.parse(date+'T00:00:00Z')+(hh+6)*3600000+mm*60000+sec*1000;
// Invented test times, NOT a provider response or real KC ephemeris.
function fixture(now=at(),day=standardDate(now)){
 return {url:fixedRequest(day),status:200,kind:'SYNTHETIC_FIXTURE',contentType:'application/json',receivedAtMs:now-1000,
  body:{apiversion:'4.0.1',type:'Feature',geometry:{type:'Point',coordinates:[-94.58,39.1],height:0},
   properties:{data:{year:Number(day.slice(0,4)),month:Number(day.slice(5,7)),day:Number(day.slice(8,10)),
   tz:-6,isdst:false,sundata:[
    {phen:'Begin Civil Twilight',time:'06:50'},{phen:'Rise',time:'07:20'},
    {phen:'Upper Transit',time:'12:15'},{phen:'Set',time:'17:10'},{phen:'End Civil Twilight',time:'17:40'}
   ]}}}};
}
const review=(x=fixture(),now=at())=>reviewKcSolarDay(x,now);
const reject=(x,reason,now=at())=>{const r=review(x,now);assert.equal(r.status,'REJECTED');assert.equal(r.reason,reason);assert.equal(r.actualObservation,false);assert.equal(r.publicDisplayEligible,false);assert.equal(r.simulationEligible,false);assert.equal(r.navigationEligible,false);assert.equal(r.cacheEligible,false);assert.equal(r.weatherEligible,false);assert(!Object.hasOwn(r,'reviewBand'));};
test('fixed public KC anchor, no player coordinates, never observational or eligible',()=>{
 const r=review();assert.equal(r.status,'SYNTHETIC_REVIEW_ONLY');assert.equal(r.sourceClass,'COMPUTED_EPHEMERIS');
 assert.equal(r.standardDay,DAY);assert.equal(r.standardTimeOffsetHours,-6);assert.equal(r.computedDaylightMinutes,590);assert.equal(r.reviewBand,'COMPUTED_DAYLIGHT');assert.equal(r.receiptAgeMs,1000);
 for(const k of ['actualObservation','publicDisplayEligible','simulationEligible','navigationEligible','cacheEligible','weatherEligible'])assert.equal(r[k],false);
 assert(Object.isFrozen(r)&&Object.isFrozen(KC_SOLAR));assert(!Object.hasOwn(r,'body'));
});
test('standard civil date local midnight and leap/year rollover independent of host TZ',()=>{
 assert.equal(standardDate(Date.parse('2026-12-29T05:59:59Z')),DAY);assert.equal(standardDate(Date.parse('2026-12-29T06:00:00Z')),'2026-12-29');
 assert.equal(standardDate(Date.parse('2028-03-01T05:59:59Z')),'2028-02-29');
 assert.equal(standardDate(Date.parse('2027-01-01T05:59:59Z')),'2026-12-31');
 assert.equal(standardDate(Date.parse('2027-07-01T05:30:00Z')),'2027-06-30');
 for(const x of [NaN,Infinity,0.5,8640000000000001,'2026-12-28'])assert.equal(standardDate(x),null);
});
test('request accepts only canonical calendar dates and fixed standard zone',()=>{
 assert.equal(fixedRequest(DAY),'https://aa.usno.navy.mil/api/rstt/oneday?date=2026-12-28&coords=39.1,-94.58&tz=-6&dst=false');
 for(const x of ['2026-02-29','2026-2-01','2026-00-01','2026-04-31','1699-12-31','2101-01-01','2026-12-28&coords=0,0',null])assert.equal(fixedRequest(x),null);
 assert(fixedRequest('2028-02-29'));
});
test('exact endpoint and synthetic receipt only; no HTTP or provider-data activation',()=>{
 for(const [k,v] of [['url',fixedRequest(DAY).replace('39.1','39.2')],['url',fixedRequest(DAY)+'&x=y'],['status',304],['status',429],['kind','ACTUAL_PROVIDER'],['kind',undefined]]){const f=fixture();f[k]=v;reject(f,'scope-or-receipt');}
});
test('media type strict',()=>{
 for(const contentType of ['text/html','application/jsonp',null,'application/json; charset=latin1']){const f=fixture();f.contentType=contentType;reject(f,'media-type');}
 for(const contentType of ['application/geo+json','application/json; charset=utf-8']){const f=fixture();f.contentType=contentType;assert.equal(review(f).status,'SYNTHETIC_REVIEW_ONLY');}
});
test('bounded receipt and no previous-day carryover even when recently received',()=>{
 for(const got of [NaN,at()+1,at()-600001,'123']){const f=fixture();f.receivedAtMs=got;reject(f,'receipt-age');}
 const f=fixture();f.receivedAtMs=at()-600000;assert.equal(review(f).status,'SYNTHETIC_REVIEW_ONLY');
 const t=at(DAY,0,0,1),z=fixture(t);z.receivedAtMs=t-2000;reject(z,'receipt-age',t);
});
test('error body, unknown version or wrong feature type fail closed',()=>{
 for(const patch of [{error:null},{apiversion:'9.9.9'},{type:'FeatureCollection'},{apiversion:undefined}]){const f=fixture();Object.assign(f.body,patch);reject(f,'schema');}
});
test('fixed longitude-first point and zero-height contract',()=>{
 for(const patch of [{coordinates:[39.1,-94.58]},{coordinates:[-94.58,39.1,0]},{coordinates:[-94.59,39.1]},{coordinates:['-94.58',39.1]},{height:10},{height:undefined},{type:'Polygon'}]){const f=fixture();Object.assign(f.body.geometry,patch);reject(f,'coordinate-or-height');}
});
test('date and explicit fixed standard offset/DST cannot be substituted',()=>{
 for(const patch of [{tz:6},{tz:-5},{tz:'-6'},{isdst:true},{isdst:undefined},{year:2025},{month:11},{day:29},{day:'28'}]){const f=fixture();Object.assign(f.body.properties.data,patch);reject(f,'date-or-zone');}
});
test('missing rows or mixed Moon rows rejected',()=>{
 for(const arr of [[],fixture().body.properties.data.sundata.slice(1),Array(6).fill({phen:'Rise',time:'07:20'})]){const f=fixture();f.body.properties.data.sundata=arr;reject(f,'solar-event-count');}
 const f=fixture();f.body.properties.data.sundata[0]={phen:'Moonrise',time:'06:50'};reject(f,'solar-event-id');
});
test('duplicate identities rejected and order-independent decoding',()=>{
 const f=fixture();f.body.properties.data.sundata[1].phen='Begin Civil Twilight';reject(f,'solar-event-id');
 const other=fixture();other.body.properties.data.sundata.reverse();assert.deepEqual(review(other),review());
});
test('null/polar, malformed time and 24:00 rejected',()=>{
 for(const time of [null,'24:00','7:20','07:60','07:20:00',' 07:20','07:20Z',720]){const f=fixture();f.body.properties.data.sundata[1].time=time;reject(f,'solar-event-time');}
});
test('chronology and broad nonphysical or incomplete daylight bounds',()=>{
 let f=fixture();f.body.properties.data.sundata[1].time='06:49';reject(f,'solar-event-order');
 f=fixture();f.body.properties.data.sundata[0].time='05:00';reject(f,'solar-event-plausibility');
 f=fixture();f.body.properties.data.sundata[2].time='07:30';reject(f,'solar-event-plausibility');
});
test('classifies only synthetic bands; every event minute is uncertain',()=>{
 const checks=[[5,0,0,'BEFORE_CIVIL_DAWN'],[7,0,0,'MORNING_CIVIL_TWILIGHT'],[8,0,0,'COMPUTED_DAYLIGHT'],[17,20,0,'EVENING_CIVIL_TWILIGHT'],[18,0,0,'AFTER_CIVIL_DUSK']];
 for(const [h,m,s,expected] of checks){const t=at(DAY,h,m,s);assert.equal(review(fixture(t),t).reviewBand,expected);}
 for(const [h,m] of [[6,50],[7,20],[12,15],[17,10],[17,40]])for(const delta of [-59000,0,59000]){const t=at(DAY,h,m)+delta;assert.equal(review(fixture(t),t).reviewBand,'BOUNDARY_UNCERTAIN');}
});
test('exact threshold: uncertainty excludes adjacent whole minute, no clock rounding drift',()=>{
 for(const [delta,label] of [[-60000,'BEFORE_CIVIL_DAWN'],[-59999,'BOUNDARY_UNCERTAIN'],[59999,'BOUNDARY_UNCERTAIN'],[60000,'MORNING_CIVIL_TWILIGHT']]){const t=at(DAY,6,50)+delta;assert.equal(review(fixture(t),t).reviewBand,label);}
});
test('DST switch dates stay fixed standard time: never local daylight-saving clock',()=>{
 for(const day of ['2027-03-14','2027-11-07','2028-02-29','2026-12-31']){const t=at(day,7,0),f=fixture(t);assert.equal(review(f,t).standardDay,day);assert.equal(review(f,t).reviewBand,'MORNING_CIVIL_TWILIGHT');}
});
test('receipt metadata and payload not mutated during review',()=>{
 const f=fixture(),before=JSON.stringify(f);review(f);assert.equal(JSON.stringify(f),before);
});
test('malformed input rejects without throwing',()=>{
 for(const x of [null,[],{},5])assert.equal(review(x).status,'REJECTED');assert.equal(review(fixture(),NaN).status,'REJECTED');
});
test('five-year calendar boundary sweep covers 7304 fixed standard-date cases',()=>{
 let n=0;for(let t=Date.UTC(2026,0,1);t<Date.UTC(2031,0,1);t+=86400000){
 const day=new Date(t).toISOString().slice(0,10),prev=new Date(t-86400000).toISOString().slice(0,10);
 for(const [offset,expected] of [[0,prev],[21600000-1,prev],[21600000,day],[64800000,day]]){assert.equal(standardDate(t+offset),expected);n++;}
 }assert.equal(n,7304);
});
test('all 1440 minute-midpoint bands match independent ordered fixture intervals',()=>{
 const counts={};for(let m=0;m<1440;m++){
 const t=at(DAY,Math.floor(m/60),m%60,30),r=review(fixture(t),t);
 const edge=[410,440,735,1030,1060].some(x=>Math.abs(x-(m+.5))<1);
 const expected=edge?'BOUNDARY_UNCERTAIN':m<410?'BEFORE_CIVIL_DAWN':m<440?'MORNING_CIVIL_TWILIGHT':m<1030?'COMPUTED_DAYLIGHT':m<1060?'EVENING_CIVIL_TWILIGHT':'AFTER_CIVIL_DUSK';
 assert.equal(r.reviewBand,expected);counts[r.reviewBand]=(counts[r.reviewBand]||0)+1;
 }assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),1440);assert.equal(counts.BOUNDARY_UNCERTAIN,10);
});
