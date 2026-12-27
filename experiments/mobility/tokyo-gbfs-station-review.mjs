// Offline qualification only: no fetch, tracking, player location, or runtime import.
// DOCOMO/ODPT Tokyo GBFS 2.3, fixed central Tokyo geographic scope (WGS84).
const BBOX=Object.freeze({south:35.64,north:35.75,west:139.66,east:139.82});
const MAX_ROWS=10000, MAX_AGE_MS=300000, STATIC_AGE_MS=86400000, MAX_COUNT=10000;
const idOk=v=>typeof v==='string'&&v.length>0&&v.length<=128;
const number=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const envelope=(e,now,age)=>obj(e)&&e.version==='2.3'&&integer(e.ttl,0,86400)&&
  integer(e.last_updated,Math.ceil((now-age)/1000),Math.floor(now/1000))&&obj(e.data)&&
  // Only the station-status/information file, never vehicle or trip payloads.
  Object.keys(e.data).length===1&&Array.isArray(e.data.stations)&&e.data.stations.length<=MAX_ROWS;
const bounds=s=>number(s.lat,-90,90)&&number(s.lon,-180,180);
const inScope=s=>s.lat>=BBOX.south&&s.lat<=BBOX.north&&s.lon>=BBOX.west&&s.lon<=BBOX.east;
const counts=s=>integer(s.num_bikes_available,0,MAX_COUNT)&&integer(s.num_docks_available,0,MAX_COUNT);
const flags=s=>['is_installed','is_renting','is_returning'].every(k=>typeof s[k]==='boolean');
const failure=reason=>({status:'UNAVAILABLE',reason,publicDisplayEligible:false,classification:'STATION_STATUS_REVIEW',totals:null});
export function qualifyTokyoStations(metadata,status,nowMs){
  if(!integer(nowMs,Date.UTC(2000,0,1),Date.UTC(2100,0,1)))return failure('CLOCK');
  if(!envelope(metadata,nowMs,STATIC_AGE_MS))return failure('STATION_INFORMATION');
  if(!envelope(status,nowMs,MAX_AGE_MS))return failure('STATION_STATUS');
  const all=new Map(), scope=new Set();
  for(const s of metadata.data.stations){
    if(!obj(s)||!idOk(s.station_id)||all.has(s.station_id)||!bounds(s))return failure('STATION_ROSTER');
    all.set(s.station_id,s);
    if(inScope(s))scope.add(s.station_id);
  }
  if(!scope.size)return failure('EMPTY_SCOPE');
  const seen=new Set(), totals={stationsInScope:scope.size,reported:0,closed:0,
    rentalOpen:0,returnOpen:0,bikesOffered:0,docksOffered:0};
  let oldestMs=status.last_updated*1000;
  for(const s of status.data.stations){
    if(!obj(s)||!idOk(s.station_id)||seen.has(s.station_id)||!all.has(s.station_id))return failure('STATION_STATUS_ID');
    seen.add(s.station_id);
    if(!scope.has(s.station_id))continue;
    // GBFS feed publication time is NOT the time of an individual station report.
    if(!integer(s.last_reported,Math.ceil((nowMs-MAX_AGE_MS)/1000),status.last_updated))return failure('STATION_REPORT_AGE');
    if(!flags(s)||!counts(s))return failure('STATION_FIELDS');
    totals.reported++;
    oldestMs=Math.min(oldestMs,s.last_reported*1000);
    if(!s.is_installed||(!s.is_renting&&!s.is_returning))totals.closed++;
    if(s.is_installed&&s.is_renting){totals.rentalOpen++;totals.bikesOffered+=s.num_bikes_available;}
    if(s.is_installed&&s.is_returning){totals.returnOpen++;totals.docksOffered+=s.num_docks_available;}
  }
  // Partial totals would silently undercount this fixed scope. Do not emit them.
  if(totals.reported!==scope.size)return failure('INCOMPLETE_SCOPE');
  return {status:'FRESH_REVIEW',reason:null,publicDisplayEligible:false,classification:'STATION_STATUS_REVIEW',
    totals,oldestReportMs:oldestMs,feedUpdatedMs:status.last_updated*1000,ageMs:nowMs-oldestMs};
}
