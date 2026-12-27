// Offline review of one reserved exact-callsign request. No subprocess,
// network, retry, credentials, provider data persistence, or live integration.
// Caller MUST send curl write-out to a separate stderr channel, not combine
// with stdout; use --disable --silent, identity encoding, no redirect or retry,
// and enforce transfer/time/output bounds independently.
import {qualifyDecodedObservation,MAX_DECODED_BYTES} from './adsblol-decoded-response.mjs';
const marker='--BLUEBACK-LOCAL-TRANSPORT-METADATA-v2--\n';
export const REVIEW_WRITE_OUT='%{stderr}'+marker+'%{http_code}\n%{num_redirects}\n%{size_download}\n%{header_json}';
export const MAX_METADATA_BYTES=8192;
const rejection=reason=>({state:'TRANSPORT_REJECTED',reason,sourceClass:'OBSERVATION_QUALIFICATION_ONLY',eligibleToDisplay:0,published:0});
const outcome=(ledgerAction,report,retryAfter)=>({ledgerAction,report,...(retryAfter===undefined?{}:{retryAfter})});
const hold=reason=>outcome('hold',rejection(reason));
const boundedHeader=(h,key)=>Array.isArray(h?.[key])&&h[key].length===1&&typeof h[key][0]==='string'&&h[key][0].length<=128&&!/[\r\n]/.test(h[key][0])?h[key][0]:undefined;
const retryValue=v=>typeof v==='string'&&(/^[0-9]{1,10}$/.test(v)||/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(v))?v:undefined;
export function qualifyCurlResult({stdout,stderr,exitCode,service,now}={}){
 // A malicious/truncated response body can contain a fake delimiter/trailer.
 // Only curl's independently captured stderr is eligible for metadata; never
 // scan stdout for status or recover an incomplete stderr from the body.
 if(!(stderr instanceof Uint8Array)||stderr.byteLength>MAX_METADATA_BYTES)return hold('missing or oversized independent metadata');
 let meta;
 try{meta=new TextDecoder('utf-8',{fatal:true}).decode(stderr);}catch{return hold('invalid metadata encoding');}
 if(!meta.startsWith(marker))return hold('independent transport metadata marker missing');
 const match=/^([1-5][0-9]{2})\n([0-9]{1,6})\n([0-9]{1,12})\n([\s\S]+)$/.exec(meta.slice(marker.length));
 if(!match)return hold('HTTP status or transfer metadata unverified');
 const status=Number(match[1]),redirects=Number(match[2]),wireBytes=Number(match[3]);
 let headers;
 try{headers=JSON.parse(match[4]);if(!headers||typeof headers!=='object'||Array.isArray(headers))headers=null;}catch{headers=null;}
 // A separately captured, verified 429 always records conservative backoff,
 // even if its headers or body are malformed or transfer didn't complete.
 if(status===429)return outcome('backoff',rejection('rate limited; no retry'),retryValue(boundedHeader(headers,'retry-after')));
 if(!Number.isInteger(exitCode)||exitCode<0||exitCode>255)return hold('process completion unverified');
 if(!headers)return hold('incomplete or invalid independent response metadata');
 if(status!==200)return outcome('close',rejection('HTTP status not 200'));
 if(exitCode!==0||redirects!==0||wireBytes>MAX_DECODED_BYTES||!(stdout instanceof Uint8Array)||stdout.byteLength>MAX_DECODED_BYTES)return outcome('close',rejection('unsuccessful, redirected or oversized transfer'));
 if(Object.hasOwn(headers,'content-encoding')&&boundedHeader(headers,'content-encoding')?.toLowerCase()!=='identity')return outcome('close',rejection('unsupported or ambiguous content encoding'));
 // With identity-only transport, downloaded body bytes and stdout must agree.
 if(wireBytes!==stdout.byteLength)return outcome('close',rejection('inconsistent identity transfer length'));
 const contentType=boundedHeader(headers,'content-type');
 return outcome('close',qualifyDecodedObservation({status,contentType,redirected:false,body:stdout,service,now}));
}
