import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, createHash, createHmac, timingSafeEqual } from 'node:crypto';

const ID=/^[a-zA-Z0-9_-]{1,80}$/;
const KEY=/^[a-zA-Z0-9_.:-]{8,128}$/;
const STATE=/^[A-Z]{2}$/;
const MAX=1_000_000_000;
export const GAME_IDS=Object.freeze([
 'classic-777','orbital-slots','dice-demo','solitaire','chess','poker','blackjack','dominoes','parlor','arena','truth-ave','truthave','kc-3d','i70','killa-city','london','dubai','cape-town','tokyo','anchorage','st-louis','columbia','jefferson-city','werewolf','estates','heavell','slaughterhouse9','the-don','ales-circle','badly-broken','stl-nights','queen','black-salt','causeway','howard-mall','drag','fleet','gate70','cave-kit','cave-world','prison-sim','underground','courtroom','dungeon','crossing','prison-werewolf','ozark-dive','diesel','she-devil','paseo','prospect','heist','bullet-train','riverboat','paramotor'
]);
const GAMES=new Set(GAME_IDS);
// These are synthetic fixture packages, not prices, deposits, or monetary credits.
const PACKAGES=Object.freeze({DEMO_SMALL:{GC:1000,SC_UNPLAYED:100},DEMO_LARGE:{GC:5000,SC_UNPLAYED:300}});
const sha=x=>createHash('sha256').update(x).digest('hex');
const newSeed=()=>randomBytes(32).toString('hex');
const fail=(code,message)=>Object.assign(new Error(message),{code});
function assert(ok,code,message){if(!ok) throw fail(code,message);}
function amount(x){assert(Number.isSafeInteger(x)&&x>0&&x<=MAX,400,'Invalid integer units');return x;}
function id(x){assert(typeof x==='string'&&ID.test(x),400,'Invalid identifier');return x;}
function key(x){assert(typeof x==='string'&&KEY.test(x),400,'Idempotency-Key required');return x;}
function safeEqualHex(a,b){
 if(typeof a!=='string'||typeof b!=='string'||!/^[0-9a-f]{64}$/i.test(a)||!/^[0-9a-f]{64}$/i.test(b))return false;
 return timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
}
export function verifyFixtureSignature(secret,raw,timestamp,signature,now=Date.now()){
 if(typeof secret!=='string'||secret.length<32||!/^\d{13}$/.test(timestamp||'')||Math.abs(now-Number(timestamp))>300000)return false;
 return safeEqualHex(signature,createHmac('sha256',secret).update(timestamp+'.').update(raw).digest('hex'));
}
// Rejection sampling avoids modulo bias. Domain separation binds protocol, game, epoch, nonce.
export function roll(seed,clientSeed,game,epoch,nonce){
 assert(/^[a-f0-9]{64}$/.test(seed),400,'Invalid seed');
 assert(typeof clientSeed==='string'&&KEY.test(clientSeed),400,'Invalid client seed');
 assert(GAMES.has(game)&&Number.isSafeInteger(epoch)&&epoch>0&&Number.isSafeInteger(nonce)&&nonce>0,400,'Invalid proof inputs');
 const limit=Math.floor(2**32/10000)*10000;
 for(let i=0;i<128;i++){
  const h=createHmac('sha256',Buffer.from(seed,'hex')).update(JSON.stringify(['blueback-demo-v1',clientSeed,game,epoch,nonce,i])).digest();
  const n=h.readUInt32BE(0);
  if(n<limit)return {result:n%10000,proof:h.toString('hex'),attempt:i};
 }
 throw fail(500,'RNG unavailable');
}
export function commitment(seed){return sha(Buffer.from(seed,'hex'));}
export function verifyRound(round,revealedSeed){
 try{
  const v=roll(revealedSeed,round.client_seed,round.game_id,round.epoch,round.nonce);
  const expected=v.result<round.target_under?Number(BigInt(round.stake)*9800n/BigInt(round.target_under)):0;
  return Number.isSafeInteger(round.target_under)&&round.target_under>=100&&round.target_under<=9900&&commitment(revealedSeed)===round.server_seed_hash&&v.result===round.result&&v.proof===round.proof&&v.attempt===round.attempt&&expected===round.payout;
 }catch{return false}
}
// State policy is a test fixture only. No state is authorized for real-value activity.
export function locationGate(context,account,allowedTestStates){
 assert(context?.trusted===true&&context?.accountId===account.id&&context?.country==='US'&&STATE.test(context?.state||'')&&
  account.kyc_state===context.state&&allowedTestStates.has(context.state),403,'Location unavailable, mismatched or denied');
}
export function treasuryPreview({confirmedReceipts,reservedPrizes,pendingRedemptions,refunds,taxes,fees,otherLiabilities}){
 const vals=[confirmedReceipts,reservedPrizes,pendingRedemptions,refunds,taxes,fees,otherLiabilities];
 assert(vals.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX),400,'Invalid simulated accounting units');
 const commitments=vals.slice(1).reduce((a,b)=>a+b,0);
 return {mode:'PREVIEW_ONLY',availableToCompany:Math.max(0,confirmedReceipts-commitments),reserveShortfall:Math.max(0,commitments-confirmedReceipts),transferEnabled:false};
}
export class Wallet {
 constructor({filename=':memory:',mode,allowedTestStates=[]}={}){
  assert(mode==='DEMO_ONLY',500,'Only DEMO_ONLY is supported');
  assert(Array.isArray(allowedTestStates)&&allowedTestStates.every(s=>STATE.test(s)),500,'Invalid fixture location configuration');
  this.states=new Set(allowedTestStates);this.db=new DatabaseSync(filename);
  this.db.exec(`
  PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS account(id TEXT PRIMARY KEY,kyc_state TEXT NOT NULL,kyc_fixture INTEGER NOT NULL CHECK(kyc_fixture IN (0,1)),gc INTEGER NOT NULL DEFAULT 0 CHECK(gc BETWEEN 0 AND 1000000000),unplayed INTEGER NOT NULL DEFAULT 0 CHECK(unplayed BETWEEN 0 AND 1000000000),cleared INTEGER NOT NULL DEFAULT 0 CHECK(cleared BETWEEN 0 AND 1000000000),epoch INTEGER NOT NULL DEFAULT 1,nonce INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS seed_epoch(account_id TEXT NOT NULL REFERENCES account(id),epoch INTEGER NOT NULL,seed TEXT NOT NULL,hash TEXT NOT NULL,client_seed TEXT NOT NULL,revealed INTEGER NOT NULL DEFAULT 0 CHECK(revealed IN (0,1)),final_nonce INTEGER,rotated_at TEXT,PRIMARY KEY(account_id,epoch));
  CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,account_id TEXT NOT NULL REFERENCES account(id),currency TEXT NOT NULL CHECK(currency IN ('GC','SC_UNPLAYED','SC_CLEARED_DEMO')),delta INTEGER NOT NULL CHECK(delta<>0),kind TEXT NOT NULL,reference_id TEXT NOT NULL,game_id TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(account_id,kind,currency,reference_id));
  CREATE TRIGGER IF NOT EXISTS ledger_no_update BEFORE UPDATE ON ledger BEGIN SELECT RAISE(ABORT,'append only'); END;
  CREATE TRIGGER IF NOT EXISTS ledger_no_delete BEFORE DELETE ON ledger BEGIN SELECT RAISE(ABORT,'append only'); END;
  CREATE TABLE IF NOT EXISTS idem(account_id TEXT NOT NULL REFERENCES account(id),route TEXT NOT NULL,request_key TEXT NOT NULL,fingerprint TEXT NOT NULL,response TEXT NOT NULL,PRIMARY KEY(account_id,route,request_key));
  CREATE TABLE IF NOT EXISTS fixture_deposit(event_id TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES account(id),package_id TEXT NOT NULL,response TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS round(id TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES account(id),game_id TEXT NOT NULL,currency TEXT NOT NULL,stake INTEGER NOT NULL,target_under INTEGER NOT NULL CHECK(target_under BETWEEN 100 AND 9900),result INTEGER NOT NULL,proof TEXT NOT NULL,attempt INTEGER NOT NULL,epoch INTEGER NOT NULL,nonce INTEGER NOT NULL,server_seed_hash TEXT NOT NULL,client_seed TEXT NOT NULL,payout INTEGER NOT NULL,UNIQUE(account_id,epoch,nonce));
  CREATE TRIGGER IF NOT EXISTS round_no_update BEFORE UPDATE ON round BEGIN SELECT RAISE(ABORT,'append only'); END;
  CREATE TRIGGER IF NOT EXISTS round_no_delete BEFORE DELETE ON round BEGIN SELECT RAISE(ABORT,'append only'); END;
  `);
 }
 tx(fn){this.db.exec('BEGIN IMMEDIATE');try{const r=fn();this.db.exec('COMMIT');return r;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 get(sql,...p){return this.db.prepare(sql).get(...p);}
 run(sql,...p){return this.db.prepare(sql).run(...p);}
 account(a){const v=this.get('SELECT * FROM account WHERE id=?',id(a));assert(v,404,'Account unavailable');return v;}
 provisionFixture(a,state,kyc=false,clientSeed=randomUUID()){
  id(a);assert(STATE.test(state)&&KEY.test(clientSeed),400,'Bad fixture');
  return this.tx(()=>{const s=newSeed();this.run('INSERT INTO account(id,kyc_state,kyc_fixture) VALUES(?,?,?)',a,state,kyc?1:0);
   this.run('INSERT INTO seed_epoch(account_id,epoch,seed,hash,client_seed) VALUES(?,?,?,?,?)',a,1,s,commitment(s),clientSeed);return this.balance(a);});
 }
 balance(a){const u=this.account(a);return {GC:u.gc,SC_UNPLAYED:u.unplayed,SC_CLEARED_DEMO:u.cleared,redeemable:false};}
 seed(a){const u=this.account(a),s=this.get('SELECT hash,client_seed FROM seed_epoch WHERE account_id=? AND epoch=?',a,u.epoch);return {server_seed_hash:s.hash,client_seed:s.client_seed,epoch:u.epoch,nonce:u.nonce};}
 seedView(a){const active=this.seed(a);const history=this.db.prepare('SELECT epoch,seed AS revealed_server_seed,hash AS server_seed_hash,client_seed,final_nonce,rotated_at FROM seed_epoch WHERE account_id=? AND revealed=1 ORDER BY epoch DESC LIMIT 20').all(a);return {active,history};}
 revealed(a,epoch){this.account(a);const s=this.get('SELECT seed,hash FROM seed_epoch WHERE account_id=? AND epoch=? AND revealed=1',a,epoch);assert(s,404,'Seed not revealed');return {server_seed:s.seed,server_seed_hash:s.hash,epoch};}
 once(a,route,k,body,fn){key(k);const fingerprint=sha(JSON.stringify(body));const prev=this.get('SELECT fingerprint,response FROM idem WHERE account_id=? AND route=? AND request_key=?',a,route,k);if(prev){assert(prev.fingerprint===fingerprint,409,'Idempotency key conflict');return JSON.parse(prev.response);}
 const out=fn();this.run('INSERT INTO idem VALUES(?,?,?,?,?)',a,route,k,fingerprint,JSON.stringify(out));return out;}
 change(a,currency,delta,kind,reference,game=null){
  const col={GC:'gc',SC_UNPLAYED:'unplayed',SC_CLEARED_DEMO:'cleared'}[currency];
  assert(col&&Number.isSafeInteger(delta)&&delta!==0,400,'Invalid ledger change');
  const u=this.account(a);assert(u[col]+delta>=0&&u[col]+delta<=MAX,409,'Balance limit or insufficient demo units');
  this.run('UPDATE account SET '+col+'='+col+'+? WHERE id=?',delta,a);
  this.run('INSERT INTO ledger(account_id,currency,delta,kind,reference_id,game_id) VALUES(?,?,?,?,?,?)',a,currency,delta,kind,reference,game);
 }
 rotate(a,c,k,clientSeed=null){assert(clientSeed===null||(typeof clientSeed==='string'&&KEY.test(clientSeed)),400,'Invalid client seed');
  return this.tx(()=>{const u=this.account(a);locationGate(c,u,this.states);return this.once(a,'rotate',k,[clientSeed],()=>{
    const old=this.get('SELECT seed,hash,client_seed FROM seed_epoch WHERE account_id=? AND epoch=?',a,u.epoch);
    this.run('UPDATE seed_epoch SET revealed=1,final_nonce=?,rotated_at=? WHERE account_id=? AND epoch=?',u.nonce,new Date().toISOString(),a,u.epoch);
    const s=newSeed();this.run('INSERT INTO seed_epoch(account_id,epoch,seed,hash,client_seed) VALUES(?,?,?,?,?)',a,u.epoch+1,s,commitment(s),clientSeed??old.client_seed);
    this.run('UPDATE account SET epoch=epoch+1,nonce=0 WHERE id=?',a);
    return {previous:{server_seed:old.seed,server_seed_hash:old.hash,client_seed:old.client_seed,final_nonce:u.nonce,epoch:u.epoch},current:this.seed(a)};
  });});
 }
 fixtureCredit(a,c,k,eventId,packageId){id(eventId);assert(Object.hasOwn(PACKAGES,packageId),400,'Unknown fixture package');
  return this.tx(()=>{locationGate(c,this.account(a),this.states);return this.once(a,'fixture-purchase',k,[eventId,packageId],()=>{
    const prev=this.get('SELECT * FROM fixture_deposit WHERE event_id=?',eventId);
    if(prev){assert(prev.account_id===a&&prev.package_id===packageId,409,'Event conflict');return JSON.parse(prev.response);}
    const p=PACKAGES[packageId];this.change(a,'GC',p.GC,'FIXTURE_GC',eventId);this.change(a,'SC_UNPLAYED',p.SC_UNPLAYED,'FIXTURE_BONUS',eventId);
    const out={mode:'DEMO_ONLY',eventId,balance:this.balance(a)};this.run('INSERT INTO fixture_deposit VALUES(?,?,?,?)',eventId,a,packageId,JSON.stringify(out));return out;
  });});
 }
 amoeFixture(a,c,k,requestId){id(requestId);return this.tx(()=>{locationGate(c,this.account(a),this.states);return this.once(a,'fixture-amoe',k,[requestId],()=>{
  const prior=this.get("SELECT 1 FROM ledger WHERE account_id=? AND kind='FIXTURE_AMOE' AND reference_id=?",a,requestId);
  if(!prior)this.change(a,'SC_UNPLAYED',100,'FIXTURE_AMOE',requestId);
  return {mode:'DEMO_ONLY',balance:this.balance(a)};
 });});}
 // One demonstrator game mechanic. No claim that existing titles use this outcome math.
 bet(a,c,k,{gameId,currency,stake,targetUnder}){assert(GAMES.has(gameId),400,'Unknown game');assert(currency==='GC'||currency==='SC_DEMO',400,'Unsupported currency');amount(stake);assert(Number.isSafeInteger(targetUnder)&&targetUnder>=100&&targetUnder<=9900,400,'Invalid target');
  return this.tx(()=>{const u=this.account(a);locationGate(c,u,this.states);return this.once(a,'demo-bet',k,[gameId,currency,stake,targetUnder],()=>{
   assert(currency==='GC'?u.gc>=stake:u.unplayed+u.cleared>=stake,409,'Insufficient demo balance');
   const s=this.get('SELECT * FROM seed_epoch WHERE account_id=? AND epoch=?',a,u.epoch);const nonce=u.nonce+1;
   const r=roll(s.seed,s.client_seed,gameId,u.epoch,nonce);const rid=randomUUID();
   // Integer arithmetic; demo tokens are never transferable or redeemable.
   const payout=r.result<targetUnder?Number(BigInt(stake)*9800n/BigInt(targetUnder)):0;
   if(currency==='GC'){this.change(a,'GC',-stake,'DEMO_BET',rid,gameId);if(payout)this.change(a,'GC',payout,'DEMO_WIN',rid,gameId);}
   else {const b=Math.min(u.unplayed,stake);if(b)this.change(a,'SC_UNPLAYED',-b,'DEMO_BET',rid,gameId);if(stake>b)this.change(a,'SC_CLEARED_DEMO',-(stake-b),'DEMO_BET',rid,gameId);if(payout)this.change(a,'SC_CLEARED_DEMO',payout,'DEMO_WIN',rid,gameId);}
   this.run('UPDATE account SET nonce=? WHERE id=?',nonce,a);
   this.run('INSERT INTO round VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',rid,a,gameId,currency,stake,targetUnder,r.result,r.proof,r.attempt,u.epoch,nonce,s.hash,s.client_seed,payout);
   return {...this.get('SELECT * FROM round WHERE id=?',rid),balance:this.balance(a)};
  });});}
 redeem(a,c,k,units){amount(units);key(k);return this.tx(()=>{const u=this.account(a);locationGate(c,u,this.states);assert(u.kyc_fixture===1,403,'Verification fixture missing');throw fail(403,'Real-value redemptions are disabled; no funds moved');});}
 reconcile(a){const b=this.balance(a);const rows=this.db.prepare('SELECT currency,SUM(delta) n FROM ledger WHERE account_id=? GROUP BY currency').all(a);const sums=Object.fromEntries(rows.map(r=>[r.currency,r.n]));return ['GC','SC_UNPLAYED','SC_CLEARED_DEMO'].every(k=>(sums[k]||0)===b[k]);}
 close(){this.db.close();}
}
