// Offline schedule qualification for Missouri's fixed America/Chicago region.
// This is deliberately not a GTFS reader, vehicle adapter, or live observation.
const DAYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const MAX_ROWS = 4096;
const FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
});

function dateMs(value) {
  if (typeof value !== 'string' || !/^20\d{6}$/.test(value)) return null;
  const y=Number(value.slice(0,4)), m=Number(value.slice(4,6)), d=Number(value.slice(6));
  const ms=Date.UTC(y,m-1,d), parsed=new Date(ms);
  return parsed.getUTCFullYear()===y && parsed.getUTCMonth()===m-1 && parsed.getUTCDate()===d ? ms : null;
}
const id = value => typeof value==='string' && value.length>0 && value.length<=128
  && !/[\u0000-\u001f\u007f]/.test(value);
function timeSeconds(value) {
  if (typeof value!=='string' || !/^\d{1,2}:[0-5]\d:[0-5]\d$/.test(value)) return null;
  const [h,m,s]=value.split(':').map(Number);
  return h<48 ? h*3600+m*60+s : null; // explicit local prototype envelope, not GTFS maximum
}
function serviceOrigin(ms) {
  // GTFS defines its clock from local noon minus twelve elapsed hours.
  // In Missouri local noon is unique, with UTC-05 or UTC-06 in our envelope.
  const day=new Date(ms).toISOString().slice(0,10).replaceAll('-','');
  const candidates=[17,18].map(h=>ms+h*3600000).filter(t=>{
    const p=Object.fromEntries(FORMAT.formatToParts(t).map(x=>[x.type,x.value]));
    return p.year+p.month+p.day===day && p.hour==='12' && p.minute==='00' && p.second==='00';
  });
  return candidates.length===1 ? candidates[0]-12*3600000 : null;
}
const result=(status,reason,scheduledAtMs=null)=>({
  status, reason, source:'SCHEDULED', observed:false, scheduledAtMs
});

// Input is pre-parsed, bounded calendar rows from a reviewed static snapshot.
// Mandatory coverage bounds are a local evidence gate, even when feed_info is optional.
// No format conversion by coercion; CSV readers must preserve field strings.
export function qualifyServiceTime(snapshot, query) {
  if (!snapshot || snapshot.agency_timezone!=='America/Chicago' ||
      !Array.isArray(snapshot.calendar) || !Array.isArray(snapshot.calendar_dates) ||
      snapshot.calendar.length+snapshot.calendar_dates.length>MAX_ROWS) {
    return result('UNVERIFIED','unsupported_snapshot');
  }
  const first=dateMs(snapshot.start_date), last=dateMs(snapshot.end_date);
  const date=dateMs(query?.serviceDate), seconds=timeSeconds(query?.time);
  if (first===null || last===null || first>last || date===null || seconds===null || !id(query?.serviceId)) {
    return result('UNVERIFIED','invalid_date_or_time');
  }
  if (date<first || date>last) return result('UNVERIFIED','outside_snapshot_coverage');
  const calendar=new Map(), exceptions=new Map(), services=new Set();
  for (const row of snapshot.calendar) {
    const start=dateMs(row?.start_date), end=dateMs(row?.end_date);
    if (!id(row?.service_id) || start===null || end===null || start>end ||
        DAYS.some(day=>row[day]!=='0' && row[day]!=='1') || calendar.has(row.service_id)) {
      return result('UNVERIFIED','invalid_or_duplicate_calendar');
    }
    calendar.set(row.service_id,{row,start,end}); services.add(row.service_id);
  }
  for (const row of snapshot.calendar_dates) {
    const day=dateMs(row?.date);
    if (!id(row?.service_id) || day===null || !['1','2'].includes(row.exception_type)) {
      return result('UNVERIFIED','invalid_or_duplicate_exception');
    }
    let records=exceptions.get(row.service_id);
    if (!records) { records=new Map(); exceptions.set(row.service_id,records); }
    if (records.has(day)) return result('UNVERIFIED','invalid_or_duplicate_exception');
    records.set(day,row.exception_type); services.add(row.service_id);
  }
  if (!services.has(query.serviceId)) return result('UNVERIFIED','unknown_service');
  const exception=exceptions.get(query.serviceId)?.get(date);
  const weekly=calendar.get(query.serviceId);
  const weekday=DAYS[new Date(date).getUTCDay()];
  const active=exception==='1' || (exception===undefined && weekly &&
    date>=weekly.start && date<=weekly.end && weekly.row[weekday]==='1');
  if (!active) return result('NOT_SCHEDULED',exception==='2'?'exception_removed':'calendar_inactive');
  const origin=serviceOrigin(date);
  if (origin===null) return result('UNVERIFIED','ambiguous_service_origin');
  return result('SCHEDULED',exception==='1'?'exception_added':'calendar_active',origin+seconds*1000);
}
