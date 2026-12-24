// Isolated SEXCHUN8 listener inbox. Links are reference metadata, never fetched or played.
type Store = {exec:(sql:string,...args:any[])=>any[],tx:<T>(fn:()=>T)=>T};
type Submission = {kind:'request'|'shoutout',name:string,message:string,url:string};
type RadioRow=Submission & {id:string,status:'pending'|'approved'|'rejected',created:number,starts_at:number|null,ends_at:number|null};
export class RadioFault extends Error {status:number;constructor(status:number,message:string){super(message);this.status=status;}}
const fail=(status:number,message:string):never=>{throw new RadioFault(status,message)};
const clean=(v:unknown,max:number,field:string,required=false)=>{
 if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/u.test(v))fail(400,'Invalid '+field);
 const s=(v as string).trim();if(required&&!s)fail(400,field+' is required');return s;
};
export function validateRadioSubmission(input:unknown):Submission {
 if(!input||typeof input!=='object'||Array.isArray(input))fail(400,'Invalid submission');
 const b=input as Record<string,unknown>;
 if(Object.keys(b).length!==4||!['kind','name','message','url'].every(k=>Object.hasOwn(b,k)))fail(400,'Unexpected submission fields');
 if(b.kind!=='request'&&b.kind!=='shoutout')fail(400,'Invalid submission type');
 const kind=b.kind as Submission['kind'],name=clean(b.name,48,'display name')||'Listener',message=clean(b.message,kind==='shoutout'?200:160,kind==='shoutout'?'shout-out':'artist and title',true);
 let url=clean(b.url,600,'link');
 if(kind==='shoutout'&&url)fail(400,'Shout-outs cannot contain links');
 if(url){
  let u:URL;try{u=new URL(url)}catch{return fail(400,'Invalid link')}
  const host=u.hostname.toLowerCase();
  const allowed=['youtu.be','youtube.com','www.youtube.com','music.youtube.com','open.spotify.com','music.apple.com','soundcloud.com','www.soundcloud.com','bandcamp.com','www.bandcamp.com','tidal.com','listen.tidal.com','www.deezer.com'];
  if(u.protocol!=='https:'||u.username||u.password||u.port||(!allowed.includes(host)&&!host.endsWith('.bandcamp.com'))) fail(400,'Use a supported HTTPS music-service link');
  url=u.toString();
 }
 return {kind,name,message,url};
}
const DAY=86400,HOLD=7*DAY,SHOW=20,MAX_ROWS=500;
export class RadioQueue {
 private db:Store;
 constructor(db:Store){
  this.db=db;
  db.exec("CREATE TABLE IF NOT EXISTS sx8_inbox(id TEXT PRIMARY KEY,kind TEXT NOT NULL,name TEXT NOT NULL,message TEXT NOT NULL,url TEXT NOT NULL,source_hash TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,starts_at INTEGER,ends_at INTEGER)");
  db.exec('CREATE INDEX IF NOT EXISTS sx8_inbox_status_time ON sx8_inbox(status,created)');
  db.exec('CREATE INDEX IF NOT EXISTS sx8_inbox_source_time ON sx8_inbox(source_hash,created)');
 }
 private cleanup(now:number){
  this.db.exec("DELETE FROM sx8_inbox WHERE created<? AND (status!='approved' OR ends_at IS NULL OR ends_at<=?)",now-HOLD,now);
 }
 submit(input:unknown,sourceHash:string,now:number){
  const v=validateRadioSubmission(input);
  return this.db.tx(()=>{
   this.cleanup(now);
   const recent=this.db.exec('SELECT COUNT(*) AS n FROM sx8_inbox WHERE source_hash=? AND created>?',sourceHash,now-60)[0].n;
   if(recent>=4)fail(429,'Too many submissions. Please wait one minute.');
   const hour=this.db.exec('SELECT COUNT(*) AS n FROM sx8_inbox WHERE source_hash=? AND created>?',sourceHash,now-3600)[0].n;
   if(hour>=20)fail(429,'Hourly submission limit reached.');
   const count=this.db.exec('SELECT COUNT(*) AS n FROM sx8_inbox')[0].n;
   if(count>=MAX_ROWS)fail(503,'The station inbox is full. Please try again later.');
   const id=crypto.randomUUID();
   this.db.exec("INSERT INTO sx8_inbox(id,kind,name,message,url,source_hash,status,created) VALUES(?,?,?,?,?,?,'pending',?)",id,v.kind,v.name,v.message,v.url,sourceHash,now);
   return {id,status:'pending',kind:v.kind};
  });
 }
 publicView(now:number){
  const active=this.db.exec("SELECT id,name,message,starts_at,ends_at FROM sx8_inbox WHERE kind='shoutout' AND status='approved' AND starts_at<=? AND ends_at>? ORDER BY starts_at,id LIMIT 1",now,now)[0]??null;
  const upcoming=this.db.exec("SELECT id,name,message,starts_at,ends_at FROM sx8_inbox WHERE kind='shoutout' AND status='approved' AND starts_at>? ORDER BY starts_at,id LIMIT 30",now);
  const requests=this.db.exec("SELECT id,message,created FROM sx8_inbox WHERE kind='request' AND status='approved' AND created>? ORDER BY created,id LIMIT 30",now-HOLD);
  return {serverTime:now,active,upcoming,requests};
 }
 adminView(now:number){
  // Never expose IP-derived rate-limit keys, even to the browser admin UI.
  const rows=this.db.exec("SELECT id,kind,name,message,url,status,created,starts_at,ends_at FROM sx8_inbox ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,created,id LIMIT 500");
  return {serverTime:now,rows};
 }
 review(input:unknown,now:number){
  if(!input||typeof input!=='object'||Array.isArray(input))fail(400,'Invalid review');
  const b=input as Record<string,unknown>;
  if(Object.keys(b).length!==2||typeof b.id!=='string'||!/^[0-9a-f-]{36}$/i.test(b.id)||!['approve','reject','remove'].includes(String(b.action)))fail(400,'Invalid review action');
  return this.db.tx(()=>{
   const row=this.db.exec('SELECT * FROM sx8_inbox WHERE id=?',b.id)[0] as RadioRow|undefined;
   if(!row)fail(404,'Submission not found');
   if(b.action==='remove'){
    // Keep a small tombstone for rate-limit accounting until normal retention.
    this.db.exec("UPDATE sx8_inbox SET status='rejected',name='',message='',url='',starts_at=NULL,ends_at=NULL WHERE id=?",b.id);
    return {id:b.id,status:'removed'};
   }
   if(row!.status!=='pending')fail(409,'Submission already reviewed');
   if(b.action==='reject'){this.db.exec("UPDATE sx8_inbox SET status='rejected' WHERE id=?",b.id);return {id:b.id,status:'rejected'};}
   let start:null|number=null,end:null|number=null;
   if(row!.kind==='shoutout'){
    const last=this.db.exec("SELECT MAX(ends_at) AS t FROM sx8_inbox WHERE kind='shoutout' AND status='approved' AND ends_at>?",now)[0].t;
    start=Math.max(now,Number(last)||now);end=start+SHOW;
    if(end>now+1800)fail(409,'Shout-out queue is full. Try again after some announcements finish.');
   }
   this.db.exec("UPDATE sx8_inbox SET status='approved',starts_at=?,ends_at=? WHERE id=?",start,end,b.id);
   return {id:b.id,status:'approved',starts_at:start,ends_at:end};
  });
 }
}
