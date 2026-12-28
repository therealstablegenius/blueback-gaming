// Offline, aggregate-only qualification of one fixed public NWS CAP index.
// Not a warning system, operational weather tool, observation adapter or cache.
export const SOURCE=Object.freeze({
 url:'https://api.weather.gov/alerts/active?zone=MOC095',
 zone:'MOC095',county:'Jackson County, Missouri',
 title:'Current watches, warnings, and advisories for Jackson County (MOC095) MO',
 countyUri:'https://api.weather.gov/zones/county/MOC095',
 sender:'w-nws.webmaster@noaa.gov',
 maxBytes:3*1024*1024,maxFeatures:256,maxList:256,maxReferences:2048,
 maxTransportLeaseSeconds:300,apiVersionReviewed:'3.15.0'
});
const own=(o,k)=>Object.hasOwn(o,k);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const str=(x,max=512)=>typeof x==='string'&&x.length>0&&x.length<=max;
const oneOf=(x,values)=>values.includes(x);
const statusValues=['Actual','Exercise','System','Test','Draft'];
const messageTypes=['Alert','Update','Cancel','Ack','Error'];
const categories=['Met','Geo','Safety','Security','Rescue','Fire','Health','Env','Transport','Infra','CBRNE','Other'];
const unavailable=reason=>({status:'UNAVAILABLE',reason,sourceClass:'PUBLIC_ALERT_INDEX',county:SOURCE.county,
 observedPositions:0,verifiedHazards:0,activeAlertsVerified:0,productionAdmitted:false,cacheAdmitted:false,geometryAdmitted:false});
// Exact millisecond RFC3339 subset. No local zone inference, -00:00 unknown offset,
// rollover, leap seconds, unsupported fractional precision, or date-only strings.
export function rfc3339Ms(value){
 if(typeof value!=='string')return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!m)return null;
 const [y,mo,d,h,min,s]=m.slice(1,7).map(Number),frac=Number((m[7]||'').padEnd(3,'0')),off=m[8];
 if(y<1900||mo<1||mo>12||d<1||d>31||h>23||min>59||s>59||off==='-00:00')return null;
 const base=Date.UTC(y,mo-1,d,h,min,s,frac),check=new Date(base);
 if(check.getUTCFullYear()!==y||check.getUTCMonth()!==mo-1||check.getUTCDate()!==d)return null;
 if(off==='Z')return base;
 const oh=Number(off.slice(1,3)),om=Number(off.slice(4));
 if(oh>14||om>59||(oh===14&&om!==0))return null;
 return base-(off[0]==='+'?1:-1)*(oh*60+om)*60000;
}
function httpDateMs(s){
 if(typeof s!=='string'||s.length>40)return null;
 const n=Date.parse(s);
 return Number.isFinite(n)&&new Date(n).toUTCString()===s?n:null;
}
function deltaSeconds(s){
 if(typeof s!=='string'||!/^\d{1,9}$/.test(s))return null;
 const n=Number(s);return Number.isSafeInteger(n)?n:null;
}
// Only the reviewed public cache profile. Other policies require fresh evaluation.
// RFC 9111 §4.2.3 conservative corrected age includes measured response delay.
// The shorter of shared/client TTL and Expires gates diagnostic reuse only.
function lease(t,now){
 if(!str(t.cacheControl,256))return null;
 let maxAge=null,sharedAge=null,publicFlag=false;
 for(const part of t.cacheControl.toLowerCase().split(',').map(x=>x.trim())){
  if(part==='public'&&!publicFlag){publicFlag=true;continue;}
  const m=/^(max-age|s-maxage)=(\d{1,9})$/.exec(part);
  if(!m)return null;
  const seconds=deltaSeconds(m[2]);
  if(seconds===null||seconds<1||seconds>SOURCE.maxTransportLeaseSeconds)return null;
  if(m[1]==='max-age'&&maxAge===null)maxAge=seconds;
  else if(m[1]==='s-maxage'&&sharedAge===null)sharedAge=seconds;
  else return null;
 }
 if(!publicFlag||maxAge===null)return null;
 const ttlMs=Math.min(maxAge,sharedAge??maxAge)*1000;
 const date=httpDateMs(t.date),end=httpDateMs(t.expires);
 const ageHeader=own(t,'age')?deltaSeconds(t.age):null;
 if(date===null||end===null||date>now||end<=date||(own(t,'age')&&ageHeader===null))return null;
 const start=rfc3339Ms(t.requestStartedAt);
 if(start===null||!t.requestStartedAt.endsWith('Z')||start>now)return null;
 const responseDelayMs=now-start;
 const ageMs=Math.max(now-date,(ageHeader??0)*1000+responseDelayMs);
 const validUntil=Math.min(now+ttlMs-ageMs,end);
 if(validUntil<=now)return null;
 return {originDate:t.date,ageHeaderSeconds:ageHeader,responseDelayMs,conservativeCorrectedAgeMs:ageMs,
   maxAgeSeconds:maxAge,sharedMaxAgeSeconds:sharedAge,originExpires:t.expires,
   diagnosticTransportLeaseUntil:new Date(validUntil).toISOString()};
}
function list(v,check){return Array.isArray(v)&&v.length<=SOURCE.maxList&&v.every(check);}
function exactScope(p){
 return p.geocode.UGC.includes(SOURCE.zone)&&p.affectedZones.includes(SOURCE.countyUri);
}
const nullableTime=(v)=>v===null?null:rfc3339Ms(v);
function row(feature,now,updated){
 if(!obj(feature)||feature.type!=='Feature'||!obj(feature.properties))return null;
 const p=feature.properties;
 if(!str(p.id)||feature.id!=='https://api.weather.gov/alerts/'+p.id||
    p.sender!==SOURCE.sender||p.scope!=='Public'||
    !oneOf(p.status,statusValues)||!oneOf(p.messageType,messageTypes)||!oneOf(p.category,categories)||
    !obj(p.geocode)||!list(p.geocode.UGC,x=>str(x,6)&&/^[A-Z]{2}[CZ]\d{3}$/.test(x))||
    !list(p.affectedZones,x=>str(x,180)&&/^https:\/\/api\.weather\.gov\/zones\/(county|forecast|fire|public|marine|coastal|offshore)\/[A-Z]{2}[CZ]\d{3}$/.test(x))||
    !Array.isArray(p.references)||p.references.length>SOURCE.maxList)return null;
 const sent=rfc3339Ms(p.sent),effective=rfc3339Ms(p.effective),expires=rfc3339Ms(p.expires);
 if(sent===null||effective===null||expires===null||sent>now||sent>updated||effective<sent||expires<=effective)return null;
 if(!own(p,'onset')||!own(p,'ends'))return null;
 const onset=nullableTime(p.onset),ends=nullableTime(p.ends);
 if((p.onset!==null&&onset===null)||(p.ends!==null&&ends===null)||(onset!==null&&ends!==null&&ends<=onset))return null;
 if((p.messageType==='Update'||p.messageType==='Cancel')&&p.references.length===0)return null;
 const refs=new Map();
 for(const r of p.references){
  if(!obj(r)||!str(r.identifier)||r.identifier===p.id||refs.has(r.identifier)||r.sender!==SOURCE.sender||
    r['@id']!=='https://api.weather.gov/alerts/'+r.identifier)return null;
  const t=rfc3339Ms(r.sent);if(t===null||t>=sent)return null;
  refs.set(r.identifier,t);
 }
 return {id:p.id,sent,effective,expires,onset,ends,status:p.status,type:p.messageType,category:p.category,scope:exactScope(p),refs};
}
const stat=()=>({records:0,actualStatus:0,nonActualStatus:0,explicitCountyTag:0,scopeUnverified:0,
 meteorological:0,initialMessages:0,updates:0,cancellations:0,otherMessageTypes:0,
 messageWindowIncludesReceipt:0,messageWindowFuture:0,messageWindowExpired:0,
 expectedEventWindowIncludesReceipt:0,expectedEventWindowFuture:0,expectedEventWindowEnded:0,expectedEventWindowUnknown:0,
 snapshotReferencedInitial:0,initialMetadataOnly:0});
export function qualifyNwsCountyAlerts(feed,t){
 const fail=unavailable;
 // Caller independently verifies HTTPS and bounds/parses byte stream BEFORE invoking.
 if(!obj(t)||t.url!==SOURCE.url||t.httpStatus!==200||t.contentType!=='application/geo+json'||
    !Number.isSafeInteger(t.bytes)||t.bytes<1||t.bytes>SOURCE.maxBytes)return fail('TRANSPORT_UNREVIEWED');
 const now=rfc3339Ms(t.receivedAt);
 if(now===null||!t.receivedAt.endsWith('Z'))return fail('RECEIPT_INVALID');
 const l=lease(t,now);if(l===null)return fail('TRANSPORT_POLICY_OR_LEASE_EXPIRED');
 if(!obj(feed)||feed.title!==SOURCE.title||feed.type!=='FeatureCollection'||!Array.isArray(feed.features)||
    feed.features.length>SOURCE.maxFeatures||own(feed,'pagination'))return fail('COLLECTION_PROFILE');
 // API OpenAPI 3.15.0: updated = last change to collection, NOT retrieval,
 // weather observation, or per-alert timestamp. An unchanged index can be old.
 const updated=rfc3339Ms(feed.updated);
 if(updated===null||updated>now)return fail('COLLECTION_CHANGE_TIME_INVALID');
 const rows=[],ids=new Map(),referenced=new Map();let refCount=0;
 for(const feature of feed.features){
  const r=row(feature,now,updated);
  if(!r||ids.has(r.id))return fail('MESSAGE_PROFILE_OR_LINEAGE');
  ids.set(r.id,r.sent);rows.push(r);
  refCount+=r.refs.size;if(refCount>SOURCE.maxReferences)return fail('REFERENCE_BUDGET');
  for(const [id,time] of r.refs){
   if(referenced.has(id)&&referenced.get(id)!==time)return fail('REFERENCE_TIMESTAMP_CONFLICT');
   referenced.set(id,time);
  }
 }
 for(const [id,time] of referenced)if(ids.has(id)&&ids.get(id)!==time)return fail('REFERENCE_TIMESTAMP_CONFLICT');
 const s=stat();
 for(const r of rows){
  s.records++;
  if(r.status==='Actual')s.actualStatus++;else s.nonActualStatus++;
  if(r.scope)s.explicitCountyTag++;else s.scopeUnverified++;
  if(r.category==='Met')s.meteorological++;
  if(r.type==='Alert')s.initialMessages++;else if(r.type==='Update')s.updates++;else if(r.type==='Cancel')s.cancellations++;else s.otherMessageTypes++;
  const inMessage=r.effective<=now&&now<r.expires;
  if(inMessage)s.messageWindowIncludesReceipt++;else if(r.effective>now)s.messageWindowFuture++;else s.messageWindowExpired++;
  if(r.onset===null||r.ends===null)s.expectedEventWindowUnknown++;
  else if(r.onset>now)s.expectedEventWindowFuture++;
  else if(now>=r.ends)s.expectedEventWindowEnded++;
  else s.expectedEventWindowIncludesReceipt++;
  // A conservative metadata candidate, NOT an alert validity/active hazard count;
  // no update/cancel chain reconstruction or geometry inference.
  if(r.type==='Alert'&&referenced.has(r.id))s.snapshotReferencedInitial++;
  if(r.type==='Alert'&&!referenced.has(r.id)&&r.status==='Actual'&&r.category==='Met'&&r.scope&&inMessage&&
    r.onset!==null&&r.ends!==null&&r.onset<=now&&now<r.ends)s.initialMetadataOnly++;
 }
 return {...unavailable('DIAGNOSTIC_ONLY_NO_FIELD_OR_RUNTIME_VALIDATION'),
  status:s.records===0?'QUALIFIED_EMPTY_INDEX':'QUALIFIED_AGGREGATE_INDEX',
  collectionLastChangedAt:feed.updated,collectionChangeAgeMs:now-updated,receivedAt:t.receivedAt,transport:l,
  statistics:s,interpretation:'Alert messages and expected validity windows only; not observed weather, closures, clearance, or an all-clear.'};
}
