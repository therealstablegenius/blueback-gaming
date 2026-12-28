// OFFLINE TEST REFERENCE ONLY. No network, provider client, production binding,
// secrets, service identifiers, location/track records or runtime imports.
// Two fixed fictional sources; actual providers have separate review/rights gates.
import { DatabaseSync } from 'node:sqlite';
import { closeSync, openSync, lstatSync } from 'node:fs';

const HOUR=3_600_000,DAY=24*HOUR;
const profiles=Object.freeze({
  'synthetic-air': { ttl:45_000, hourly:2, daily:48, minGap:1 },
  'synthetic-rail': { ttl:30_000, hourly:120, daily:2880, minGap:30_000 }
}); // Rail limits are synthetic test values, NOT provider polling approval.
const validTime=t=>Number.isSafeInteger(t)&&t>=1e12&&t<=1e15;
const result=(status,extra={})=>({status,...extra});
const schema=`
CREATE TABLE source_state (
 source TEXT PRIMARY KEY, clock INTEGER NOT NULL, seq INTEGER NOT NULL DEFAULT 0,
 pending INTEGER, hold INTEGER NOT NULL DEFAULT 0 CHECK(hold IN (0,1)),
 retry_until INTEGER NOT NULL DEFAULT 0, sample_at INTEGER,
 CHECK(seq>=0),CHECK(pending IS NULL OR pending=seq)
) STRICT;
CREATE TABLE attempts (source TEXT NOT NULL REFERENCES source_state(source),
 seq INTEGER NOT NULL, time INTEGER NOT NULL, PRIMARY KEY(source,seq)) STRICT;
CREATE INDEX attempt_time ON attempts(source,time);
`;
function openExisting(path){
 const s=lstatSync(path);
 if(!s.isFile()||s.isSymbolicLink()||(s.mode&0o077)!==0)throw Error('private test database required');
 const db=new DatabaseSync(path,{timeout:5000});
 db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;');
 return db;
}
// Explicit setup for temporary synthetic fixtures only. Never auto-create during
// admission or completion; a missing store does not reset a quota or hold.
export function initializeSynthetic(path,now){
 if(!validTime(now))return result('INVALID');
 let db;
 try{
  closeSync(openSync(path,'wx',0o600)); db=openExisting(path);
  db.exec('PRAGMA journal_mode=DELETE; BEGIN IMMEDIATE; '+schema);
  for(const source of Object.keys(profiles))db.prepare('INSERT INTO source_state(source,clock) VALUES(?,?)').run(source,now);
  db.exec('COMMIT');return result('INITIALIZED');
 }catch{return result('UNAVAILABLE')}finally{db?.close()}
}
function transact(path,source,now,fn){
 if(!Object.hasOwn(profiles,source)||!validTime(now))return result('INVALID');
 let db;
 try{
  db=openExisting(path);db.exec('BEGIN IMMEDIATE');
  const s=db.prepare('SELECT * FROM source_state WHERE source=?').get(source);
  if(!s||!validTime(s.clock)||now<s.clock)throw Error('clock rollback or missing state');
  const r=fn(db,s,profiles[source]);
  db.prepare('UPDATE source_state SET clock=? WHERE source=?').run(now,source);
  db.exec('COMMIT');return r;
 }catch{if(db){try{db.exec('ROLLBACK')}catch{}}return result('UNAVAILABLE')}
 finally{db?.close()}
}
// Strictly finite RFC 9110 delta-seconds or canonical IMF-fixdate; an unknown
// value causes HOLD. No fallback shorter than the published deadline. Past/zero
// deadlines still require a new, explicitly admitted attempt and normal quota.
function retryDeadline(value,now){
 if(typeof value!=='string'||value.length>80)return null;
 let deadline;
 if(/^\d{1,12}$/.test(value))deadline=now+Number(value)*1000;
 else if(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)){
  deadline=Date.parse(value);if(!Number.isFinite(deadline)||new Date(deadline).toUTCString()!==value)return null;
 }else return null;
 return validTime(deadline)?Math.max(now,deadline):null;
}
// Pure database admission. A winning token permits one *mock* read in a test;
// there is intentionally no real provider request implementation.
export function admitSynthetic(path,source,now){
 return transact(path,source,now,(db,s,p)=>{
  if(s.hold)return result('HOLD');
  if(s.pending!==null)return result('PENDING');
  if(now<s.retry_until)return result('BACKOFF',{retryUntil:s.retry_until});
  if(s.sample_at!==null&&validTime(s.sample_at)&&s.sample_at<=now&&now-s.sample_at<p.ttl)
   return result('CACHED_EMPTY',{sampleAt:s.sample_at,ageMs:now-s.sample_at,count:0});
  db.prepare('DELETE FROM attempts WHERE source=? AND time<=?').run(source,now-DAY);
  const counts=db.prepare('SELECT COUNT(*) AS rollingDay, COUNT(CASE WHEN time>? THEN 1 END) AS rollingHour, COUNT(CASE WHEN time>=? THEN 1 END) AS epochDay,MAX(time) AS latest FROM attempts WHERE source=?').get(now-HOUR,Math.floor(now/DAY)*DAY,source);
  if(counts.rollingHour>=p.hourly||counts.rollingDay>=p.daily||counts.epochDay>=p.daily||counts.latest!==null&&now-counts.latest<p.minGap)return result('BUDGET');
  const token=s.seq+1;if(!Number.isSafeInteger(token))throw Error('sequence overflow');
  db.prepare('INSERT INTO attempts VALUES(?,?,?)').run(source,token,now);
  db.prepare('UPDATE source_state SET seq=?,pending=?,sample_at=NULL WHERE source=?').run(token,token,source);
  return result('RESERVED',{token});
 });
}
// Only literal synthetic empty responses are accepted, not arbitrary data. A
// malformed/unknown outcome or 429 deadline remains a durable review hold.
export function finishSynthetic(path,source,now,token,outcome){
 if(!Number.isSafeInteger(token)||token<1)return result('INVALID');
 return transact(path,source,now,(db,s,p)=>{
  if(s.hold||s.pending!==token)return result('NO_MATCH');
  const keys=outcome&&typeof outcome==='object'?Object.keys(outcome).sort().join(','):'';
  if(keys==='kind,sampleAt'&&outcome.kind==='empty'&&validTime(outcome.sampleAt)&&outcome.sampleAt<=now){
   const fresh=now-outcome.sampleAt<p.ttl;
   db.prepare('UPDATE source_state SET pending=NULL,sample_at=? WHERE source=?').run(fresh?outcome.sampleAt:null,source);
   return result(fresh?'CLOSED_EMPTY':'CLOSED_STALE',{count:0});
  }
  if(keys==='kind,retryAfter'&&outcome.kind==='429'){
   const until=retryDeadline(outcome.retryAfter,now);
   if(until!==null){
    const retryUntil=Math.max(s.retry_until,until);
    db.prepare('UPDATE source_state SET pending=NULL,retry_until=?,sample_at=NULL WHERE source=?').run(retryUntil,source);
    return result('BACKOFF_RECORDED',{retryUntil});
   }
  }
  db.prepare('UPDATE source_state SET hold=1,sample_at=NULL WHERE source=?').run(source);
  return result('HOLD');
 });
}
