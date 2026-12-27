// Offline qualification only. No network, production adapter, credentials or timers.
const DAY=86400000, HOUR=3600000, MAX_BYTES=16384;
export const SOURCE='NOAA CO-OPS', STATION='9455920', DATUM='MLLW';
const reviewed=new WeakSet();
const BASE='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter';
const dayStart=ms=>Math.floor(ms/DAY)*DAY;
const validMs=ms=>Number.isSafeInteger(ms)&&ms>=Date.UTC(2000,0,1)&&ms<Date.UTC(2100,0,1);
const dayString=ms=>new Date(ms).toISOString().slice(0,10).replaceAll('-','');
export function createRequest(now){
 if(!validMs(now))return null;
 const start=dayStart(now),end=start+2*DAY;
 const query=new URLSearchParams({begin_date:dayString(start),end_date:dayString(start+DAY),station:STATION,product:'predictions',datum:DATUM,time_zone:'gmt',interval:'hilo',units:'metric',application:'BluebackGaming',format:'json'});
 return Object.freeze({url:BASE+'?'+query,requestedAt:now,start,end});
}
function utc(t){
 if(typeof t!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(t))return NaN;
 const ms=Date.parse(t.replace(' ','T')+':00Z');
 return validMs(ms)&&new Date(ms).toISOString().slice(0,16).replace('T',' ')===t?ms:NaN;
}
function reject(reason){return Object.freeze({status:'REJECTED',reason,kind:'PREDICTION',publicDisplayEligible:false,gameplayEligible:false,points:Object.freeze([])});}
function exactRequest(req){
 if(!req)return false;
 const expect=createRequest(req.requestedAt);
 return !!expect&&req.url===expect.url&&req.start===expect.start&&req.end===expect.end;
}
/**
 * Transport metadata must come from caller, not body. Provider prediction body
 * does not echo station/datum/units/issue time. Bind fixed request+response URL;
 * cannot claim independent payload station verification or provider model age.
 */
export function qualify(req,transport,body,receivedAt){
 if(!exactRequest(req)||!validMs(receivedAt)||receivedAt<req.requestedAt||receivedAt-req.requestedAt>30000)return reject('request-time');
 if(transport?.status!==200||transport?.url!==req.url||transport?.redirected!==false||!/^application\/json(?:\s*;[^\r\n]*)?$/i.test(transport?.contentType??''))return reject('transport');
 if(typeof body!=='string'||Buffer.byteLength(body,'utf8')>MAX_BYTES)return reject('body-size-or-type');
 let value;try{value=JSON.parse(body)}catch{return reject('invalid-json')}
 // This fixed product has a flat string-valued row format. Enforce the wire
 // grammar as well as parsed keys, so duplicate/escaped key aliases or hidden
 // nested data cannot silently be normalized by JSON.parse. Whitespace allowed.
 const member=String.raw`"(?:t|v|type)"\s*:\s*"[^"\\\x00-\x1f]*"`;
 const row=String.raw`\{\s*${member}\s*,\s*${member}\s*,\s*${member}\s*\}`;
 const wire=new RegExp(String.raw`^\s*\{\s*"predictions"\s*:\s*\[\s*${row}(?:\s*,\s*${row})*\s*\]\s*\}\s*$`);
 if(!value||Object.keys(value).length!==1||!Array.isArray(value.predictions)||value.predictions.length<4||value.predictions.length>12)return reject('prediction-envelope');
 const points=[];let prior=null;
 for(const row of value.predictions){
  if(!row||typeof row!=='object'||Object.keys(row).length!==3||!Object.hasOwn(row,'t')||!Object.hasOwn(row,'v')||!Object.hasOwn(row,'type'))return reject('row-schema');
  const at=utc(row.t);
  if(!Number.isSafeInteger(at)||at<req.start||at>=req.end||!['H','L'].includes(row.type)||typeof row.v!=='string'||!/^[-+]?\d{1,2}(?:\.\d{1,4})?$/.test(row.v))return reject('row-fields');
  const height=Number(row.v);
  // Generous local quality bounds, not operational thresholds or depth.
  if(height < -5||height > 15)return reject('height-range');
  if(prior&&(at<=prior.at||at-prior.at>12*HOUR||at-prior.at<2*HOUR||row.type===prior.type||(row.type==='H'?height<=prior.height:height>=prior.height)))return reject('sequence');
  const point=Object.freeze({at,height,type:row.type});points.push(point);prior=point;
 }
 if(!wire.test(body))return reject('wire-shape');
 if(points[0].at-req.start>12*HOUR||req.end-points.at(-1).at>12*HOUR)return reject('incomplete-window');
 const snapshot=Object.freeze({status:'QUALIFIED_PRIVATE',source:SOURCE,kind:'PREDICTION',station:STATION,datum:DATUM,units:'m',issueAt:null,observationAt:null,receiptAt:receivedAt,windowStart:req.start,windowEnd:req.end,publicDisplayEligible:false,gameplayEligible:false,points:Object.freeze(points)});
 reviewed.add(snapshot);return snapshot;
}
export function review(snapshot,now){
 if(snapshot?.status!=='QUALIFIED_PRIVATE'||!reviewed.has(snapshot)||!validMs(now)||now<snapshot.receiptAt)return reject('invalid-review');
 const age=now-snapshot.receiptAt;
 if(age>=12*HOUR||now>=snapshot.windowEnd)return reject('review-expired');
 // Strictly future events only, next 24 h; do not convert past predictions to observations.
 const points=Object.freeze(snapshot.points.filter(p=>p.at>now&&p.at<=now+DAY));
 if(!points.length)return reject('no-future-events');
 return Object.freeze({status:age>=6*HOUR?'REVIEW_AGED':'REVIEW_READY',source:SOURCE,kind:'PREDICTION',station:STATION,datum:DATUM,units:'m',issueAt:null,observationAt:null,receiptAt:snapshot.receiptAt,receiptAgeMs:age,publicDisplayEligible:false,gameplayEligible:false,points});
}
