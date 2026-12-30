// Offline-only synthetic qualification. Not an ArcGIS decoder, not a live feed.
export const POLICY=Object.freeze({source:'NOAA/NWS/WPC',product:'WSSI_OVERALL_DAY_1',region:'KC_DOWNTOWN_REFERENCE',endpoint:"https://mapservices.weather.noaa.gov/vector/rest/services/outlooks/wpc_wssi/MapServer/1/query?where=1%3D1&geometry=-94.5786%2C39.0997&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=product%2Cvalid_time%2Ccomponent%2Cimpact%2Cissue_time%2Cstart_time%2Cend_time%2Cidp_source%2Cidp_filedate%2Cidp_ingestdate&returnGeometry=false&f=json",latitude:39.0997,longitude:-94.5786,sourceMaxAgeMs:3*3600000,receiptMaxAgeMs:30*60000,periodMs:24*3600000,maxRows:16,earliestIssueBeforeStartMs:6*3600000});
const impacts=new Set(['WINTER WEATHER AREA','MINOR','MODERATE','MAJOR','EXTREME']);
const utc=value=>{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))return null;
 const n=Date.parse(value);return Number.isFinite(n)&&new Date(n).toISOString()===value?n:null;
};
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const unknown=reason=>Object.freeze({status:'UNAVAILABLE',reason,sourceClass:'FORECAST',impact:null,publicDisplayEligible:false,gameplayAuthority:false});
/**
 * All arguments are trusted synthetic fixtures for an as-yet-unverified normalized boundary.
 * receipt time must originate at the shared server; neither it nor ingest/file date proves issuance.
 * Unknown/empty is never "no impacts". No output may become a real warning or road closure.
 */
export function qualifyWssi(envelope,nowUtc){
 const p=POLICY,now=utc(nowUtc);
 if(now===null||!plain(envelope)||!plain(envelope.meta))return unknown('INVALID_ENVELOPE');
 const m=envelope.meta;
 if(m.synthetic!==true||m.httpStatus!==200||m.requestUrl!==p.endpoint||m.responseUrl!==p.endpoint||m.redirected!==false||m.contentType!=='application/json'||m.complete!==true||m.error!==false)return unknown('UNVERIFIED_TRANSPORT');
 if(m.source!==p.source||m.product!==p.product||m.region!==p.region||m.latitude!==p.latitude||m.longitude!==p.longitude||m.spatialRelation!=='INTERSECTS_FIXED_POINT'||m.returnGeometry!==false)return unknown('UNVERIFIED_SCOPE');
 const received=utc(m.receivedUtc);
 if(received===null||received>now||now-received>p.receiptMaxAgeMs)return unknown('RECEIPT_EXPIRED_OR_INVALID');
 if(!Array.isArray(envelope.rows)||envelope.rows.length>p.maxRows)return unknown('INCOMPLETE_OR_UNBOUNDED');
 if(envelope.rows.length===0)return unknown('NO_VERIFIED_COVERAGE');
 let accepted=null;
 for(const row of envelope.rows){
  if(!plain(row)||row.source!==p.source||row.product!==p.product||row.component!=='OVERALL'||!impacts.has(row.impact))return unknown('ROW_SCHEMA_OR_PRODUCT');
  const issue=utc(row.issueUtc),start=utc(row.startUtc),end=utc(row.endUtc);
  if(issue===null||start===null||end===null||issue>received||now-issue>p.sourceMaxAgeMs||issue<start-p.earliestIssueBeforeStartMs||issue>=end)return unknown('ISSUE_EXPIRED_OR_INVALID');
  if(end-start!==p.periodMs||now<start||now>=end)return unknown('OUTSIDE_DAY_ONE_VALIDITY');
  if(accepted&&(accepted.issueUtc!==row.issueUtc||accepted.startUtc!==row.startUtc||accepted.endUtc!==row.endUtc))return unknown('MIXED_FORECAST_CYCLE');
  if(accepted&&accepted.impact!==row.impact)return unknown('AMBIGUOUS_POINT_CATEGORY');
  accepted={issueUtc:row.issueUtc,startUtc:row.startUtc,endUtc:row.endUtc,impact:row.impact};
 }
 return Object.freeze({status:'SYNTHETIC_FORECAST_REVIEW_ONLY',source:p.source,sourceClass:'FORECAST',region:p.region,product:p.product,...accepted,receivedUtc:m.receivedUtc,publicDisplayEligible:false,gameplayAuthority:false});
}
