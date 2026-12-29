// Offline fixed-station screening only. No network, cache writer, or game import.
export const STATION='CHII2';
export const SOURCES=Object.freeze({
 small:'https://www.ndbc.noaa.gov/data/5day2/CHII2_5day.txt',
 manual:'https://www.ndbc.noaa.gov/data/realtime2/CHII2.txt'
});
export const LIMITS=Object.freeze({freshMs:30*60_000,expireMs:90*60_000,smallBytes:180_000,manualBytes:1_600_000,smallRows:1000,manualRows:8000});
const HEADER='#YY MM DD hh mm WDIR WSPD GST WVHT DPD APD MWD PRES ATMP WTMP DEWP VIS PTDY TIDE';
const UNITS='#yr mo dy hr mn degT m/s m/s m sec sec degT hPa degC degC degC nmi hPa ft';
const norm=s=>s.trim().split(/\s+/).join(' ');
const validClock=n=>Number.isSafeInteger(n)&&n>=0&&n<=8.64e15;
function timestamp(f){
 if(!/^\d{4}$/.test(f[0])||!f.slice(1,5).every(x=>/^\d{2}$/.test(x)))return null;
 const [y,m,d,h,min]=f.slice(0,5).map(Number);
 if(y<2000||y>2099)return null;
 const t=Date.UTC(y,m-1,d,h,min),v=new Date(t);
 return v.getUTCFullYear()===y&&v.getUTCMonth()===m-1&&v.getUTCDate()===d&&v.getUTCHours()===h&&v.getUTCMinutes()===min?t:null;
}
function num(t,min,max){
 if(!/^\d+(?:\.\d+)?$/.test(t))return null;
 const n=Number(t);return Number.isFinite(n)&&n>=min&&n<=max?n:null;
}
const base=(sourceKind=null)=>({station:STATION,sourceKind,sourceClass:'OBSERVED_FIXED_STATION',status:'UNAVAILABLE',reason:null,latestRecordAt:null,ageSeconds:null,wind:null,
 waves:null,publicDisplayEligible:false,gameplayEligible:false});
export function qualifyChicagoWind(text,{finalUrl,nowMs}={}){
 const sourceKind=finalUrl===SOURCES.small?'small':finalUrl===SOURCES.manual?'manual':null;
 const result=base(sourceKind),reject=reason=>({...result,status:'REJECTED',reason});
 if(!sourceKind)return reject('SOURCE_MISMATCH');
 if(!validClock(nowMs))return reject('INVALID_CLOCK');
 const maxBytes=sourceKind==='small'?LIMITS.smallBytes:LIMITS.manualBytes,maxRows=sourceKind==='small'?LIMITS.smallRows:LIMITS.manualRows;
 if(typeof text!=='string'||text.length>maxBytes||new TextEncoder().encode(text).byteLength>maxBytes)return reject('BODY_LIMIT');
 const lines=text.replace(/\r?\n$/, '').split(/\r?\n/);
 if(lines.length<2||lines.length>maxRows+2||norm(lines[0])!==HEADER||norm(lines[1])!==UNITS)return reject('SCHEMA_OR_ROW_LIMIT');
 // Only latest original observation may qualify. Do not fill missing fields
 // with an earlier row or stamp cached text with a new receipt timestamp.
 let newest=null;const seen=new Map();
 for(const line of lines.slice(2)){
  if(!line.trim())return reject('EMPTY_ROW');
  if(line.length>300)return reject('ROW_LIMIT');
  const f=line.trim().split(/\s+/);
  if(f.length!==19)return reject('ROW_SCHEMA');
  const t=timestamp(f);
  if(t===null)return reject('INVALID_TIMESTAMP');
  if(t>nowMs)return reject('FUTURE_TIMESTAMP');
  const canonical=f.join(' '),prior=seen.get(t);
  if(prior!==undefined&&prior!==canonical)return reject('CONFLICTING_DUPLICATE');
  seen.set(t,canonical);
  if(!newest||t>newest.t)newest={t,f};
 }
 if(!newest)return {...result,reason:'NO_RECORDS'};
 const age=nowMs-newest.t;
 const observed={...result,latestRecordAt:new Date(newest.t).toISOString(),ageSeconds:Math.floor(age/1000)};
 if(age>LIMITS.expireMs)return {...observed,reason:'EXPIRED_ORIGINAL_TIME'};
 if(age>LIMITS.freshMs)return {...observed,status:'DELAYED_REVIEW',reason:'STALE_ORIGINAL_TIME'};
 // NOAA CHII2 anemometer is documented at 25.9 m above site elevation,
 // not ship-deck or standardized 10 m wind. Bounds are classroom policy,
 // not official QC criteria. No wave/gust inference or interpolation.
 const f=newest.f,fromTrueDeg=num(f[5],0,360),speedMps=num(f[6],0,100);
 if(fromTrueDeg===null||speedMps===null)return {...observed,reason:'LATEST_WIND_MISSING_OR_INVALID'};
 const gustMps=f[7]==='MM'?null:num(f[7],speedMps,120);
 if(f[7]!=='MM'&&gustMps===null)return {...observed,reason:'LATEST_GUST_INVALID'};
 return {...observed,status:'FRESH_REVIEW',wind:{fromTrueDeg,speedMps,gustMps,anemometerHeightM:25.9}};
}

