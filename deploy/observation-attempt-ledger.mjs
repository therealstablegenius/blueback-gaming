// Local observation qualification tool only. No network access, provider IDs,
// positions, secrets, activation or runtime imports. One attested sole poller,
// one private directory on a filesystem supporting atomic mkdir/rename.
// Count reservations BEFORE a request; a crashed/failed request still consumes
// budget. A stranded lock and a missing/corrupt ledger deliberately fail closed.
import {mkdir,readFile,rename,rmdir,open,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {checkObservationBudget,qualificationRetryUntil} from './adsblol-observation-qualification.mjs';
import {qualifyCurlResult} from './adsblol-curl-result.mjs';

const H=3_600_000,D=24*H;
const validTime=n=>Number.isSafeInteger(n)&&n>=1e12&&n<=1e15;
const validDeadline=n=>n===0||validTime(n);
const exact=(v,keys)=>v!==null&&typeof v==='object'&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
const result=(allowed,reason,extra={})=>({allowed,reason,...extra});
function validate(s,now){
 return exact(s,['version','attemptTimes','retryUntil','lastClock','pendingAt'])&&s.version===1&&
  validTime(s.lastClock)&&s.lastClock<=now&&validDeadline(s.retryUntil)&&
  (s.pendingAt===null||validTime(s.pendingAt)&&s.pendingAt===s.attemptTimes?.at(-1))&&
  Array.isArray(s.attemptTimes)&&s.attemptTimes.length<=100&&
  s.attemptTimes.every((t,i)=>validTime(t)&&t<=s.lastClock&&(i===0||t>=s.attemptTimes[i-1]));
}
async function save(dir,s){
 const temp=join(dir,'attempts.tmp'),dest=join(dir,'attempts.json');
 // The lock exists for this entire operation; never overwrite an orphan temp.
 const f=await open(temp,'wx',0o600);
 try{await f.writeFile(JSON.stringify(s)+'\n');await f.sync();}catch(e){await f.close();throw e;}
 await f.close();
 await rename(temp,dest);
 // Persist the rename before authorizing a call.
 const d=await open(dir,'r');try{await d.sync();}finally{await d.close();}
}
async function access(dir,fn){
 let held=false;
 try{
  // Directory is provisioned by the operator; don't create a new ledger on a
  // typo/missing mount, and reject group/world-readable directories.
  const st=await stat(dir);
  if(!st.isDirectory()||(st.mode&0o077)!==0)return result(false,'private ledger directory required');
  await mkdir(join(dir,'attempt.lock'),{mode:0o700});held=true;
  return await fn();
 }catch{return result(false,'ledger unavailable or busy');}
 finally{if(held){try{await rmdir(join(dir,'attempt.lock'));}catch{/* stranded lock fails closed next time */}}}
}
const historyOk=opt=>opt?.solePoller===true&&opt?.completeHistory===true&&opt?.termsUnchanged===true;
async function load(dir,now){
 const s=JSON.parse(await readFile(join(dir,'attempts.json'),'utf8'));
 if(!validate(s,now))throw Error('invalid ledger');
 return s;
}
export async function initializeAttemptLedger(dir,{now,attemptTimes,retryUntil=0,...opt}={}){
 if(!validTime(now)||!historyOk(opt)||!Array.isArray(attemptTimes)||!validDeadline(retryUntil))return result(false,'initial history not attested');
 const s={version:1,attemptTimes:attemptTimes.slice().sort((a,b)=>a-b),retryUntil,lastClock:now,pendingAt:null};
 if(!validate(s,now))return result(false,'invalid initial history');
 return access(dir,async()=>{
  // No reset/overwrite, even if invalid. Operator recovery needs independent
  // complete-attempt reconstruction, not deletion/reinitialization of a ledger.
  try{await stat(join(dir,'attempts.json'));return result(false,'already initialized');}
  catch(e){if(e.code!=='ENOENT')throw e;}
  await save(dir,s);return result(true,'initialized; no reservation');
 });
}
export async function reserveObservationAttempt(dir,{now,...opt}={}){
 if(!validTime(now)||!historyOk(opt))return result(false,'unverified observation budget');
 return access(dir,async()=>{
  // An operator may record an unresolved earlier transport/status separately
  // from the completed timestamp history. Never delete or bypass this marker;
  // independent reconciliation is required, even if the previous client closed.
  try{await stat(join(dir,'review-required'));return result(false,'independent transport review required');}
  catch(e){if(e.code!=='ENOENT')throw e;}
  const s=await load(dir,now);
  if(s.pendingAt!==null)return result(false,'unresolved reserved attempt');
  // Retain prior 24 hours, including reservations crossing the UTC day;
  // history older than both the hourly and current provider day is unnecessary.
  const times=s.attemptTimes.filter(t=>t>now-D||Math.floor(t/D)===Math.floor(now/D));
  if(times.length&&times.at(-1)>=now)return result(false,'nonadvancing reservation timestamp');
  const b=checkObservationBudget({now,attemptTimes:times,retryUntil:s.retryUntil,...opt});
  if(!b.allowed)return b;
  // In addition to provider UTC-day cap, enforce rolling 24h max for the user.
  if(times.filter(t=>t>now-D).length>=48)return result(false,'rolling day cap');
  s.attemptTimes=[...times,now];s.lastClock=now;s.pendingAt=now;
  await save(dir,s);
  return result(true,'reserved once; no retry or reuse',{rolling:b.rolling+1,daily:b.daily+1,reservedAt:now});
 });
}
// Complete only through independently captured bounded curl metadata. A caller
// cannot assert rateLimited:false to clear an unknown response; parse and decide
// inside the same lock as the pending timestamp check and ledger persistence.
// The source bytes are transient arguments and never written to disk.
export async function finishObservationAttempt(dir,{now,reservedAt,stdout,stderr,exitCode,service,...opt}={}){
 if(!validTime(now)||!validTime(reservedAt)||!historyOk(opt))return result(false,'unverified completion');
 return access(dir,async()=>{
  const s=await load(dir,now);
  if(s.pendingAt!==reservedAt)return result(false,'no matching pending reservation');
  const parsed=qualifyCurlResult({stdout,stderr,exitCode,service,now});
  if(parsed.ledgerAction==='hold')return result(false,'transport status unverified; reservation remains pending',{report:parsed.report});
  if(parsed.ledgerAction==='backoff'){
   const until=qualificationRetryUntil(parsed.retryAfter,now);
   if(!validDeadline(until))throw Error('invalid deadline');
   s.retryUntil=Math.max(s.retryUntil,until);
  }
  s.pendingAt=null;s.lastClock=now;
  await save(dir,s);return result(true,parsed.ledgerAction==='backoff'?'provider backoff recorded':'attempt closed; no retry',{retryUntil:s.retryUntil,report:parsed.report});
 });
}
