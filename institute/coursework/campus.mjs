import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { tracks, rubric, threshold } from './catalog.mjs';
import { azureSender } from './mail.mjs';

const hash = value=>createHash('sha256').update(value).digest('hex');
const same = (raw,digest)=>/^[0-9a-f]{64}$/.test(digest||'') &&
  timingSafeEqual(Buffer.from(hash(raw),'hex'),Buffer.from(digest,'hex'));
const stamp=()=>Math.floor(Date.now()/1000);
const key='__Host-bu_semester';
const secret=()=>randomBytes(32).toString('hex');
class Problem extends Error {constructor(message,status){super(message);this.status=status}}
function need(value,message='Access denied.',status=403){if(!value) throw new Problem(message,status)}
function text(value,max,min=1){
  need(typeof value==='string'&&value.trim().length>=min&&value.length<=max,'Check the length of your entry.',400);
  return value.trim();
}
const emailOf=v=>text(v,254,5).toLowerCase();
const discussionRooms = new Set(tracks.map(t=>t.id));
import { academic } from './progress.mjs';
const cookie=(token,seconds)=>key+'='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+seconds;
const reply=(data,status=200,setCookie)=>Response.json(data,{status,headers:{
  'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer',
  ...(setCookie?{'set-cookie':setCookie}:{})
}});

// Isolate this entirely from the registrar's enrollment and transcript writer.
export function openCampus({dataDir,registrar,env,send=azureSender(env),clock=stamp}) {
  const db=new DatabaseSync(join(dataDir,'coursework.sqlite'));
  db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
  const get=(sql,...params)=>db.prepare(sql).get(...params);
  const run=(sql,...params)=>db.prepare(sql).run(...params);
  const list=(sql,...params)=>db.prepare(sql).all(...params);
  const settings=k=>get('SELECT value FROM settings WHERE name=?',k)?.value;
  const set=(k,v)=>run('INSERT OR REPLACE INTO settings VALUES(?,?)',k,v);
  const journal=(actor,action,ref='')=>run('INSERT INTO audit(at,actor,action,ref) VALUES(?,?,?,?)',clock(),actor,action,String(ref));
  const accounts=new Map();
  for(const entry of JSON.parse(env.BU_STAFF_JSON||'[]')){
    if(!/^[a-z][a-z0-9._-]{2,60}$/i.test(entry.login)||!['admin','instructor','advisor'].includes(entry.role)||
       !/^[0-9a-f]{64}$/.test(entry.digest)||accounts.has('@'+entry.login)||
       [...accounts.values()].some(a=>a.digest===entry.digest))throw Error('Invalid named staff configuration');
    accounts.set('@'+entry.login,entry);
  }
  const ready=()=>env.BU_RECORDS_READY==='true'&&send&&mailbox()&&[...accounts.values()].some(x=>x.role==='admin');
  const mailbox=()=>env.BU_INBOX || settings('inbox');
  const waiting=new Map();
  function throttle(id,max,seconds){
    const now=clock();
    if(waiting.size>1000) for(const [k,v] of waiting) if(now>=v.until) waiting.delete(k);
    const old=waiting.get(id);
    need(old||waiting.size<5000,'Try again later.',429);
    const limit=old&&old.until>now?old:{n:0,until:now+seconds};
    waiting.set(id,limit);need(++limit.n<=max,'Please wait before trying again.',429);
  }
  const findStudent=(field,value)=>registrar.prepare('SELECT s.id,s.number,s.email,s.age_band,s.status,a.guardian_consent FROM students s JOIN applications a ON s.application_id=a.id WHERE s.'+field+'=?').bind(value).first();
  const allowed = s=>s?.status==='active' && (s.age_band==='18+'||s.guardian_consent===1) &&
    get('SELECT active FROM roster WHERE student=?',s.id)?.active!==0;
  const eligible=(s,t)=>s.age_band==='18+'||['core','youth','extra'].includes(t);
  const summary=(student)=>list('SELECT course,MAX(score) best,COUNT(*) attempts FROM attempts WHERE student=? GROUP BY course',student);
  const school=academic({get,list,run,clock,settings,set,need,text,journal,eligible,db,accounts});
  const createSession=(actor)=>{
    const token=secret(), age=accounts.has(actor)?1800:28800;
    run('DELETE FROM sessions WHERE expires<=?',clock());
    run('INSERT INTO sessions VALUES(?,?,?,?)',hash(token),actor,clock()+age,accounts.has(actor)?hash(JSON.stringify(accounts.get(actor))):null);
    return reply({ok:true},200,cookie(token,age));
  };
  // An outbox failure must never remove a sign-in or interfere with another service.
  let sending=false;
  async function notify(){
    if(sending||!send||!mailbox())return;
    sending=true;
    try{
      const row=get("SELECT o.*,r.email FROM outbox o JOIN roster r USING(student) WHERE state='pending' AND attempts<4 ORDER BY attempts,id LIMIT 1");
      if(!row)return;
      run('UPDATE outbox SET attempts=attempts+1 WHERE id=?',row.id);
      try {
        const link=await send(mailbox(),'Blueback University student sign-in',
          'Verified student email: '+row.email+'\nSigned in at '+new Date(row.at*1000).toISOString()+'\nNotice '+row.id);
        run("UPDATE outbox SET state='accepted',operation=? WHERE id=?",link||null,row.id);
      } catch { journal('mail','retry needed',row.id); }
    } finally {sending=false}
  }
  const timer=setInterval(()=>{notify().catch(()=>{})},60000);
  timer.unref();
  async function route(req,client){
    const url=new URL(req.url), path=url.pathname.slice('/api/campus/'.length);
    need(['GET','POST'].includes(req.method),'Method unavailable.',405);
    const post=req.method==='POST';
    if(post){
      need(req.headers.get('origin')===url.origin && req.headers.get('content-type')?.split(';')[0]==='application/json' &&
        req.headers.get('x-bu-request')==='1','Use the campus page on this host.');
    }
    const b=post?await req.json().catch(()=>null):Object.fromEntries(url.searchParams);
    need(b&&typeof b==='object'&&!Array.isArray(b),'Expected a form.',400);
    const beta=settings('beta')==='open';
    const me=(req.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-bu_semester=([a-f0-9]{64})(?:;|$)/)?.[1];
    const digest=hash(me||'');
    const session=get('SELECT * FROM sessions WHERE digest=? AND expires>?',digest,clock());
    const actor=session?.actor;
    const staff=accounts.get(actor),isAdmin=!!staff,owner=staff?.role==='admin';
    if(actor?.startsWith('@'))need(staff&&session.generation===hash(JSON.stringify(staff)),'Sign in again.',401);
    if(!post&&path==='info') return reply({campus:true,beta,notice:settings('notice'),mailReady:!!ready()});
    if(post&&path==='logout'){
      run('DELETE FROM sessions WHERE digest=?',digest);
      return reply({ok:true},200,cookie('',0));
    }
    if(post&&path==='admin-login'){
      throttle('admin:'+client,8,300);
      const account=accounts.get('@'+text(b.login,61));
      need(account&&typeof b.key==='string'&&b.key.length>=32&&same(b.key,account.digest),'Admin sign-in unavailable or key incorrect.',401);
      journal('@'+account.login,'sign-in');return createSession('@'+account.login);
    }
    if(post&&['request','verify'].includes(path)){
      need(beta,'Beta access is closed.',409);
      need(ready(),'Student email service is not configured.',503);
      const email=emailOf(b.email);
      need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)&&b.consent===true,'Confirm the email and privacy notice.',400);
      throttle('login:'+client,30,600);
      const s=await findStudent('email',email);
      if(path==='request'){
        throttle('email:'+hash(email),3,600);
        if(allowed(s)){
          const code=randomBytes(6).toString('hex');
          run('DELETE FROM challenges WHERE expires<=?',clock());
          run('INSERT OR REPLACE INTO challenges VALUES(?,?,?,0)',s.id,hash(code),clock()+600);
          try {
            await send(s.email,'Your Blueback University sign-in code','Your one-use code is '+code+'. It expires in 10 minutes. Do not share it. If you did not request it, ignore this message.');
          } catch {
            run('DELETE FROM challenges WHERE student=? AND digest=?',s.id,hash(code));
            journal('mail','code send failed');
          }
        }
        return reply({message:'If you are admitted, check your email for a one-use code. It expires in ten minutes.'});
      }
      const otp=s&&get('SELECT * FROM challenges WHERE student=?',s.id);
      if(otp)run('UPDATE challenges SET tries=tries+1 WHERE student=?',s.id);
      need(allowed(s)&&otp&&otp.tries<5&&otp.expires>clock()&&typeof b.code==='string'&&same(b.code.trim().toLowerCase(),otp.digest),'Invalid or expired code.',401);
      need(settings('beta')==='open','Beta access is closed.',409);
      run('DELETE FROM challenges WHERE student=?',s.id);
      run('INSERT INTO roster(student,email,alias,last_login) VALUES(?,?,?,?) ON CONFLICT(student) DO UPDATE SET email=excluded.email,last_login=excluded.last_login',
          s.id,s.email,'Scholar '+randomBytes(5).toString('hex'),clock());
      run('INSERT INTO outbox(student,at) VALUES(?,?)',s.id,clock());
      journal(s.id,'verified sign-in');
      notify().catch(()=>{});
      return createSession(s.id);
    }
    need(actor,'Sign in to continue.',401);
    if(!isAdmin)need(ready(),'Student sign-in is closed.',503);
    const s=isAdmin?null:await findStudent('id',actor);
    if(!isAdmin)need(allowed(s)&&get('SELECT email FROM roster WHERE student=?',actor)?.email===s.email,'Student access unavailable.',401);
    const adult=isAdmin||s.age_band==='18+';
    if(!post&&path==='me'){
      const profile=isAdmin?{role:staff.role,login:staff.login}:{role:'student',number:s.number,alias:get('SELECT alias FROM roster WHERE student=?',actor).alias};
      return reply({...profile,beta,adult,notice:settings('notice'),rubric,threshold,
        ...school.pathway(s,isAdmin),
        grades:isAdmin?[]:summary(actor),work:isAdmin?[]:list('SELECT course,week,score,feedback FROM work WHERE student=? ORDER BY id',actor)});
    }
    if(path.startsWith('admin/')){
      need(isAdmin);
      if(!post&&path==='admin/desk'){
        const roster=list('SELECT * FROM roster ORDER BY last_login DESC');
        if(!owner)for(const r of roster)delete r.email;
        const grading=staff.role!=='advisor';
        return reply({roster:roster.map(r=>({...r,grades:summary(r.student)})),
          ...school.analytics(),assignments:list('SELECT * FROM assignments'),
          versions:grading?list('SELECT * FROM rubrics'):[],moderation:grading?list('SELECT * FROM moderation ORDER BY id DESC LIMIT 50'):[],queue:grading?list('SELECT w.*,r.alias FROM work w JOIN roster r USING(student) WHERE w.score IS NULL ORDER BY w.id LIMIT 100'):[],
          placements:grading?list('SELECT p.*,r.alias FROM placement p JOIN roster r USING(student) WHERE p.approved IS NULL ORDER BY p.id'):[],
          graded:grading?list('SELECT w.*,r.alias FROM work w JOIN roster r USING(student) WHERE w.score IS NOT NULL ORDER BY w.id DESC LIMIT 100'):[],
          accounts:owner?[...accounts.values()].map(({login,role})=>({login,role})):[],
          audit:owner?list('SELECT * FROM audit ORDER BY id DESC LIMIT 50'):[],
          mail:list('SELECT state,count(*) n FROM outbox GROUP BY state'),sender:!!send,inbox:owner?mailbox()||'':''});
      }
      need(post,'Action unavailable.',405);
      if(['admin/review','admin/regrade','admin/placement','admin/extension','admin/reset','admin/policy','admin/outreach','admin/sandbox','admin/assign','admin/moderate'].includes(path))
        return reply(school.staffAction(path,b,actor,staff.role));
      if(!['admin/respond','admin/event','admin/cancel','admin/hide'].includes(path))need(owner);
      switch(path){
        case 'admin/notice': set('notice',text(b.notice,1200,0));break;
        case 'admin/beta':
          need(typeof b.open==='boolean','Choose access.',400);
          set('beta',b.open?'open':'closed');
          if(!b.open){run("DELETE FROM sessions WHERE actor NOT LIKE '@%'");run('DELETE FROM challenges')}
          break;
        case 'admin/inbox': {
          const address=emailOf(b.address);
          need(!env.BU_INBOX&&same(address, 'c196a36692d551b43cb96aaab2033d1472c50dbdc494b83742c06e33e5e6d4df'),'Use the confirmed school inbox or check VM configuration.');
          set('inbox',address);break;
        }
        case 'admin/retry':run("UPDATE outbox SET attempts=0 WHERE state='pending' AND attempts>=4");await notify();break;
        case 'admin/active':
          need(typeof b.active==='boolean'&&typeof b.student==='string','Invalid change.',400);
          need(run('UPDATE roster SET active=? WHERE student=?',Number(b.active),b.student).changes,'Student unavailable.',404);
          run('DELETE FROM sessions WHERE actor=?',b.student);run('DELETE FROM challenges WHERE student=?',b.student);break;
        case 'admin/respond':need(run('UPDATE tickets SET response=? WHERE id=?',text(b.response,1600),Number(b.id)).changes,'Request missing.',404);break;
        case 'admin/hide':need(run('UPDATE posts SET hidden=1 WHERE id=?',Number(b.id)).changes,'Post missing.',404);break;
        case 'admin/event':{
          const start=Date.parse(b.starts);
          need(discussionRooms.has(b.room)&&start>clock()*1000,'Choose a future time and a group.',400);
          run('INSERT INTO events(title,room,starts,location) VALUES(?,?,?,?)',text(b.title,100),b.room,new Date(start).toISOString(),text(b.location,200));break;
        }
        case 'admin/cancel':need(run('UPDATE events SET cancelled=1 WHERE id=?',Number(b.id)).changes,'Event missing.',404);break;
        default: throw new Problem('No such action.',404);
      }
      journal(actor,path,b.id??b.student??b.open??b.active??'');return reply({ok:true});
    }
    need(isAdmin||settings('beta')==='open','Beta access is closed.',409);
    if(post&&!isAdmin)throttle('write:'+actor,25,60);
    if(['course','submit','test','grade','save','diagnostic','remediate'].includes(path)){
      need(staff?.role!=='advisor');
      if(isAdmin&&['test','grade','diagnostic'].includes(path))journal(actor,'preview '+path,b.course);
      return reply(school.coursework(path,b,post,actor,s,isAdmin));
    }
    if(path==='support'){
      if(!post)return reply(isAdmin?list('SELECT t.*,r.alias FROM tickets t JOIN roster r USING(student) ORDER BY t.id DESC LIMIT 100'):
        list('SELECT * FROM tickets WHERE student=? ORDER BY id DESC',actor));
      need(!isAdmin&&['Advising','Accessibility','Academic support','Careers','Safety or conduct','Extension','Regrade appeal','Tutoring','Authorship response'].includes(b.topic));
      run('INSERT INTO tickets(student,topic,body,at) VALUES(?,?,?,?)',actor,b.topic,text(b.body,1500,5),clock());
      return reply({ok:true});
    }
    need(adult,'Discussion and meetups are for adults during beta.');
    if(path==='events'&&!post)return reply(list('SELECT e.*,(SELECT count(*) FROM rsvps WHERE event=e.id) going,EXISTS(SELECT 1 FROM rsvps WHERE event=e.id AND student=?) joined FROM events e WHERE cancelled=0 ORDER BY starts',actor));
    if(path==='rsvp'&&post){
      need(!isAdmin&&typeof b.join==='boolean'&&get('SELECT id FROM events WHERE id=? AND cancelled=0 AND starts>?',Number(b.id),new Date(clock()*1000).toISOString()),'Choose an upcoming meetup.',409);
      run(b.join?'INSERT OR IGNORE INTO rsvps VALUES (?,?)':'DELETE FROM rsvps WHERE event=? AND student=?',Number(b.id),actor);
      return reply({ok:true});
    }
    if(path==='posts'){
      need(discussionRooms.has(b.room)&&['chat','discussion'].includes(b.kind),'Choose a group.',400);
      if(!post)return reply(list("SELECT p.id,p.body,p.at,p.reply,coalesce(r.alias,'Faculty') alias,p.flagged FROM posts p LEFT JOIN roster r ON p.actor=r.student WHERE p.hidden=0 AND p.room=? AND p.kind=? AND (? OR p.flagged=0) ORDER BY p.id DESC LIMIT 80",b.room,b.kind,Number(isAdmin)).reverse());
      const message=text(b.body,b.kind==='chat'?600:3000);
      need(!/@|https?:|www\.|(?:\d[ .()+-]*){10}/i.test(message),'Keep links and contact details out of group messages.',400);
      if(b.reply!=null)need(get('SELECT id FROM posts WHERE id=? AND room=? AND kind=? AND hidden=0 AND flagged=0',Number(b.reply),b.room,b.kind),'Reply target unavailable.',409);
      run('INSERT INTO posts(room,actor,kind,body,reply,at) VALUES(?,?,?,?,?,?)',b.room,actor,b.kind,message,b.reply??null,clock());
      return reply({ok:true});
    }
    if(path==='report'&&post){
      need(run('UPDATE posts SET flagged=1 WHERE id=? AND hidden=0',Number(b.id)).changes,'Post unavailable.',404);
      journal(actor,'report',b.id);return reply({ok:true});
    }
    throw new Problem('Not found.',404);
  }
  return {
    async handle(req,client='local'){
      try {return await route(req,client)}
      catch(err){
        if(err instanceof Problem)return reply({error:err.message},err.status);
        return reply({error:'Campus temporarily unavailable.'},503);
      }
    },
    close(){clearInterval(timer);db.close()}
  };
}
