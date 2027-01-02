// Development contract for a future verified contact vault. The external
// adapter must be supplied by a separately approved production integration.
// This module never sends SMS or calls by itself and never exposes raw phone
// numbers or verification codes to NPCs. State is deliberately process-local.
import {randomUUID} from 'node:crypto';
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,100}$/.test(v);
export function normalizePhone(number){
  if(typeof number!=='string'||!/^\+[1-9]\d{7,14}$/.test(number))throw Error('use international E.164 phone format');
  return number;
}
export function createPhoneEnrollment({provider,now=()=>Date.now(),actors=['visitor-a','visitor-b']}={}){
  const pending=new Map(), verified=new Map(), attempts=new Map();
  const maxAttempts=3,ttl=5*60_000;
  if(!Array.isArray(actors)||actors.length!==2||new Set(actors).size!==2||!actors.every(validId))throw Error('invalid development actors');
  const allow=new Set(actors);
  const requireActor=a=>{if(!allow.has(a))throw Error('invalid authenticated actor');};
  const hasProvider=provider&&typeof provider.begin==='function'&&typeof provider.verify==='function';
  return {
    async begin(actor,number){
      requireActor(actor);number=normalizePhone(number);
      if(!hasProvider)return {status:'provider-unconfigured'};
      if(!pending.has(actor)&&!verified.has(actor)&&pending.size+verified.size>=2)throw Error('development seat capacity');
      const t=now(),q=attempts.get(actor);
      if(q&&t-q.since<ttl&&q.count>=maxAttempts)throw Error('verification rate limited');
      attempts.set(actor,{since:q&&t-q.since<ttl?q.since:t,count:q&&t-q.since<ttl?q.count+1:1});
      // Reserve immediately; a previously verified number is revoked when replaced.
      verified.delete(actor);const marker=randomUUID();pending.set(actor,{marker,expires:t+ttl,remaining:3,challenge:null});
      try {
        const challenge=await provider.begin(number);
        if(!validId(challenge))throw Error('invalid provider reference');
        const p=pending.get(actor);if(!p||p.marker!==marker)return {status:'superseded'};
        p.challenge=challenge;return {status:'verification-required'};
      }catch{if(pending.get(actor)?.marker===marker)pending.delete(actor);return {status:'verification-unavailable'};}
    },
    async confirm(actor,code){
      requireActor(actor);
      if(typeof code!=='string'||!/^\d{6}$/.test(code))throw Error('invalid verification code');
      const p=pending.get(actor);
      if(!p||!p.challenge||p.expires<=now()||p.remaining<=0){pending.delete(actor);return {status:'verification-expired'};}
      if(p.inFlight)return {status:'verification-in-progress'};
      p.inFlight=true;p.remaining--;
      let result;
      try{result=await provider.verify(p.challenge,code);}catch{result=null;}
      if(pending.get(actor)!==p)return {status:'superseded'};
      p.inFlight=false;
      if(p.expires<=now()){pending.delete(actor);return {status:'verification-expired'};}
      if(!result||!validId(result.contactRef)){if(p.remaining===0)pending.delete(actor);return {status:'verification-failed'};}
      pending.delete(actor);verified.set(actor,{contactRef:result.contactRef});
      return {status:'verified'}; // no number, token or provider reference in UI
    },
    status(actor){requireActor(actor);return {status:verified.has(actor)?'verified':pending.has(actor)?'verification-required':'not-enrolled'};},
    revoke(actor){requireActor(actor);pending.delete(actor);verified.delete(actor);return {status:'revoked'};},
    // Only the trusted delivery service can use this, not an NPC or a client.
    deliveryReference(actor){requireActor(actor);return verified.get(actor)?.contactRef??null;}
  };
}
