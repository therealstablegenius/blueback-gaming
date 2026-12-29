// Offline qualification experiment: TfL London Underground line-level public reports.
// No fetch, key, user position, vehicle identifiers, network wiring, or game effects.
export const EXPECTED_LINES = Object.freeze([
  'bakerloo','central','circle','district','hammersmith-city','jubilee',
  'metropolitan','northern','piccadilly','victoria','waterloo-city'
]);
export const MIN_REFRESH_MS=60_000, MAX_RECEIPT_AGE_MS=120_000, MAX_TRANSPORT_AGE_S=60;
export const SOURCE='TFL_TUBE_LINE_STATUS_RECEIPT_ONLY';
const good='good service';
const disrupted=new Set(['minor delays','severe delays','part suspended','suspended',
  'part closure','planned closure','service closed','reduced service','special service','bus service']);
const known=new Set(EXPECTED_LINES), issued=new WeakSet();
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const epoch=x=>Number.isSafeInteger(x)&&x>=0&&x<=8_640_000_000_000_000- MAX_RECEIPT_AGE_MS;
// Require an explicit zone and reject normalized/rolled invalid calendar dates.
function time(x){
  if(typeof x!=='string'||x.length>40)return null;
  const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,7})?(Z|[+-]\d{2}:\d{2})$/.exec(x);
  if(!m)return null;
  const [,ys,mos,ds,hs,mis,ss,z]=m;
  const y=Number(ys),mo=Number(mos),d=Number(ds),h=Number(hs),mi=Number(mis),s=Number(ss);
  if(y<1900||mo<1||mo>12||d<1||d>new Date(Date.UTC(y,mo,0)).getUTCDate()||h>23||mi>59||s>59)return null;
  if(z!=='Z'&&(Number(z.slice(1,3))>23||Number(z.slice(4,6))>59))return null;
  const ms=Date.parse(x);return epoch(ms)?ms:null;
}
function label(x){
  if(!object(x)||typeof x.statusSeverityDescription!=='string'||x.statusSeverityDescription.length>40||
     !Number.isInteger(x.statusSeverity)||x.statusSeverity<0||x.statusSeverity>255)return null;
  const k=x.statusSeverityDescription.trim().toLowerCase();
  return k===good||disrupted.has(k)?k:null;
}
function classify(row,at,origin){
  if(!object(row)||row.modeName!=='tube'||!Array.isArray(row.lineStatuses)||
     row.lineStatuses.length===0||row.lineStatuses.length>16)return {kind:'unknown'};
  let goodSeen=false, disruptionSeen=false, plannedSeen=false, until=Infinity;
  for(const stat of row.lineStatuses){
    const name=label(stat);
    if(!name||(stat.lineId!==undefined&&stat.lineId!==''&&stat.lineId!==row.id))return {kind:'unknown'};
    const periods=stat.validityPeriods;
    // A good-service assertion may have no validity period in this schema.
    // It is an explicit provider report, not a measured time or train position.
    if((periods===undefined||Array.isArray(periods)&&periods.length===0)&&name===good){
      goodSeen=true;continue;
    }
    if(!Array.isArray(periods)||periods.length===0||periods.length>16)return {kind:'unknown'};
    for(const period of periods){
      if(!object(period)||typeof period.isNow!=='boolean')return {kind:'unknown'};
      const from=time(period.fromDate),to=time(period.toDate);
      if(from===null||to===null||from>=to)return {kind:'unknown'};
      if(period.isNow){
        // An explicit real-time flag with a non-covering interval is inconsistent.
        if(origin<from||at>=to)return {kind:'unknown'};
        if(name===good)goodSeen=true;else disruptionSeen=true;
        until=Math.min(until,to);
      }else if(to>at){
        // Planned/information flag is NOT evidence of current disruption.
        if(name===good)return {kind:'unknown'};
        plannedSeen=true;until=Math.min(until,to);
      }
    }
  }
  // A line can have overlapping statuses; never count it twice or promote an
  // explicit disruption to "good" merely because another section is good.
  return {kind:disruptionSeen?'reportedDisrupted':plannedSeen?'plannedOrInfo':goodSeen?'reportedGood':'unknown',until};
}
function unavailable(reason){
  return Object.freeze({source:SOURCE,status:'UNAVAILABLE',reason,counts:null,
    sourceObservedAt:null,attribution:'Powered by TfL (Transport for London) Open Data',advisory:'Game context only; no travel guidance.'});
}
// receiptAt and transportAgeSeconds must be established by a trusted server
// from the original HTTP receipt/cache evidence; not browser/client input.
// Missing Age is not silently treated as zero. This experiment does not fetch.
export function qualify(payload,receiptAt,transportAgeSeconds){
  if(!epoch(receiptAt)||!Number.isInteger(transportAgeSeconds)||transportAgeSeconds<0||
    transportAgeSeconds>MAX_TRANSPORT_AGE_S||receiptAt<transportAgeSeconds*1000)
    return unavailable('UNKNOWN_TRANSPORT_FRESHNESS');
  if(!Array.isArray(payload)||payload.length>32)return unavailable('INVALID_ENVELOPE');
  const rows=new Map(),dupes=new Set();
  let ignored=0;
  for(const row of payload){
    if(!object(row)||!known.has(row.id)){ignored++;continue;}
    if(rows.has(row.id))dupes.add(row.id);else rows.set(row.id,row);
  }
  const counts={reportedGood:0,reportedDisrupted:0,plannedOrInfo:0,unknown:0,missing:0};
  let validUntil=receiptAt+MAX_RECEIPT_AGE_MS-transportAgeSeconds*1000;
  for(const id of EXPECTED_LINES){
    if(!rows.has(id)){counts.missing++;continue;}
    const result=dupes.has(id)?{kind:'unknown'}:classify(rows.get(id),receiptAt,receiptAt-transportAgeSeconds*1000);
    counts[result.kind]++;
    if(Number.isFinite(result.until))validUntil=Math.min(validUntil,result.until);
  }
  if(counts.reportedGood+counts.reportedDisrupted+counts.plannedOrInfo===0)
    return unavailable('NO_QUALIFIED_REPORTS');
  const snap=Object.freeze({source:SOURCE,status:'RECEIPT_ONLY_REPORT',receiptAt,
    transportAgeSeconds,validUntil,sourceObservedAt:null,counts:Object.freeze(counts),
    ignored,attribution:'Powered by TfL (Transport for London) Open Data',advisory:'Game context only; no travel guidance.'});
  issued.add(snap);
  return snap;
}
// In-memory qualification only: no shared-cache API or serialized trust claim.
// Original receipt never changes on read. All counters disappear on expiry.
export function present(snapshot,now){
  if(!object(snapshot)||!issued.has(snapshot)||!epoch(now)||now<snapshot.receiptAt)
    return unavailable('UNVERIFIED_RECEIPT');
  if(now>=snapshot.validUntil)return unavailable('EXPIRED_RECEIPT_OR_INTERVAL');
  return snapshot;
}
