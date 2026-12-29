// Offline screening of one public NOAA CO-OPS fixed-station observation.
// Inputs are a trusted fetcher's metadata and parsed JSON. No network or game wiring.
// This is not proof of transport authenticity or a navigation/safety service.
export const STATION = '9087044';
const endpoint = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter';
const params = Object.freeze({
  station: STATION, product:'water_level', datum:'IGLD', units:'metric',
  time_zone:'gmt', date:'latest', application:'Blueback_Research', format:'json'
});
export const REQUEST_URL = endpoint + '?' + new URLSearchParams(params).toString();
export const MAX_AGE_MS = 18 * 60 * 1000;
const source = 'NOAA CO-OPS / Calumet Harbor, Lake Michigan';
const unavailable = reason => ({
  status:'UNAVAILABLE', reason, source, publicDisplayEligible:false,
  observationTimeUtc:null, heightM:null
});
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const epoch = x => Number.isSafeInteger(x) && x >= 0 && x <= 8640000000000000;
function exactUrl(value) {
  if(typeof value !== 'string' || value.length > 512) return false;
  try {
    const u = new URL(value);
    if(u.origin+u.pathname !== endpoint || u.username || u.password || u.hash) return false;
    if([...u.searchParams].length !== Object.keys(params).length) return false;
    return Object.entries(params).every(([k,v])=>u.searchParams.getAll(k).length===1&&u.searchParams.get(k)===v);
  } catch { return false; }
}
function parseGMT(value) {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return null;
  const iso=value.replace(' ','T')+':00.000Z', ms=Date.parse(iso);
  // Date.parse may roll an impossible day into the following month.
  if(!Number.isFinite(ms)||new Date(ms).toISOString()!==iso||ms%(6*60*1000)!==0) return null;
  return ms;
}
function decimal(value) {
  if(typeof value !== 'string' || value.length>24 || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const n=Number(value); return Number.isFinite(n)?n:null;
}
// The timestamp is the original six-minute source time; the receipt merely bounds it.
// A caller must rerun this function at delivery, including after a cache hit.
export function qualifyCalumetLevel(input,nowMs) {
  if(!record(input)||!epoch(nowMs)||!epoch(input.receivedAtMs)||input.receivedAtMs>nowMs)
    return unavailable('RECEIPT_CLOCK');
  if(input.status!==200||input.redirected!==false||!exactUrl(input.requestUrl)||!exactUrl(input.responseUrl))
    return unavailable('TRANSPORT_OR_DATUM_UNVERIFIED');
  const b=input.body;
  if(!record(b)||(Object.hasOwn(b,'error')||Object.hasOwn(b,'predictions'))||!record(b.metadata)||b.metadata.id!==STATION||
     !Array.isArray(b.data)||b.data.length!==1||!record(b.data[0]))
    return unavailable('STATION_OR_SINGLE_ROW');
  const row=b.data[0], t=parseGMT(row.t);
  if(t===null||t>input.receivedAtMs) return unavailable('OBSERVATION_CLOCK');
  if(nowMs-t>=MAX_AGE_MS) return unavailable('SOURCE_EXPIRED');
  if(!['p','v'].includes(row.q)||row.f!=='0,0,0,0') return unavailable('QUALITY_REVIEW');
  const height=decimal(row.v), sigma=decimal(row.s);
  // Intentionally broad screening interval, not a physical limit, safety threshold,
  // survey tolerance or estimate of uncertainty. Reject inconsistent units/magnitude.
  if(height===null||height<170||height>185||sigma===null||sigma<0)
    return unavailable('VALUE_REVIEW');
  return {
    status:'FRESH_REVIEW',reason:null,source,publicDisplayEligible:false,
    dataClass:'FIXED_STATION_OBSERVATION',station:STATION,
    quality:row.q==='p'?'PRELIMINARY':'VERIFIED',
    observationTimeUtc:new Date(t).toISOString(),receivedAtUtc:new Date(input.receivedAtMs).toISOString(),
    originalAgeMs:input.receivedAtMs-t,deliveryAgeMs:nowMs-t,expiresAtMs:t+MAX_AGE_MS,
    heightM:height,verticalDatum:'IGLD 1985 (dynamic height)',sampleSigmaM:sigma,
    // No lake depth, water surface placement, navigational or flood clearance estimate.
    purpose:'context review only; not for navigation or operational decisions'
  };
}
