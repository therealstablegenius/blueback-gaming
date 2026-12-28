// Offline-only forecast-screening experiment. No fetch, storage, or game integration.
// Normalized synthetic contract; NOT an AWC wire-format decoder.
export const CANDIDATE_URL = 'https://aviationweather.gov/api/data/gairmet?product=zulu&hazard=ice&fore=3&format=json';
const LABEL = 'AWC G-AIRMET Zulu +3h forecast candidate (not observed weather)';
const POINT = [-94.60, 39.12]; // Rounded published KMKC weather-station location.
const MAX_AGE = 600_000;
const HOUR = 3_600_000;
const EPS = 1e-9;
const unavailable = reason => ({status:'unavailable', sourceClass:'forecast snapshot', label:LABEL, reason});
const finite = Number.isFinite;
const int = Number.isSafeInteger;
const inRange = (n,a,b) => finite(n) && n>=a && n<=b;
const same = (a,b) => Math.abs(a[0]-b[0])<=EPS && Math.abs(a[1]-b[1])<=EPS;
const orient = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function onSegment(a,b,p) {
  return Math.abs(orient(a,b,p))<=EPS &&
    p[0]>=Math.min(a[0],b[0])-EPS && p[0]<=Math.max(a[0],b[0])+EPS &&
    p[1]>=Math.min(a[1],b[1])-EPS && p[1]<=Math.max(a[1],b[1])+EPS;
}
function intersect(a,b,c,d) {
  const o=[orient(a,b,c),orient(a,b,d),orient(c,d,a),orient(c,d,b)];
  return (o[0]*o[1]<0 && o[2]*o[3]<0) ||
    onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);
}
// Restrict to simple bounded CONUS exterior rings. No holes, geodesic,
// altitude, or operational interpretation. Ambiguous boundary is unavailable.
function classify(vertices) {
  if(!Array.isArray(vertices)||vertices.length<3||vertices.length>129||
    vertices.some(v=>!Array.isArray(v)||v.length!==2||
      !inRange(v[0],-130,-60)||!inRange(v[1],20,55))) return null;
  const p=vertices.slice();
  if(same(p[0],p[p.length-1])) p.pop();
  const n=p.length;
  if(n<3||n>128) return null;
  let area=0;
  for(let i=0;i<n;i++){
    const a=p[i],b=p[(i+1)%n],c=p[(i+2)%n];
    if(same(a,b)||Math.abs(orient(a,b,c))<=EPS) return null;
    area+=(a[0]-POINT[0])*(b[1]-POINT[1])-(b[0]-POINT[0])*(a[1]-POINT[1]);
    for(let j=i+1;j<n;j++){
      if(same(a,p[j])) return null;
      if(j===i+1||(i===0&&j===n-1)) continue;
      if(intersect(a,b,p[j],p[(j+1)%n])) return null;
    }
  }
  if(Math.abs(area)<=EPS) return null;
  let inside=false;
  for(let i=0;i<n;i++){
    const a=p[i],b=p[(i+1)%n];
    if(onSegment(a,b,POINT)) return null;
    if((a[1]>POINT[1])!==(b[1]>POINT[1]) &&
      POINT[0]<(b[0]-a[0])*(POINT[1]-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}
// All time values in normalized contract: integer UTC epoch milliseconds.
// Transport metadata must be supplied by a future trusted server adapter.
// Synthetic fixtures do not establish live payload or HTTP-header compatibility.
export function screenKmkcGairmet(envelope, nowMs) {
  if(!envelope||!int(nowMs)||nowMs<946684800000||nowMs>=4102444800000) return unavailable('invalid-envelope');
  const {url,status,redirected,contentType,receivedAtMs,httpAgeSeconds,records}=envelope;
  if(url!==CANDIDATE_URL||status!==200||redirected!==false||
    typeof contentType!=='string'||!/^application\/json(?:\s*;.*)?$/i.test(contentType))
    return unavailable('unverified-transport');
  if(!int(receivedAtMs)||!int(httpAgeSeconds)||httpAgeSeconds<0||
    receivedAtMs>nowMs||nowMs-receivedAtMs+httpAgeSeconds*1000>MAX_AGE)
    return unavailable('unknown-or-stale-transport');
  if(!Array.isArray(records)||records.length===0||records.length>32)
    return unavailable('empty-or-oversize');
  let validAtMs=null, issueAtMs=null, count=0;
  const ids=new Set();
  for(const r of records){
    if(!r||r.product!=='ZULU'||r.hazard!=='ICE'||r.forecastHour!==3||
      r.geometryType!=='AREA'||typeof r.fixtureId!=='string'||
      !/^[A-Za-z0-9_-]{1,64}$/.test(r.fixtureId)||ids.has(r.fixtureId))
      return unavailable('unverified-record');
    ids.add(r.fixtureId);
    const {issuedMs,providerReceiptMs,validMs,expiryMs}=r;
    if(![issuedMs,providerReceiptMs,validMs,expiryMs].every(int)||
      issuedMs<=0||issuedMs>providerReceiptMs||providerReceiptMs>receivedAtMs||
      validMs<=nowMs||validMs% (3*HOUR)!==0||
      validMs-issuedMs<2*HOUR||validMs-issuedMs>4*HOUR||
      expiryMs<validMs||expiryMs<=nowMs||expiryMs-issuedMs>24*HOUR)
      return unavailable('unverified-forecast-time');
    if(validAtMs!==null&&(validAtMs!==validMs||issueAtMs!==issuedMs))
      return unavailable('mixed-snapshot');
    validAtMs=validMs; issueAtMs=issuedMs;
    const match=classify(r.vertices);
    if(match===null) return unavailable('invalid-or-ambiguous-geometry');
    if(match) count++;
  }
  // No positive claim of clear conditions from an empty or nonmatching sample.
  if(!count) return unavailable('no-matching-candidate');
  return {status:'forecast-candidate-only',sourceClass:'forecast snapshot',
    label:LABEL,scope:'rounded KMKC weather-station point only',
    validAt:new Date(validAtMs).toISOString(),matchingCount:count};
}
