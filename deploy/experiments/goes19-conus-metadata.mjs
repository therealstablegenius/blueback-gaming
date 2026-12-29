// Offline metadata qualification only. Not a downloader, observer, cache, or scene adapter.
const SOURCE = "noaa-goes19.s3.amazonaws.com";
const PRODUCT = "ABI-L2-CMIPC";
const HOUR = 3600000, MINUTE = 60000;
const MAX_SCAN = 5*MINUTE, MAX_AGE = 15*MINUTE, MAX_RECEIPT = 5*MINUTE;
const MAX_ROWS = 24, MAX_BYTES = 128*1024*1024; // proposed gate, not measured product size
const KEY = /^ABI-L2-CMIPC\/(\d{4})\/(\d{3})\/(\d{2})\/OR_ABI-L2-CMIPC-M6C13_G19_s(\d{14})_e(\d{14})_c(\d{14})\.nc$/;
function utcMs(v) { return Number.isSafeInteger(v) && v>=Date.UTC(2025,3,8) && v<Date.UTC(2100,0,1); }
function stamp(s) {
  // NOAA time token: year, ordinal day, hour, minute, second, tenth of second.
  if(typeof s!=="string"||!/^\d{14}$/.test(s))return null;
  const y=+s.slice(0,4),d=+s.slice(4,7),h=+s.slice(7,9),m=+s.slice(9,11),sec=+s.slice(11,13),t=+s[13];
  if(y<2025||y>2099||d<1||d>366||h>23||m>59||sec>59)return null;
  const ms=Date.UTC(y,0,d,h,m,sec,t*100);
  return utcMs(ms)&&new Date(ms).getUTCFullYear()===y?ms:null;
}
function hourParts(ms) {
  const d=new Date(ms),y=d.getUTCFullYear(),day=Math.floor((Date.UTC(y,d.getUTCMonth(),d.getUTCDate())-Date.UTC(y,0,1))/86400000)+1;
  return [String(y),String(day).padStart(3,"0"),String(d.getUTCHours()).padStart(2,"0")];
}
function prefixes(receivedAtMs) {
  if(!utcMs(receivedAtMs)||!utcMs(receivedAtMs-HOUR))return [];
  return [receivedAtMs-HOUR,receivedAtMs].map(t=>PRODUCT+"/"+hourParts(t).join("/")+"/OR_ABI-L2-CMIPC-M6C13_G19_");
}
function parse(entry,receipt) {
  if(!entry||typeof entry!=="object"||typeof entry.key!=="string"||entry.key.length>160)return null;
  const m=KEY.exec(entry.key);if(!m)return null;
  const [start,end,created]=m.slice(4,7).map(stamp);
  if([start,end,created].some(t=>t===null)||end<=start||end-start>MAX_SCAN||created<end||created>receipt)return null;
  const p=hourParts(start);if(p.some((v,i)=>v!==m[i+1]))return null;
  // The object listing may contain corrections/reuploads. Never promote their receipt
  // or LastModified clock into the original measurement clock.
  if(!Number.isSafeInteger(entry.size)||entry.size<=0||entry.size>MAX_BYTES||!utcMs(entry.lastModifiedMs)
    ||entry.lastModifiedMs<created-1000||entry.lastModifiedMs>receipt)return null;
  return {start,end,created};
}
function photoState(state,reason,count=0,metadata=null) {
  return Object.freeze({state,reason,count,metadata:metadata?Object.freeze(metadata):null,
    sourceClass:"SYNTHETIC_METADATA_FIXTURE",actualObservation:false,publicDisplayAllowed:false,
    cacheAdmissionAllowed:false,simulationInputAllowed:false,weatherWarningAllowed:false});
}
function qualifyFixture(input) {
  if(!input||typeof input!=="object"||Array.isArray(input))return photoState("REJECTED","envelope");
  const {source,entries,receivedAtMs,nowMs,truncated}=input;
  if(source!==SOURCE||truncated!==false||!Array.isArray(entries)||entries.length>MAX_ROWS||
    !utcMs(receivedAtMs)||!utcMs(nowMs)||receivedAtMs>nowMs)return photoState("REJECTED","envelope");
  if(nowMs-receivedAtMs>MAX_RECEIPT)return photoState("STALE","receipt_age");
  if(!entries.length)return photoState("UNAVAILABLE","empty");
  const allowed=prefixes(receivedAtMs),seen=new Set(),scans=new Map();
  let best=null;
  for(const entry of entries) {
    const m=parse(entry,receivedAtMs);
    if(!m||!allowed.some(p=>entry.key.startsWith(p))||seen.has(entry.key))return photoState("REJECTED","object_metadata");
    seen.add(entry.key);
    const prior=scans.get(m.start);
    if(prior!==undefined&&prior!==m.end)return photoState("REJECTED","conflicting_scan");
    scans.set(m.start,m.end);
    if(!best||m.end>best.end||(m.end===best.end&&(m.start>best.start||m.start===best.start&&m.created>best.created)))best=m;
  }
  // Qualification uses the oldest time in the scan, not creation or receipt.
  if(nowMs-best.start>MAX_AGE)return photoState("STALE","scan_age",entries.length);
  return photoState("FIXTURE_READY","metadata_only",entries.length,{
    scanStartMs:best.start,scanEndMs:best.end,createdMs:best.created,
    scanAgeMs:nowMs-best.start,receiptAgeMs:nowMs-receivedAtMs});
}
export {SOURCE, PRODUCT, MAX_ROWS, MAX_BYTES, prefixes, qualifyFixture};
