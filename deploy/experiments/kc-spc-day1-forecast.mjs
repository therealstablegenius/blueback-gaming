// Offline, synthetic-only acceptance experiment. Does not decode, fetch, or cache real SPC data.
// NWS MapServer/1 metadata documents the categorical dn values and source time fields.
// The exact wire timestamp format and provenance adapter remain UNVERIFIED.
export const SOURCE='NOAA_NWS_SPC_DAY1_CATEGORICAL_MAPSERVER_1';
export const SCOPE='KC_DOWNTOWN_FIXED_REFERENCE_POINT';
export const SCHEMA='blueback-spc-day1-normalized-fixture-v1';
export const POLICY=Object.freeze({maxRows:32,maxReceiptAgeMs:30*60_000,maxIssueAgeMs:8*60*60_000,maxValidSpanMs:24*60*60_000,maxCycleDifferenceMs:30*60_000});
const CATEGORY=Object.freeze({2:'Thunderstorm',3:'Marginal',4:'Slight',5:'Enhanced',6:'Moderate',8:'High'});
const topKeys=['schema','mode','source','scope','temporalClass','complete','receivedAt','rows'];
const rowKeys=['dn','issue','valid','expire','sourceFile','fileAtMs','ingestAtMs'];
const MIN=Date.UTC(2000,0,1),MAX=Date.UTC(2100,0,1);
const clock=n=>Number.isSafeInteger(n)&&n>=MIN&&n<MAX;
const plain=o=>o!==null&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
function exactKeys(o,keys){return plain(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
function utc(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s))return null;
 const n=Date.parse(s);
 return clock(n)&&new Date(n).toISOString()===s.slice(0,-1)+'.000Z'?n:null;
}
function cycle(file){
 // Historical provider metadata example only, not a wire-format guarantee.
 if(typeof file!=='string')return null;
 const m=/^day1otlk_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})_cat$/.exec(file);
 if(!m)return null;
 return utc(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00Z`);
}
const base=()=>({mode:'SYNTHETIC_ONLY',source:SOURCE,scope:SCOPE,temporalClass:'FORECAST',displayEligible:false,observationCount:0,gameplayAuthority:false});
const reject=status=>Object.freeze({...base(),status,forecast:null});
export function qualifyFixture(envelope,nowMs){
 if(!clock(nowMs))return reject('INVALID_CLOCK');
 if(!exactKeys(envelope,topKeys)||envelope.schema!==SCHEMA||envelope.mode!=='SYNTHETIC_FIXTURE'||envelope.temporalClass!=='FORECAST')return reject('INVALID_FIXTURE');
 if(envelope.source!==SOURCE||envelope.scope!==SCOPE)return reject('WRONG_SOURCE_OR_SCOPE');
 if(envelope.complete!==true||!Array.isArray(envelope.rows)||envelope.rows.length>POLICY.maxRows)return reject('INCOMPLETE_OR_OVERSIZE');
 const receipt=utc(envelope.receivedAt);
 if(receipt===null||receipt>nowMs)return reject('INVALID_RECEIPT');
 if(nowMs-receipt>=POLICY.maxReceiptAgeMs)return reject('STALE_RECEIPT');
 // A spatial query with zero matching polygons does not establish that it
 // was from a fresh, complete cycle or signify safe/clear local conditions.
 if(envelope.rows.length===0)return reject('NO_MATCH_UNKNOWN');
 let first=null,maxCode=0;const codes=new Set();
 for(const r of envelope.rows){
  if(!exactKeys(r,rowKeys)||!Number.isInteger(r.dn)||!Object.hasOwn(CATEGORY,r.dn))return reject('INVALID_ROW');
  const issue=utc(r.issue),valid=utc(r.valid),expire=utc(r.expire),nominal=cycle(r.sourceFile);
  if(issue===null||valid===null||expire===null||nominal===null||valid>=expire||issue>=expire||expire-valid>POLICY.maxValidSpanMs)return reject('INVALID_FORECAST_CLOCK');
  // File and ingest times are only lineage checks. They never substitute for
  // the original issue/validity clocks or for the original receipt.
  if(issue>receipt||Math.abs(nominal-issue)>POLICY.maxCycleDifferenceMs||!clock(r.fileAtMs)||!clock(r.ingestAtMs)||r.fileAtMs<issue-POLICY.maxCycleDifferenceMs||r.fileAtMs>r.ingestAtMs||r.ingestAtMs>receipt||r.ingestAtMs<issue)return reject('INVALID_LINEAGE');
  if(first&&(r.issue!==first.issue||r.valid!==first.valid||r.expire!==first.expire||r.sourceFile!==first.sourceFile||r.fileAtMs!==first.fileAtMs||r.ingestAtMs!==first.ingestAtMs))return reject('MIXED_CYCLE');
  first??=r;codes.add(r.dn);maxCode=Math.max(maxCode,r.dn);
 }
 const i=utc(first.issue),v=utc(first.valid),e=utc(first.expire);
 if(nowMs<v)return reject('NOT_YET_VALID');
 if(nowMs>=e)return reject('EXPIRED_FORECAST');
 if(nowMs-i>=POLICY.maxIssueAgeMs)return reject('STALE_ISSUE');
 return Object.freeze({...base(),status:'QUALIFIED_SYNTHETIC_FORECAST',forecast:Object.freeze({
  issue:first.issue,valid:first.valid,expire:first.expire,receivedAt:envelope.receivedAt,
  ageSinceIssueMs:nowMs-i,ageSinceReceiptMs:nowMs-receipt,
  categoricalCodes:Object.freeze([...codes].sort((a,b)=>a-b)),highestDocumentedCode:maxCode,
  metadataCategory:CATEGORY[maxCode],matchingFixtureRows:envelope.rows.length,
  note:'Fictional forecast context only; not a current observation, warning, travel-safety decision, or official product.'
 })});
}
