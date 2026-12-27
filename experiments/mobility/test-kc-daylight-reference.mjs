import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceRequest,qualifyDaylight,daylightPhase} from './kc-daylight-reference.mjs';
// Public calculated sample (not a measurement), Dec 26 2026, fixed city center.
// Required schema fields transcribed from the public USNO result checked at
// 04:04 UTC December 27. Other fixtures below are deliberately mutated.
const date='2026-12-26';
const sample=()=>({apiversion:'4.0.1',geometry:{coordinates:[-94.5786,39.0997],type:'Point'},type:'Feature',properties:{data:{day:26,month:12,year:2026,isdst:false,tz:-6,fracillum:'89%',sundata:[
{phen:'Begin Civil Twilight',time:'07:06'},{phen:'Rise',time:'07:36'},{phen:'Upper Transit',time:'12:19'},{phen:'Set',time:'17:02'},{phen:'End Civil Twilight',time:'17:32'}]}}});
const at=s=>Date.parse(s);
test('fixed public location and explicit local offset; no player position',()=>{
 const w=referenceRequest(date),summer=referenceRequest('2026-07-01');
 assert.equal(w.offset,-6);assert.equal(summer.offset,-5);
 const u=new URL(w.url);assert.equal(u.origin,'https://aa.usno.navy.mil');assert.equal(u.searchParams.get('coords'),'39.0997,-94.5786');assert.equal(u.searchParams.get('date'),date);assert.equal(u.searchParams.get('tz'),'-6');
 for(const invalid of ['2026-02-30','2026-1-02','abc','2026-03-08','2026-11-01',null])assert.equal(referenceRequest(invalid),null);
});
test('public calculation sample qualifies; no observed label or provider receipt timestamp',()=>{
 const s=qualifyDaylight(sample(),date);
 assert.deepEqual(s,{state:'REFERENCE_VALID',source:'USNO astronomical calculation',sourceClass:'CALCULATED_REFERENCE',date,timezone:'America/Chicago',offset:-6,minutes:{dawn:426,sunrise:456,solarNoon:739,sunset:1022,dusk:1052},illuminationPercent:89});
});
test('correct local boundaries, regardless of host timezone',()=>{
 const r=qualifyDaylight(sample(),date);
 for(const [time,phase] of [['13:05','NIGHT'],['13:06','MORNING_TWILIGHT'],['13:36','DAY'],['23:01','DAY'],['23:02','EVENING_TWILIGHT'],['23:32','NIGHT']])assert.equal(daylightPhase(r,at('2026-12-26T'+time+':00Z')),phase);
 assert.equal(daylightPhase(r,at('2026-12-27T05:59:59Z')),'NIGHT');assert.equal(daylightPhase(r,at('2026-12-27T06:00:00Z')),'UNAVAILABLE');
 assert.equal(daylightPhase(r,NaN),'UNAVAILABLE');assert.equal(daylightPhase({...r,minutes:{...r.minutes,sunset:2}},at('2026-12-26T21:00Z')),'UNAVAILABLE');
});
test('different region, date, timezone, DST, schema and broken record are rejected',()=>{
 const mutations=[j=>j.geometry.coordinates[0]=-95,j=>j.apiversion='5',j=>j.properties.data.day=27,j=>j.properties.data.tz=-5,j=>j.properties.data.isdst=true,j=>j.properties.data.sundata.pop(),j=>j.properties.data.sundata[4].time='17:01',j=>j.properties.data.sundata[0].time='25:00',j=>j.properties.data.sundata[1].phen='Set'];
 for(const mutate of mutations){const j=sample();mutate(j);assert.equal(qualifyDaylight(j,date).state,'UNAVAILABLE');}
 assert.equal(qualifyDaylight(null,date).state,'UNAVAILABLE');
 assert.equal(qualifyDaylight(sample(),'2026-12-27').state,'UNAVAILABLE');
});
test('optional lunar data missing safely; no default false full moon',()=>{
 const s=sample();delete s.properties.data.fracillum;
 assert.equal(qualifyDaylight(s,date).illuminationPercent,null);
 s.properties.data.fracillum='0%';assert.equal(qualifyDaylight(s,date).illuminationPercent,0);
 s.properties.data.fracillum='101%';assert.equal(qualifyDaylight(s,date).illuminationPercent,null);
});
