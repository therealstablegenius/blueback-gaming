import type {Store} from './machine.ts';
import {GAMES,newGame,action,playerView,RuleError,rule,CRAPS_BETS,housePlay} from './table-games.ts';
import type {Game} from './table-games.ts';
import {freshSeed,sha256,hex,fromHex} from './slot-engine.ts';
import {PremiumProgram,handlePremiumRoute} from './premium.ts';
const NOW=()=>Math.floor(Date.now()/1000);
const USER=/^[a-z][a-z0-9_.-]{2,23}$/;
const ID=/^[0-9a-f-]{36}$/;
const TOKEN=/^[0-9a-f]{64}$/;
const KEY=/^[A-Za-z0-9_-]{16,128}$/;
const ttl=604800;
// Solo tables seat this built-in account. Its empty password hash can never match, so nobody can sign in as it.
export const HOUSE='00000000-0000-4000-8000-000000000000',HOUSE_NAME='ezmerelda.house';
function fail(status:number,message:string){return new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
function json(data:any,status=200,extra:Record<string,string>={}){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}})}
function assert(c:unknown,msg:string){if(!c)throw new RuleError(msg)}
async function body(req:Request){assert(req.headers.get('content-type')?.startsWith('application/json'),'JSON required');const reader=req.body?.getReader();assert(reader,'Request body required');let n=0;const parts=[];try{while(true){const r=await reader!.read();if(r.done)break;n+=r.value.length;assert(n<=8192,'Request too large');parts.push(r.value)}}finally{await reader!.cancel().catch(()=>{});reader!.releaseLock()}const a=new Uint8Array(n);let offset=0;for(const p of parts){a.set(p,offset);offset+=p.length}try{return JSON.parse(new TextDecoder().decode(a))}catch{throw new RuleError('Invalid JSON')}}
async function passwordHash(pass:string,salt:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:fromHex(salt),iterations:100000},key,256))}
function equal(a:string,b:string){let mismatch=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)mismatch|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return mismatch===0}
export class Casino{
 welcome?:(game:string)=>Promise<number>;
 opening?:(count:number,mood:string)=>Promise<number>;
 db:Store; limit:(bucket:string,max:number)=>void; premium:PremiumProgram;
 constructor(db:Store,limit:(bucket:string,max:number)=>void,media?:any){this.db=db;this.limit=limit;this.premium=new PremiumProgram(db,media);for(const q of [
 'CREATE TABLE IF NOT EXISTS arcade_users(id TEXT PRIMARY KEY,username TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,password_hash TEXT NOT NULL,created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS arcade_sessions(hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES arcade_users(id),expires INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS arcade_rooms(id TEXT PRIMARY KEY,game TEXT NOT NULL,host TEXT NOT NULL REFERENCES arcade_users(id),guest TEXT REFERENCES arcade_users(id),status TEXT NOT NULL,state TEXT,version INTEGER NOT NULL DEFAULT 1,created INTEGER NOT NULL,updated INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS arcade_rooms_open ON arcade_rooms(status,updated)',
 'CREATE TABLE IF NOT EXISTS arcade_actions(room TEXT NOT NULL REFERENCES arcade_rooms(id),user_id TEXT NOT NULL,key TEXT NOT NULL,payload TEXT NOT NULL,version INTEGER NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(room,user_id,key))',
 'CREATE TABLE IF NOT EXISTS arcade_creates(user_id TEXT NOT NULL,key TEXT NOT NULL,game TEXT NOT NULL,room TEXT NOT NULL,PRIMARY KEY(user_id,key))'
 ])db.exec(q);db.exec('INSERT OR IGNORE INTO arcade_users VALUES(?,?,?,?,?)',HOUSE,HOUSE_NAME,'0'.repeat(64),'',0)}
 one(q:string,...a:any[]){return this.db.exec(q,...a)[0]}
 async token(req:Request){const raw=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('blueback_session='))?.slice(17);if(!raw||!TOKEN.test(raw))return null;return await sha256(raw)}
 async account(req:Request){const hash=await this.token(req);if(!hash)return null;return this.one('SELECT u.id,u.username FROM arcade_sessions s JOIN arcade_users u ON u.id=s.user_id WHERE s.hash=? AND s.expires>?',hash,NOW())}
 cookie(raw:string,req:Request,max=ttl){return 'blueback_session='+raw+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+max+(new URL(req.url).protocol==='https:'?'; Secure':'')}
 async auth(req:Request,register:boolean){const d=await body(req);assert(typeof d.username==='string'&&typeof d.password==='string'&&d.password.length>=12&&d.password.length<=128,'Username and 12–128 character passphrase required');const username=d.username.trim().toLowerCase();assert(USER.test(username),'Username: 3–24 letters, digits, dot, dash or underscore; starts with letter');const password=d.password;
  const ip=req.headers.get('CF-Connecting-IP')||'local';this.limit('arcade-auth-ip:'+await sha256(ip),12);this.limit('arcade-auth-name:'+username,6);
  const old=this.one('SELECT * FROM arcade_users WHERE username=?',username);
  if(register){if(old||username.startsWith('guest-'))return fail(409,'Username unavailable');const id=crypto.randomUUID(),salt=freshSeed(),hash=await passwordHash(password,salt),raw=freshSeed(),session=await sha256(raw);try{this.db.tx(()=>{this.db.exec('INSERT INTO arcade_users VALUES(?,?,?,?,?)',id,username,salt,hash,NOW());this.db.exec('INSERT INTO arcade_sessions VALUES(?,?,?)',session,id,NOW()+ttl)})}catch{ return fail(409,'Username unavailable') }return json({user:{id,username}},201,{'Set-Cookie':this.cookie(raw,req)})}
  const hash=await passwordHash(password,old?.salt||'0'.repeat(64));if(!old||!equal(hash,old.password_hash))return fail(401,'Invalid username or passphrase');const raw=freshSeed(),session=await sha256(raw);this.db.tx(()=>{this.db.exec('DELETE FROM arcade_sessions WHERE expires<=?',NOW());this.db.exec('INSERT INTO arcade_sessions VALUES(?,?,?)',session,old.id,NOW()+ttl)});return json({user:{id:old.id,username}},200,{'Set-Cookie':this.cookie(raw,req)})
 }
 room(id:string){assert(ID.test(id),'Invalid table ID');const r=this.one('SELECT r.*,h.username AS host_name,g.username AS guest_name FROM arcade_rooms r JOIN arcade_users h ON h.id=r.host LEFT JOIN arcade_users g ON g.id=r.guest WHERE r.id=?',id);assert(r,'Table not found');return r}
 view(r:any,user:string){const seat=r.host===user?0:r.guest===user?1:-1;assert(seat!==-1,'Join this table first');const state=r.state?playerView(JSON.parse(r.state),seat):null;return {id:r.id,game:r.game,players:[r.host_name,r.guest===HOUSE?'Ezmerelda · AI house':r.guest_name],solo:r.guest===HOUSE,seat,status:r.status,version:r.version,state}}
 list(user:string){return this.db.exec("SELECT r.id,r.game,r.status,r.updated,h.username AS host_name,g.username AS guest_name,r.host=? AS is_host,r.guest=? AS is_guest FROM arcade_rooms r JOIN arcade_users h ON h.id=r.host LEFT JOIN arcade_users g ON g.id=r.guest WHERE (r.status='waiting' OR r.host=? OR r.guest=?) AND r.updated>? ORDER BY r.updated DESC LIMIT 80",user,user,user,user,NOW()-604800).map(r=>({id:r.id,game:r.game,status:r.status,updated:r.updated,players:[r.host_name,r.guest_name],mine:Boolean(r.is_host||r.is_guest)}))}
 /** One-tap guest seat: random name, a password hash that can never match (like the house seat), 7-day session. */
 async guest(req:Request){
  const ip=req.headers.get('CF-Connecting-IP')||'local';this.limit('arcade-guest-ip:'+await sha256(ip),10);
  const id=crypto.randomUUID(),username='guest-'+freshSeed().slice(0,8),raw=freshSeed(),session=await sha256(raw);
  this.db.tx(()=>{this.db.exec('INSERT INTO arcade_users VALUES(?,?,?,?,?)',id,username,'0'.repeat(64),'',NOW());this.db.exec('INSERT INTO arcade_sessions VALUES(?,?,?)',session,id,NOW()+ttl)});
  return json({user:{id,username,guest:true}},201,{'Set-Cookie':this.cookie(raw,req)});
 }
 /** Keep a guest's tables: turn the guest seat into a named account (same id, new name + passphrase). */
 async claim(req:Request){
  const u=await this.account(req);if(!u)return fail(401,'Sign in to Blueback Gaming');
  const row=this.one('SELECT * FROM arcade_users WHERE id=?',u.id);assert(row&&row.password_hash===''&&String(row.username).startsWith('guest-'),'Only a guest seat can be claimed');
  const d=await body(req);assert(typeof d.username==='string'&&typeof d.password==='string'&&d.password.length>=12&&d.password.length<=128,'Username and 12–128 character passphrase required');
  const username=d.username.trim().toLowerCase();assert(USER.test(username)&&!username.startsWith('guest-')&&username!==HOUSE_NAME,'Username: 3–24 letters, digits, dot, dash or underscore; starts with letter');
  this.limit('arcade-auth-name:'+username,6);
  if(this.one('SELECT id FROM arcade_users WHERE username=?',username))return fail(409,'Username unavailable');
  const salt=freshSeed(),hash=await passwordHash(d.password,salt);
  this.db.exec('UPDATE arcade_users SET username=?,salt=?,password_hash=? WHERE id=?',username,salt,hash,u.id);
  return json({user:{id:u.id,username}});
 }
 /** Live lobby counts per game: tables in play (moved in the last 5 min), tables waiting, people seated. */
 counts(){const t=NOW()-300,out:any={},people=new Set<string>();for(const g of GAMES)out[g]={playing:0,waiting:0,solo:0};
  for(const r of this.db.exec("SELECT game,status,host,guest,updated FROM arcade_rooms WHERE (status='active' AND updated>?) OR (status='waiting' AND updated>?)",t,NOW()-86400) as any[]){
   const c=out[r.game];if(!c)continue;if(r.status==='waiting')c.waiting++;else{c.playing++;if(r.guest===HOUSE)c.solo++;people.add(r.host);if(r.guest&&r.guest!==HOUSE)people.add(r.guest)}}
  return {games:out,online:people.size,tables:Object.values(out).reduce((n:number,c:any)=>n+c.playing+c.waiting,0)}}
 /** Tables waiting for a second player, visible without signing in. */
 openTables(){return (this.db.exec("SELECT r.id,r.game,r.updated,h.username AS host_name FROM arcade_rooms r JOIN arcade_users h ON h.id=r.host WHERE r.status='waiting' AND r.updated>? ORDER BY r.updated DESC LIMIT 40",NOW()-86400) as any[]).map((r)=>({id:r.id,game:r.game,host:String(r.host_name).startsWith('guest-')?'Guest':r.host_name,updated:r.updated}))}
 async fetch(req:Request){try{const url=new URL(req.url),path=url.pathname;const method=req.method;
  if(method==='POST'&&req.headers.get('origin')!==url.origin)return fail(403,'Same-origin request required');
  if(path==='/casino/register'&&method==='POST')return await this.auth(req,true);
  if(path==='/casino/login'&&method==='POST')return await this.auth(req,false);
  if(path==='/casino/logout'&&method==='POST'){const h=await this.token(req);if(h)this.db.exec('DELETE FROM arcade_sessions WHERE hash=?',h);return json({ok:true},200,{'Set-Cookie':this.cookie('',req,0)})}
  // No sign-in wall: a guest seat in one tap (practice credits only), open tables visible to everyone.
  if(path==='/casino/guest'&&method==='POST')return await this.guest(req);
  if(path==='/casino/open'&&method==='GET')return json({tables:this.openTables(),counts:this.counts(),games:GAMES,mode:'DEMO_ONLY'},200,{'Cache-Control':'public, max-age=10'});
  if(path==='/casino/claim'&&method==='POST')return await this.claim(req);
  const u=await this.account(req);if(!u)return fail(401,'Sign in to Blueback Gaming');this.limit('arcade-user:'+u.id,180);
  if(path==='/casino/host'&&method==='POST'){
   const {game}=await body(req);rule(GAMES.includes(game),'Unknown table');
   const pick=this.welcome?await this.welcome(game):-1;
   return json({source:pick===-1?'local':'ollama',friendly:pick===1});
  }
  if(path==='/casino/me'&&method==='GET')return json({user:{...u,guest:String(u.username).startsWith('guest-')},mode:'DEMO_ONLY'});
  const premiumResponse=await handlePremiumRoute(this.premium,u,req);if(premiumResponse)return premiumResponse;
  if(path==='/casino/rooms'&&method==='GET')return json({rooms:this.list(u.id),games:GAMES});
  if(path==='/casino/craps-rules'&&method==='GET')return json({bets:CRAPS_BETS,practice:true});
  if(path==='/casino/rooms'&&method==='POST'){const d=await body(req);assert(GAMES.includes(d.game)&&typeof d.key==='string'&&KEY.test(d.key),'Invalid game or request key');return json(this.db.tx(()=>{const old=this.one('SELECT * FROM arcade_creates WHERE user_id=? AND key=?',u.id,d.key);if(old){assert(old.game===d.game,'Request key reused');return this.view(this.room(old.room),u.id)}let count=this.one("SELECT COUNT(*) AS n FROM arcade_rooms WHERE (host=? OR guest=?) AND status IN ('waiting','active')",u.id,u.id).n;
   // hopping between games: a new table retires your oldest unfinished solo table instead of hitting the cap
   if(count>=8){const old=this.one("SELECT id,state FROM arcade_rooms WHERE host=? AND guest=? AND status='active' ORDER BY updated ASC LIMIT 1",u.id,HOUSE);if(old){const st=JSON.parse(old.state);st.finished=true;st.winner=null;st.message='Table set aside when you started another solo game.';this.db.exec("UPDATE arcade_rooms SET status='finished',state=?,version=version+1,updated=? WHERE id=?",JSON.stringify(st),NOW(),old.id);count--}}
   assert(count<8,'Maximum eight unfinished tables per user');const id=crypto.randomUUID();if(d.solo===true){assert(this.one('SELECT id FROM arcade_users WHERE id=? AND username=?',HOUSE,HOUSE_NAME),'House seat unavailable');const state=newGame(d.game as Game);housePlay(state);this.db.exec("INSERT INTO arcade_rooms VALUES(?,?,?,?,?,?,1,?,?)",id,d.game,u.id,HOUSE,state.finished?'finished':'active',JSON.stringify(state),NOW(),NOW())}else this.db.exec("INSERT INTO arcade_rooms VALUES(?,?,?,NULL,'waiting',NULL,1,?,?)",id,d.game,u.id,NOW(),NOW());this.db.exec('INSERT INTO arcade_creates VALUES(?,?,?,?)',u.id,d.key,d.game,id);return this.view(this.room(id),u.id)}),201)}
  const match=path.match(/^\/casino\/rooms\/([0-9a-f-]{36})(?:\/(join|action|leave))?$/);
  if(!match)return fail(404,'Not found');const id=match[1],verb=match[2];
  if(!verb&&method==='GET'){try{return json(this.view(this.room(id),u.id))}catch(e){return fail(403,'Join this table first')}}
  if(verb==='join'&&method==='POST'){return json(this.db.tx(()=>{const r=this.room(id);if(r.host===u.id||r.guest===u.id)return this.view(r,u.id);assert(r.status==='waiting'&&!r.guest,'Table full or closed');const count=this.one("SELECT COUNT(*) AS n FROM arcade_rooms WHERE (host=? OR guest=?) AND status IN ('waiting','active')",u.id,u.id).n;assert(count<8,'Maximum eight unfinished tables');const state=newGame(r.game as Game);this.db.exec("UPDATE arcade_rooms SET guest=?,state=?,status=?,version=version+1,updated=? WHERE id=?",u.id,JSON.stringify(state),state.finished?'finished':'active',NOW(),id);return this.view(this.room(id),u.id)}))}
  if(verb==='leave'&&method==='POST'){return json(this.db.tx(()=>{const r=this.room(id);const v=this.view(r,u.id);if(r.status==='waiting')this.db.exec("UPDATE arcade_rooms SET status='closed',version=version+1,updated=? WHERE id=?",NOW(),id);else if(r.status==='active'){const s=JSON.parse(r.state);s.finished=true;s.winner=1-v.seat;s.message='Opponent left the practice table.';this.db.exec("UPDATE arcade_rooms SET state=?,status='finished',version=version+1,updated=? WHERE id=?",JSON.stringify(s),NOW(),id)}return this.view(this.room(id),u.id)}))}
  if(verb==='action'&&method==='POST'){const d=await body(req);assert(typeof d.key==='string'&&KEY.test(d.key)&&Number.isSafeInteger(d.version)&&d.action&&typeof d.action==='object','Invalid action envelope');const payload=JSON.stringify([d.version,d.action]);return json(this.db.tx(()=>{const r=this.room(id),v=this.view(r,u.id),old=this.one('SELECT * FROM arcade_actions WHERE room=? AND user_id=? AND key=?',id,u.id,d.key);if(old){assert(old.payload===payload,'Action key reused');return v}assert(r.status==='active'&&r.version===d.version,'Table updated; refresh and try again');const s=action(JSON.parse(r.state),v.seat,d.action);if(r.guest===HOUSE)housePlay(s);this.db.exec('UPDATE arcade_rooms SET state=?,status=?,version=version+1,updated=? WHERE id=?',JSON.stringify(s),s.finished?'finished':'active',NOW(),id);this.db.exec('INSERT INTO arcade_actions VALUES(?,?,?,?,?,?)',id,u.id,d.key,payload,r.version+1,NOW());return this.view(this.room(id),u.id)}))}
  return fail(405,'Method not allowed');
 }catch(e){if(e instanceof RuleError)return fail(409,e.message);if(e instanceof Error&&'status' in e&&typeof e.status==='number'&&e.status>=400&&e.status<500)return fail(e.status,e.message);console.error('Arcade error',e instanceof Error?e.name:'unknown');return fail(500,'Table operation failed')}}
}
