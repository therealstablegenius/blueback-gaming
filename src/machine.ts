import {RULES,MATH,spin,rulesHash,sha256,freshSeed,fromHex} from './slot-engine.ts';
import type {Mode} from './slot-engine.ts';
export type Store={exec:(sql:string,...args:any[])=>any[],tx:<T>(fn:()=>T)=>T};
const MODE='DEMO_ONLY', MAX=1000000000, MIN_CASHOUT=500, MIN_ADD=1, MAX_ADD=10000;
// All machine-fund buckets use integer hundredths of a demonstration credit.
const INITIAL_RESERVE=500000, OPERATIONAL_RATE=8, PROGRESSIVE_RATE=0;
const KEY=/^[A-Za-z0-9_-]{16,128}$/;
const SEED=/^[0-9a-f]{64}$/;
const NOW=()=>Math.floor(Date.now()/1000);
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
 db:Store; adminKey:string|undefined;
 constructor(db:Store,adminKey?:string){
  this.db=db;this.adminKey=typeof adminKey==='string'&&adminKey.length>=32?adminKey:undefined;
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
  'CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY,start INTEGER NOT NULL,n INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS machine_funds(id INTEGER PRIMARY KEY CHECK(id=1),operational INTEGER NOT NULL CHECK(operational>=0),prize INTEGER NOT NULL CHECK(prize>=0),progressive INTEGER NOT NULL CHECK(progressive>=0),wagered INTEGER NOT NULL CHECK(wagered>=0),paid INTEGER NOT NULL CHECK(paid>=0))',
  'CREATE TABLE IF NOT EXISTS machine_journal(spin_id TEXT PRIMARY KEY,mode TEXT NOT NULL,wager INTEGER NOT NULL,paid INTEGER NOT NULL,operational_delta INTEGER NOT NULL,prize_delta INTEGER NOT NULL,progressive_delta INTEGER NOT NULL,created INTEGER NOT NULL)',
  "CREATE TRIGGER IF NOT EXISTS machine_journal_no_update BEFORE UPDATE ON machine_journal BEGIN SELECT RAISE(ABORT,'journal append only'); END",
  "CREATE TRIGGER IF NOT EXISTS machine_journal_no_delete BEFORE DELETE ON machine_journal BEGIN SELECT RAISE(ABORT,'journal append only'); END",
  "CREATE TABLE IF NOT EXISTS operator_sweeps(key TEXT PRIMARY KEY,amount INTEGER NOT NULL CHECK(amount>0),receipt TEXT NOT NULL UNIQUE,created INTEGER NOT NULL)",
  "CREATE TRIGGER IF NOT EXISTS operator_sweeps_no_update BEFORE UPDATE ON operator_sweeps BEGIN SELECT RAISE(ABORT,'sweeps append only'); END",
  "CREATE TRIGGER IF NOT EXISTS operator_sweeps_no_delete BEFORE DELETE ON operator_sweeps BEGIN SELECT RAISE(ABORT,'sweeps append only'); END"
  ];
  for(const statement of schema)this.db.exec(statement);
  this.db.exec('INSERT OR IGNORE INTO machine_funds VALUES(1,0,?,0,0,0)',INITIAL_RESERVE);
 }
 one(sql:string,...args:any[]){return this.db.exec(sql,...args)[0];}
 account(id:string){const a=this.one('SELECT * FROM accounts WHERE id=?',id);ensure(a,401,'Session not found');return a;}
 limit(bucket:string,max:number){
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
  const seed=freshSeed(),hash=await sha256(fromHex(seed)),rh=await rulesHash(game);
  return this.db.tx(()=>{
   const old=this.one('SELECT * FROM commitments WHERE account=? AND mode=? AND used=0',id,game);
   if(old)return {commitmentId:old.id,serverSeedHash:old.hash,nonce:old.nonce,rulesHash:old.rules_hash,mode:game};
   const a=this.account(id),nonce=a.nonce+1,commitmentId=crypto.randomUUID();ensure(Number.isSafeInteger(nonce),409,'Nonce limit');
   this.db.exec('UPDATE accounts SET nonce=? WHERE id=?',nonce,id);
   this.db.exec('INSERT INTO commitments VALUES(?,?,?,?,?,?,?,0)',commitmentId,id,game,nonce,seed,hash,rh);
   return {commitmentId,serverSeedHash:hash,nonce,rulesHash:rh,mode:game};
  });
 }
 async play(id:string,k:string,data:any){
  keys(data,['mode','betPerLine','clientSeed','commitmentId']);
  const game=mode(data.mode),bet=integer(data.betPerLine,1,Math.floor(100/RULES[game].lines.length));
  ensure(typeof data.clientSeed==='string'&&SEED.test(data.clientSeed)&&typeof data.commitmentId==='string'&&KEY.test(data.commitmentId),400,'Invalid seed or commitment');
  const payload=JSON.stringify([game,bet,data.clientSeed,data.commitmentId]),replay=this.replay(id,'SPIN',k,payload);if(replay)return replay;
  const c=this.one('SELECT * FROM commitments WHERE id=? AND account=? AND mode=?',data.commitmentId,id,game);ensure(c&&!c.used,409,'Commitment missing or already used');
  const outcome=await spin(game,c.seed,data.clientSeed,c.nonce,bet);
  ensure(outcome.proof.serverSeedHash===c.hash&&outcome.proof.rulesHash===c.rules_hash,409,'Engine rules changed; commitment requires review');
  return this.db.tx(()=>{
   const prior=this.replay(id,'SPIN',k,payload);if(prior)return prior;
   const current=this.one('SELECT used FROM commitments WHERE id=? AND account=?',c.id,id);ensure(current&&!current.used,409,'Commitment already consumed');
   const a=this.account(id);ensure(a.available>=outcome.totalBet,409,'Insufficient credits');
   // Guard the maximum possible win independently of the chosen outcome.
   const maxMultiplier=Math.max(...RULES[game].symbols.flatMap(s=>[s.payout3,s.payout4,s.payout5]));
   ensure(a.available+a.reserved-outcome.totalBet+bet*RULES[game].lines.length*maxMultiplier<=MAX,409,'Balance ceiling');
   const maxLiability=100*bet*RULES[game].lines.length*maxMultiplier;
   const wager=outcome.totalBet*100,paid=outcome.totalWin*100,operational=outcome.totalBet*OPERATIONAL_RATE,progressive=outcome.totalBet*PROGRESSIVE_RATE,contribution=wager-operational-progressive;
   const funds=this.one('SELECT * FROM machine_funds WHERE id=1');
   ensure(funds.prize+contribution>=maxLiability,409,'Machine prize reserve unavailable; wager not accepted');
   ensure([funds.wagered+wager,funds.paid+paid,funds.operational+operational,funds.progressive+progressive,funds.prize+contribution-paid].every(Number.isSafeInteger),409,'Machine accounting limit');
   const spinId=crypto.randomUUID();
   this.db.exec('UPDATE machine_funds SET operational=operational+?,progressive=progressive+?,prize=prize+?,wagered=wagered+?,paid=paid+? WHERE id=1',operational,progressive,contribution-paid,wager,paid);
   this.db.exec('INSERT INTO machine_journal VALUES(?,?,?,?,?,?,?,?)',spinId,game,wager,paid,operational,contribution-paid,progressive,NOW());
   let balance=this.move(id,spinId,'BET',-outcome.totalBet,0);
   if(outcome.totalWin)balance=this.move(id,spinId,'WIN',outcome.totalWin,0);
   this.db.exec('UPDATE commitments SET used=1 WHERE id=?',c.id);
   return this.remember(id,'SPIN',k,payload,{mode:MODE,game,spinId,commitmentId:c.id,...outcome,...balance});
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
  return playerOk && f.wagered===j.wagered && f.paid===j.paid && f.operational+swept===j.operational && f.progressive===j.progressive && f.prize===INITIAL_RESERVE+j.prize && f.operational+f.prize+f.progressive+swept===INITIAL_RESERVE+f.wagered-f.paid;
 }
 async admin(req:Request,path:string){
  const raw=req.headers.get('x-admin-key')||'';
  ensure(this.adminKey&&raw.length<=512,401,'Admin access disabled or unauthorized');
  const expected=await sha256(this.adminKey!),received=await sha256(raw);let mismatch=0;for(let i=0;i<expected.length;i++)mismatch|=expected.charCodeAt(i)^received.charCodeAt(i);ensure(mismatch===0,401,'Unauthorized');
  this.limit('admin',30);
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
   if(path.startsWith('/api/admin/'))return await this.admin(req,path);
   if(req.method==='GET'&&path==='/health')return reply({ok:true,mode:MODE});
   if(req.method==='POST')ensure(req.headers.get('origin')===new URL(req.url).origin,403,'Same-origin request required');
   if(req.method==='POST'&&path==='/demo/session')return await this.newSession(req);
   if(['/create-checkout-session','/webhook','/deposit','/live/payout'].includes(path))return reply({mode:MODE,error:'Live money and provider callbacks disabled'},503);
   const id=await this.sessionId(req);ensure(id,401,'Session required');this.limit('account:'+id,120);this.settleDue();
   if(req.method==='GET'&&path==='/balance'){const a=this.account(id!);return reply({mode:MODE,availableCredits:a.available,reservedCredits:a.reserved,wallet:'demo-wallet-'+id!.slice(-8),redeemable:false});}
   if(req.method==='GET'&&path==='/machine-math'){const f=this.one('SELECT * FROM machine_funds WHERE id=1');return reply({mode:MODE,operationalHundredths:f.operational,prizeHundredths:f.prize,progressiveHundredths:f.progressive,wageredHundredths:f.wagered,paidHundredths:f.paid,observedRTP:f.wagered?f.paid/f.wagered:null,operationalRate:0.08,progressiveRate:0,progressiveAwardConfigured:false});}
   if(req.method==='GET'&&path==='/game-rules'){return reply({mode:MODE,rules:RULES,math:MATH,rulesHashes:{classic:await rulesHash('classic'),single:await rulesHash('single'),five:await rulesHash('five')}});}
   if(req.method==='GET'&&path==='/payouts')return reply({mode:MODE,payouts:this.db.exec('SELECT id,amount,status,created AS created_at,resolved AS resolved_at FROM payouts WHERE account=? ORDER BY created DESC,rowid DESC LIMIT 20',id)});
   if(req.method==='GET'&&path==='/activity')return reply({mode:MODE,activity:this.db.exec('SELECT kind AS category,available_delta AS delta_available,created AS created_at FROM ledger WHERE account=? ORDER BY seq DESC LIMIT 20',id)});
   if(req.method==='POST'&&path==='/fairness/commitment'){const data=await readBody(req);keys(data,['mode']);return reply(await this.commit(id!,mode(data.mode)));}
   if(req.method==='POST'&&path==='/spin')return reply(await this.play(id!,idem(req),await readBody(req)));
   if(req.method==='POST'&&path==='/demo/deposit'){const data=await readBody(req);keys(data,['amountCredits']);return reply(this.add(id!,idem(req),integer(data.amountCredits,MIN_ADD,MAX_ADD)));}
   if(req.method==='POST'&&path==='/request-payout'){const data=await readBody(req);keys(data,['amountCredits']);return reply(this.payout(id!,idem(req),integer(data.amountCredits,MIN_CASHOUT,MAX)),202);}
   return reply({error:'Not found'},404);
  }catch(error){if(error instanceof Fault)return reply({error:error.message},error.status);console.error('Machine request failed',error instanceof Error?error.name:'unknown');return reply({error:'Internal error; retry with the same request key'},500);}
 }
}
