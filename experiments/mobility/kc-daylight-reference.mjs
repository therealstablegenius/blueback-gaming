// Offline qualification of a fixed Kansas City astronomical reference.
// This is a calendar calculation, never observed weather, a navigation aid,
// a physical player location or a game-physics input. No fetch/storage/import
// in the runtime; a civic/graphics owner may use the comparison in QA.
const LAT=39.0997,LON=-94.5786,TZ='America/Chicago';
const SOURCE='USNO astronomical calculation';
const clock=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'});
const parts=at=>Object.fromEntries(clock.formatToParts(at).map(p=>[p.type,p.value]));
const dateKey=p=>p.year+'-'+p.month+'-'+p.day;
const validDate=s=>{
 if(typeof s!=='string'||!/^20\d\d-\d\d-\d\d$/.test(s))return false;
 const n=Date.parse(s+'T12:00:00Z');
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s;
};
function local(at){
 if(!Number.isFinite(at)||Math.abs(at)>8.64e15)return null;
 const p=parts(at),date=dateKey(p),m=/^GMT([+-])(\d{2}):(\d{2})$/.exec(p.timeZoneName||'');
 if(!validDate(date)||!m)return null;
 const offset=(m[1]==='-'?-1:1)*(Number(m[2])+Number(m[3])/60);
 return {date,offset,minute:Number(p.hour)*60+Number(p.minute)};
}
export function referenceRequest(date){
 if(!validDate(date))return null;
 const c=local(Date.parse(date+'T12:00:00Z')); // local morning, not the CI host's timezone
 if(!c||c.date!==date)return null;
 // Explicit effective offset at local noon so DST is not added twice.
 // If offset changes within the day, do not qualify (transition day held).
 const start=Date.parse(date+'T00:00:00Z')-c.offset*3_600_000;
 const morning=local(start+60_000),evening=local(start+23*3_600_000);
 if(!morning||!evening||morning.date!==date||evening.date!==date||morning.offset!==c.offset||evening.offset!==c.offset)return null;
 const url=new URL('https://aa.usno.navy.mil/api/rstt/oneday');
 url.searchParams.set('date',date);url.searchParams.set('coords',LAT+','+LON);url.searchParams.set('tz',String(c.offset));
 return {date,offset:c.offset,url:url.toString()};
}
const events=['Begin Civil Twilight','Rise','Upper Transit','Set','End Civil Twilight'];
function minute(s){
 if(typeof s!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))return null;
 return Number(s.slice(0,2))*60+Number(s.slice(3));
}
const reject=reason=>({state:'UNAVAILABLE',source:SOURCE,sourceClass:'CALCULATED_REFERENCE',reason});
export function qualifyDaylight(payload,date){
 const req=referenceRequest(date);
 if(!req)return reject('invalid date or offset transition');
 const coords=payload?.geometry?.coordinates,d=payload?.properties?.data;
 if(payload?.apiversion!=='4.0.1'||payload?.type!=='Feature'||payload?.geometry?.type!=='Point'||!Array.isArray(coords)||coords.length!==2||coords[0]!==LON||coords[1]!==LAT)return reject('unexpected schema or fixed region');
 if(!d||![d.year,d.month,d.day].every(Number.isInteger)||[String(d.year),String(d.month).padStart(2,'0'),String(d.day).padStart(2,'0')].join('-')!==date||d.tz!==req.offset||d.isdst!==false)return reject('date or offset mismatch');
 if(!Array.isArray(d.sundata)||d.sundata.length!==events.length)return reject('incomplete daylight calculation');
 const values=[];
 for (const name of events){
  const matches=d.sundata.filter(e=>e?.phen===name);
  const t=matches.length===1?minute(matches[0].time):null;
  if(t===null)return reject('invalid or duplicate daylight event');
  values.push(t);
 }
 if(values.some((n,i)=>i>0&&n<=values[i-1]))return reject('invalid daylight ordering');
 const illumination=typeof d.fracillum==='string'&&/^(100|[0-9]{1,2})%$/.test(d.fracillum)?Number(d.fracillum.slice(0,-1)):null;
 return {state:'REFERENCE_VALID',source:SOURCE,sourceClass:'CALCULATED_REFERENCE',date,timezone:TZ,offset:req.offset,minutes:{dawn:values[0],sunrise:values[1],solarNoon:values[2],sunset:values[3],dusk:values[4]},illuminationPercent:illumination};
}
// The only classification is for aesthetic QA, not traffic or operations.
// A different day/offset or a rejected sample never yields a phase.
export function daylightPhase(reference,at){
 const c=local(at);
 if(reference?.state!=='REFERENCE_VALID'||!c||c.date!==reference.date||c.offset!==reference.offset)return 'UNAVAILABLE';
 const m=reference.minutes;
 if(!m||![m.dawn,m.sunrise,m.solarNoon,m.sunset,m.dusk].every(n=>Number.isInteger(n)&&n>=0&&n<1440)||!(m.dawn<m.sunrise&&m.sunrise<m.solarNoon&&m.solarNoon<m.sunset&&m.sunset<m.dusk))return 'UNAVAILABLE';
 return c.minute<m.dawn||c.minute>=m.dusk?'NIGHT':c.minute<m.sunrise?'MORNING_TWILIGHT':c.minute<m.sunset?'DAY':'EVENING_TWILIGHT';
}
