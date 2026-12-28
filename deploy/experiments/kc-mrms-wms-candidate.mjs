// Reserve-only offline candidate. No fetch, image parser, storage or player coordinates.
// Input is a provisional normalized WMS capabilities receipt, NOT raw provider XML.
export const CAPABILITIES_URL='https://opengeo.ncep.noaa.gov/geoserver/conus/conus_bref_qcd/ows?request=GetCapabilities&service=wms&version=1.3.0';
export const MAP_ENDPOINT='https://opengeo.ncep.noaa.gov/geoserver/conus/conus_bref_qcd/ows';
export const LAYER='conus_bref_qcd'; // provisional; exact advertised name pending primary response
export const BBOX=Object.freeze([-95,38.5,-94,39.5]); // fixed KC public region, west/south/east/north
export const WIDTH=256,HEIGHT=256,CRS='CRS:84';
const SOURCE='NOAA/NWS MRMS base reflectivity product-time candidate, not verified imagery';
const MAX_TRANSPORT=300000,RECENT=600000,EXPIRE=1800000,MAX_TIMES=256;
const safe=Number.isSafeInteger,clock=t=>safe(t)&&t>=946684800000&&t<4102444800000;
const none=reason=>({status:'unavailable',sourceClass:'radar-derived mosaic product metadata',label:SOURCE,reason,imageVerified:false,publicDisplayEligible:false});
function utc(v){
 if(typeof v!=='string')return null;
 const m=/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/.exec(v);
 if(!m)return null;
 const t=Date.parse(v);
 return clock(t)&&new Date(t).toISOString()===m[1]+'.'+(m[2]||'').padEnd(3,'0')+'Z'?t:null;
}
function transportAge(r,now){return now-r.receivedAtMs+r.httpAgeSeconds*1000;}
function boundsCover(b){
 if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite))return false;
 const [w,s,e,n]=b;
 return w>=-180&&s>=-90&&e<=180&&n<=90&&w<e&&s<n&&w<=BBOX[0]&&s<=BBOX[1]&&e>=BBOX[2]&&n>=BBOX[3];
}
function requestUrl(t){
 // WMS 1.3.0 CRS:84 is lon,lat. No EPSG:4326 axis inversion or caller-selected region.
 const params=[['SERVICE','WMS'],['VERSION','1.3.0'],['REQUEST','GetMap'],['LAYERS',LAYER],
 ['STYLES',''],['CRS',CRS],['BBOX',BBOX.join(',')],['WIDTH',String(WIDTH)],['HEIGHT',String(HEIGHT)],
 ['FORMAT','image/png'],['TRANSPARENT','TRUE'],['EXCEPTIONS','XML'],['TIME',new Date(t).toISOString()]];
 return MAP_ENDPOINT+'?'+params.map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
}
function output(r,now){
 const age=now-r.productTimeMs,ageHttp=transportAge(r,now);
 if(now<r.receivedAtMs||age<0||age>EXPIRE||ageHttp>MAX_TRANSPORT)
  return none('expired-or-future');
 const fresh=age<=RECENT;
 return {status:fresh?'candidate-plan':'delayed-product-time-metadata-only',
  sourceClass:'radar-derived mosaic product metadata',label:SOURCE,imageVerified:false,publicDisplayEligible:false,
  scope:'fixed public Kansas City region',crs:CRS,bbox:[...BBOX],width:WIDTH,height:HEIGHT,
  productTime:new Date(r.productTimeMs).toISOString(),receivedAt:new Date(r.receivedAtMs).toISOString(),
  productAgeSeconds:Math.floor(age/1000),transportAgeSeconds:Math.floor(ageHttp/1000),
  // This planned URL does not prove that the WMS actually honored TIME.
  ...(fresh?{plannedGetMapUrl:requestUrl(r.productTimeMs)}:{})};
}
export function qualify(envelope,nowMs){
 const fail=reason=>({view:none(reason),receipt:null});
 if(!envelope||!clock(nowMs))return fail('invalid-envelope');
 const {url,status,redirected,contentType,receivedAtMs,httpAgeSeconds,normalized}=envelope;
 if(url!==CAPABILITIES_URL||status!==200||redirected!==false||typeof contentType!=='string'||
 !/^(?:application\/xml|text\/xml|application\/vnd\.ogc\.wms_xml)(?:\s*;[^\r\n]*)?$/i.test(contentType))return fail('unverified-transport');
 if(!clock(receivedAtMs)||!safe(httpAgeSeconds)||httpAgeSeconds<0||receivedAtMs>nowMs||
 transportAge({receivedAtMs,httpAgeSeconds},nowMs)>MAX_TRANSPORT)return fail('unknown-or-stale-transport');
 // A future bounded server XML parser must prove these assertions from the actual document;
 // do not accept this normalized input from a browser or default unknown attributes.
 if(!normalized||normalized.version!=='1.3.0'||normalized.getMapEndpoint!==MAP_ENDPOINT||
 !Array.isArray(normalized.layers)||normalized.layers.length>16)return fail('unverified-service');
 const matches=normalized.layers.filter(x=>x?.name===LAYER);
 if(matches.length!==1)return fail('unverified-layer');
 const l=matches[0];
 if(!Array.isArray(l.crs)||l.crs.length>32||!l.crs.includes(CRS)||
 !Array.isArray(l.formats)||l.formats.length>32||!l.formats.includes('image/png')||
 !boundsCover(l.crs84Bounds))return fail('unverified-coverage-or-format');
 const t=l.time;
 if(!t||t.name!=='time'||t.units!=='ISO8601'||t.mode!=='list'||t.nearestValue!==false||
 t.multipleValues!==false||!Array.isArray(t.values)||t.values.length<1||t.values.length>MAX_TIMES)
  return fail('unverified-time-dimension');
 let latest=-1;
 for(const value of t.values){const v=utc(value);
  // Reject malformed, duplicate, unordered, interval or future timestamps.
  if(v===null||v>receivedAtMs||v<=latest)return fail('invalid-product-times');
  latest=v;
 }
 if(utc(t.default)!==latest)return fail('unverified-latest-default');
 if(nowMs-latest>EXPIRE)return fail('stale-product-time');
 const receipt=Object.freeze({schema:'kc-mrms-wms-candidate-v1',receivedAtMs,httpAgeSeconds,productTimeMs:latest});
 return {view:output(receipt,nowMs),receipt};
}
export function readCached(r,nowMs){
 if(!r||r.schema!=='kc-mrms-wms-candidate-v1'||!clock(nowMs)||!clock(r.receivedAtMs)||
 !clock(r.productTimeMs)||r.productTimeMs>r.receivedAtMs||!safe(r.httpAgeSeconds)||r.httpAgeSeconds<0)
  return none('invalid-receipt');
 return output(r,nowMs);
}
