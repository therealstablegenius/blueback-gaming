// Offline parser for an explicitly reserved, exact-callsign review. No network,
// subprocess launch, retries, configuration, raw records, or public tracks.
// Caller must independently enforce transfer/timeout/sole-poller limits.
import {qualifyDecodedObservation,MAX_DECODED_BYTES} from './adsblol-decoded-response.mjs';
const separator='\n--BLUEBACK-LOCAL-TRANSPORT-METADATA-v1--\n';
export const REVIEW_WRITE_OUT=separator+'%{http_code}\n%{num_redirects}\n%{size_download}\n%{header_json}';
const metadataLimit=8192;
const rejection=reason=>({state:'TRANSPORT_REJECTED',reason,sourceClass:'OBSERVATION_QUALIFICATION_ONLY',eligibleToDisplay:0,published:0});
const outcome=(ledgerAction,report,retryAfter)=>({ledgerAction,report,...(retryAfter===undefined?{}:{retryAfter})});
const hold=reason=>outcome('hold',rejection(reason));
const boundedHeader=(h,key)=>Array.isArray(h?.[key])&&h[key].length===1&&typeof h[key][0]==='string'&&h[key][0].length<=128&&!/[\r\n]/.test(h[key][0])?h[key][0]:undefined;
const retryValue=v=>typeof v==='string'&&(/^[0-9]{1,10}$/.test(v)||/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(v))?v:undefined;

export function qualifyCurlResult({stdout,exitCode,service,now}={}){
 if(!(stdout instanceof Uint8Array)||stdout.byteLength>MAX_DECODED_BYTES+metadataLimit)return hold('missing or oversized transport output');
 const bytes=Buffer.from(stdout.buffer,stdout.byteOffset,stdout.byteLength);
 const boundary=bytes.lastIndexOf(separator);
 if(boundary<0||bytes.length-boundary>metadataLimit)return hold('transport metadata missing or oversized');
 let meta;
 try{meta=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(boundary+separator.length));}catch{return hold('invalid metadata encoding');}
 // Curl header_json is pretty-printed; last-line extraction loses its status.
 // Split exactly the three scalar lines, then parse the complete header object.
 const match=/^([1-5][0-9]{2})\n([0-9]{1,6})\n([0-9]{1,12})\n([\s\S]+)$/.exec(meta);
 if(!match)return hold('HTTP status or transfer metadata unverified');
 const status=Number(match[1]), redirects=Number(match[2]), wireBytes=Number(match[3]);
 let headers;
 try{headers=JSON.parse(match[4]);if(!headers||typeof headers!=='object'||Array.isArray(headers))headers=null;}catch{headers=null;}
 // A verified 429 always records conservative backoff even when other metadata
 // is unusable. An unknown status stays pending for independent review.
 if(status===429)return outcome('backoff',rejection('rate limited; no retry'),retryValue(boundedHeader(headers,'retry-after')));
 if(status!==200)return outcome('close',rejection('HTTP status not 200'));
 if(exitCode!==0||redirects!==0||wireBytes>MAX_DECODED_BYTES||boundary>MAX_DECODED_BYTES)return outcome('close',rejection('unsuccessful, redirected or oversized transfer'));
 if(!headers)return outcome('close',rejection('invalid response headers'));
 // This transport profile requests identity only; do not infer decompression.
 if(Object.hasOwn(headers,'content-encoding')&&boundedHeader(headers,'content-encoding')?.toLowerCase()!=='identity')return outcome('close',rejection('unsupported or ambiguous content encoding'));
 const contentType=boundedHeader(headers,'content-type');
 return outcome('close',qualifyDecodedObservation({status,contentType,redirected:false,body:bytes.subarray(0,boundary),service,now}));
}
