// Private, offline source qualification only. No fetch, timers, credentials,
// production imports, player location, aviation decisions or gameplay inputs.
export const STATION='KMCI', SOURCE='NOAA/NWS Aviation Weather Center';
export const URL='https://aviationweather.gov/api/data/taf?ids=KMCI&format=json';
const HOUR=3600000, MAX_BYTES=65536, MAX_GROUPS=32, snapshots=new WeakSet();
const plausibleMs=v=>Number.isSafeInteger(v)&&v>=Date.UTC(2000,0,1)&&v<Date.UTC(2100,0,1);
const epoch=v=>Number.isSafeInteger(v)&&plausibleMs(v*1000)?v*1000:NaN;
function utc(v){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v))return NaN;
 const canonical=v.replace(' ','T');
 const exact=canonical.includes('.')?canonical:canonical.replace('Z','.000Z');
 const ms=Date.parse(exact);
 return plausibleMs(ms)&&new Date(ms).toISOString()===exact?ms:NaN;
}
const flags=Object.freeze({kind:'FORECAST',source:SOURCE,station:STATION,observationAt:null,publicDisplayEligible:false,gameplayEligible:false,flightDecisionEligible:false});
function reject(reason){return Object.freeze({...flags,status:'UNAVAILABLE',reason,groups:Object.freeze([]),cloudCodes:Object.freeze([])});}
export function createRequest(now){return plausibleMs(now)?Object.freeze({url:URL,requestedAt:now}):null;}
function exactRequest(r){return r?.url===URL&&plausibleMs(r.requestedAt);}
// JSON.parse validates syntax; walk the same wire tokens to reject duplicate
// decoded object keys (including escaped equivalents), bounded nesting and
// excessive token count before using any normalized field.
function boundedUniqueJSON(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength===0||bytes.byteLength>MAX_BYTES)throw Error('body');
 let body;try{body=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}catch{throw Error('utf8');}
 let parsed;try{parsed=JSON.parse(body);}catch{throw Error('json');}
 const token=/\s*(?:"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|[{}\[\],:]|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/gy;
 let count=0,look;
 function next(){if(++count>16000)throw Error('complexity');const match=token.exec(body);return match?.[0].trim();}
 function take(expected){if(look!==expected)throw Error('wire');look=next();}
 function walk(depth){
  if(depth>16)throw Error('complexity');
  if(look==='{'){
   const keys=new Set();take('{');if(look!=='}')while(true){
    if(typeof look!=='string'||!look.startsWith('"'))throw Error('wire');
    const key=JSON.parse(look);if(keys.has(key))throw Error('duplicate-key');keys.add(key);look=next();take(':');walk(depth+1);
    if(look!==',')break;take(',');
   }take('}');return;
  }
  if(look==='['){take('[');if(look!==']')while(true){walk(depth+1);if(look!==',')break;take(',');}take(']');return;}
  if(look===undefined||['}',']',',',':'].includes(look))throw Error('wire');look=next();
 }
 look=next();walk(0);if(look!==undefined)throw Error('wire');return parsed;
}
const codes=new Set(['CLR','CAVOK','FEW','SCT','BKN','OVC','OVX']);
function cloudCodes(g){
 // No dimensions, visibility, wind, icing, navigation or raw text extracted.
 // An empty/absent layer list is unknown, not a clear-sky inference.
 if(!Array.isArray(g.clouds)||g.clouds.length>8)return null;
 const list=[];
 for(const c of g.clouds){if(!c||!codes.has(c.cover))return null;list.push(c.cover);}
 return Object.freeze(list);
}
function group(g,validFrom,validTo){
 if(!g||typeof g!=='object'||Array.isArray(g)||!Object.hasOwn(g,'fcstChange')||!Object.hasOwn(g,'probability')||!Object.hasOwn(g,'timeBec')||g.notDecoded!==null)return null;
 const from=epoch(g.timeFrom),to=epoch(g.timeTo);
 if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<validFrom||to>validTo||from>=to)return null;
 let kind;
 if((g.fcstChange===null||g.fcstChange==='FM')&&g.probability===null&&g.timeBec===null)kind='PREVAILING';
 else if(g.fcstChange==='TEMPO'&&(g.probability===null||g.probability===30)&&g.timeBec===null)kind='CONDITIONAL';
 else if(g.fcstChange==='PROB'&&g.probability===30&&g.timeBec===null)kind='CONDITIONAL';
 else if(g.fcstChange==='BECMG'&&g.probability===null&&Number.isSafeInteger(epoch(g.timeBec))&&epoch(g.timeBec)>from&&epoch(g.timeBec)<=to)kind='TRANSITION';
 else return null;
 const clouds=cloudCodes(g);if(clouds===null)return null;
 return Object.freeze({kind,change:g.fcstChange,from,to,cloudCodes:clouds});
}
export function qualify(req,transport,bytes,receivedAt){
 if(!exactRequest(req)||!plausibleMs(receivedAt)||receivedAt<req.requestedAt||receivedAt-req.requestedAt>20000)return reject('request-time');
 if(transport?.status===429)return reject('rate-limited');
 if(transport?.status===204)return reject('no-data');
 if(transport?.status!==200||transport?.url!==URL||transport?.redirected!==false||typeof transport.contentType!=='string'||!/^application\/json(?:\s*;[^\r\n]*)?$/i.test(transport.contentType))return reject('transport');
 let rows;try{rows=boundedUniqueJSON(bytes);}catch(e){return reject(e.message);}
 // Do not pick between overlapping reports or accept a METAR mixed with TAF.
 if(!Array.isArray(rows)||rows.length!==1)return reject('report-count');
 const r=rows[0];
 if(!r||typeof r!=='object'||Array.isArray(r)||r.icaoId!==STATION||r.mostRecent!==1||typeof r.rawTAF!=='string'||r.rawTAF.length>4096||!/^(?:TAF\s+)?(?:(?:AMD|COR)\s+)?KMCI\s/.test(r.rawTAF.trim())||Object.hasOwn(r,'rawOb')||Object.hasOwn(r,'obsTime'))return reject('station-or-product');
 const issue=utc(r.issueTime),bulletin=utc(r.bulletinTime),posted=utc(r.dbPopTime),from=epoch(r.validTimeFrom),to=epoch(r.validTimeTo);
 if(![issue,bulletin,posted,from,to].every(Number.isSafeInteger)||issue>receivedAt||bulletin>posted||issue>posted||posted>receivedAt||from>=to||to-from>36*HOUR||from>receivedAt+6*HOUR||issue>=to||to<=receivedAt||receivedAt-issue>=12*HOUR)return reject('report-time');
 if(!Array.isArray(r.fcsts)||r.fcsts.length===0||r.fcsts.length>MAX_GROUPS)return reject('group-count');
 const groups=[];for(const g of r.fcsts){const x=group(g,from,to);if(!x)return reject('group-schema');groups.push(x);}
 const prevailing=groups.filter(g=>g.kind==='PREVAILING');
 const transitions=groups.some(g=>g.kind==='TRANSITION');
 // Unsupported gradual transitions suppress selection across the whole product.
 // Otherwise require initial + FM groups to cover the validity without gaps/overlap.
 if(!transitions&&(!prevailing.length||prevailing[0].change!==null||prevailing[0].from!==from||prevailing.at(-1).to!==to||prevailing.slice(1).some((g,i)=>g.change!=='FM'||g.from!==prevailing[i].to)))return reject('prevailing-coverage');
 const snapshot=Object.freeze({...flags,status:'QUALIFIED_PRIVATE',issuedAt:issue,bulletinAt:bulletin,providerReceivedAt:posted,validFrom:from,validTo:to,receiptAt:receivedAt,groups:Object.freeze(groups)});
 snapshots.add(snapshot);return snapshot;
}
export function review(snapshot,now){
 if(!snapshots.has(snapshot)||!plausibleMs(now)||now<snapshot.receiptAt)return reject('untrusted-or-clock');
 const receiptAge=now-snapshot.receiptAt,issueAge=now-snapshot.issuedAt;
 if(now>=snapshot.validTo||receiptAge>=4*HOUR||issueAge>=12*HOUR)return reject('expired');
 const active=snapshot.groups.filter(g=>g.from<=now&&now<g.to);
 const prevailing=active.filter(g=>g.kind==='PREVAILING'),conditional=active.filter(g=>g.kind==='CONDITIONAL').length;
 const pending=now<snapshot.validFrom,transitions=snapshot.groups.some(g=>g.kind==='TRANSITION');
 let context=pending?'NOT_YET_VALID':transitions?'TRANSITION_UNSUPPORTED':conditional?'CONDITIONAL_OVERLAP':prevailing.length!==1?'NO_UNAMBIGUOUS_GROUP':'PREVAILING_ONLY';
 const cloudContext=context==='PREVAILING_ONLY'?prevailing[0].cloudCodes:Object.freeze([]);
 if(context==='PREVAILING_ONLY'&&!cloudContext.length)context='UNKNOWN_CLOUDS';
 const status=pending?'FORECAST_NOT_YET_VALID':issueAge>=6*HOUR||receiptAge>=HOUR?'FORECAST_AGED':'FORECAST_VALID_WINDOW';
 return Object.freeze({...flags,status,context,issuedAt:snapshot.issuedAt,validFrom:snapshot.validFrom,validTo:snapshot.validTo,receiptAt:snapshot.receiptAt,issueAgeMs:issueAge,receiptAgeMs:receiptAge,activeConditionalCount:conditional,cloudCodes:cloudContext});
}
