// Offline qualification of a fixed public dock-count candidate. No fetch or storage.
// Provisional TfL Place/AdditionalProperties contract; wire sample and rights unverified.
export const STATION='BikePoints_154';
export const URL='https://api.tfl.gov.uk/BikePoint/'+STATION;
const NAME='Waterloo Station 3, Waterloo';
const SOURCE='TfL BikePoint aggregate metadata candidate (not verified observation)';
const MAX_HTTP_AGE=120_000,RECENT=180_000,EXPIRE=600_000,MAX_SKEW=120_000;
const safe=Number.isSafeInteger;
const clock=t=>safe(t)&&t>=946684800000&&t<4102444800000;
const unavailable=reason=>({status:'unavailable',sourceClass:'station aggregate metadata',label:SOURCE,reason});
function utc(t){
 if(typeof t!=='string')return null;
 const m=/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/.exec(t);
 if(!m)return null;
 const n=Date.parse(t);
 return clock(n)&&new Date(n).toISOString()===m[1]+'.'+(m[2]||'').padEnd(3,'0')+'Z'?n:null;
}
function count(v){
 if(typeof v!=='string'||!/^(0|[1-9]\d{0,2})$/.test(v))return null;
 const n=Number(v);return n<=200?n:null;
}
// Both spelling variants are documented in public schema prose/examples, but
// actual live spelling is unverified. Do not silently choose among duplicates.
const keys=new Map([['NbBikes','bikes'],['NbDocks','docks'],['NbSpaces','spaces'],
 ['NbEmptyDocks','spaces'],['Installed','installed'],['Locked','locked']]);
function output(receipt,now){
 const elapsed=now-receipt.receivedAtMs;
 const sourceAge=now-receipt.oldestModifiedMs;
 const transportAge=elapsed+receipt.httpAgeSeconds*1000;
 if(elapsed<0||sourceAge<0||transportAge>MAX_HTTP_AGE||sourceAge>EXPIRE)
  return unavailable('expired-or-future');
 return {status:sourceAge<=RECENT?'candidate-only':'delayed-metadata-candidate-only',
  sourceClass:'station aggregate metadata',label:SOURCE,scope:'fixed Waterloo dock station candidate',
  metadataModifiedAt:new Date(receipt.oldestModifiedMs).toISOString(),
  receivedAt:new Date(receipt.receivedAtMs).toISOString(),
  metadataAgeSeconds:Math.floor(sourceAge/1000),transportAgeSeconds:Math.floor(transportAge/1000),
  availableBikes:receipt.bikes,availableDocks:receipt.spaces,totalDocks:receipt.docks,
  unaccountedDocks:receipt.docks-receipt.bikes-receipt.spaces};
}
// This trusted envelope is constructed only by a future server adapter;
// never accept client-supplied headers, URLs, clocks or receipt data in production.
export function qualify(envelope,nowMs){
 if(!envelope||!clock(nowMs))return {view:unavailable('invalid-envelope'),receipt:null};
 const fail=reason=>({view:unavailable(reason),receipt:null});
 const {url,status,redirected,contentType,receivedAtMs,httpAgeSeconds,payload}=envelope;
 if(url!==URL||status!==200||redirected!==false||typeof contentType!=='string'||
   !/^application\/json(?:\s*;[^\r\n]*)?$/i.test(contentType))return fail('unverified-transport');
 if(!clock(receivedAtMs)||!safe(httpAgeSeconds)||httpAgeSeconds<0||receivedAtMs>nowMs||
   nowMs-receivedAtMs+httpAgeSeconds*1000>MAX_HTTP_AGE)return fail('unknown-or-stale-transport');
 if(!payload||Array.isArray(payload)||payload.id!==STATION||payload.commonName!==NAME||
   payload.placeType!=='BikePoint'||!Array.isArray(payload.additionalProperties)||
   payload.additionalProperties.length>64)return fail('unverified-station');
 const props=new Map(),times=[];
 for(const p of payload.additionalProperties){
  if(!p||typeof p.key!=='string')return fail('invalid-property');
  const k=keys.get(p.key);if(k===undefined)continue;
  if(props.has(k)||p.sourceSystemKey!=='BikePoints')return fail('ambiguous-property');
  const time=utc(p.modified);
  if(time===null||time>receivedAtMs)return fail('unverified-property-time');
  props.set(k,p.value);times.push(time);
 }
 if(props.size!==5)return fail('missing-required-property');
 if(props.get('installed')!=='true'||props.get('locked')!=='false')return fail('station-operation-unverified');
 const [bikes,docks,spaces]=['bikes','docks','spaces'].map(k=>count(props.get(k)));
 if(bikes===null||docks===null||spaces===null||docks<1||bikes+spaces>docks)
  return fail('invalid-counts');
 const oldestModifiedMs=Math.min(...times),newestModifiedMs=Math.max(...times);
 if(newestModifiedMs-oldestModifiedMs>MAX_SKEW)return fail('incoherent-property-times');
 if(nowMs-oldestModifiedMs>EXPIRE)return fail('stale-property-metadata');
 // Receipt contains only named aggregate counts and original times, no source
 // payload, locations, endpoints beyond the fixed scope, or tracking data.
 const receipt=Object.freeze({schema:'tfl-waterloo-candidate-v1',receivedAtMs,httpAgeSeconds,
   oldestModifiedMs,newestModifiedMs,bikes,docks,spaces});
 return {view:output(receipt,nowMs),receipt};
}
// A future cache may keep this minimum receipt only. It cannot reset the
// original receivedAt or modified times with a new render or failed request.
export function readCached(receipt,nowMs){
 if(!receipt||receipt.schema!=='tfl-waterloo-candidate-v1'||!clock(nowMs)||
   ![receipt.receivedAtMs,receipt.oldestModifiedMs,receipt.newestModifiedMs].every(clock)||
   !safe(receipt.httpAgeSeconds)||receipt.httpAgeSeconds<0||
   receipt.oldestModifiedMs>receipt.newestModifiedMs||receipt.newestModifiedMs>receipt.receivedAtMs||
   receipt.newestModifiedMs-receipt.oldestModifiedMs>MAX_SKEW||
   ![receipt.bikes,receipt.docks,receipt.spaces].every(n=>safe(n)&&n>=0&&n<=200)||
   receipt.docks<1||receipt.bikes+receipt.spaces>receipt.docks)return unavailable('invalid-receipt');
 return output(receipt,nowMs);
}
