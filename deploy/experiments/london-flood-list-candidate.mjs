// Offline qualification only. No fetch, publication, weather control or alerting.
export const ENDPOINT='https://environment.data.gov.uk/flood-monitoring/id/floods?county=London';
export const ATTRIBUTION='This uses Environment Agency flood and river level data from the real-time data API (Beta)';
const SCOPE='London county-name matches (provisional; not a surveyed boundary)';
const LIC='://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
const DOC='://environment.data.gov.uk/flood-monitoring/doc/reference';
const BASE='://environment.data.gov.uk/flood-monitoring/id/';
const LABELS=['','Severe Flood Warning','Flood Warning','Flood Alert','Warning no longer in force'];
const MIN=60000, MAX_AGE=30*MIN, MAX_ITEMS=256, MAX_UTF16=21845; // <=65535 UTF-8 bytes for a decoded string
const own=(o,k)=>Object.hasOwn(o,k);
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const ms=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
const uri=(s,suffix)=>s==='https'+suffix||s==='http'+suffix;
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
const warningUri=s=>typeof s==='string'&&/^https?:\/\/environment\.data\.gov\.uk\/flood-monitoring\/id\/floods\/[A-Za-z0-9_-]{1,100}$/.test(s);
function stamp(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s))return NaN;
 const t=Date.parse(s);if(!ms(t))return NaN;
 return new Date(t).toISOString()===(s.length===20?s.slice(0,-1)+'.000Z':s)?t:NaN;
}
// Use explicit receipt and source HTTP Date/Age; never claim this is source generation time.
function receipt(e){
 if(!obj(e)||e.endpoint!==ENDPOINT||e.status!==200||e.redirected!==false||
    typeof e.contentType!=='string'||!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(e.contentType)||
    !ms(e.requestedAtMs)||!ms(e.receivedAtMs)||e.receivedAtMs<e.requestedAtMs||e.receivedAtMs-e.requestedAtMs>30000||
    typeof e.httpDate!=='string'||typeof e.httpAge!=='string'||!/^\d{1,5}$/.test(e.httpAge))return null;
 const date=Date.parse(e.httpDate);
 if(!ms(date)||new Date(date).toUTCString()!==e.httpDate||date>e.receivedAtMs)return null;
 const age=Math.max(e.receivedAtMs-date,Number(e.httpAge)*1000+e.receivedAtMs-e.requestedAtMs);
 return age<=MAX_AGE?{receivedAtMs:e.receivedAtMs,transportAgeAtReceiptMs:age}:null;
}
function invalid(reason){return Object.freeze({ok:false,reason,publicDisplayEligible:false,sourceGenerationTimeVerified:false});}
function qualified(e){
 const rec=receipt(e);if(!rec)return invalid('transport-unverified-or-expired');
 if(typeof e.body!=='string'||e.body.length>MAX_UTF16)return invalid('body-envelope');
 let p;try{p=JSON.parse(e.body);}catch{return invalid('invalid-json');}
 if(!obj(p)||!obj(p.meta)||!Array.isArray(p.items)||p.items.length>MAX_ITEMS)return invalid('schema-or-item-cap');
 const m=p.meta;
 if(m.publisher!=='Environment Agency'||!uri(m.licence,LIC)||!uri(m.documentation,DOC)||
    typeof m.version!=='string'||!/^0\.[4-8](?:\.\d{1,2})?$/.test(m.version))return invalid('publisher-rights-or-version');
 // The API documents limit/offset metadata even for implicit paging. Strictly refuse any paging.
 if(['limit','offset','next','nextPage','total','isReplacedBy','replaces'].some(k=>own(m,k))||
    ['next','nextPage','links'].some(k=>own(p,k)))return invalid('list-completeness-unverified');
 const areas=new Set(),warnings=new Set(),counts=[0,0,0,0];let earliest=null,latest=null;
 for(const w of p.items){
  if(!obj(w)||!obj(w.floodArea)||!id(w.floodAreaID)||w.floodArea.notation!==w.floodAreaID||
     !uri(w.floodArea['@id'],BASE+'floodAreas/'+w.floodAreaID)||!warningUri(w['@id'])||
     areas.has(w.floodAreaID)||warnings.has(w['@id']))return invalid('item-identity-or-duplicate');
  const county=w.floodArea.county;
  if(typeof county!=='string'||county.length>256||!county.split(',').some(x=>['London','Greater London','City of London'].includes(x.trim())))return invalid('scope-unverified');
  if(!Number.isInteger(w.severityLevel)||w.severityLevel<1||w.severityLevel>4||typeof w.severity!=='string'||
     w.severity.toLowerCase()!==LABELS[w.severityLevel].toLowerCase()||typeof w.isTidal!=='boolean')return invalid('severity-unverified');
  // No zone inference from the documented timezone-less examples. No event-age cutoff: old does not mean inactive.
  const ts=[w.timeRaised,w.timeMessageChanged,w.timeSeverityChanged].map(stamp);
  if(ts.some(t=>!ms(t)||t>rec.receivedAtMs))return invalid('event-time-unverified');
  const a=Math.min(...ts),b=Math.max(...ts);
  earliest=earliest===null?a:Math.min(earliest,a);latest=latest===null?b:Math.max(latest,b);
  areas.add(w.floodAreaID);warnings.add(w['@id']);counts[w.severityLevel-1]++;
 }
 return Object.freeze({ok:true,...rec,counts:Object.freeze({severe:counts[0],warning:counts[1],alert:counts[2],withdrawn:counts[3]}),
   listed:p.items.length,earliestEventTimeMs:earliest,latestEventTimeMs:latest});
}
export function createLondonFloodCandidate(){
 let last=null,problem=null;
 const read=now=>{
  const common={scope:SCOPE,sourceClass:'agency-issued warning-list candidate, not observed water level',attribution:ATTRIBUTION,
   publicDisplayEligible:false,sourceGenerationTimeVerified:false,safetyInference:false};
  if(!last||!ms(now)||now<last.receivedAtMs)return Object.freeze({...common,status:'unavailable',reason:problem??'no-valid-receipt',counts:null});
  const age=last.transportAgeAtReceiptMs+now-last.receivedAtMs;
  if(age>MAX_AGE)return Object.freeze({...common,status:'expired',reason:problem??'transport-age',counts:null});
  return Object.freeze({...common,status:problem||age>15*MIN?'cached-or-delayed':'recent-transport-only',
   reason:problem,counts:last.counts,listed:last.listed,emptyListNotSafety:last.listed===0,
   receivedAtMs:last.receivedAtMs,transportAgeMs:age,earliestEventTimeMs:last.earliestEventTimeMs,latestEventTimeMs:last.latestEventTimeMs});
 };
 const ingest=e=>{
  const q=qualified(e);
  if(!q.ok){problem=q.reason;return false;}
  if(last&&q.receivedAtMs<=last.receivedAtMs){problem='non-increasing-receipt';return false;}
  last=q;problem=null;return true;
 };
 return Object.freeze({ingest,read});
}
