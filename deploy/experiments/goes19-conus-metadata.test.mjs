import test from "node:test";
import assert from "node:assert/strict";
import {SOURCE, PRODUCT, MAX_ROWS, MAX_BYTES, prefixes, qualifyFixture} from "./goes19-conus-metadata.mjs";
const M=60000,H=60*M, d=(y,mo,day,h=0,m=0,s=0,ms=0)=>Date.UTC(y,mo-1,day,h,m,s,ms);
const receipt=d(2026,12,29,3,4), now=receipt+M;
function token(t){const x=new Date(t),y=x.getUTCFullYear(),day=Math.floor((Date.UTC(y,x.getUTCMonth(),x.getUTCDate())-Date.UTC(y,0,1))/86400000)+1;return String(y)+String(day).padStart(3,"0")+x.toISOString().slice(11,19).replaceAll(":","")+String(x.getUTCMilliseconds()/100|0);}
function row(start,end=start+140000,created=end+40000,props={}) {
 const p=token(start);return {key:PRODUCT+"/"+p.slice(0,4)+"/"+p.slice(4,7)+"/"+p.slice(7,9)+"/OR_ABI-L2-CMIPC-M6C13_G19_s"+p+"_e"+token(end)+"_c"+token(created)+".nc",size:123456,lastModifiedMs:created+1000,...props};
}
const baseRow=row(receipt-4*M), envelope=(entries=[baseRow],extra={})=>({source:SOURCE,entries,receivedAtMs:receipt,nowMs:now,truncated:false,...extra});
const q=(entries,extra)=>qualifyFixture(envelope(entries,extra));
test("correct fixed product and original three clocks",()=>{const r=q();assert.equal(r.state,"FIXTURE_READY");assert.deepEqual(r.metadata,{scanStartMs:receipt-4*M,scanEndMs:receipt-100000,createdMs:receipt-M,scanAgeMs:5*M,receiptAgeMs:M});assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.metadata));});
test("output never admits data to publication, simulation, warning, cache",()=>{for(const r of [q(),q([]),q([{}]),q([row(receipt-22*M)])]){for(const k of ["actualObservation","publicDisplayAllowed","cacheAdmissionAllowed","simulationInputAllowed","weatherWarningAllowed"])assert.equal(r[k],false);assert.equal(r.sourceClass,"SYNTHETIC_METADATA_FIXTURE");assert.ok(!JSON.stringify(r).includes("OR_ABI"));}});
test("empty valid listing is unavailable",()=>{assert.equal(q([]).state,"UNAVAILABLE");});
test("source, truncation, input size and time fail closed",()=>{for(const input of [null,undefined,[],1])assert.equal(qualifyFixture(input).state,"REJECTED");for(const extra of [{source:"other"},{truncated:true},{truncated:undefined},{entries:Array(MAX_ROWS+1).fill(baseRow)},{entries:"[]"}, {receivedAtMs:now+1},{nowMs:NaN}])assert.equal(q(undefined,extra).state,"REJECTED");});
test("old original scan remains stale despite a recently recreated object",()=>{const old=row(receipt-16*M,receipt-14*M,receipt-1000);assert.equal(q([old]).reason,"scan_age");});
test("exact original age limit and one millisecond later",()=>{const a=row(now-15*M);assert.equal(q([a]).state,"FIXTURE_READY");assert.equal(q([a],{nowMs:now+1}).state,"STALE");});
test("review receipt expires independently",()=>{assert.equal(q([baseRow],{nowMs:receipt+5*M}).state,"FIXTURE_READY");assert.equal(q([baseRow],{nowMs:receipt+5*M+1}).reason,"receipt_age");});
test("timestamps are parsed as UTC ordinal dates through midnight/year boundary",()=>{const at=d(2027,1,1,0,3),s=d(2026,12,31,23,59);assert.deepEqual(prefixes(at),["ABI-L2-CMIPC/2026/365/23/OR_ABI-L2-CMIPC-M6C13_G19_","ABI-L2-CMIPC/2027/001/00/OR_ABI-L2-CMIPC-M6C13_G19_"]);const r=q([row(s)],{receivedAtMs:at,nowMs:at});assert.equal(r.metadata.scanStartMs,s);});
test("leap ordinal date and tenth seconds",()=>{const at=d(2028,2,29,12,5),s=at-4*M+100;const r=q([row(s)],{receivedAtMs:at,nowMs:at});assert.equal(r.metadata.scanStartMs,s);assert.ok(prefixes(at)[1].includes("/060/12/"));});
test("reject wrong satellite sector channel mode file type or wrong prefix hour",()=>{for(const [a,b] of [["G19","G16"],["CMIPC","CMIPF"],["C13","C02"],["M6","M3"],[".nc",".png"],["/03/","/02/"]])assert.equal(q([{...baseRow,key:baseRow.key.replace(a,b)}]).state,"REJECTED");});
test("reject invalid day or seconds without Date normalization",()=>{for(const [a,b] of [["s2026363","s2026366"],["s20263630300000","s20263630300600"]])assert.equal(q([{...baseRow,key:baseRow.key.replace(a,b)}]).state,"REJECTED");});
test("reject reversed/future chronology and excessive scan duration",()=>{for(const r of [row(receipt-3*M,receipt-4*M),row(receipt-3*M,receipt+M),row(receipt-6*M,receipt-30*1000),row(receipt-3*M,receipt-2*M,receipt-3*M)])assert.equal(q([r]).state,"REJECTED");});
test("reject a creation 100ms in the future even with second-rounded storage timestamp",()=>{const s=receipt-4*M;assert.equal(q([row(s,s+140000,receipt+100,{lastModifiedMs:receipt})]).state,"REJECTED");});
test("reject invalid size or missing/future storage metadata",()=>{for(const props of [{size:0},{size:MAX_BYTES+1},{size:NaN},{lastModifiedMs:undefined},{lastModifiedMs:receipt+1},{lastModifiedMs:receipt-10*M}])assert.equal(q([{...baseRow,...props}]).state,"REJECTED");});
test("select latest observed scan not newest re-upload",()=>{const old=row(receipt-5*M,receipt-3*M,receipt-1200);const newer=row(receipt-4*M);assert.equal(q([old,newer]).metadata.scanStartMs,receipt-4*M);assert.deepEqual(q([newer,old]),q([old,newer]));});
test("choose later processing revision only for same observed scan",()=>{const start=receipt-4*M,end=start+140000;const later=row(start,end,end+50000);assert.equal(q([baseRow,later]).metadata.createdMs,end+50000);});
test("duplicate key and conflicting scan durations reject",()=>{assert.equal(q([baseRow,baseRow]).state,"REJECTED");const s=receipt-4*M;assert.equal(q([baseRow,row(s,s+130000)]).reason,"conflicting_scan");});
test("never silently accept a bad sibling next to a good object",()=>{assert.equal(q([baseRow,{...baseRow,size:null}]).state,"REJECTED");});
test("bounded deterministic rollover and UTC fixture replay",()=>{let seen=0;for(let y=2026;y<=2030;y++)for(let mo=1;mo<=12;mo++)for(let h=0;h<24;h++){const t=d(y,mo,1,h,2),s=t-4*M;const r=q([row(s)],{receivedAtMs:t,nowMs:t});assert.equal(r.state,"FIXTURE_READY");assert.equal(r.metadata.scanStartMs,s);assert.equal(prefixes(t).length,2);seen++;}assert.equal(seen,1440);});
