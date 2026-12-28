// Offline qualification of one fixed public environmental station, not a live adapter.
// This file never fetches, persists, enables a feed, or changes game physics.
// No player or vessel positions, tracks, credentials, or navigational advice.
export const STATION = 'g09010';
export const EXPECTED_BIN = 30;
const BASE = 'https://api.tidesandcurrents.noaa.gov';
const BIN_RESOURCE = BASE+'/mdapi/prod/webapi/stations/'+STATION+'/bins.json';
const MINUTE = 60_000;
const MAX_ROWS = 12;
const timeOK = n => Number.isSafeInteger(n) && n >= Date.UTC(2000,0,1) && n < Date.UTC(2100,0,1);
const scalar = (v, max) => typeof v === 'string' && /^\d{1,4}(?:\.\d{1,4})?$/.test(v) &&
  Number(v) <= max;
const record = v => v && typeof v === 'object' && !Array.isArray(v);
const format = t => new Date(t).toISOString().slice(0,16).replace(/-/g,'').replace('T',' ');
function parseUTC(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s)) return NaN;
  const v=Date.parse(s.replace(' ','T')+':00Z');
  return timeOK(v)&&new Date(v).toISOString().slice(0,16).replace('T',' ')===s?v:NaN;
}
export function fixedCurrentRequest(endMs) {
  if (!timeOK(endMs)||endMs%MINUTE!==0) return null;
  const beginMs=endMs-60*MINUTE;
  const p=new URLSearchParams({
    begin_date:format(beginMs),end_date:format(endMs),station:STATION,
    product:'currents',time_zone:'gmt',units:'metric',application:'BluebackGaming',format:'json'
  });
  // PORTS defaults to its predefined real-time bin. Verify that response AND
  // reviewed metadata still name bin 30; do not guess a depth for side-lookers.
  return {url:BASE+'/api/prod/datagetter?'+p,metadataURL:BIN_RESOURCE+'?units=metric',beginMs,endMs};
}
const unavailable=reason=>({status:'UNAVAILABLE',sourceClass:'OBSERVATION_QUALIFICATION_ONLY',
  eligibleForPublicDisplay:false,reason});
export function qualifyGalvestonCurrent({request,frame,bins,now}={}) {
  const expected=fixedCurrentRequest(request?.endMs);
  if (!expected||request.url!==expected.url||request.metadataURL!==expected.metadataURL||
      request.beginMs!==expected.beginMs||!timeOK(now)||now<expected.endMs) return unavailable('unverified fixed request/clock');
  if (!record(frame)||frame.error||frame.predictions||!record(frame.metadata)||
      frame.metadata.id!==STATION||!Array.isArray(frame.data)||!frame.data.length||
      frame.data.length>MAX_ROWS) return unavailable('empty or non-observation envelope');
  // Bin metadata is a separate public resource, not an observation timestamp.
  // The published QC flag meaning is not established here; we retain no
  // unsupported assertion of good quality or calibrated vertical depth.
  if (!record(bins)||bins.self!==BIN_RESOURCE||bins.units!=='meters'||
      bins.real_time_bin!==EXPECTED_BIN||!Array.isArray(bins.bins)||bins.bins.length>100||
      bins.nbr_of_bins!==bins.bins.length) return unavailable('unverified bin metadata');
  const matches=bins.bins.filter(b=>b?.num===EXPECTED_BIN);
  const b=matches[0];
  if(matches.length!==1||b.is_pics!==true||b.depth!==null||
      typeof b.distance!=='number'||!Number.isFinite(b.distance)||b.distance<=0||b.distance>1000||
      !Number.isSafeInteger(b.qc_flag)||b.qc_flag<0||b.qc_flag>255) return unavailable('changed/ambiguous bin geometry or quality');
  const seen=new Set();
  let latest=null;
  for(const row of frame.data) {
    const t=parseUTC(row?.t);
    if(!Number.isFinite(t)||t<expected.beginMs||t>expected.endMs||t>now||
        seen.has(t)||row.b!==String(EXPECTED_BIN)||!scalar(row.s,1500)||!scalar(row.d,360)||
        Object.hasOwn(row,'f')||Object.hasOwn(row,'q')) return unavailable('invalid or ambiguous measured row');
    seen.add(t);
    if(!latest||t>latest.at)latest={at:t,speedMps:Number(row.s)/100};
  }
  const ageMs=now-latest.at;
  if(ageMs>=60*MINUTE) return unavailable('expired observation');
  // Observed speed magnitude at one side-looking bin, no direction projected
  // into game coordinates, no depth, chart or route inference, no current force.
  return {status:ageMs>=20*MINUTE?'DELAYED_REVIEW':'FRESH_REVIEW',
    sourceClass:'OBSERVED_PRELIMINARY_REFERENCE',station:STATION,at:latest.at,
    ageMs, speedMps:latest.speedMps,units:'m/s',bin:EXPECTED_BIN,
    binGeometry:'SIDE_LOOKING_DISTANCE_NOT_DEPTH',binDistanceM:b.distance,
    quality:'PRELIMINARY_QC_MEANING_UNVERIFIED',eligibleForPublicDisplay:false};
}
