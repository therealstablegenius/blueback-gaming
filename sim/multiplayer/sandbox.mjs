/**
 * Local-only fictional city sandbox. No real coordinates, data, identity provider,
 * wallet, browser integration, external services or production routes.
 */
import { createServer } from 'node:http';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { chmodSync, lstatSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { newRoleState, validRoleState, canonicalRole, roleCommand, roleView } from './civic-roles.mjs';
import { newShopState, validShopState, canonicalShop, shopCommand, shopView, shiftsOverlap, SHOP } from './shop-workforce.mjs';
import { newContactState, validContactState, canonicalContact, contactCommand, contactView } from './semi-souls.mjs';
import { newVoicePreference, voiceControl, voiceView } from './proximity-voice-policy.mjs';

export const SEATS = Object.freeze(['visitor-a', 'visitor-b']);
const ROOM = 'kc-fictional-sandbox-v1';
const MAX_CELL = 7, MAX_RECEIPTS = 32, MAX_REPORTS_PER_SEAT = 8, MAX_BODY = 1024;
const SESSION_MS = 5 * 60_000;
export const MODERATOR_SESSION_MS = 5 * 60_000;
export const REPORT_RETENTION_MS = 7 * 24 * 60 * 60_000;
export const MAX_REVIEW_DECISIONS = 64;
const REVIEW_OUTCOME = 'closed-no-sanction';
const reportId = () => randomBytes(16).toString('hex');
const validReportId = id => typeof id==='string' && /^[a-f0-9]{32}$/.test(id);
function reportTime(now) {
  const time=now();
  if(!Number.isSafeInteger(time)||time<0) fail(503,'moderation_clock_unavailable');
  return time;
}
function pruneModeration(state,time) {
  const reports=state.reports.filter(r=>time-r.createdAtMs<REPORT_RETENTION_MS);
  const decisions=state.reviewDecisions.filter(d=>time-d.closedAtMs<REPORT_RETENTION_MS);
  const changed=reports.length!==state.reports.length||decisions.length!==state.reviewDecisions.length;
  state.reports=reports;state.reviewDecisions=decisions;return changed;
}
const REASONS = ['harassment', 'unsafe-conduct', 'spam'];
const DELTAS = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const secretPattern = /^[A-Za-z0-9_-]{43}$/;
export const newSecret = () => randomBytes(32).toString('base64url');
const hash = (value) => createHash('sha256').update(value).digest();
const exact = (x, keys) => x && typeof x === 'object' && !Array.isArray(x)
  && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));
function fault(status, code) { return Object.assign(new Error(code), {status, code}); }
function other(id) { return SEATS.find(seat => seat !== id); }
function fail(status, code) { throw fault(status, code); }
const mintState = () => ({
  schema: 6, room: ROOM, revision: 0, shop: newShopState(),
  roles: Object.fromEntries(SEATS.map(id=>[id,newRoleState()])),
  contacts: Object.fromEntries(SEATS.map(id=>[id,newContactState()])),
  players: Object.fromEntries(SEATS.map((id,i) => [id, {
    x: 1+i*4, z: 1, blocked: false, nextSeq: 1, receipts: []
  }])),
  reports: [], reviewDecisions: []
});
function canonical(body, actor) {
  if (!body || !Number.isSafeInteger(body.seq) || body.seq < 1 || body.seq >= Number.MAX_SAFE_INTEGER) fail(400, 'invalid_sequence');
  if (body.type === 'move' && exact(body, ['seq','type','direction']) && typeof body.direction === 'string' && Object.hasOwn(DELTAS, body.direction)) {
    return {seq:body.seq,type:'move',direction:body.direction};
  }
  if (body.type === 'block' && exact(body, ['seq','type','target','enabled']) && body.target === other(actor) && typeof body.enabled === 'boolean') {
    return {seq:body.seq,type:'block',target:body.target,enabled:body.enabled};
  }
  if (body.type === 'report' && exact(body, ['seq','type','target','reason']) && body.target === other(actor) && REASONS.includes(body.reason)) {
    return {seq:body.seq,type:'report',target:body.target,reason:body.reason};
  }
  const contact=canonicalContact(body);if(contact)return contact;
  const role=canonicalRole(body);if(role)return role;
  const shop=canonicalShop(body);if(shop)return shop;
  fail(400, 'invalid_command');
}
function isCell(n) { return Number.isInteger(n) && n >= 0 && n <= MAX_CELL; }
function validState(s) {
  const v2=s?.schema===2,v3=s?.schema===3,v6=s?.schema===6,v5=s?.schema===5||v6,v4=s?.schema===4||v5;
  const keys=['schema','room','revision','players','reports',...(v2||v3||v4?['contacts']:[]),...(v3||v4?['roles']:[]),...(v4?['shop']:[]),...(v6?['reviewDecisions']:[])];
  return exact(s,keys) && (s.schema===1 || ((v2||v3||v4)&&exact(s.contacts,SEATS)&&SEATS.every(id=>validContactState(s.contacts[id]))))
    && (!(v3||v4)||(exact(s.roles,SEATS)&&SEATS.every(id=>validRoleState(s.roles[id])))) && (!v4||(validShopState(s.shop)&&!shiftsOverlap(s.shop.shift,s.roles[SHOP.worker].shift))) && s.room === ROOM
    && Number.isSafeInteger(s.revision) && s.revision >= 0 && exact(s.players,SEATS)
    && SEATS.every(id => {
      const p=s.players[id];
      return exact(p,['x','z','blocked','nextSeq','receipts']) && isCell(p.x) && isCell(p.z)
        && typeof p.blocked === 'boolean' && Number.isSafeInteger(p.nextSeq) && p.nextSeq>=1
        && Array.isArray(p.receipts) && p.receipts.length===Math.min(p.nextSeq-1,MAX_RECEIPTS)
        && p.receipts.every((r,i)=>exact(r,['seq','fingerprint','receipt'])
          && r.seq===p.nextSeq-p.receipts.length+i && typeof r.fingerprint==='string' && /^[a-f0-9]{64}$/.test(r.fingerprint)
          && exact(r.receipt,['seq','revision']) && r.receipt.seq===r.seq
          && Number.isSafeInteger(r.receipt.revision) && r.receipt.revision>0 && r.receipt.revision<=s.revision);
    }) && s.revision===SEATS.reduce((n,id)=>n+s.players[id].nextSeq-1,0)
    && Array.isArray(s.reports) && s.reports.length<=MAX_REPORTS_PER_SEAT*SEATS.length
    && SEATS.every(id=>s.reports.filter(r=>r?.reporter===id).length<=MAX_REPORTS_PER_SEAT)
    && (!v5||(new Set(s.reports.map(r=>r?.id)).size===s.reports.length && new Set(s.reports.map(r=>r?.revision)).size===s.reports.length))
    && s.reports.every(r=>exact(r,['reporter','target','reason','revision',...(v5?['id','createdAtMs']:[])])
      && (!v5||(validReportId(r.id)&&Number.isSafeInteger(r.createdAtMs)&&r.createdAtMs>=0)) && SEATS.includes(r.reporter)
      && r.target===other(r.reporter) && REASONS.includes(r.reason)
      && Number.isSafeInteger(r.revision) && r.revision>0 && r.revision<=s.revision)
    && (!v6||(Array.isArray(s.reviewDecisions)&&s.reviewDecisions.length<=MAX_REVIEW_DECISIONS
      && new Set(s.reviewDecisions.map(d=>d?.id)).size===s.reviewDecisions.length
      && s.reviewDecisions.length+s.reports.length<=s.revision
      && s.reviewDecisions.every(d=>exact(d,['id','closedAtMs','outcome'])&&validReportId(d.id)
        && Number.isSafeInteger(d.closedAtMs)&&d.closedAtMs>=0&&d.outcome===REVIEW_OUTCOME
        && !s.reports.some(r=>r.id===d.id))));
}
function openStore(directory, now) {
  // This store must be isolated and private. Do not point it at existing game saves.
  const dir=resolve(directory);
  mkdirSync(dir,{recursive:true,mode:0o700});
  const info=lstatSync(dir);
  if (!info.isDirectory() || (info.mode & 0o077)!==0) throw Error('sandbox directory must be private');
  function privateDatabase(name) {
    const path=join(dir,name);
    let existing=true;
    try {
      const f=lstatSync(path);
      if (!f.isFile() || (f.mode & 0o077)!==0) throw Error('sandbox database must be private and regular');
    } catch(e) { if(e.code!=='ENOENT') throw e; existing=false; }
    const db=new DatabaseSync(path);
    try {chmodSync(path,0o600);return {db,existing};} catch(e) {db.close();throw e;}
  }
  // A separate SQLite transaction is an OS-backed process lease. A crash
  // releases it; do not use a stale PID lock or allow two session authorities.
  const {db:lease}=privateDatabase('owner.sqlite');
  let db;
  try {
    try {lease.exec('PRAGMA busy_timeout=0; BEGIN IMMEDIATE');}
    catch {throw Error('sandbox storage already owned or unavailable');}
    const checkpoint=privateDatabase('fictional-city.sqlite');db=checkpoint.db;
    db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000; PRAGMA secure_delete=ON;');
    if(!checkpoint.existing){
      db.exec('BEGIN IMMEDIATE; CREATE TABLE checkpoint (id INTEGER PRIMARY KEY CHECK(id=1), state TEXT NOT NULL);');
      db.prepare('INSERT INTO checkpoint (id,state) VALUES (1,?)').run(JSON.stringify(mintState()));
      db.exec('COMMIT');
    }
    const select=db.prepare('SELECT state FROM checkpoint WHERE id=1');
    const update=db.prepare('UPDATE checkpoint SET state=? WHERE id=1');
    const read=()=>{
      const row=select.get();
      if(!row) throw Error('missing sandbox checkpoint');
      const state=JSON.parse(row.state);
      if(!validState(state)) throw Error('invalid sandbox checkpoint');
      return state;
    };
    const saved=read(); // fail closed, never reset malformed existing state
    const time=reportTime(now);
    if(saved.schema<6){
      db.exec('BEGIN IMMEDIATE');
      try {
        if(saved.schema===1)saved.contacts=Object.fromEntries(SEATS.map(id=>[id,newContactState()]));
        if(saved.schema<3)saved.roles=Object.fromEntries(SEATS.map(id=>[id,newRoleState()]));
        if(saved.schema<4)saved.shop=newShopState();
        // Legacy report timestamps were never collected. Start the retention
        // window at migration rather than silently deleting an unknown-age report.
        if(saved.schema<5)saved.reports=saved.reports.map(r=>({...r,id:reportId(),createdAtMs:time}));
        // Prior schema had no decision log. Never fabricate closure history.
        saved.reviewDecisions=[];saved.schema=6;pruneModeration(saved,time);
        if(!validState(saved))throw Error('migration failed');
        update.run(JSON.stringify(saved));db.exec('COMMIT');
      } catch(e){db.exec('ROLLBACK');throw e;}
    } else if(pruneModeration(saved,time)) {
      db.exec('BEGIN IMMEDIATE');
      try {update.run(JSON.stringify(saved));db.exec('COMMIT');}
      catch(e){db.exec('ROLLBACK');throw e;}
    }
    return {
      read,
      change(fn) {
        db.exec('BEGIN IMMEDIATE');
        try {
          const state=read(), result=fn(state);
          if(result.changed) {
            if(!validState(state)) throw Error('invalid next checkpoint');
            update.run(JSON.stringify(state));
          }
          db.exec('COMMIT');
          return result.value;
        } catch(err) { db.exec('ROLLBACK'); throw err; }
      },
      close:()=>{try{db.close();}finally{lease.close();}}
    };
  } catch(err) {try{db?.close();}finally{lease.close();}throw err;}
}
function apply(store,actor,cmd,tick,now) {
  const fingerprint=hash(JSON.stringify(cmd)).toString('hex');
  return store.change(s=>{
    const p=s.players[actor];
    if(cmd.seq<p.nextSeq) {
      const old=p.receipts.find(r=>r.seq===cmd.seq);
      if(!old) fail(409,'sequence_retired');
      if(old.fingerprint!==fingerprint) fail(409,'sequence_conflict');
      return {changed:false,value:{seq:old.receipt.seq,accepted:true}};
    }
    if(cmd.seq!==p.nextSeq) fail(409,'out_of_order');
    if(s.revision>=Number.MAX_SAFE_INTEGER-1) fail(503,'revision_exhausted');
    if(cmd.type==='move') {
      const [dx,dz]=DELTAS[cmd.direction], x=p.x+dx,z=p.z+dz;
      if(!isCell(x)||!isCell(z)) fail(409,'boundary');
      p.x=x; p.z=z;
    } else if(cmd.type==='block') p.blocked=cmd.enabled;
    else if(cmd.type==='report') {
      if(s.reports.filter(r=>r.reporter===actor).length>=MAX_REPORTS_PER_SEAT) fail(409,'report_queue_full');
      s.reports.push({reporter:actor,target:cmd.target,reason:cmd.reason,revision:s.revision+1,id:reportId(),createdAtMs:reportTime(now)});
    } else if(cmd.type.startsWith('role-')){
      const next=roleCommand(s.roles[actor],cmd,p,tick);
      if(actor===SHOP.worker&&cmd.type==='role-shift-start'&&shiftsOverlap(s.shop.shift,next.shift))fail(409,'conflicting_shop_shift');
      s.roles[actor]=next;
    } else if(cmd.type.startsWith('shop-'))s.shop=shopCommand(s.shop,cmd,actor,s.players,s.roles,tick);
    else s.contacts[actor]=contactCommand(s.contacts[actor],cmd,p,tick%1440);
    const receipt={seq:cmd.seq,revision:++s.revision};
    p.nextSeq++;
    p.receipts.push({seq:cmd.seq,fingerprint,receipt});
    if(p.receipts.length>MAX_RECEIPTS) p.receipts.shift();
    return {changed:true,value:{seq:receipt.seq,accepted:true}};
  });
}
async function jsonBody(req) {
  if(req.headers['content-type']!=='application/json') fail(415,'json_required');
  if(req.headers['content-length']!==undefined && Number(req.headers['content-length'])>MAX_BODY) fail(413,'body_too_large');
  let size=0, chunks=[];
  for await(const chunk of req) {
    size+=chunk.length;
    if(size>MAX_BODY) { chunks=[]; fail(413,'body_too_large'); }
    chunks.push(chunk);
  }
  try {return JSON.parse(Buffer.concat(chunks).toString('utf8'));} catch {fail(400,'invalid_json');}
}
function send(res,status,body) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'"});
  res.end(JSON.stringify(body));
}

// No public listener option. One private process per storage directory is the supported topology.
// The injected clock and budgets support deterministic tests; clients cannot change them.
export async function startSandbox({directory,credentials,moderatorSecret,now=()=>Date.now(),windowMs=1000,limit=12}={}) {
  if(typeof directory!=='string' || !directory || !exact(credentials,SEATS)
    || !SEATS.every(id=>typeof credentials[id]==='string'&&secretPattern.test(credentials[id]))
    || credentials[SEATS[0]]===credentials[SEATS[1]]
    || (moderatorSecret!==undefined&&(typeof moderatorSecret!=='string'||!secretPattern.test(moderatorSecret)||SEATS.some(id=>credentials[id]===moderatorSecret)))
    || !Number.isSafeInteger(windowMs)||windowMs<1 || !Number.isSafeInteger(limit)||limit<1||limit>100) throw Error('invalid sandbox configuration');
  const secrets=new Map(SEATS.map(id=>[id,hash(credentials[id])]));
  const moderatorHash=moderatorSecret===undefined?null:hash(moderatorSecret);
  const store=openStore(directory,now);
  const sessions=new Map(), quotas=new Map();
  let moderatorSession=null;
  function charge(key, max=limit) {
    const tick=Math.floor(now()/windowMs), old=quotas.get(key);
    const q=old&&old.tick===tick?old:{tick,count:0};
    if(q.count>=max) fail(429,'rate_limited');
    q.count++; quotas.set(key,q);
  }
  function active(id) {
    const s=sessions.get(id);
    if(s&&s.expires<=now()) {sessions.delete(id);return null;}
    return s||null;
  }
  function authentic(req) {
    const h=req.headers.authorization;
    if(typeof h==='string' && /^Bearer [A-Za-z0-9_-]{43}$/.test(h)) {
      const digest=hash(h.slice(7));
      for(const id of SEATS) {const s=active(id); if(s&&timingSafeEqual(s.hash,digest)) return id;}
    }
    charge('bad-auth');
    fail(401,'unauthorized');
  }
  function moderatorAuth(req) {
    if(!moderatorHash) fail(404,'not_found');
    const h=req.headers.authorization;
    const time=now();
    // An expired lease cannot become valid again if the trusted clock moves back.
    // An invalid or backwards clock revokes the active reviewer before any access.
    if(moderatorSession && (!Number.isSafeInteger(time)||time<moderatorSession.lastSeen||time>=moderatorSession.expires)) {
      moderatorSession=null;
    }
    if(!moderatorSession||typeof h!=='string'||!/^Bearer [A-Za-z0-9_-]{43}$/.test(h)
      ||!timingSafeEqual(moderatorSession.hash,hash(h.slice(7)))) {
      charge('bad-moderator-auth');fail(401,'unauthorized');
    }
    moderatorSession.lastSeen=time;
    return moderatorSession;
  }
  function loginModerator(body) {
    if(!exact(body,['secret'])||typeof body.secret!=='string'||!secretPattern.test(body.secret)
      ||!timingSafeEqual(moderatorHash,hash(body.secret)))fail(401,'unauthorized');
    const time=reportTime(now);
    if(time>Number.MAX_SAFE_INTEGER-MODERATOR_SESSION_MS)fail(503,'moderation_clock_unavailable');
    const token=newSecret(),expires=time+MODERATOR_SESSION_MS;
    // One active reviewer session in this two-seat development process.
    // Rotate only after a successful capability check; never persist the token.
    moderatorSession={hash:hash(token),expires,lastSeen:time};
    return {token,expires};
  }
  function purgeExpiredModeration() {
    const time=reportTime(now);
    return store.change(s=>({changed:pruneModeration(s,time),value:undefined}));
  }
  function reviewReports() {
    purgeExpiredModeration();
    // Opaque report IDs and fixed-category synthetic actors only. Do not
    // reveal global city revisions, positions, contacts, credentials or receipts.
    return {fictional:true,reports:store.read().reports.map(({id,reporter,target,reason,createdAtMs})=>({id,reporter,target,reason,createdAtMs}))};
  }
  function reviewDecisions() {
    purgeExpiredModeration();
    // Only an opaque synthetic report ID, fixed outcome and closure time.
    // Do not carry reporter, target, category, evidence or any credential forward.
    return {fictional:true,decisions:store.read().reviewDecisions.map(({id,closedAtMs,outcome})=>({id,closedAtMs,outcome}))};
  }
  function closeReport(body) {
    if(!exact(body,['id'])||!validReportId(body.id))fail(400,'invalid_report_id');
    const time=reportTime(now);
    return store.change(s=>{
      const expired=pruneModeration(s,time), index=s.reports.findIndex(r=>r.id===body.id);
      // No-op for closed, expired and unknown IDs; no new decision on retry.
      if(index===-1)return {changed:expired,value:{accepted:true}};
      if(time<s.reports[index].createdAtMs)fail(503,'moderation_clock_unavailable');
      // Fail closed instead of silently evicting unexpired audit decisions.
      // Report removal and the decision must commit in one storage transaction.
      if(s.reviewDecisions.length>=MAX_REVIEW_DECISIONS)fail(409,'review_decisions_full');
      s.reports.splice(index,1);
      s.reviewDecisions.push({id:body.id,closedAtMs:time,outcome:REVIEW_OUTCOME});
      return {changed:true,value:{accepted:true}};
    });
  }
  function currentVoiceView(actor) {
    const own=active(actor);
    if(!own)fail(401,'unauthorized');
    const peer=other(actor), s=store.read();
    return voiceView(own.voice,active(peer)?.voice??null,s.players[actor],s.players[peer]);
  }
  function snapshot(actor) {
    const s=store.read(), p=s.players[actor], peer=other(actor), q=s.players[peer];
    // Block applies symmetrically to visible live presence; only self sees own preference.
    // No reports, credentials, receipt hashes, internal accounts or offline peer locations.
    const view={schema:1,room:ROOM,fictional:true,
      self:{id:actor,x:p.x,z:p.z,blocked:p.blocked,nextSeq:p.nextSeq},
      peers:!p.blocked&&!q.blocked&&active(peer)?[{id:peer,x:q.x,z:q.z}]:[]};
    // The internal revision counts private reports as well. Never expose its
    // value or allow a peer to infer private commands from gaps in that counter.
    return {...view,viewVersion:hash(JSON.stringify(view)).toString('hex')};
  }
  const server=createServer({requestTimeout:5000,headersTimeout:5000,maxHeaderSize:4096}, async(req,res)=>{
    try {
      // Refuse browser cross-origin and DNS rebinding, even on localhost; native harness only.
      if(req.headers.host!==`127.0.0.1:${server.address().port}` || req.headers.origin!==undefined
        || req.headers['sec-fetch-site']!==undefined || req.headers['transfer-encoding']!==undefined)
        fail(403,'local_client_only');
      if(req.method==='POST' && req.url==='/session') {
        // Rate limit malformed as well as rejected logins, without storing untrusted IDs.
        charge('login',limit*2);
        const b=await jsonBody(req);
        if(!exact(b,['seat','secret'])||!SEATS.includes(b.seat)||typeof b.secret!=='string'||!secretPattern.test(b.secret)
          || !timingSafeEqual(secrets.get(b.seat),hash(b.secret))) fail(401,'unauthorized');
        charge('login:'+b.seat);
        const token=newSecret(), expires=now()+SESSION_MS;
        sessions.set(b.seat,{hash:hash(token),expires,voice:newVoicePreference()});
        return send(res,200,{token,expires,snapshot:snapshot(b.seat)});
      }
      // Independent native loopback reviewer: the configured capability is
      // only a bootstrap secret, never a bearer token for review/closure.
      if(['/moderation/session','/moderation/reports','/moderation/decisions','/moderation/close','/moderation/disconnect'].includes(req.url)) {
        if(!moderatorHash)fail(404,'not_found');
        if(req.method==='POST'&&req.url==='/moderation/session'){
          charge('moderator-login');
          return send(res,200,loginModerator(await jsonBody(req)));
        }
        const session=moderatorAuth(req);
        // Revocation remains available even after the reviewer exhausts its
        // ordinary request quota. An invalid token cannot revoke a newer lease.
        if(req.method==='POST'&&req.url==='/moderation/disconnect'){
          moderatorSession=null;
          return send(res,200,{disconnected:true});
        }
        charge('moderator');
        if(req.method==='GET'&&req.url==='/moderation/reports')return send(res,200,reviewReports());
        if(req.method==='GET'&&req.url==='/moderation/decisions')return send(res,200,reviewDecisions());
        if(req.method==='POST'&&req.url==='/moderation/close'){
          const b=await jsonBody(req);
          // Recheck the very same session after asynchronous request-body read.
          // A rotation, expiry or revocation during upload cannot close a report.
          if(moderatorAuth(req)!==session)fail(401,'unauthorized');
          return send(res,200,closeReport(b));
        }
        fail(404,'not_found');
      }
      const actor=authentic(req);
      charge('request:'+actor);
      const tick=Math.floor(now()/60000),minute=tick%1440;
      if(req.method==='GET'&&req.url==='/shop'){const s=store.read();return send(res,200,shopView(s.shop,actor,s.players,tick));}
      if(req.method==='GET'&&req.url==='/roles'){const s=store.read();return send(res,200,roleView(s.roles[actor],s.players[actor],tick));}
      if(req.method==='GET'&&req.url==='/semi-souls') return send(res,200,contactView(store.read().contacts[actor],minute,Math.floor(now()/86400000)));
      if(req.method==='GET'&&req.url==='/snapshot') return send(res,200,snapshot(actor));
      // Session-scoped preferences intentionally never enter the durable checkpoint.
      // No transport is enabled: views are fresh policy diagnostics, not media grants.
      if(req.method==='GET'&&req.url==='/voice') return send(res,200,currentVoiceView(actor));
      if(req.method==='POST'&&req.url==='/voice'){
        const body=await jsonBody(req);
        if(authentic(req)!==actor)fail(401,'unauthorized');
        const own=active(actor);
        if(!own)fail(401,'unauthorized');
        own.voice=voiceControl(own.voice,body);
        return send(res,200,currentVoiceView(actor));
      }
      if(req.method==='POST'&&req.url==='/command') {
        const body=await jsonBody(req);
        // Session could have been rotated while body was arriving.
        if(authentic(req)!==actor) fail(401,'unauthorized');
        const cmd=canonical(body,actor);
        if(cmd.type==='report')purgeExpiredModeration();
        return send(res,200,apply(store,actor,cmd,tick,now));
      }
      if(req.method==='POST'&&req.url==='/disconnect') {
        sessions.delete(actor); // revocation does not change durable city revision
        return send(res,200,{disconnected:true});
      }
      fail(404,'not_found');
    } catch(e) {
      // Never reflect exceptions, payloads, tokens, or backend paths.
      if(!res.headersSent&&!res.destroyed) send(res,e.status||500,{error:e.code&&e.status?e.code:'internal_error'});
    }
  });
  server.maxConnections=16;
  server.keepAliveTimeout=1000;
  try {await new Promise((ok,bad)=>{server.once('error',bad);server.listen(0,'127.0.0.1',()=>{server.off('error',bad);ok();});});}
  catch(e){store.close();throw e;}
  let closing;
  return {
    url:`http://127.0.0.1:${server.address().port}`,
    close(){return closing??=new Promise((ok,bad)=>{
      server.close(err=>{store.close();err?bad(err):ok();});server.closeAllConnections();
    });}
  };
}
