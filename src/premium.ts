/* premium.ts — Blueback Gaming PREMIUM PROGRAM, server side (Stage 1, STAGED).
 *
 * Lands at repo src/premium.ts at the Release Cue deploy step; routes wire
 * into Casino.fetch (see casino.premium.patch.md). Follows the house
 * sub-module pattern (RadioQueue / StageQueue): a class constructed with
 * the Machine DO's shared Store, schema created in the constructor, all
 * state in the DO's SQLite — the back-end's existing storage pattern.
 * Identity photos are bounded JPEG data URLs (TEXT) and outbox rows are
 * bounded package JSON — no new storage for those. VIDEO BYTES live in
 * R2 behind the PREMIUM_MEDIA binding (deploy-step addition, Howard's
 * order 2026-12-29): PUT/GET /casino/premium/media/:packageId, below.
 * The bucket handle is injected exactly like the Store; without it the
 * media routes answer 503 and everything else works unchanged.
 *
 * Member-scoped: every method takes the signed-in arcade user id resolved
 * by Casino.account(req) — the same gate as /casino/me. Play credits only;
 * DEMO_ONLY; no payment fields exist in this module by design.
 *
 * Delivery gate: accepted packages persist with status 'queued-gated'.
 * Persisting + queueing is NOT delivery — carrier sending still requires
 * Howard's Azure Communication Services authorization
 * (blueback-npc-exchange) and throws GATE_CLOSED on the client transport
 * until then.
 */
type Store={exec:(sql:string,...a:any[])=>any[],tx:<T>(fn:()=>T)=>T};
/* The slice of the R2 bucket binding this module uses (PREMIUM_MEDIA). */
type MediaBucket={put:(key:string,body:ArrayBuffer,opts?:any)=>Promise<any>,get:(key:string)=>Promise<any>};
export const MEDIA_BODY_MAX=209715200;
export class PremiumFault extends Error{status:number;constructor(status:number,message:string){super(message);this.status=status;}}
const NOW=()=>Math.floor(Date.now()/1000);
const iso=(sec:number)=>new Date(sec*1000).toISOString();
const PHOTO_MAX_CHARS=200000,PHOTO_PREFIX='data:image/jpeg;base64,';
export const IDENTITY_BODY_MAX=262144,PACKAGE_BODY_MAX=16384;
const KINDS=['flight','bodycam','gameplay'];
const SURFACE_BY_GAME:Record<string,string>={'flight-school':'hangar','on-the-beat':'precinct'};
const PKG_ID=/^[A-Za-z0-9_-]{8,128}$/;
function bad(status:number,msg:string):never{throw new PremiumFault(status,msg);}
function ensure(c:unknown,status:number,msg:string){if(!c)bad(status,msg);}
function isObj(x:any){return !!x&&typeof x==='object'&&!Array.isArray(x);}
function premiumJson(data:any,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}

/* Dedicated body reader (casino.ts body() caps at 8192 — too small for a
 * bounded portrait; readStageBody is the precedent for a module reader). */
export async function readPremiumBody(req:Request,max:number){
 ensure(req.headers.get('content-type')?.startsWith('application/json'),415,'JSON required');
 const raw=await req.text();
 ensure(raw.length<=max,413,'Request too large');
 try{return JSON.parse(raw);}catch{bad(400,'Malformed JSON');}
}

const SCHEMA=[
 'CREATE TABLE IF NOT EXISTS premium_identities(user_id TEXT PRIMARY KEY,member_id TEXT NOT NULL,display_name TEXT NOT NULL,photo_data_url TEXT,member_since INTEGER NOT NULL,tier TEXT NOT NULL,founding_number INTEGER,updated INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS premium_outbox(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,game_id TEXT NOT NULL,kind TEXT NOT NULL,channels TEXT NOT NULL,recipient_json TEXT NOT NULL,media_json TEXT NOT NULL,brand_json TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS premium_outbox_user ON premium_outbox(user_id,created)',
 'CREATE TABLE IF NOT EXISTS premium_replies(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,game_id TEXT NOT NULL,surface TEXT NOT NULL,from_addr TEXT,body TEXT NOT NULL,in_reply_to TEXT,created INTEGER NOT NULL,read INTEGER NOT NULL DEFAULT 0)',
 'CREATE INDEX IF NOT EXISTS premium_replies_user ON premium_replies(user_id,created)'
];

export class PremiumProgram{
 db:Store; media?:MediaBucket;
 constructor(db:Store,media?:MediaBucket){this.db=db;this.media=media;for(const q of SCHEMA)this.db.exec(q);}
 one(q:string,...a:any[]){return this.db.exec(q,...a)[0];}

 /* --- identity -------------------------------------------------------- */
 identityView(r:any){
  if(!r)return null;
  return {memberId:r.member_id,displayName:r.display_name,photoDataUrl:r.photo_data_url,memberSince:iso(r.member_since),tier:r.tier,foundingNumber:r.founding_number,updated:iso(r.updated)};
 }
 getIdentity(userId:string){return this.identityView(this.one('SELECT * FROM premium_identities WHERE user_id=?',userId));}
 /* The member controls displayName + photoDataUrl ONLY. memberId,
  * memberSince, tier and foundingNumber are house-held: minted/preserved
  * server-side, never accepted from the client (server wins on sign-in). */
 upsertIdentity(userId:string,input:any,now:number){
  ensure(isObj(input),400,'Identity object required');
  const fields=Object.keys(input);
  ensure(fields.length>=1&&fields.every(k=>k==='displayName'||k==='photoDataUrl'),400,'Only displayName and photoDataUrl may be sent');
  let displayName:string|undefined,photo:string|null|undefined;
  if('displayName' in input){ensure(typeof input.displayName==='string',400,'displayName must be text');displayName=input.displayName.trim();ensure(displayName.length>=1&&displayName.length<=60,400,'displayName must be 1–60 characters');}
  if('photoDataUrl' in input){
   if(input.photoDataUrl===null)photo=null;
   else{ensure(typeof input.photoDataUrl==='string'&&input.photoDataUrl.startsWith(PHOTO_PREFIX),400,'photoDataUrl must be a JPEG data URL');ensure(input.photoDataUrl.length<=PHOTO_MAX_CHARS,413,'photoDataUrl too large');photo=input.photoDataUrl;}
  }
  return this.db.tx(()=>{
   const old=this.one('SELECT * FROM premium_identities WHERE user_id=?',userId);
   if(old){
    this.db.exec('UPDATE premium_identities SET display_name=?,photo_data_url=?,updated=? WHERE user_id=?',
     displayName!==undefined?displayName:old.display_name,photo!==undefined?photo:old.photo_data_url,now,userId);
    return {record:this.getIdentity(userId),created:false};
   }
   const uuid=crypto.randomUUID(),memberId='MBR-'+uuid.split('-')[0].toUpperCase()+'-'+uuid.split('-')[1].toUpperCase();
   this.db.exec('INSERT INTO premium_identities VALUES(?,?,?,?,?,?,?,?)',userId,memberId,displayName||'Member',photo!==undefined?photo:null,now,'BETA',null,now);
   return {record:this.getIdentity(userId),created:true};
  });
 }

 /* --- exchange outbox --------------------------------------------------- */
 validatePackage(p:any){
  ensure(isObj(p),400,'Package object required');
  ensure(typeof p.id==='string'&&PKG_ID.test(p.id),400,'Invalid package id');
  ensure(typeof p.gameId==='string'&&p.gameId.length>=1&&p.gameId.length<=64,400,'Invalid gameId');
  ensure(KINDS.includes(p.kind),400,'Invalid kind');
  ensure(Array.isArray(p.channels)&&p.channels.length>=1&&p.channels.length<=2&&p.channels.every((c:any)=>c==='sms'||c==='email'),400,'Invalid channels');
  ensure(isObj(p.recipient),400,'Recipient required');
  const phone=p.recipient.phone,email=p.recipient.email;
  ensure(phone||email,400,'Recipient needs a phone or an email');
  if(phone)ensure(typeof phone==='string'&&phone.length<=32,400,'Invalid phone');
  if(email)ensure(typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),400,'Invalid email');
  ensure(isObj(p.media),400,'Media descriptor required');
  if(p.media.type==='replay')ensure(typeof p.media.replayRef==='string'&&p.media.replayRef.length>=1&&p.media.replayRef.length<=256,400,'Invalid replayRef');
  else if(p.media.type==='video-blob'){
   ensure(Number.isSafeInteger(p.media.size)&&p.media.size>=0&&p.media.size<=209715200,400,'Invalid media size');
   ensure(typeof p.media.mimeType==='string'&&(p.media.mimeType.startsWith('video/webm')||p.media.mimeType.startsWith('video/mp4')),400,'Invalid media type');
  }else bad(400,'Unknown media type');
  ensure(isObj(p.brand)&&typeof p.brand.gameName==='string'&&typeof p.brand.playUrl==='string',400,'Brand block required');
  const canonical=JSON.stringify({id:p.id,gameId:p.gameId,kind:p.kind,channels:p.channels,recipient:{phone:phone||null,email:email||null},media:p.media,brand:p.brand});
  ensure(canonical.length<=12288,413,'Package too large');
  return canonical;
 }
 packageView(r:any){
  return {id:r.id,gameId:r.game_id,kind:r.kind,channels:JSON.parse(r.channels),recipient:JSON.parse(r.recipient_json),
   media:JSON.parse(r.media_json),brand:JSON.parse(r.brand_json),status:r.status,createdAt:iso(r.created),updatedAt:iso(r.updated)};
 }
 /* Accept = persist + queue. Status is 'queued-gated': the Azure delivery
  * gate is unchanged, so nothing here sends. Idempotent by package id —
  * same id + same payload replays; same id + different payload is 409
  * (the house requests-table pattern). */
 acceptPackage(userId:string,pkg:any,now:number){
  const canonical=this.validatePackage(pkg);
  return this.db.tx(()=>{
   const old=this.one('SELECT * FROM premium_outbox WHERE id=?',pkg.id);
   if(old){
    ensure(old.user_id===userId,409,'Package id already used');
    const oldCanonical=JSON.stringify({id:old.id,gameId:old.game_id,kind:old.kind,channels:JSON.parse(old.channels),recipient:JSON.parse(old.recipient_json),media:JSON.parse(old.media_json),brand:JSON.parse(old.brand_json)});
    ensure(oldCanonical===canonical,409,'Package id reused with different input');
    return {package:this.packageView(old),replayed:true};
   }
   this.db.exec('INSERT INTO premium_outbox VALUES(?,?,?,?,?,?,?,?,?,?,?)',pkg.id,userId,pkg.gameId,pkg.kind,
    JSON.stringify(pkg.channels),JSON.stringify({phone:pkg.recipient.phone||null,email:pkg.recipient.email||null}),
    JSON.stringify(pkg.media),JSON.stringify(pkg.brand),'queued-gated',now,now);
   return {package:this.packageView(this.one('SELECT * FROM premium_outbox WHERE id=?',pkg.id)),replayed:false};
  });
 }
 listOutbox(userId:string,limit=50){
  const n=Math.max(1,Math.min(200,Math.floor(limit)||50));
  return this.db.exec('SELECT * FROM premium_outbox WHERE user_id=? ORDER BY created DESC,rowid DESC LIMIT ?',userId,n).map(r=>this.packageView(r));
 }

 /* --- media bytes (R2, PREMIUM_MEDIA) -------------------------------------
  * A send package with media.type 'video-blob' names bytes the member's
  * device captured; this is where those bytes get their server home.
  * Keyed premium/<userId>/<packageId>; only the owning member may PUT or
  * GET, and only against their own persisted package. Uploading bytes is
  * storage, not delivery — the package stays 'queued-gated' and the
  * Azure carrier gate is untouched. */
 mediaKey(userId:string,packageId:string){return 'premium/'+userId+'/'+packageId;}
 mediaPackage(userId:string,packageId:string){
  const row=this.one('SELECT * FROM premium_outbox WHERE id=?',packageId);
  ensure(row&&row.user_id===userId,404,'Package not found');
  return row;
 }
 async putMedia(userId:string,packageId:string,req:Request){
  ensure(this.media,503,'PREMIUM_MEDIA storage is not configured on this deployment');
  const row=this.mediaPackage(userId,packageId);
  const media=JSON.parse(row.media_json);
  ensure(media.type==='video-blob',409,'Package does not carry uploadable video bytes');
  const contentType=(req.headers.get('content-type')||'').split(';')[0].trim();
  ensure(contentType==='video/webm'||contentType==='video/mp4',415,'Video bytes must be video/webm or video/mp4');
  const declared=Number(req.headers.get('content-length')||0);
  ensure(!declared||declared<=MEDIA_BODY_MAX,413,'Media too large');
  const bytes=await req.arrayBuffer();
  ensure(bytes.byteLength>=1&&bytes.byteLength<=MEDIA_BODY_MAX,413,'Media too large');
  const key=this.mediaKey(userId,packageId);
  const prior=await this.media!.get(key);
  await this.media!.put(key,bytes,{httpMetadata:{contentType},customMetadata:{userId,packageId}});
  return {packageId,size:bytes.byteLength,contentType,replaced:!!prior};
 }
 async getMedia(userId:string,packageId:string){
  ensure(this.media,503,'PREMIUM_MEDIA storage is not configured on this deployment');
  const row=this.mediaPackage(userId,packageId);
  const obj=await this.media!.get(this.mediaKey(userId,packageId));
  ensure(obj,404,'Media not uploaded yet');
  const stored=JSON.parse(row.media_json);
  return new Response(obj.body,{status:200,headers:{'Content-Type':obj.httpMetadata?.contentType||stored.mimeType||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }

 /* --- replies (inbound) ---------------------------------------------------
  * recordReply is the write path the Azure Communication Services inbound
  * webhook will call once Howard authorizes blueback-npc-exchange. Stage 1
  * exposes NO public inbound route — replies are recorded only through
  * this method (tests, and the future gated webhook). */
 recordReply(userId:string,input:any,now:number){
  ensure(isObj(input),400,'Reply object required');
  ensure(typeof input.gameId==='string'&&input.gameId.length>=1&&input.gameId.length<=64,400,'Invalid gameId');
  ensure(typeof input.body==='string'&&input.body.length>=1&&input.body.length<=2000,400,'Reply body must be 1–2000 characters');
  if(input.from!==undefined&&input.from!==null)ensure(typeof input.from==='string'&&input.from.length<=254,400,'Invalid from');
  if(input.inReplyTo!==undefined&&input.inReplyTo!==null)ensure(typeof input.inReplyTo==='string'&&PKG_ID.test(input.inReplyTo),400,'Invalid inReplyTo');
  const id='RPL-'+crypto.randomUUID().split('-')[0].toUpperCase();
  const surface=SURFACE_BY_GAME[input.gameId]||'lobby';
  this.db.exec('INSERT INTO premium_replies VALUES(?,?,?,?,?,?,?,?,0)',id,userId,input.gameId,surface,input.from||null,input.body,input.inReplyTo||null,now);
  return {id,at:iso(now),from:input.from||null,body:input.body,gameId:input.gameId,surface,inReplyTo:input.inReplyTo||null,read:false};
 }
 listInbox(userId:string,gameId?:string){
  const rows=gameId
   ? this.db.exec('SELECT * FROM premium_replies WHERE user_id=? AND game_id=? ORDER BY created ASC,rowid ASC',userId,gameId)
   : this.db.exec('SELECT * FROM premium_replies WHERE user_id=? ORDER BY created ASC,rowid ASC',userId);
  return rows.map((r:any)=>({id:r.id,at:iso(r.created),from:r.from_addr,body:r.body,gameId:r.game_id,surface:r.surface,inReplyTo:r.in_reply_to,read:!!r.read}));
 }
 markReplyRead(userId:string,id:string){
  ensure(typeof id==='string'&&/^[A-Za-z0-9_-]{8,128}$/.test(id),400,'Invalid reply id');
  const row=this.one('SELECT id FROM premium_replies WHERE id=? AND user_id=?',id,userId);
  ensure(row,404,'Reply not found');
  this.db.exec('UPDATE premium_replies SET read=1 WHERE id=?',id);
  return {ok:true};
 }
}

/* Route handler — Casino.fetch calls this AFTER its account gate (the
 * caller resolves the signed-in user, exactly like /casino/me). Returns
 * null for non-premium paths so the router falls through untouched. */
export async function handlePremiumRoute(premium:PremiumProgram,user:{id:string},req:Request){
 const url=new URL(req.url),path=url.pathname;
 if(!path.startsWith('/casino/premium/'))return null;
 try{
  if(path==='/casino/premium/identity'){
   if(req.method==='GET')return premiumJson({identity:premium.getIdentity(user.id)});
   if(req.method==='PUT'){const body=await readPremiumBody(req,IDENTITY_BODY_MAX);const r=premium.upsertIdentity(user.id,body,NOW());return premiumJson({identity:r.record},r.created?201:200);}
   return premiumJson({error:'Method not allowed'},405);
  }
  if(path==='/casino/premium/outbox'){
   if(req.method==='GET')return premiumJson({packages:premium.listOutbox(user.id)});
   if(req.method==='POST'){const body=await readPremiumBody(req,PACKAGE_BODY_MAX);const r=premium.acceptPackage(user.id,body,NOW());return premiumJson({package:r.package},r.replayed?200:201);}
   return premiumJson({error:'Method not allowed'},405);
  }
  if(path==='/casino/premium/inbox'){
   if(req.method==='GET'){const g=url.searchParams.get('gameId');return premiumJson({replies:premium.listInbox(user.id,g||undefined)});}
   if(req.method==='POST')return premiumJson({error:'Replies arrive through the house exchange; inbound posting opens with the Azure authorization (blueback-npc-exchange)'},405);
   return premiumJson({error:'Method not allowed'},405);
  }
  const mm=path.match(/^\/casino\/premium\/media\/([A-Za-z0-9_-]{8,128})$/);
  if(mm){
   if(req.method==='PUT'){const r=await premium.putMedia(user.id,mm[1],req);return premiumJson({media:r},r.replaced?200:201);}
   if(req.method==='GET')return await premium.getMedia(user.id,mm[1]);
   return premiumJson({error:'Method not allowed'},405);
  }
  const m=path.match(/^\/casino\/premium\/inbox\/([A-Za-z0-9_-]{8,128})\/read$/);
  if(m){if(req.method!=='POST')return premiumJson({error:'Method not allowed'},405);premium.markReplyRead(user.id,m[1]);return premiumJson({ok:true});}
  return premiumJson({error:'Not found'},404);
 }catch(e){
  if(e instanceof PremiumFault)return premiumJson({error:e.message},e.status);
  throw e;
 }
}
