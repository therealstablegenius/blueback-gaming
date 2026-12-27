// Read-only private review boundary. No fetch, network, persistence, retry,
// cache, provider activation, credentials or output of the original payload.
// Caller must reserve the single exact callsign GET beforehand, impose a wire
// and decompressed transfer bound, disable redirects and complete the ledger.
// This function cannot itself enforce the transport's memory or time budget.
import {qualifyObservation} from './adsblol-observation-qualification.mjs';
export const MAX_DECODED_BYTES=256*1024;
const MAX_DEPTH=32;
const MEDIA=/^application\/(?:json|[a-z0-9!#$&^_.+-]+\+json)(?:[ \t]*;[ \t]*charset[ \t]*=[ \t]*(?:"utf-8"|utf-8))?[ \t]*$/i;
const reject=(reason)=>({state:'RESPONSE_REJECTED',reason,sourceClass:'OBSERVATION_QUALIFICATION_ONLY',eligibleToDisplay:0,published:0});

// After JSON.parse has validated grammar, walk structural tokens to reject
// duplicates (including escaped equivalent keys) rather than rely on JSON's
// last-wins property behavior. This prevents contradictory privacy flags or
// position/source fields from being silently replaced. No raw key in output.
function unambiguous(text){
 const tokens=/"(?:[^"\\]|\\.)*"|[{}\[\]:,]/g;
 const stack=[];
 let m;
 while((m=tokens.exec(text))){
  const t=m[0];
  if(t==='{'||t==='['){
   stack.push(t==='{'?new Set():null);
   if(stack.length>MAX_DEPTH)return false;
  }else if(t==='}'||t===']'){stack.pop();}
  else if(t[0]==='"'){
   let i=tokens.lastIndex;
   while(i<text.length&&/\s/.test(text[i]))i++;
   if(text[i]===':'){
    const keys=stack.at(-1);
    const k=JSON.parse(t);
    if(!(keys instanceof Set)||keys.has(k))return false;
    keys.add(k);
   }
  }
 }
 return stack.length===0;
}
export function qualifyDecodedObservation({status,contentType,redirected,body,service,now}={}){
 if(redirected!==false)return reject('redirect status unverified');
 if(status===429)return reject('rate limited; close ledger with Retry-After');
 if(status!==200)return reject('HTTP status not 200');
 if(typeof contentType!=='string'||contentType.length>128||/[\r\n]/.test(contentType)||!MEDIA.test(contentType))return reject('non-JSON or ambiguous media type');
 if(!(body instanceof Uint8Array)||body.byteLength===0||body.byteLength>MAX_DECODED_BYTES)return reject('decoded body missing or oversized');
 let text,frame;
 try{
  text=new TextDecoder('utf-8',{fatal:true}).decode(body);
  frame=JSON.parse(text);
  if(!frame||typeof frame!=='object'||Array.isArray(frame))return reject('invalid JSON envelope shape');
  if(!unambiguous(text))return reject('ambiguous or excessively nested JSON envelope');
 }catch{return reject('invalid UTF-8 or JSON response');}
 // Never return the raw frame, text, signature, ids or exception text.
 return qualifyObservation({service,frame,now});
}
