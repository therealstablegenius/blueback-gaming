import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE, qualifyMoonCalendar as q} from './usno-moon-phase-qualification.mjs';
const receipt = Date.UTC(2026,11,28,14,6);
function fixture() {
  // Synthetic evenly spaced dates; not provider observations or ephemerides.
  const phases=['Last Quarter','New Moon','First Quarter','Full Moon'];
  const phasedata=Array.from({length:8},(_,i)=>{
    const d=new Date(Date.UTC(2026,11,30+i*7,12));
    return {year:d.getUTCFullYear(), month:d.getUTCMonth()+1, day:d.getUTCDate(),
      time:'12:00',phase:phases[i%4]};
  });
  return {source:SOURCE,payload:{apiversion:'4.0.1',year:2026,month:12,day:28,numphases:8,phasedata},
    receiptMs:receipt,nowMs:receipt+1000,httpStatus:200,
    cacheControl:'no-cache',contentType:'application/json'};
}
test('computed and never observed or usable by runtime, immutable',()=>{
  const a=q(fixture());
  assert.equal(a.status,'COMPUTED_REVIEW_ONLY');assert.equal(a.sourceClass,'COMPUTED_EPHEMERIS');
  for (const k of ['observed','publicDisplayEligible','simulationEligible','persistentCacheEligible'])
    assert.equal(a[k],false);
  assert.equal(a.eventCount,8);assert.deepEqual(a.next,{phase:'Last Quarter',year:2026,month:12,day:30,timeUT:'12:00'});
  assert.throws(()=>{a.next.phase='New Moon'});assert.throws(()=>{a.simulationEligible=true});
});
for(const [name,mutate,reason] of [
 ['alternate source',x=>x.source+='&x=1','source-mismatch'],
 ['HTTP 429',x=>x.httpStatus=429,'unverified-http-contract'],
 ['non-JSON',x=>x.contentType='text/html','unverified-http-contract'],
 ['changed cache policy',x=>x.cacheControl='max-age=60','unverified-http-contract'],
 ['missing receipt',x=>delete x.receiptMs,'review-receipt-expired-or-invalid'],
 ['future receipt',x=>x.nowMs=x.receiptMs-1,'review-receipt-expired-or-invalid'],
 ['expired receipt',x=>x.nowMs=x.receiptMs+600001,'review-receipt-expired-or-invalid'],
 ['wrong version',x=>x.payload.apiversion='5.0','schema-or-version-mismatch'],
 ['wrong fixed start',x=>x.payload.day=29,'schema-or-version-mismatch'],
 ['provider error',x=>x.payload.error='error','schema-or-version-mismatch'],
 ['short list',x=>x.payload.phasedata.pop(),'schema-or-version-mismatch'],
 ['invalid rollover date',x=>x.payload.phasedata[1].day=32,'invalid-phase-row'],
 ['invalid minute',x=>x.payload.phasedata[0].time='24:00','invalid-phase-row'],
 ['duplicate phase',x=>x.payload.phasedata[1].phase='Last Quarter','inconsistent-phase-sequence'],
 ['duplicate time',x=>Object.assign(x.payload.phasedata[2],{year:2027,month:1,day:6}),'inconsistent-phase-sequence'],
 ['implausible first event',x=>Object.assign(x.payload.phasedata[0],{year:2027,month:1,day:20}),'inconsistent-phase-sequence'],
]) test(name,()=>{const x=fixture();mutate(x);const a=q(x);assert.equal(a.status,'UNAVAILABLE');assert.equal(a.reason,reason);assert.equal(a.simulationEligible,false)});
test('calendar crossing UTC year is recognized',()=>{
 const x=fixture();x.receiptMs=Date.UTC(2026,11,31);x.nowMs=x.receiptMs+1;
 assert.equal(q(x).next.year,2027);
});
test('no upcoming event is not a current phase observation',()=>{
 const x=fixture();x.receiptMs=Date.UTC(2027,2,1);x.nowMs=x.receiptMs+1;
 assert.equal(q(x).reason,'calendar-exhausted');
});
