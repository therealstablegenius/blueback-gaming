import {Casino} from './casino.ts';
import {StageQueue,StageFault,readStageBody} from './stage.ts';
import {CityScreen} from './city-screen.ts';
import {RadioQueue,RadioFault} from './radio-queue.ts';
import {RELEASE,NODE_SCHEMA,telemetryValid} from './fleet.ts';
import {DEFAULT_SETTINGS,validateSettings} from './settings.ts';
import {RULES,MATH,spin,rulesHash,sha256,freshSeed,fromHex,PROGRESSIVE_POLICY,hex} from './slot-engine.ts';
import type {Mode} from './slot-engine.ts';
export type Store={exec:(sql:string,...args:any[])=>any[],tx:<T>(fn:()=>T)=>T};
const MODE='DEMO_ONLY', MAX=1000000000, MIN_CASHOUT=500, MIN_ADD=1, MAX_ADD=10000;
// All machine-fund buckets use integer hundredths of a demonstration credit.
const INITIAL_RESERVE=500000, PROGRESSIVE_RATE=PROGRESSIVE_POLICY.ratePercent;
// Operations share per credit played, by game: the prize reserve must take in at least what a game pays back on average,
// so a 97.50% RTP game keeps 1% for operations (1% feeds the progressive, 98% funds prizes) instead of the default 8%.
export const OPERATIONAL_RATES:Record<Mode,number>={classic:6,single:8,five:8,royale:1};
const ORACLE_ACCOUNT="blueback-gaming:peer-progressive:demo-v1";
export type OracleConfig={readKey?:string,signingKey?:string,peerWalletAddress?:string;account?:string};
const strong=(v:unknown):v is string=>typeof v==="string"&&v.length>=32&&v.length<=512;
const KEY=/^[A-Za-z0-9_-]{16,128}$/;
const SEED=/^[0-9a-f]{64}$/;
const NOW=()=>Math.floor(Date.now()/1000);
// Responsible play, enforced here on the server (never in the browser): daily net-loss cap (lower now, raise after 24 h),
// a reality check every 30 minutes of play, and a spin-rate cap.
export const PLAY_GUARD={defaultLossCap:5000,minLossCap:100,maxLossCap:50000,raiseDelaySec:86400,realityCheckSec:1800,spinsPerMinute:60} as const;
const UTC_DAY=(t:number)=>new Date(t*1000).toISOString().slice(0,10);
class Fault extends Error {status:number;constructor(status:number,reason:string){super(reason);this.status=status;}}
function ensure(x:any,status:number,reason:string){if(!x)throw new Fault(status,reason);}
function mode(x:any):Mode{ensure(typeof x==='string'&&Object.hasOwn(RULES,x),400,'Invalid game mode');return x as Mode;}
function integer(x:any,min:number,max:number){ensure(Number.isSafeInteger(x)&&x>=min&&x<=max,400,'Invalid amount');return x as number;}
function keys(x:any,fields:string[]){ensure(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k)),400,'Unexpected request fields');}
function idem(req:Request){const k=req.headers.get('Idempotency-Key');ensure(k&&KEY.test(k),400,'Idempotency key required');return k!;}
async function readBody(req:Request){
 ensure(req.headers.get('content-type')?.startsWith('application/json'),415,'JSON required');
 const reader=req.body?.getReader();ensure(reader,400,'Missing request body');
 const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const cur=await reader!.read();if(cur.done)break;size+=cur.value.byteLength;ensure(size<=8192,413,'Request too large');chunks.push(cur.value);}}
 finally{await reader?.cancel().catch(()=>{});reader?.releaseLock();}
 const all=new Uint8Array(size);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}
 try{return JSON.parse(new TextDecoder().decode(all));}catch{throw new Fault(400,'Malformed JSON');}
}
export const SECURITY={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; worker-src 'self'"};
function reply(data:any,status=200,headers:Record<string,string>={}){return new Response(JSON.stringify(data),{status,headers:{...SECURITY,'Content-Type':'application/json; charset=utf-8',...headers}});}

export class MachineCore{
 private radioInbox?:RadioQueue;
 radio(){return this.radioInbox??=new RadioQueue(this.db);}
 db:Store; adminKey:string|undefined; oracle:OracleConfig; oracleAccount:string; casino:Casino; stage:StageQueue; cityScreen:CityScreen; mediaBucket?:any;
 constructor(db:Store,adminKey?:string,oracle:OracleConfig={},mediaBucket?:any){
  this.mediaBucket=mediaBucket;
  this.db=db;this.adminKey=typeof adminKey==='string'&&adminKey.length>=32?adminKey:undefined;
  this.oracleAccount=oracle.account||ORACLE_ACCOUNT;
  this.oracle={...oracle};
  if(!strong(oracle.readKey)||!strong(oracle.signingKey)||oracle.readKey===oracle.signingKey||oracle.readKey===adminKey||oracle.signingKey===adminKey)this.oracle={};
  if(oracle.peerWalletAddress&&(!/^0x[0-9a-fA-F]{40}$/.test(oracle.peerWalletAddress)||/^0x0{40}$/i.test(oracle.peerWalletAddress)))throw new Error('Invalid Oracle Peer wallet address');
  const schema=[
  'CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,available INTEGER NOT NULL CHECK(available>=0),reserved INTEGER NOT NULL CHECK(reserved>=0),nonce INTEGER NOT NULL DEFAULT 0,CHECK(available+reserved<=1000000000))',
  'CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,account TEXT NOT NULL REFERENCES accounts(id),expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS ledger(seq INTEGER PRIMARY KEY AUTOINCREMENT,account TEXT NOT NULL REFERENCES accounts(id),operation TEXT NOT NULL,kind TEXT NOT NULL,available_delta INTEGER NOT NULL,reserved_delta INTEGER NOT NULL,available_after INTEGER NOT NULL,reserved_after INTEGER NOT NULL,created INTEGER NOT NULL,UNIQUE(operation,kind))',
  "CREATE TRIGGER IF NOT EXISTS ledger_no_update BEFORE UPDATE ON ledger BEGIN SELECT RAISE(ABORT,'ledger append only'); END",
  "CREATE TRIGGER IF NOT EXISTS ledger_no_delete BEFORE DELETE ON ledger BEGIN SELECT RAISE(ABORT,'ledger append only'); END",
  'CREATE TABLE IF NOT EXISTS commitments(id TEXT PRIMARY KEY,account TEXT NOT NULL REFERENCES accounts(id),mode TEXT NOT NULL,nonce INTEGER NOT NULL,seed TEXT NOT NULL,hash TEXT NOT NULL,rules_hash TEXT NOT NULL,used INTEGER NOT NULL DEFAULT 0,UNIQUE(account,nonce))',
  'CREATE UNIQUE INDEX IF NOT EXISTS one_commit_per_mode ON commitments(account,mode) WHERE used=0',
  'CREATE TABLE IF NOT EXISTS requests(account TEXT NOT NULL REFERENCES accounts(id),kind TEXT NOT NULL,key TEXT NOT NULL,payload TEXT NOT NULL,response TEXT NOT NULL,PRIMARY KEY(account,kind,key))',
  "CREATE TABLE IF NOT EXISTS payouts(id TEXT PRIMARY KEY,account TEXT NOT NULL REFERENCES accounts(id),amount INTEGER NOT NULL CHECK(amount>=500),status TEXT NOT NULL CHECK(status IN ('PENDING_SIMULATION','SIMULATED_SETTLED')),created INTEGER NOT NULL,resolved INTEGER)",
  'CREATE INDEX IF NOT EXISTS due_payouts ON payouts(status,created)',
  'CREATE TABLE IF NOT EXISTS play_guard(account TEXT PRIMARY KEY REFERENCES accounts(id),day TEXT NOT NULL,wagered INTEGER NOT NULL,won INTEGER NOT NULL,spins INTEGER NOT NULL,loss_cap INTEGER NOT NULL,cap_next INTEGER,cap_next_at INTEGER,check_at INTEGER NOT NULL,session_start INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY,start INTEGER NOT NULL,n INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS machine_funds(id INTEGER PRIMARY KEY CHECK(id=1),operational INTEGER NOT NULL CHECK(operational>=0),prize INTEGER NOT NULL CHECK(prize>=0),progressive INTEGER NOT NULL CHECK(progressive>=0),wagered INTEGER NOT NULL CHECK(wagered>=0),paid INTEGER NOT NULL CHECK(paid>=0))',
  'CREATE TABLE IF NOT EXISTS machine_journal(spin_id TEXT PRIMARY KEY,mode TEXT NOT NULL,wager INTEGER NOT NULL,paid INTEGER NOT NULL,operational_delta INTEGER NOT NULL,prize_delta INTEGER NOT NULL,progressive_delta INTEGER NOT NULL,created INTEGER NOT NULL)',
  "CREATE TRIGGER IF NOT EXISTS machine_journal_no_update BEFORE UPDATE ON machine_journal BEGIN SELECT RAISE(ABORT,'journal append only'); END",
  "CREATE TRIGGER IF NOT EXISTS machine_journal_no_delete BEFORE DELETE ON machine_journal BEGIN SELECT RAISE(ABORT,'journal append only'); END",
  "CREATE TABLE IF NOT EXISTS oracle_journal(seq INTEGER PRIMARY KEY AUTOINCREMENT,spin_id TEXT NOT NULL UNIQUE REFERENCES machine_journal(spin_id),mode TEXT NOT NULL,wager_hundredths INTEGER NOT NULL CHECK(wager_hundredths>0),contribution_hundredths INTEGER NOT NULL CHECK(contribution_hundredths>0),pool_before INTEGER NOT NULL CHECK(pool_before>=0),award_hundredths INTEGER NOT NULL CHECK(award_hundredths>=0),pool_after INTEGER NOT NULL CHECK(pool_after>=0),triggered INTEGER NOT NULL CHECK(triggered IN (0,1)),created INTEGER NOT NULL,CHECK(pool_before+contribution_hundredths-award_hundredths=pool_after))",
  "CREATE TRIGGER IF NOT EXISTS oracle_journal_no_update BEFORE UPDATE ON oracle_journal BEGIN SELECT RAISE(ABORT,'oracle journal append only'); END",
  "CREATE TRIGGER IF NOT EXISTS oracle_journal_no_delete BEFORE DELETE ON oracle_journal BEGIN SELECT RAISE(ABORT,'oracle journal append only'); END",
  "CREATE TABLE IF NOT EXISTS oracle_observer(id INTEGER PRIMARY KEY CHECK(id=1),seq INTEGER NOT NULL,observed INTEGER NOT NULL,status TEXT NOT NULL,axiom0 TEXT NOT NULL,ollama TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS cabinet_settings(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL CHECK(revision>=1),settings_json TEXT NOT NULL,changed INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS settings_journal(revision INTEGER PRIMARY KEY,operation TEXT NOT NULL UNIQUE,settings_json TEXT NOT NULL,changed INTEGER NOT NULL)",
  "CREATE TRIGGER IF NOT EXISTS settings_journal_no_update BEFORE UPDATE ON settings_journal BEGIN SELECT RAISE(ABORT,'settings journal append only'); END",
  "CREATE TRIGGER IF NOT EXISTS settings_journal_no_delete BEFORE DELETE ON settings_journal BEGIN SELECT RAISE(ABORT,'settings journal append only'); END",
  "CREATE TABLE IF NOT EXISTS operator_sweeps(key TEXT PRIMARY KEY,amount INTEGER NOT NULL CHECK(amount>0),receipt TEXT NOT NULL UNIQUE,created INTEGER NOT NULL)",
  "CREATE TRIGGER IF NOT EXISTS operator_sweeps_no_update BEFORE UPDATE ON operator_sweeps BEGIN SELECT RAISE(ABORT,'sweeps append only'); END",
  "CREATE TRIGGER IF NOT EXISTS operator_sweeps_no_delete BEFORE DELETE ON operator_sweeps BEGIN SELECT RAISE(ABORT,'sweeps append only'); END"
  ];
  for(const statement of [...schema,...NODE_SCHEMA])this.db.exec(statement);
  this.db.exec('INSERT OR IGNORE INTO machine_funds VALUES(1,0,?,0,0,0)',INITIAL_RESERVE);
  this.casino=new Casino(this.db,(bucket,max)=>this.limit(bucket,max),this.mediaBucket);
  this.stage=new StageQueue(this.db);
  this.cityScreen=new CityScreen(this.db);
  this.db.tx(()=>{const initial=JSON.stringify(DEFAULT_SETTINGS),t=NOW();
   this.db.exec('INSERT OR IGNORE INTO cabinet_settings VALUES(1,1,?,?)',initial,t);
   this.db.exec('INSERT OR IGNORE INTO settings_journal SELECT revision,?,settings_json,changed FROM cabinet_settings WHERE revision=1','initial-settings');
  });
  // Upgrade only untouched factory cabinets. Preserve every operator revision.
  const prior=this.settings();
  if(prior.revision===1&&JSON.stringify(prior.settings)===JSON.stringify({...DEFAULT_SETTINGS,enabledGames:['classic','single','five'],voiceEnabled:false,announcement:'wins'})){
   this.saveSettings('ezmerelda-default-v1',{revision:1,settings:{...DEFAULT_SETTINGS}});
  }
  // Blueback Royale (flagship, exact RTP 97.50%) is offered once to every cabinet, journaled under its own key.
  // Only cabinets that have never seen it (no journal entry mentions royale); an operator who turns it off keeps it off.
  const now=this.settings();
  if(!this.one("SELECT revision FROM settings_journal WHERE settings_json LIKE '%\"royale\"%' LIMIT 1")&&!now.settings.enabledGames.includes('royale')&&now.settings.enabledGames.length<4)
   this.saveSettings('royale-flagship-v1',{revision:now.revision,settings:{...now.settings,enabledGames:[...now.settings.enabledGames,'royale']}});
 }
 one(sql:string,...args:any[]){return this.db.exec(sql,...args)[0];}
 settings(){const row=this.one('SELECT * FROM cabinet_settings WHERE id=1');const settings=JSON.parse(row.settings_json);ensure(validateSettings(settings),503,'Cabinet settings invalid');return {revision:row.revision,settings,changed:row.changed};}
 accepts(mode:Mode){const {settings}=this.settings();ensure(!settings.paused,423,'Cabinet paused by operator');ensure(settings.enabledGames.includes(mode),409,'Game mode unavailable');}
 saveSettings(k:string,data:any){
  keys(data,['revision','settings']);const revision=integer(data.revision,1,Number.MAX_SAFE_INTEGER-1);
  ensure(validateSettings(data.settings),400,'Invalid cabinet settings');
  // Canonical key order gives stable idempotency across JSON serializers.
  const json=JSON.stringify(Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map(key=>[key,data.settings[key]])));
  return this.db.tx(()=>{
    const old=this.one('SELECT revision,settings_json,changed FROM settings_journal WHERE operation=?',k);
    if(old){ensure(old.revision===revision+1&&old.settings_json===json,409,'Settings request key already used');return {revision:old.revision,settings:JSON.parse(old.settings_json),changed:old.changed};}
    const current=this.settings();ensure(current.revision===revision,409,'Settings changed; reload before saving');
    const t=NOW();
    this.db.exec('UPDATE cabinet_settings SET revision=?,settings_json=?,changed=? WHERE id=1',revision+1,json,t);
    this.db.exec('INSERT INTO settings_journal VALUES(?,?,?,?)',revision+1,k,json,t);
    return this.settings();
  });
 }
 account(id:string){const a=this.one('SELECT * FROM accounts WHERE id=?',id);ensure(a,401,'Session not found');return a;}
 /** Buckets hit by ordinary polling count in memory: one database write per poll used up the day's rows and took every table down (Dec 23, 2026).
  *  Sign-in, new sessions, pairing, spins, oracle and admin limits stay in the database, so they survive the object going to sleep. */
 polls=new Map<string,{start:number,n:number}>();
 limit(bucket:string,max:number){
  if(/^(stage|account|arcade-user):/.test(bucket)){const t=NOW();if(this.polls.size>5000)for(const [k,v] of this.polls)if(t-v.start>=60)this.polls.delete(k);const p=this.polls.get(bucket);if(!p||t-p.start>=60){this.polls.set(bucket,{start:t,n:1});return;}ensure(p.n<max,429,'Rate limit reached');p.n++;return;}
  this.db.tx(()=>{const t=NOW();this.db.exec('DELETE FROM limits WHERE start<?',t-120);const row=this.one('SELECT * FROM limits WHERE bucket=?',bucket);if(!row||t-row.start>=60)this.db.exec('INSERT INTO limits VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET start=excluded.start,n=1',bucket,t);else{ensure(row.n<max,429,'Rate limit reached');this.db.exec('UPDATE limits SET n=n+1 WHERE bucket=?',bucket);}});
 }
 move(id:string,op:string,kind:string,delta:number,hold:number){
  const a=this.account(id),available=a.available+delta,reserved=a.reserved+hold;
  ensure(Number.isSafeInteger(available)&&Number.isSafeInteger(reserved)&&available>=0&&reserved>=0&&available+reserved<=MAX,409,'Balance or credit limit');
  this.db.exec('UPDATE accounts SET available=?,reserved=? WHERE id=?',available,reserved,id);
  this.db.exec('INSERT INTO ledger(account,operation,kind,available_delta,reserved_delta,available_after,reserved_after,created) VALUES(?,?,?,?,?,?,?,?)',id,op,kind,delta,hold,available,reserved,NOW());
  return {availableCredits:available,reservedCredits:reserved};
 }
 replay(id:string,kind:string,key:string,payload:string){const existing=this.one('SELECT payload,response FROM requests WHERE account=? AND kind=? AND key=?',id,kind,key);if(!existing)return null;ensure(existing.payload===payload,409,'Idempotency key reused with different input');return JSON.parse(existing.response);}
 remember(id:string,kind:string,key:string,payload:string,response:any){this.db.exec('INSERT INTO requests VALUES(?,?,?,?,?)',id,kind,key,payload,JSON.stringify(response));return response;}
 async sessionId(req:Request){
  const raw=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('axiom_session='))?.slice(14);
  if(!raw||!SEED.test(raw))return null;
  return this.one('SELECT account FROM sessions WHERE token_hash=? AND expires>?',await sha256(raw),NOW())?.account||null;
 }
 async newSession(req:Request){
  const active=await this.sessionId(req);if(active)return reply({mode:MODE,account:active});
  const ip=req.headers.get('CF-Connecting-IP')||'local';this.limit('new:'+await sha256(ip),5);this.limit('new:global',100);
  const id='player-'+crypto.randomUUID(),raw=freshSeed(),hashed=await sha256(raw);
  this.db.tx(()=>{this.db.exec('DELETE FROM sessions WHERE expires<=?',NOW());this.db.exec('INSERT INTO accounts VALUES(?,0,0,0)',id);this.move(id,crypto.randomUUID(),'GRANT',1000,0);this.db.exec('INSERT INTO sessions VALUES(?,?,?)',hashed,id,NOW()+604800);});
  return reply({mode:MODE,account:id},201,{'Set-Cookie':'axiom_session='+raw+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800'+(new URL(req.url).protocol==='https:'?'; Secure':'')});
 }
 async commit(id:string,game:Mode){
  this.accepts(game);
  const seed=freshSeed(),hash=await sha256(fromHex(seed)),rh=await rulesHash(game);
  return this.db.tx(()=>{
   this.accepts(game);
   const old=this.one('SELECT * FROM commitments WHERE account=? AND mode=? AND used=0',id,game);
   if(old&&old.rules_hash===rh)return {commitmentId:old.id,serverSeedHash:old.hash,nonce:old.nonce,rulesHash:old.rules_hash,mode:game};
   // Retire unused commitments for older rules; accepted receipts still replay.
   if(old)this.db.exec('UPDATE commitments SET used=1 WHERE id=?',old.id);
   const a=this.account(id),nonce=a.nonce+1,commitmentId=crypto.randomUUID();ensure(Number.isSafeInteger(nonce),409,'Nonce limit');
   this.db.exec('UPDATE accounts SET nonce=? WHERE id=?',nonce,id);
   this.db.exec('INSERT INTO commitments VALUES(?,?,?,?,?,?,?,0)',commitmentId,id,game,nonce,seed,hash,rh);
   return {commitmentId,serverSeedHash:hash,nonce,rulesHash:rh,mode:game};
  });
 }
 guardRow(id:string){
  const t=NOW(),day=UTC_DAY(t);let g=this.one('SELECT * FROM play_guard WHERE account=?',id);
  if(!g){this.db.exec('INSERT INTO play_guard VALUES(?,?,0,0,0,?,NULL,NULL,?,?)',id,day,PLAY_GUARD.defaultLossCap,t+PLAY_GUARD.realityCheckSec,t);g=this.one('SELECT * FROM play_guard WHERE account=?',id);}
  if(g.day!==day){this.db.exec('UPDATE play_guard SET day=?,wagered=0,won=0,spins=0 WHERE account=?',day,id);g={...g,day,wagered:0,won:0,spins:0};}
  if(g.cap_next!==null&&g.cap_next_at<=t){this.db.exec('UPDATE play_guard SET loss_cap=?,cap_next=NULL,cap_next_at=NULL WHERE account=?',g.cap_next,id);g={...g,loss_cap:g.cap_next,cap_next:null,cap_next_at:null};}
  return g;
 }
 limitsView(id:string){return this.db.tx(()=>this.limitsNow(id))}
 limitsNow(id:string){{const g=this.guardRow(id),t=NOW();return {mode:MODE,day:g.day,wageredToday:g.wagered,wonToday:g.won,netLossToday:Math.max(0,g.wagered-g.won),spinsToday:g.spins,
  dailyLossCap:g.loss_cap,pendingLossCap:g.cap_next,pendingLossCapAt:g.cap_next_at,nextRealityCheckAt:g.check_at,realityCheckDue:t>=g.check_at,playingMinutes:Math.floor((t-g.session_start)/60),policy:PLAY_GUARD,enforcedBy:'server'}}}
 setLossCap(id:string,cap:number){return this.db.tx(()=>{const g=this.guardRow(id),t=NOW();
  if(cap<=g.loss_cap)this.db.exec('UPDATE play_guard SET loss_cap=?,cap_next=NULL,cap_next_at=NULL WHERE account=?',cap,id); // lowering: right away
  else this.db.exec('UPDATE play_guard SET cap_next=?,cap_next_at=? WHERE account=?',cap,t+PLAY_GUARD.raiseDelaySec,id);    // raising: after a 24 h cool-off
  return this.limitsNow(id)})}
 realityAck(id:string){return this.db.tx(()=>{this.guardRow(id);this.db.exec('UPDATE play_guard SET check_at=? WHERE account=?',NOW()+PLAY_GUARD.realityCheckSec,id);return this.limitsNow(id)})}
 async play(id:string,k:string,data:any,nodeId?:string){
  keys(data,['mode','betPerLine','clientSeed','commitmentId']);
  const game=mode(data.mode),bet=integer(data.betPerLine,1,Math.floor(100/RULES[game].lines.length));
  ensure(typeof data.clientSeed==='string'&&SEED.test(data.clientSeed)&&typeof data.commitmentId==='string'&&KEY.test(data.commitmentId),400,'Invalid seed or commitment');
  const payload=JSON.stringify([game,bet,data.clientSeed,data.commitmentId]),replay=this.replay(id,'SPIN',k,payload);if(replay)return replay;
  this.accepts(game);
  this.limit('spins:'+id,PLAY_GUARD.spinsPerMinute);
  const c=this.one('SELECT * FROM commitments WHERE id=? AND account=? AND mode=?',data.commitmentId,id,game);ensure(c&&!c.used,409,'Commitment missing or already used');
  const outcome=await spin(game,c.seed,data.clientSeed,c.nonce,bet);
  ensure(outcome.proof.serverSeedHash===c.hash&&outcome.proof.rulesHash===c.rules_hash,409,'Engine rules changed; commitment requires review');
  return this.db.tx(()=>{
   const prior=this.replay(id,'SPIN',k,payload);if(prior)return prior;
   this.accepts(game);
   const current=this.one('SELECT used FROM commitments WHERE id=? AND account=?',c.id,id);ensure(current&&!current.used,409,'Commitment already consumed');
   const a=this.account(id);ensure(a.available>=outcome.totalBet,409,'Insufficient credits');
   const g=this.guardRow(id),tNow=NOW();
   ensure(tNow<g.check_at,428,'Reality check: you have been playing a while. Review your session to keep playing.');
   ensure(g.wagered-g.won+outcome.totalBet<=g.loss_cap,409,'Daily practice loss limit reached ('+g.loss_cap+' credits). It resets at midnight UTC.');
   // Guard the maximum possible win independently of the chosen outcome.
   const maxMultiplier=Math.max(...RULES[game].symbols.flatMap(s=>[s.payout3,s.payout4,s.payout5]));
   const maxLiability=100*bet*RULES[game].lines.length*maxMultiplier;
   const wager=outcome.totalBet*100,basePaid=outcome.totalWin*100,operational=outcome.totalBet*OPERATIONAL_RATES[game],progressive=outcome.totalBet*PROGRESSIVE_RATE,contribution=wager-operational-progressive;
   const funds=this.one('SELECT * FROM machine_funds WHERE id=1');
   const progressiveBefore=funds.progressive,availablePool=progressiveBefore+progressive;
   ensure(Number.isSafeInteger(availablePool),409,'Progressive accounting limit');
   // Eligibility is fixed in the committed rules. Validate largest possible award before settlement,
   // never lower awards or alter odds according to the player balance or reserve.
   const maxProgressive=game==='classic'?Math.floor(availablePool/100):0;
   ensure(a.available+a.reserved-outcome.totalBet+bet*RULES[game].lines.length*maxMultiplier+maxProgressive<=MAX,409,'Balance ceiling');
   ensure(funds.prize+contribution>=maxLiability,409,'Machine prize reserve unavailable; wager not accepted');
   const progressiveWin=outcome.bonusTriggered?maxProgressive:0;
   const award=100*progressiveWin,paid=basePaid+award,progressiveAfter=availablePool-award;
   const totalAward=outcome.totalWin+progressiveWin;
   ensure([funds.wagered+wager,funds.paid+paid,funds.operational+operational,progressiveAfter,funds.prize+contribution-basePaid].every(Number.isSafeInteger),409,'Machine accounting limit');
   const spinId=crypto.randomUUID(),created=NOW();
   this.db.exec('UPDATE machine_funds SET operational=operational+?,progressive=?,prize=prize+?,wagered=wagered+?,paid=paid+? WHERE id=1',operational,progressiveAfter,contribution-basePaid,wager,paid);
   this.db.exec('INSERT INTO machine_journal VALUES(?,?,?,?,?,?,?,?)',spinId,game,wager,paid,operational,contribution-basePaid,progressive-award,created);
   this.db.exec('INSERT INTO oracle_journal(spin_id,mode,wager_hundredths,contribution_hundredths,pool_before,award_hundredths,pool_after,triggered,created) VALUES(?,?,?,?,?,?,?,?,?)',spinId,game,wager,progressive,progressiveBefore,award,progressiveAfter,outcome.bonusTriggered?1:0,created);
   if(nodeId&&this.one('SELECT id FROM fleet_nodes WHERE id=? AND revoked=0',nodeId))this.db.exec('INSERT INTO fleet_spins VALUES(?,?)',spinId,nodeId);
   const oracleSeq=this.one('SELECT seq FROM oracle_journal WHERE spin_id=?',spinId).seq;
   let balance=this.move(id,spinId,'BET',-outcome.totalBet,0);
   if(outcome.totalWin)balance=this.move(id,spinId,'WIN',outcome.totalWin,0);
   if(progressiveWin)balance=this.move(id,spinId,'PROGRESSIVE_WIN',progressiveWin,0);
   this.db.exec('UPDATE commitments SET used=1 WHERE id=?',c.id);
   this.db.exec('UPDATE play_guard SET wagered=wagered+?,won=won+?,spins=spins+1 WHERE account=?',outcome.totalBet,totalAward,id);
   return this.remember(id,'SPIN',k,payload,{mode:MODE,game,spinId,commitmentId:c.id,...outcome,progressiveWin,totalAward,oracle:{account:this.oracleAccount,seq:oracleSeq,poolBeforeHundredths:progressiveBefore,contributionHundredths:progressive,awardHundredths:award,poolAfterHundredths:progressiveAfter},...balance});
  });
 }
 add(id:string,k:string,amount:number){
  return this.db.tx(()=>{const payload=JSON.stringify([amount]),old=this.replay(id,'ADD',k,payload);if(old)return old;const op=crypto.randomUUID();return this.remember(id,'ADD',k,payload,{...this.move(id,op,'DEMO_ADD',amount,0),mode:MODE,realMoneyTransferred:false});});
 }
 payout(id:string,k:string,amount:number){
  return this.db.tx(()=>{const payload=JSON.stringify([amount]),old=this.replay(id,'PAYOUT',k,payload);if(old)return old;const payoutId=crypto.randomUUID();const balance=this.move(id,payoutId,'HOLD',-amount,amount);
   this.db.exec("INSERT INTO payouts VALUES(?,?,?,'PENDING_SIMULATION',?,NULL)",payoutId,id,amount,NOW());
   return this.remember(id,'PAYOUT',k,payload,{mode:MODE,payoutId,status:'PENDING_SIMULATION',amountCredits:amount,...balance,realMoneyTransferred:false});});
 }
 settleDue(){return this.db.tx(()=>{const rows=this.db.exec("SELECT * FROM payouts WHERE status='PENDING_SIMULATION' AND created<=? LIMIT 50",NOW()-4);for(const p of rows){this.move(p.account,p.id,'SIMULATED_SETTLEMENT',0,-p.amount);this.db.exec("UPDATE payouts SET status='SIMULATED_SETTLED',resolved=? WHERE id=?",NOW(),p.id);}return rows.length;});}
 pending(){return Boolean(this.one("SELECT id FROM payouts WHERE status='PENDING_SIMULATION' LIMIT 1"));}
 audit(){
  const playerOk=this.db.exec("SELECT a.id FROM accounts a LEFT JOIN ledger l ON a.id=l.account GROUP BY a.id HAVING a.available<>COALESCE(SUM(l.available_delta),0) OR a.reserved<>COALESCE(SUM(l.reserved_delta),0) OR a.reserved<>(SELECT COALESCE(SUM(p.amount),0) FROM payouts p WHERE p.account=a.id AND p.status='PENDING_SIMULATION')").length===0;
  const f=this.one('SELECT * FROM machine_funds WHERE id=1'),j=this.one('SELECT COALESCE(SUM(wager),0) AS wagered,COALESCE(SUM(paid),0) AS paid,COALESCE(SUM(operational_delta),0) AS operational,COALESCE(SUM(progressive_delta),0) AS progressive,COALESCE(SUM(prize_delta),0) AS prize FROM machine_journal');
  const swept=this.one('SELECT COALESCE(SUM(amount),0) AS n FROM operator_sweeps').n;
  const oracle=this.one('SELECT COALESCE(SUM(contribution_hundredths-award_hundredths),0) AS n FROM oracle_journal');
  const oracleErrors=this.one("SELECT COUNT(*) AS n FROM oracle_journal o LEFT JOIN machine_journal j ON o.spin_id=j.spin_id LEFT JOIN oracle_journal prev ON prev.seq=o.seq-1 WHERE j.spin_id IS NULL OR (o.seq>1 AND prev.seq IS NULL) OR o.pool_before<>COALESCE(prev.pool_after,0) OR o.contribution_hundredths*100<>o.wager_hundredths OR j.wager<>o.wager_hundredths OR j.mode<>o.mode OR j.progressive_delta<>o.contribution_hundredths-o.award_hundredths OR o.award_hundredths>j.paid OR (o.triggered=1 AND (o.mode<>'classic' OR o.award_hundredths<>(o.pool_before+o.contribution_hundredths)-(o.pool_before+o.contribution_hundredths)%100)) OR (o.triggered=0 AND o.award_hundredths<>0)").n;
  const missing=this.one('SELECT COUNT(*) AS n FROM machine_journal j LEFT JOIN oracle_journal o ON o.spin_id=j.spin_id WHERE o.spin_id IS NULL AND j.progressive_delta<>0').n;
  const current=this.one('SELECT * FROM cabinet_settings WHERE id=1'),last=this.one('SELECT * FROM settings_journal ORDER BY revision DESC LIMIT 1');
  const settingsOk=last&&current.revision===last.revision&&current.settings_json===last.settings_json&&this.one('SELECT COUNT(*) AS n FROM settings_journal').n===current.revision;
  const awardMismatch=this.one("SELECT COUNT(*) AS n FROM oracle_journal o WHERE o.award_hundredths<>100*COALESCE((SELECT SUM(l.available_delta) FROM ledger l WHERE l.operation=o.spin_id AND l.kind='PROGRESSIVE_WIN'),0)").n;
  return settingsOk && awardMismatch===0 && oracleErrors===0 && missing===0 && f.progressive===oracle.n && playerOk && f.wagered===j.wagered && f.paid===j.paid && f.operational+swept===j.operational && f.progressive===j.progressive && f.prize===INITIAL_RESERVE+j.prize && f.operational+f.prize+f.progressive+swept===INITIAL_RESERVE+f.wagered-f.paid;
 }
 async nodeAuth(req:Request,kind:'browser'|'agent'){
  const raw=kind==='agent'?req.headers.get('authorization')?.replace(/^Bearer /,''):req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('axiom_node='))?.slice(11);
  if(!raw||!SEED.test(raw))return null;
  const col=kind==='browser'?'browser_token':'agent_token';
  return this.one('SELECT * FROM fleet_nodes WHERE '+col+'=? AND revoked=0',await sha256(raw))||null;
 }
 async pairNode(req:Request){
  const data=await readBody(req);keys(data,['code','kind']);ensure(data.kind==='browser'||data.kind==='agent',400,'Invalid node kind');
  // Browser pairing is same-origin only, enforced here in the handler as well as at the router. The Pi agent kind authenticates with its Bearer token server-to-server and is not origin-gated.
  if(data.kind==='browser')ensure(req.headers.get('origin')===new URL(req.url).origin,403,'Same-origin request required');
  ensure(typeof data.code==='string'&&SEED.test(data.code),400,'Invalid pairing code');
  // Pairing attempts are limited per source, so a junk burst from one address cannot lock out legitimate pairing; the global bucket remains only as a high backstop.
  const ip=req.headers.get('CF-Connecting-IP')||'local';this.limit('fleet-pair:'+await sha256(ip),30);this.limit('fleet-pair:global',300);
  const hash=await sha256(data.code),raw=freshSeed(),hashed=await sha256(raw),kind=data.kind as 'browser'|'agent',col=kind==='browser'?'browser_pair':'agent_pair',token=kind==='browser'?'browser_token':'agent_token';
  const found=this.db.tx(()=>{const n=this.one('SELECT * FROM fleet_nodes WHERE '+col+'=? AND revoked=0 AND pair_expires>=?',hash,NOW());ensure(n,401,'Pairing code invalid or expired');this.db.exec('UPDATE fleet_nodes SET '+col+'=NULL,'+token+'=? WHERE id=?',hashed,n.id);return n;});
  return kind==='agent'?reply({nodeId:found.id,label:found.label,token:raw}):reply({nodeId:found.id,label:found.label},200,{'Set-Cookie':'axiom_node='+raw+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000'+(new URL(req.url).protocol==='https:'?'; Secure':'')});
 }
 async heartbeat(req:Request){
  const kind=req.headers.has('authorization')?'agent':'browser';const node=await this.nodeAuth(req,kind);ensure(node,401,'Node not enrolled');
  this.limit('node:'+node.id+':'+kind,12);
  const data=await readBody(req);ensure(telemetryValid(data,kind),400,'Invalid telemetry');
  const t=NOW(),json=JSON.stringify(data);
  return reply(this.db.tx(()=>{
   const fresh=this.one('SELECT * FROM fleet_nodes WHERE id=? AND revoked=0',node.id);ensure(fresh,401,'Node revoked');
   if(kind==='browser'){
    const applied=data.release===RELEASE&&data.appliedEpoch===fresh.ota_epoch?data.appliedEpoch:fresh.ota_applied;
    this.db.exec('UPDATE fleet_nodes SET browser_seen=?,browser_telemetry=?,ota_applied=? WHERE id=?',t,json,applied,node.id);
   }else this.db.exec('UPDATE fleet_nodes SET agent_seen=?,agent_telemetry=? WHERE id=?',t,json,node.id);
   this.db.exec('INSERT INTO fleet_samples(node_id,kind,reported,telemetry) VALUES(?,?,?,?)',node.id,kind,t,json);
   // Latest status remains indefinitely; granular raw samples are kept for seven days.
   this.db.exec('DELETE FROM fleet_samples WHERE reported<?',t-604800);
   return {nodeId:node.id,label:node.label,release:RELEASE,otaEpoch:fresh.ota_epoch,settingsRevision:this.settings().revision,mode:MODE};
  }));
 }
 async newNode(req:Request){
  const data=await readBody(req);keys(data,['label']);ensure(typeof data.label==='string'&&/^[A-Za-z0-9 ._-]{1,60}$/.test(data.label.trim()),400,'Invalid cabinet label');
  const id=crypto.randomUUID(),bp=freshSeed(),ap=freshSeed(),bh=await sha256(bp),ah=await sha256(ap),expires=NOW()+600;
  this.db.tx(()=>{this.db.exec('INSERT INTO fleet_nodes(id,label,created,pair_expires,browser_pair,agent_pair) VALUES(?,?,?,?,?,?)',id,data.label.trim(),NOW(),expires,bh,ah);});
  return reply({nodeId:id,browserCode:bp,agentCode:ap,expires},201);
 }
 fleet(after:string=''){
  ensure(after===''||KEY.test(after),400,'Invalid fleet cursor');
  const rows=this.db.exec("WITH page AS (SELECT * FROM fleet_nodes WHERE id>? ORDER BY id LIMIT 51) SELECT n.id,n.label,n.created,n.browser_seen,n.agent_seen,n.browser_telemetry,n.agent_telemetry,n.ota_epoch,n.ota_applied,n.revoked,COUNT(s.spin_id) AS spins,COALESCE(SUM(j.wager),0) AS wageredHundredths,COALESCE(SUM(j.paid),0) AS paidHundredths,COALESCE(SUM(o.contribution_hundredths),0) AS oracleContributedHundredths FROM page n LEFT JOIN fleet_spins s ON s.node_id=n.id LEFT JOIN machine_journal j ON j.spin_id=s.spin_id LEFT JOIN oracle_journal o ON o.spin_id=s.spin_id GROUP BY n.id ORDER BY n.id",after);
  const more=rows.length>50,shown=rows.slice(0,50),now=NOW();
  const totals=this.one('SELECT COUNT(*) AS enrolled,COALESCE(SUM(CASE WHEN COALESCE(browser_seen,0)>? OR COALESCE(agent_seen,0)>? THEN 1 ELSE 0 END),0) AS online FROM fleet_nodes WHERE revoked=0',now-90,now-90);
  return {release:RELEASE,serverTime:now,totals,nextCursor:more?shown[shown.length-1].id:null,nodes:shown.map(n=>({...n,browser_telemetry:n.browser_telemetry?JSON.parse(n.browser_telemetry):null,agent_telemetry:n.agent_telemetry?JSON.parse(n.agent_telemetry):null})),unassigned:this.one('SELECT COUNT(*) AS spins,COALESCE(SUM(j.wager),0) AS wageredHundredths,COALESCE(SUM(j.paid),0) AS paidHundredths FROM machine_journal j LEFT JOIN fleet_spins s ON j.spin_id=s.spin_id WHERE s.spin_id IS NULL')};
 }
 fleetCommand(k:string,data:any){
  keys(data,['nodeId','command']);ensure(typeof data.nodeId==='string'&&KEY.test(data.nodeId)&&['ota','revoke'].includes(data.command),400,'Invalid fleet command');
  return this.db.tx(()=>{const old=this.one('SELECT * FROM fleet_commands WHERE key=?',k);if(old){ensure(old.node_id===data.nodeId&&old.kind===data.command,409,'Command key reused');return {nodeId:old.node_id,command:old.kind,otaEpoch:old.epoch};}
   const n=this.one('SELECT * FROM fleet_nodes WHERE id=? AND revoked=0',data.nodeId);ensure(n,404,'Node unavailable');const epoch=n.ota_epoch+(data.command==='ota'?1:0);ensure(Number.isSafeInteger(epoch),409,'OTA limit');
   if(data.command==='ota')this.db.exec('UPDATE fleet_nodes SET ota_epoch=? WHERE id=?',epoch,n.id);
   else this.db.exec('UPDATE fleet_nodes SET revoked=1,browser_pair=NULL,agent_pair=NULL,browser_token=NULL,agent_token=NULL WHERE id=?',n.id);
   this.db.exec('INSERT INTO fleet_commands VALUES(?,?,?,?,?)',k,n.id,data.command,NOW(),epoch);return {nodeId:n.id,command:data.command,otaEpoch:epoch};
  });
 }
 async oracleFeed(req:Request){
  const {readKey,signingKey,peerWalletAddress}=this.oracle,raw=req.headers.get('x-oracle-key')||'';
  ensure(strong(readKey)&&strong(signingKey)&&raw.length<=512,401,'Oracle feed disabled or unauthorized');
  const received=await sha256(raw),expected=await sha256(readKey!);let mismatch=0;for(let i=0;i<expected.length;i++)mismatch|=expected.charCodeAt(i)^received.charCodeAt(i);ensure(mismatch===0,401,'Unauthorized');
  this.limit('oracle',120);
  const route=new URL(req.url).pathname;
  if(route==='/api/oracle/heartbeat'){
   ensure(req.method==='POST'&&req.headers.get('origin')===new URL(req.url).origin,403,'Same-origin Oracle report required');
   const d=await readBody(req);keys(d,['seq','status','axiom0Reachability','ollamaReachability']); /* reachability only: no AXIOM0 verdict is consumed */
   const seq=integer(d.seq,0,Number.MAX_SAFE_INTEGER);
   ensure(['VERIFIED','CATCHING_UP','REVIEW'].includes(d.status)&&['REACHABLE','UNKNOWN'].includes(d.axiom0Reachability)&&['REACHABLE','UNKNOWN'].includes(d.ollamaReachability),400,'Invalid observer status');
   const head=this.one('SELECT COALESCE(MAX(seq),0) AS n FROM oracle_journal').n;ensure(seq<=head,409,'Observer cursor ahead of ledger');
   this.db.exec('INSERT INTO oracle_observer VALUES(1,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET seq=excluded.seq,observed=excluded.observed,status=excluded.status,axiom0=excluded.axiom0,ollama=excluded.ollama',seq,NOW(),d.status,d.axiom0Reachability,d.ollamaReachability);
   return reply({recorded:true});
  }
  ensure(req.method==='GET',405,'Read-only Oracle feed');
  const url=new URL(req.url),after=integer(Number(url.searchParams.get('after')??'0'),0,Number.MAX_SAFE_INTEGER);
  const nonce=url.searchParams.get('nonce')||'';ensure(SEED.test(nonce),400,'Fresh request nonce required');
  // Capture a consistent page and high-water mark inside the same database transaction.
  const snapshot=this.db.tx(()=>{
   const head=this.one('SELECT COALESCE(MAX(seq),0) AS n FROM oracle_journal').n;
   ensure(after<=head,409,'Oracle cursor ahead of ledger');
   const rows=this.db.exec('SELECT * FROM oracle_journal WHERE seq>? ORDER BY seq LIMIT 100',after);
   const funds=this.one('SELECT * FROM machine_funds WHERE id=1');
   return {head,rows,poolHundredths:funds.progressive,auditPassed:this.audit()};
  });
  const peerWalletFingerprint=peerWalletAddress?await sha256('base:'+peerWalletAddress.toLowerCase()):null;
  const payload=JSON.stringify({version:'oracle-feed-v1',mode:MODE,account:this.oracleAccount,peerWalletFingerprint,nonce,issuedAt:NOW(),after,policy:PROGRESSIVE_POLICY,...snapshot});
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(signingKey!),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=hex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(payload)));
  return reply({payload,signature,algorithm:'HMAC-SHA256'});
 }
 async admin(req:Request,path:string){
  const raw=req.headers.get('x-admin-key')||'';
  ensure(this.adminKey&&raw.length<=512,401,'Admin access disabled or unauthorized');
  const expected=await sha256(this.adminKey!),received=await sha256(raw);let mismatch=0;for(let i=0;i<expected.length;i++)mismatch|=expected.charCodeAt(i)^received.charCodeAt(i);ensure(mismatch===0,401,'Unauthorized');
  this.limit('admin',60);
  if(req.method==='POST'||req.method==='PUT')ensure(req.headers.get('origin')===new URL(req.url).origin,403,'Same-origin request required');
  if(req.method==='GET'&&path==='/api/admin/radio/queue')return reply(this.radio().adminView(NOW()));
  if(req.method==='POST'&&path==='/api/admin/radio/queue')return reply(this.radio().review(await readBody(req),NOW()));
  if(req.method==='GET'&&path==='/api/admin/stage/queue')return reply(this.stage.read());
  if(req.method==='PUT'&&path==='/api/admin/stage/queue'){try{return reply(this.stage.write(await readStageBody(req),NOW()));}catch(e){if(e instanceof StageFault)return reply({error:e.message},(e as any).status||400);throw e;}}
  if(req.method==='GET'&&path==='/api/admin/city-screen')return reply(this.cityScreen.read());
  if(req.method==='PUT'&&path==='/api/admin/city-screen'){try{return reply(this.cityScreen.write(await readStageBody(req),NOW()));}catch(e){if(e instanceof StageFault)return reply({error:e.message},(e as any).status||400);throw e;}}
  if(req.method==='GET'&&path==='/api/admin/fleet')return reply(this.fleet(new URL(req.url).searchParams.get('after')||''));
  if(req.method==='POST'&&path==='/api/admin/fleet/enroll')return await this.newNode(req);
  if(req.method==='POST'&&path==='/api/admin/fleet/command')return reply(this.fleetCommand(idem(req),await readBody(req)));
  if(req.method==='GET'&&path==='/api/admin/fleet/report'){
   const id=new URL(req.url).searchParams.get('node');ensure(id&&KEY.test(id),400,'Invalid node ID');
   const rows=this.db.exec('SELECT reported,kind,telemetry FROM fleet_samples WHERE node_id=? ORDER BY seq DESC LIMIT 500',id);
   return reply({nodeId:id,samples:rows.map(r=>({...r,telemetry:JSON.parse(r.telemetry)}))});
  }
  if(req.method==='GET'&&path==='/api/admin/settings')return reply(this.settings());
  if(req.method==='PUT'&&path==='/api/admin/settings')return reply(this.saveSettings(idem(req),await readBody(req)));
  if(req.method==='GET'&&path==='/api/admin/status'){
   const f=this.one('SELECT * FROM machine_funds WHERE id=1'),events=this.one('SELECT COUNT(*) AS n,COALESCE(SUM(contribution_hundredths),0) AS contributed,COALESCE(SUM(award_hundredths),0) AS awarded FROM oracle_journal');
   return reply({mode:MODE,configuration:this.settings(),vaults:f,auditPassed:this.audit(),baseMath:MATH,allocation:{operator:8,prize:91,oracle:1},oracle:{account:this.oracleAccount,readFeedConfigured:Boolean(this.oracle.readKey),peerWalletConfigured:Boolean(this.oracle.peerWalletAddress),walletConnectionVerified:false,realMoneyTransferred:false,observer:this.one('SELECT seq,observed,status,axiom0 AS axiom0Reachability,ollama AS ollamaReachability FROM oracle_observer WHERE id=1')||null,...events},payoutsPending:this.one("SELECT COUNT(*) AS n FROM payouts WHERE status='PENDING_SIMULATION'").n,changes:this.db.exec('SELECT revision,changed FROM settings_journal ORDER BY revision DESC LIMIT 10')});
  }
  if(req.method==='GET'&&path==='/api/admin/audit')return reply({mode:MODE,vaults:this.one('SELECT * FROM machine_funds WHERE id=1'),sweptHundredths:this.one('SELECT COALESCE(SUM(amount),0) AS n FROM operator_sweeps').n,auditPassed:this.audit()});
  if(req.method==='POST'&&path==='/api/admin/sweep-rake'){
   const k=idem(req),data=await readBody(req);keys(data,['amountHundredths']);const amount=integer(data.amountHundredths,1,Number.MAX_SAFE_INTEGER);
   return reply(this.db.tx(()=>{
    const old=this.one('SELECT * FROM operator_sweeps WHERE key=?',k);
    if(old){ensure(old.amount===amount,409,'Idempotency key reused with different sweep amount');return {mode:MODE,sweepReceipt:old.receipt,sweptHundredths:old.amount,realMoneyTransferred:false};}
    const vault=this.one('SELECT operational FROM machine_funds WHERE id=1');ensure(vault.operational>=amount,409,'Insufficient operator allocation');
    const receipt=crypto.randomUUID();this.db.exec('UPDATE machine_funds SET operational=operational-? WHERE id=1',amount);this.db.exec('INSERT INTO operator_sweeps VALUES(?,?,?,?)',k,amount,receipt,NOW());
    return {mode:MODE,sweepReceipt:receipt,sweptHundredths:amount,realMoneyTransferred:false};
   }));
  }
  return reply({error:'Not found'},404);
 }
 async fetch(req:Request){
  try{
   const path=new URL(req.url).pathname;
   if(path.startsWith('/casino/'))return await this.casino.fetch(req);
   if(path==='/api/oracle/events'||path==='/api/oracle/heartbeat')return await this.oracleFeed(req);
   if(path.startsWith('/api/admin/'))return await this.admin(req,path);
   if(req.method==='GET'&&path==='/cabinet-settings')return reply(this.settings());
   if(req.method==='GET'&&path==='/progressive-display'){const f=this.one('SELECT progressive FROM machine_funds WHERE id=1');return reply({mode:MODE,poolHundredths:f.progressive,policy:PROGRESSIVE_POLICY,paused:this.settings().settings.paused});}
   if(req.method==='GET'&&path==='/health')return reply({ok:true,mode:MODE});
   if(req.method==='GET'&&path==='/truth-ave/opening'){ // Ezmerelda (Ollama) picks one of Howard's approved openings; -1 = no model connected
    const u=new URL(req.url),n=Math.max(2,Math.min(64,Math.floor(Number(u.searchParams.get('n'))||0)));
    const moods=['cold','starving','restless','patient','hungry','silent','bleeding'],mood=moods[Math.floor(Math.random()*moods.length)];
    const pick=this.casino.opening?await this.casino.opening(n,mood):-1;
    return reply({pick,source:pick>=0?'ezmerelda':'shuffle'});
   }
   // Anonymous play-time totals (Truth Ave): per-browser random id, kept only as daily sums per game.
      if (req.method === "GET" && path === "/truth-ave/stats") {
        this.db.exec("CREATE TABLE IF NOT EXISTS play_sessions(sid TEXT PRIMARY KEY,game TEXT NOT NULL,day TEXT NOT NULL,seconds INTEGER NOT NULL DEFAULT 0,ret INTEGER NOT NULL DEFAULT 0)");
        this.db.exec("CREATE TABLE IF NOT EXISTS play_daily(game TEXT NOT NULL,day TEXT NOT NULL,sessions INTEGER NOT NULL DEFAULT 0,seconds INTEGER NOT NULL DEFAULT 0,returns_next_day INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(game,day))");
        const rows = this.db.exec("SELECT game,day,sessions,seconds,returns_next_day FROM play_daily ORDER BY day DESC,game LIMIT 120");
        return reply({ days: rows.map((r:any) => ({ game: r.game, day: r.day, sessions: r.sessions, minutes: Math.round(r.seconds / 60), nextDayReturns: r.returns_next_day })) });
      }
      if (req.method === "POST" && path === "/truth-ave/play") {
        ensure(req.headers.get("origin") === new URL(req.url).origin, 403, "Same-origin request required");
        const ip = req.headers.get("CF-Connecting-IP") || "local";
        this.limit("play:" + await sha256(ip), 120);
        const data = await readBody(req);
        ensure(data && typeof data === "object" && !Array.isArray(data), 400, "Invalid beacon");
        ensure(typeof data.sid === "string" && /^[a-z0-9-]{8,40}$/i.test(data.sid), 400, "Invalid session id");
        ensure(typeof data.game === "string" && /^[a-z0-9-]{2,24}$/.test(data.game), 400, "Invalid game");
        ensure(data.kind === "start" || data.kind === "beat" || data.kind === "end", 400, "Invalid beacon kind");
        ensure(data.returned_next_day === undefined || typeof data.returned_next_day === "boolean", 400, "Invalid return flag");
        const seconds = Number.isSafeInteger(data.seconds) ? Math.max(0, Math.min(86400, data.seconds)) : 0;
        const day = new Date(Date.now()).toISOString().slice(0, 10), key = data.game + ":" + data.sid, ret = data.returned_next_day === true ? 1 : 0;
        this.db.exec("CREATE TABLE IF NOT EXISTS play_sessions(sid TEXT PRIMARY KEY,game TEXT NOT NULL,day TEXT NOT NULL,seconds INTEGER NOT NULL DEFAULT 0,ret INTEGER NOT NULL DEFAULT 0)");
        this.db.exec("CREATE TABLE IF NOT EXISTS play_daily(game TEXT NOT NULL,day TEXT NOT NULL,sessions INTEGER NOT NULL DEFAULT 0,seconds INTEGER NOT NULL DEFAULT 0,returns_next_day INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(game,day))");
        const prev = this.one("SELECT seconds FROM play_sessions WHERE sid=?", key);
        if (data.kind === "start" && !prev) {
          this.db.exec("INSERT INTO play_sessions(sid,game,day,seconds,ret) VALUES(?,?,?,?,?)", key, data.game, day, seconds, ret);
          this.db.exec("INSERT INTO play_daily(game,day,sessions,seconds,returns_next_day) VALUES(?,?,1,?,?) ON CONFLICT(game,day) DO UPDATE SET sessions=sessions+1,seconds=seconds+excluded.seconds,returns_next_day=returns_next_day+excluded.returns_next_day", data.game, day, seconds, ret);
        } else if (prev && seconds > prev.seconds) {
          this.db.exec("UPDATE play_sessions SET seconds=? WHERE sid=?", seconds, key);
          this.db.exec("UPDATE play_daily SET seconds=seconds+? WHERE game=? AND day=?", seconds - prev.seconds, data.game, day);
        }
        return reply({ ok: true });
      }
   if(path==='/api/radio/queue'){
    const ip=req.headers.get('CF-Connecting-IP')||'local';
    if(req.method==='GET'){this.limit('stage:radio:'+await sha256(ip),30);return reply(this.radio().publicView(NOW()));}
    if(req.method==='POST'){
     ensure(req.headers.get('origin')===new URL(req.url).origin,403,'Same-origin request required');
     this.limit('stage:radio-submit:'+await sha256(ip),12);
     const data=await readBody(req);
     return reply(this.radio().submit(data,await sha256('sx8:'+ip),NOW()),201);
    }
    return reply({error:'Method not allowed'},405);
   }
   if(req.method==='GET'&&path==='/api/city-screen'){const ip=req.headers.get('CF-Connecting-IP')||'local';this.limit('stage:screen:'+await sha256(ip),60);return reply(this.cityScreen.read());}
   if(req.method==='GET'&&path==='/api/stage/queue'){const ip=req.headers.get('CF-Connecting-IP')||'local';this.limit('stage:'+await sha256(ip),90);return reply({...this.stage.read(),serverTime:NOW()});}
   if(req.method==='POST')ensure(req.headers.get('origin')===new URL(req.url).origin,403,'Same-origin request required');
   if(req.method==='POST'&&path==='/fleet/pair')return await this.pairNode(req);
   if(req.method==='POST'&&path==='/fleet/heartbeat')return await this.heartbeat(req);
   if(req.method==='POST'&&path==='/demo/session')return await this.newSession(req);
   if(['/create-checkout-session','/webhook','/deposit','/live/payout'].includes(path))return reply({mode:MODE,error:'Live money and provider callbacks disabled'},503);
   // Rules, paytables, reel strips and exact RTP are public: no account needed to read them.
   if(req.method==='GET'&&path==='/game-rules'){return reply({mode:MODE,rules:RULES,math:MATH,operationalRates:OPERATIONAL_RATES,progressiveRate:PROGRESSIVE_RATE,rulesHashes:{classic:await rulesHash('classic'),single:await rulesHash('single'),five:await rulesHash('five'),royale:await rulesHash('royale')}});}
   const id=await this.sessionId(req);ensure(id,401,'Session required');this.limit('account:'+id,120);this.settleDue();
   if(req.method==='GET'&&path==='/balance'){const a=this.account(id!);return reply({mode:MODE,availableCredits:a.available,reservedCredits:a.reserved,wallet:'demo-wallet-'+id!.slice(-8),redeemable:false});}
   if(req.method==='GET'&&path==='/machine-math'){const f=this.one('SELECT * FROM machine_funds WHERE id=1');return reply({mode:MODE,operationalHundredths:f.operational,prizeHundredths:f.prize,progressiveHundredths:f.progressive,wageredHundredths:f.wagered,paidHundredths:f.paid,observedRTP:f.wagered?f.paid/f.wagered:null,operationalRate:0.08,progressiveRate:PROGRESSIVE_RATE/100,progressiveAwardConfigured:true,oracleAccount:this.oracleAccount,oracleWalletConfigured:Boolean(this.oracle.peerWalletAddress),progressivePolicy:PROGRESSIVE_POLICY});}
   if(req.method==='GET'&&path==='/payouts')return reply({mode:MODE,payouts:this.db.exec('SELECT id,amount,status,created AS created_at,resolved AS resolved_at FROM payouts WHERE account=? ORDER BY created DESC,rowid DESC LIMIT 20',id)});
   if(req.method==='GET'&&path==='/activity')return reply({mode:MODE,activity:this.db.exec('SELECT kind AS category,available_delta AS delta_available,created AS created_at FROM ledger WHERE account=? ORDER BY seq DESC LIMIT 20',id)});
   if(req.method==='POST'&&path==='/fairness/commitment'){const data=await readBody(req);keys(data,['mode']);return reply(await this.commit(id!,mode(data.mode)));}
   if(req.method==='GET'&&path==='/limits')return reply(this.limitsView(id!));
   if(req.method==='POST'&&path==='/limits'){const data=await readBody(req);keys(data,['dailyLossCap']);return reply(this.setLossCap(id!,integer(data.dailyLossCap,PLAY_GUARD.minLossCap,PLAY_GUARD.maxLossCap)));}
   if(req.method==='POST'&&path==='/reality-check'){const data=await readBody(req);keys(data,[]);return reply(this.realityAck(id!));}
   if(req.method==='POST'&&path==='/spin')return reply(await this.play(id!,idem(req),await readBody(req),(await this.nodeAuth(req,'browser'))?.id));
   if(req.method==='POST'&&path==='/demo/deposit'){const data=await readBody(req);keys(data,['amountCredits']);return reply(this.add(id!,idem(req),integer(data.amountCredits,MIN_ADD,MAX_ADD)));}
   if(req.method==='POST'&&path==='/request-payout'){const data=await readBody(req);keys(data,['amountCredits']);return reply(this.payout(id!,idem(req),integer(data.amountCredits,MIN_CASHOUT,MAX)),202);}
   return reply({error:'Not found'},404);
  }catch(error){if(error instanceof Fault||error instanceof RadioFault)return reply({error:error.message},error.status);console.error('Machine request failed',error instanceof Error?error.name:'unknown');return reply({error:'Internal error; retry with the same request key'},500);}
 }
}
