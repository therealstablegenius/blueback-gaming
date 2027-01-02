import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request as httpRequest } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { startSandbox, newSecret, SEATS, REPORT_RETENTION_MS, MODERATOR_SESSION_MS, MAX_REVIEW_DECISIONS } from './sandbox.mjs';
import {newVoicePreference,voiceControl,voiceView} from './proximity-voice-policy.mjs';

const [A,B]=SEATS;
const move=(seq,direction)=>({seq,type:'move',direction});
const block=(seq,target,enabled)=>({seq,type:'block',target,enabled});
const report=(seq,target,reason='spam')=>({seq,type:'report',target,reason});
async function fixture(t,options={}) {
  const directory=mkdtempSync(join(tmpdir(),'blueback-mp-'));
  const credentials={ [A]:newSecret(),[B]:newSecret() };
  let time=100_000, service;
  const config={directory,credentials,now:()=>time,limit:100,...options};
  service=await startSandbox(config);
  t.after(async()=>{await service.close();rmSync(directory,{recursive:true,force:true});});
  async function request(path,{token,body,method=body===undefined?'GET':'POST',headers={}}={}) {
    const res=await fetch(service.url+path,{method,
      headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},
      ...(body!==undefined?{body:JSON.stringify(body)}:{})});
    return {status:res.status,body:await res.json(),headers:res.headers};
  }
  const login=async seat=>{
    const r=await request('/session',{body:{seat,secret:credentials[seat]}});
    assert.equal(r.status,200,JSON.stringify(r.body));
    return r.body;
  };
  const snapshot=token=>request('/snapshot',{token});
  const command=(token,body)=>request('/command',{token,body});
  const disconnect=token=>request('/disconnect',{token,method:'POST'});
  function dbRead() {
    const db=new DatabaseSync(join(directory,'fictional-city.sqlite'),{readOnly:true});
    try{return JSON.parse(db.prepare('SELECT state FROM checkpoint WHERE id=1').get().state);}finally{db.close();}
  }
  return {directory, config, credentials,request,login,snapshot,command,disconnect,dbRead,
    get url(){return service.url;}, advance(ms){time+=ms;},
    async restart(){await service.close();service=await startSandbox(config);}};
}

test('both authorized HTTP clients see each other and agree after concurrent server-owned moves',async t=>{
  const f=await fixture(t), [a,b]=await Promise.all([f.login(A),f.login(B)]);
  const [s1,s2]=await Promise.all([f.snapshot(a.token),f.snapshot(b.token)]);
  assert.deepEqual(s1.body.peers,[{id:B,x:5,z:1}]);
  assert.deepEqual(s2.body.peers,[{id:A,x:1,z:1}]);
  assert.equal(s1.body.fictional,true);
  const r=await Promise.all([f.command(a.token,move(1,'east')),f.command(b.token,move(1,'south'))]);
  assert.deepEqual(r.map(x=>x.status),[200,200]);
  const [afterA,afterB]=await Promise.all([f.snapshot(a.token),f.snapshot(b.token)]);
  assert.deepEqual(afterA.body.peers,[{id:B,x:afterB.body.self.x,z:afterB.body.self.z}]);
  assert.deepEqual(afterB.body.peers,[{id:A,x:afterA.body.self.x,z:afterA.body.self.z}]);
  assert.equal(afterA.body.self.x,2);assert.equal(afterB.body.self.z,2);
  assert.equal(f.dbRead().revision,2);assert.notEqual(afterA.body.viewVersion,s1.body.viewVersion);
  assert.equal(afterA.headers.get('cache-control'),'no-store');
});
test('missing, forged, wrong-seat credentials and anonymous commands fail closed',async t=>{
  const f=await fixture(t);
  assert.equal((await f.snapshot()).status,401);
  assert.equal((await f.snapshot(newSecret())).status,401);
  assert.equal((await f.request('/session',{body:{seat:A,secret:f.credentials[B]}})).status,401);
  assert.equal((await f.request('/session',{body:{seat:'admin',secret:f.credentials[A]}})).status,401);
  assert.equal((await f.command(undefined,move(1,'east'))).status,401);
  assert.equal(f.dbRead().revision,0);
});
test('actor ownership, strict fields, no teleport and no privilege/wallet claims',async t=>{
  const f=await fixture(t), a=await f.login(A);
  for(const bad of [
    {...move(1,'east'),actor:B},{...move(1,'east'),x:5},{...move(1,'east'),role:'police'},
    {seq:1,type:'grant',target:B},{seq:1,type:'payment',amount:100},
    move(1,'__proto__'),move(1,{toString:'east'}),block(1,A,true),report(1,A),
    {...report(1,B),text:'untrusted private data'},move(0,'east')
  ]) assert.equal((await f.command(a.token,bad)).status,400,JSON.stringify(bad));
  assert.equal((await f.command(a.token,move(1,'west'))).status,200);
  assert.equal((await f.command(a.token,move(2,'west'))).status,409);
  assert.equal(f.dbRead().players[A].x,0);assert.equal(f.dbRead().players[B].x,5);
  assert.equal(f.dbRead().players[A].nextSeq,2);
});
test('concurrent identical commands are exactly-once; changed retry and sequence gap rejected',async t=>{
  const f=await fixture(t), a=await f.login(A);
  const results=await Promise.all(Array.from({length:5},()=>f.command(a.token,move(1,'east'))));
  assert.ok(results.every(x=>x.status===200));
  assert.ok(results.every(x=>JSON.stringify(x.body)===JSON.stringify(results[0].body)));
  assert.deepEqual(results[0].body,{seq:1,accepted:true});
  assert.equal((await f.command(a.token,move(1,'south'))).body.error,'sequence_conflict');
  assert.equal((await f.command(a.token,move(3,'south'))).body.error,'out_of_order');
  assert.equal(f.dbRead().revision,1);assert.equal(f.dbRead().players[A].x,2);
});
test('retired keys cannot apply twice, while recent retries remain replay-safe',async t=>{
  const f=await fixture(t), a=await f.login(A);
  for(let i=1;i<=34;i++)assert.equal((await f.command(a.token,move(i,i%2?'east':'west'))).status,200);
  assert.equal((await f.command(a.token,move(1,'east'))).body.error,'sequence_retired');
  assert.equal((await f.command(a.token,move(34,'west'))).status,200);
  assert.equal(f.dbRead().revision,34);assert.equal(f.dbRead().players[A].receipts.length,32);
});
test('snapshot and idempotency survive server restart, sessions never do',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  const receipt=await f.command(a.token,move(1,'east'));
  await f.command(b.token,report(1,A));
  const disk=f.dbRead();
  await f.restart();
  assert.equal((await f.snapshot(a.token)).status,401);
  assert.equal((await f.snapshot(b.token)).status,401);
  const again=await f.login(A);
  assert.equal(again.snapshot.self.x,2);assert.deepEqual(again.snapshot.peers,[]);
  assert.deepEqual((await f.command(again.token,move(1,'east'))).body,receipt.body);
  assert.deepEqual(f.dbRead(),disk);
  assert.equal((await f.login(B)).snapshot.peers[0].x,2);
  const raw=readFileSync(join(f.directory,'fictional-city.sqlite'));
  for(const secret of [a.token,b.token,again.token,f.credentials[A],f.credentials[B]]) assert.equal(raw.includes(secret),false);
});
test('explicit disconnect, expiry and reconnect rotation preserve durable state and revoke old tokens',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  await f.command(a.token,move(1,'east'));
  assert.equal((await f.disconnect(a.token)).status,200);
  assert.equal((await f.snapshot(a.token)).status,401);
  assert.deepEqual((await f.snapshot(b.token)).body.peers,[]);
  const fresh=await f.login(A),newer=await f.login(A);
  assert.equal((await f.snapshot(fresh.token)).status,401);
  assert.equal(newer.snapshot.self.x,2);
  f.advance(300_001);
  assert.equal((await f.snapshot(newer.token)).status,401);
  assert.equal((await f.snapshot(b.token)).status,401);
  assert.equal((await f.login(A)).snapshot.self.nextSeq,2);
});
test('block is symmetric, survives restart, and report content and revision gaps are private',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  const before=(await f.snapshot(b.token)).body;
  assert.equal((await f.command(a.token,report(1,B,'harassment'))).status,200);
  assert.deepEqual((await f.snapshot(b.token)).body,before,'peer cannot infer report from version');
  assert.equal(f.dbRead().reports.length,1);
  assert.equal((await f.command(a.token,block(2,B,true))).status,200);
  const [av,bv]=await Promise.all([f.snapshot(a.token),f.snapshot(b.token)]);
  assert.deepEqual(av.body.peers,[]);assert.deepEqual(bv.body.peers,[]);
  assert.equal(av.body.self.blocked,true);assert.equal(bv.body.self.blocked,false);
  assert.ok(!JSON.stringify(bv.body).includes('harassment'));assert.ok(!Object.hasOwn(bv.body,'reports'));
  const beforeHidden=bv.body;
  await f.command(a.token,move(3,'east'));
  assert.deepEqual((await f.snapshot(b.token)).body,beforeHidden,'blocked movement is private');
  await f.restart();
  const a2=await f.login(A),b2=await f.login(B);
  assert.deepEqual(b2.snapshot.peers,[]);assert.equal(a2.snapshot.self.blocked,true);
  assert.equal((await f.command(a2.token,block(4,B,false))).status,200);
  assert.equal((await f.snapshot(b2.token)).body.peers[0].x,2);
});
test('moderation report queue bounded, replay safe and not public; no automatic sanctions',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  for(let i=1;i<=8;i++)assert.equal((await f.command(a.token,report(i,B))).status,200);
  assert.equal((await f.command(a.token,report(8,B))).status,200);
  assert.equal((await f.command(a.token,report(9,B))).body.error,'report_queue_full');
  assert.equal(f.dbRead().reports.length,8);
  assert.equal((await f.snapshot(b.token)).body.peers.length,1);
  for(let i=1;i<=8;i++)assert.equal((await f.command(b.token,report(i,A))).status,200,'peer retains independent report capacity');
  assert.equal((await f.command(b.token,report(9,A))).body.error,'report_queue_full');
  assert.equal(f.dbRead().reports.length,16);
  assert.equal((await f.command(b.token,move(9,'east'))).status,200);
});
test('request quotas bound replay and allow independent peer use and recovery',async t=>{
  const f=await fixture(t,{limit:3}),a=await f.login(A),b=await f.login(B);
  for(let i=0;i<3;i++) assert.equal((await f.command(a.token,move(1,'east'))).status,200);
  assert.equal((await f.command(a.token,move(2,'east'))).status,429);
  assert.equal((await f.snapshot(b.token)).status,200);
  assert.equal(f.dbRead().revision,1);
  for(let i=0;i<3;i++) assert.equal((await f.snapshot(newSecret())).status,401);
  assert.equal((await f.snapshot(newSecret())).status,429);
  f.advance(1000);
  assert.equal((await f.command(a.token,move(2,'east'))).status,200);
});
test('login attempts rate-limited, with no arbitrary user resource creation',async t=>{
  const f=await fixture(t,{limit:2});
  for(let i=0;i<4;i++)assert.equal((await f.request('/session',{body:{seat:'invalid'+i,secret:newSecret()}})).status,401);
  assert.equal((await f.request('/session',{body:{seat:A,secret:f.credentials[A]}})).status,429);
  f.advance(1000);
  assert.ok((await f.login(A)).token);
  assert.deepEqual(Object.keys(f.dbRead().players),SEATS);
});
test('native-only HTTP rejects browser origin, forged Host, oversized and non-JSON mutation',async t=>{
  const f=await fixture(t),a=await f.login(A);
  assert.equal((await f.request('/snapshot',{token:a.token,headers:{Origin:'https://example.invalid'}})).status,403);
  // fetch may rewrite Host, use node:http for an actual forged host header.
  const {request}=await import('node:http');
  const status=await new Promise((resolve,reject)=>{
    const q=request(f.url+'/snapshot',{headers:{Host:'attacker.invalid',Authorization:'Bearer '+a.token}},res=>{res.resume();resolve(res.statusCode);});
    q.on('error',reject);q.end();
  });
  assert.equal(status,403);
  assert.equal((await f.request('/command',{token:a.token,body:{junk:'x'.repeat(1500)}})).status,413);
  assert.equal((await f.request('/command',{token:a.token,body:move(1,'east'),headers:{'Content-Type':'text/plain'}})).status,415);
  assert.equal((await f.request('/snapshot?token='+a.token,{token:a.token})).status,404);
  assert.equal(f.dbRead().revision,0);
});
test('store refuses non-private directories and invalid existing snapshots rather than resetting',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'blueback-mp-invalid-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const config={directory:dir,credentials:{[A]:newSecret(),[B]:newSecret()}};
  chmodSync(dir,0o755);
  await assert.rejects(startSandbox(config),/private/);
  chmodSync(dir,0o700);
  const service=await startSandbox(config);await service.close();
  const db=new DatabaseSync(join(dir,'fictional-city.sqlite'));
  db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run('{"schema":99}');db.close();
  await assert.rejects(startSandbox(config),/invalid sandbox checkpoint/);
  const verify=new DatabaseSync(join(dir,'fictional-city.sqlite'),{readOnly:true});
  assert.equal(verify.prepare('SELECT state FROM checkpoint').get().state,'{"schema":99}');verify.close();
});

test('a second session authority cannot claim the same storage directory', async t=>{
  const f=await fixture(t);
  await assert.rejects(startSandbox(f.config),/storage already owned/);
  const a=await f.login(A);
  assert.equal((await f.command(a.token,move(1,'east'))).status,200);
  await f.restart();assert.equal((await f.login(A)).snapshot.self.x,2);
});

test('a committed receipt and ownership lease recover after abrupt process loss', async t=>{
  const {spawn}=await import('node:child_process');
  const {once}=await import('node:events');
  const directory=mkdtempSync(join(tmpdir(),'blueback-mp-crash-'));
  const credentials={[A]:newSecret(),[B]:newSecret()};
  const moduleURL=new URL('./sandbox.mjs',import.meta.url).href;
  const child=spawn(process.execPath,['--input-type=module','-e',
    `import {startSandbox} from ${JSON.stringify(moduleURL)};
     process.once('message',async config=>{try{const s=await startSandbox(config);process.send({url:s.url});}
      catch {process.send({error:'start failed'});}});`],{stdio:['ignore','ignore','ignore','ipc']});
  let recovered;
  const exited=once(child,'exit');
  t.after(async()=>{
    if(child.exitCode===null&&child.signalCode===null){child.kill('SIGKILL');await exited;}
    if(recovered)await recovered.close();
    rmSync(directory,{recursive:true,force:true});
  });
  const ready=once(child,'message');child.send({directory,credentials});
  const [started]=await Promise.race([ready,exited.then(()=>{throw Error('child exited before readiness');})]);
  assert.ok(started.url,JSON.stringify(started));
  async function post(url,path,body,token) {
    const r=await fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
    return {status:r.status,body:await r.json()};
  }
  const login=await post(started.url,'/session',{seat:A,secret:credentials[A]});
  assert.equal(login.status,200);
  const receipt=await post(started.url,'/command',move(1,'north'),login.body.token);
  assert.equal(receipt.status,200);
  child.kill('SIGKILL');await exited;
  recovered=await startSandbox({directory,credentials});
  assert.equal((await fetch(recovered.url+'/snapshot',{headers:{Authorization:'Bearer '+login.body.token}})).status,401);
  const newLogin=await post(recovered.url,'/session',{seat:A,secret:credentials[A]});
  assert.equal(newLogin.body.snapshot.self.z,0);assert.equal(newLogin.body.snapshot.self.nextSeq,2);
  assert.deepEqual(await post(recovered.url,'/command',move(1,'north'),newLogin.body.token),receipt);
});

test('a missing saved row is never silently reseeded',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'blueback-mp-erased-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const config={directory:dir,credentials:{[A]:newSecret(),[B]:newSecret()}};
  const service=await startSandbox(config);await service.close();
  const db=new DatabaseSync(join(dir,'fictional-city.sqlite'));
  db.exec('DELETE FROM checkpoint');db.close();
  await assert.rejects(startSandbox(config),/missing sandbox checkpoint/);
  const verify=new DatabaseSync(join(dir,'fictional-city.sqlite'),{readOnly:true});
  assert.equal(verify.prepare('SELECT COUNT(*) AS count FROM checkpoint').get().count,0);verify.close();
});


test('failed durable write does not acknowledge or consume a command; retry commits once',async t=>{
  const f=await fixture(t),a=await f.login(A);
  const db=new DatabaseSync(join(f.directory,'fictional-city.sqlite'));
  t.after(()=>db.close());
  db.exec("CREATE TRIGGER fail_write BEFORE UPDATE ON checkpoint BEGIN SELECT RAISE(ABORT,'synthetic disk failure'); END");
  const refused=await f.command(a.token,move(1,'east'));
  assert.equal(refused.status,500);assert.deepEqual(refused.body,{error:'internal_error'});
  assert.equal(f.dbRead().revision,0);assert.equal(f.dbRead().players[A].nextSeq,1);
  db.exec('DROP TRIGGER fail_write');
  assert.equal((await f.command(a.token,move(1,'east'))).status,200);
  assert.equal(f.dbRead().revision,1);
});

test('semi-souls pursue finite purposeful activities and hold deterministic NPC conversations',async()=>{
  const {purposeAt,npcConversations,introduction}=await import('./semi-souls.mjs');
  const id='npc:demo:maya', slots=Array.from({length:48},(_,i)=>purposeAt(id,i*30));
  assert.ok(slots.some(x=>x.activity==='work'));assert.ok(slots.some(x=>x.activity==='rest'));assert.ok(slots.some(x=>x.activity==='community'));
  assert.equal(slots.filter(x=>x.activity.startsWith('walk')).length,2);
  assert.match(introduction(id,540),/Maya Reed.*library assistant.*neighborhood library/);
  const c=npcConversations(750,2);assert.equal(c.length,3);
  assert.deepEqual(c,npcConversations(751,2));assert.equal(npcConversations(60,2).length,0);
  assert.ok(c.every(x=>x.fictional&&x.messages.every(m=>m.from!==m.to)));
});
test('only a nearby authenticated visitor may meet a resident; no cross-seat contact exposure',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B),npc='npc:demo:maya';
  const view=token=>f.request('/semi-souls',{token});
  assert.equal((await view(undefined)).status,401);
  assert.equal((await f.command(b.token,{seq:1,type:'npc-meet',npc})).body.error,'npc_out_of_range');
  assert.equal((await f.command(a.token,{seq:1,type:'npc-opt-in',npc,channel:'sms'})).body.error,'meet_first');
  assert.equal((await f.command(a.token,{seq:1,type:'npc-meet',npc})).status,200);
  assert.equal((await view(a.token)).body.contacts.length,1);
  assert.deepEqual((await view(b.token)).body.contacts,[]);
  assert.equal((await f.command(a.token,{seq:2,type:'npc-opt-in',npc,channel:'sms',phone:'+12025550101'})).status,400);
});
test('NPC messages and calls require per-NPC consent; email/text/telephone are held, never sent',async t=>{
  const f=await fixture(t),a=await f.login(A),npc='npc:demo:maya';
  const cmd=(seq,type,extra={})=>f.command(a.token,{seq,type,npc,...extra});
  await cmd(1,'npc-meet');
  for(const [i,channel] of ['inbox','call','email','sms','telephone'].entries()){
    const r=await cmd(i+2,'npc-opt-in',{channel});assert.equal(r.status,200);
    assert.deepEqual(await cmd(i+2,'npc-opt-in',{channel}),r);
  }
  const v=(await f.request('/semi-souls',{token:a.token})).body.contacts[0];
  assert.equal(v.messages.find(m=>m.channel==='inbox').status,'received');
  assert.equal(v.messages.find(m=>m.channel==='call').status,'ringing');
  for(const ch of ['email','sms','telephone'])assert.equal(v.messages.find(m=>m.channel===ch).status,'held-provider-unconfigured');
  assert.equal((await cmd(7,'npc-call-answer',{answer:'accepted'})).status,200);
  assert.equal((await cmd(8,'npc-call-answer',{answer:'accepted'})).body.error,'no_pending_call');
  await f.restart();const again=await f.login(A);
  const recovered=(await f.request('/semi-souls',{token:again.token})).body.contacts[0];
  assert.equal(recovered.messages.find(m=>m.channel==='call').status,'accepted');
  assert.equal((await f.command(again.token,{seq:8,type:'npc-revoke',npc,channel:'sms'})).status,200);
  const after=(await f.request('/semi-souls',{token:again.token})).body.contacts[0];
  assert.ok(!after.permissions.includes('sms'));assert.ok(!after.messages.some(m=>m.channel==='sms'));
});
test('schema 1 checkpoint migrates losslessly to private contacts',async t=>{
  const f=await fixture(t),a=await f.login(A);await f.command(a.token,move(1,'east'));
  const db=new DatabaseSync(join(f.directory,'fictional-city.sqlite'));const old=f.dbRead();delete old.contacts;delete old.roles;delete old.shop;old.schema=1;delete old.reviewDecisions;
  db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(old));db.close();
  await f.restart();const newer=f.dbRead();assert.equal(newer.schema,6);assert.deepEqual(newer.contacts[A],{met:[],permissions:[],messages:[]});
  delete newer.contacts;delete newer.roles;delete newer.shop;newer.schema=1;assert.deepEqual(newer.reviewDecisions,[]);delete newer.reviewDecisions;assert.deepEqual(newer,old);
});

test('phone enrollment requires verification and never returns a number or provider reference to visitor/NPC',async()=>{
  const {createPhoneEnrollment}=await import('./phone-enrollment.mjs');
  const unavailable=createPhoneEnrollment();
  assert.deepEqual(await unavailable.begin(A,'+12025550101'),{status:'provider-unconfigured'});
  let now=1000,seen;
  const broker=createPhoneEnrollment({now:()=>now,provider:{async begin(n){seen=n;return 'challenge:demo';},async verify(c,code){assert.equal(c,'challenge:demo');return code==='123456'?{contactRef:'vault:demo-only'}:null;}}});
  await assert.rejects(broker.begin(A,'not a number'),/E.164/);
  assert.deepEqual(await broker.begin(A,'+12025550101'),{status:'verification-required'});assert.equal(seen,'+12025550101');
  assert.equal(broker.deliveryReference(A),null);
  assert.deepEqual(await broker.confirm(B,'123456'),{status:'verification-expired'});
  assert.deepEqual(await broker.confirm(A,'000000'),{status:'verification-failed'});
  assert.deepEqual(await broker.confirm(A,'123456'),{status:'verified'});
  assert.deepEqual(broker.status(A),{status:'verified'});assert.equal(broker.deliveryReference(A),'vault:demo-only');
  assert.deepEqual(broker.revoke(A),{status:'revoked'});assert.equal(broker.deliveryReference(A),null);
  await broker.begin(A,'+12025550101');now+=300001;
  assert.deepEqual(await broker.confirm(A,'123456'),{status:'verification-expired'});
});

test('NPC-to-NPC in-world texts reflect completed shifts and are deterministically bounded',async()=>{
  const {npcTexts}=await import('./semi-souls.mjs');
  const messages=npcTexts(1000,8);
  assert.equal(messages.length,3);assert.equal(new Set(messages.map(m=>m.id)).size,3);
  assert.deepEqual(messages,npcTexts(1001,8));assert.notDeepEqual(messages,npcTexts(1000,9));
  assert.equal(npcTexts(600,8).length,0);
  assert.ok(messages.every(m=>m.from!==m.to&&m.channel==='npc-inbox'&&m.body.includes('finished my shift')));
});

test('speech adapter requires user activation, local voices, and does not use cloud voice or microphone',async()=>{
  const {createLocalSpeech}=await import('./voice-adapter.mjs');
  let active=false,spoken,canceled=0;
  const synth={getVoices:()=>[{lang:'en-US',localService:false},{lang:'en-US',localService:true}],speak:u=>{spoken=u;},cancel:()=>{canceled++;}};
  const tts=createLocalSpeech({synth,Utterance:class{constructor(text){this.text=text;}},hasUserActivation:()=>active});
  assert.equal(tts.enable(),false);assert.equal(tts.speak('Hello').status,'unavailable');
  active=true;assert.equal(tts.enable(),true);
  assert.equal(tts.speak('Hello, I am a fictional resident.').status,'queued-local-speech');
  assert.equal(spoken.voice.localService,true);assert.match(spoken.text,/fictional resident/);
  tts.disable();assert.ok(canceled>=2);assert.equal(tts.speak('Again').status,'unavailable');
});

test('role applications, orientation, on-site shift and approved task produce a durable nonfinancial badge',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  const cmd=(seq,type,extra={})=>f.command(a.token,{seq,type,...extra});
  const view=token=>f.request('/roles',{token});
  assert.equal((await view(undefined)).status,401);
  assert.equal((await cmd(1,'role-shift-start')).body.error,'orientation_required');
  assert.equal((await cmd(1,'role-apply',{role:'police-officer'})).status,400);
  assert.equal((await cmd(1,'role-apply',{role:'library-assistant'})).status,200);
  assert.equal((await cmd(2,'role-shift-start')).body.error,'orientation_required');
  assert.equal((await cmd(2,'role-orient')).status,200);
  assert.equal((await cmd(3,'role-shift-start')).body.error,'shift_window_closed');
  f.advance(540*60000);
  const fresh=await f.login(A);const freshB=await f.login(B);
  const run=(seq,type,extra={})=>f.command(fresh.token,{seq,type,...extra});
  assert.equal((await run(3,'role-shift-start')).status,200);
  assert.equal((await run(4,'role-task',{task:'garden-check'})).body.error,'task_not_permitted');
  assert.equal((await run(4,'role-task',{task:'shelf-check',actor:B})).status,400);
  const receipt=await run(4,'role-task',{task:'shelf-check'});assert.equal(receipt.status,200);
  assert.deepEqual(await run(4,'role-task',{task:'shelf-check'}),receipt);
  assert.equal((await run(5,'role-task',{task:'shelf-check'})).body.error,'task_already_completed');
  assert.equal((await view(fresh.token)).body.inventory.length,1);
  assert.deepEqual((await view(freshB.token)).body.inventory,[]);
  assert.equal((await run(5,'role-resign')).body.error,'end_shift_first');
  await f.restart();const recovered=await f.login(A);
  const restored=(await view(recovered.token)).body;
  assert.equal(restored.shift.completed,true);assert.equal(restored.inventory[0].id,'badge:library-assistant');
  assert.equal((await f.command(recovered.token,{seq:5,type:'role-shift-end'})).status,200);
  assert.equal((await f.command(recovered.token,{seq:6,type:'role-resign'})).status,200);
  assert.equal((await view(recovered.token)).body.application,null);
  assert.equal((await view(recovered.token)).body.inventory.length,1);
});
test('role shift requires matching venue; expiry prevents late task completion and cannot mint duplicate badges',async t=>{
  const f=await fixture(t),a=await f.login(A);
  const run=(token,seq,type,extra={})=>f.command(token,{seq,type,...extra});
  await run(a.token,1,'role-apply',{role:'parks-steward'});await run(a.token,2,'role-orient');
  f.advance(540*60000);const a2=await f.login(A);
  assert.equal((await run(a2.token,3,'role-shift-start')).body.error,'wrong_venue');
  for(let i=3;i<=5;i++)assert.equal((await run(a2.token,i,'move',{direction:'east'})).status,200);
  assert.equal((await run(a2.token,6,'role-shift-start')).status,200);
  f.advance(60*60000);const a3=await f.login(A);
  assert.equal((await run(a3.token,7,'role-task',{task:'garden-check'})).body.error,'no_active_shift');
  assert.equal((await f.request('/roles',{token:a3.token})).body.shift.status,'expired');
  assert.equal((await run(a3.token,7,'role-shift-start')).status,200);
  assert.equal((await run(a3.token,8,'role-task',{task:'garden-check'})).status,200);
  assert.equal((await run(a3.token,9,'role-shift-end')).status,200);
  assert.equal((await run(a3.token,10,'role-shift-start')).status,200);
  assert.equal((await run(a3.token,11,'role-task',{task:'garden-check'})).status,200);
  assert.equal((await f.request('/roles',{token:a3.token})).body.inventory.length,1);
});

test('contact-center preview is loopback-only, protects state, accepts only reserved demo telephone and proxies real sandbox commands',async t=>{
  const {startContactCenter}=await import('./contact-center-server.mjs');
  const preview=await startContactCenter();t.after(()=>preview.close());
  const request=async(path,{body,header={},authorized=true}={})=>{
    const r=await fetch(preview.url+path,{method:body===undefined?'GET':'POST',headers:{...(authorized?{'X-Blueback-Dev':preview.capability}:{}),...(body===undefined?{}:{'Content-Type':'application/json',Origin:preview.url}),...header},...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:r.status,body:await r.json()};
  };
  const html=await fetch(preview.url+'/');assert.equal(html.status,200);assert.match(await html.text(),/Semi-Souls Contact Center/);
  assert.equal((await request('/api/state',{authorized:false})).status,401);
  assert.equal((await request('/api/state',{header:{Origin:'https://example.invalid'}})).status,403);
  const state=await request('/api/state');assert.equal(state.status,200);assert.equal(state.body.fictional,true);
  assert.equal(state.body.phone.status,'not-enrolled');assert.equal(state.body.souls.contacts.length,0);
  assert.equal((await request('/api/phone/enroll',{body:{number:'+12025550102'}})).status,400);
  assert.equal((await request('/api/phone/enroll',{body:{number:'+12025550101'}})).body.status,'verification-required');
  assert.equal((await request('/api/phone/verify',{body:{code:'123456'}})).body.status,'verified');
  const verified=await request('/api/state');
  assert.deepEqual(verified.body.phone,{status:'verified'});assert.ok(!JSON.stringify(verified.body).includes('+12025550101'));
  assert.equal((await request('/api/command',{body:{seq:1,type:'npc-meet',npc:'npc:demo:maya'}})).status,200);
  assert.equal((await request('/api/command',{body:{seq:2,type:'npc-opt-in',npc:'npc:demo:maya',channel:'sms'}})).status,200);
  const after=await request('/api/state');assert.equal(after.body.souls.contacts[0].messages[0].status,'held-provider-unconfigured');
  assert.equal((await request('/api/phone/revoke',{body:{}})).body.status,'revoked');
});

test('schema 2 contact checkpoint migrates to roles without changing consent or command receipts',async t=>{
  const f=await fixture(t),a=await f.login(A),npc='npc:demo:maya';
  await f.command(a.token,{seq:1,type:'npc-meet',npc});await f.command(a.token,{seq:2,type:'npc-opt-in',npc,channel:'inbox'});
  const old=f.dbRead();delete old.roles;delete old.shop;old.schema=2;delete old.reviewDecisions;
  const db=new DatabaseSync(join(f.directory,'fictional-city.sqlite'));
  db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(old));db.close();
  await f.restart();const newer=f.dbRead();assert.equal(newer.schema,6);
  assert.deepEqual(newer.roles[A],{application:null,shift:null,awards:[]});
  delete newer.roles;delete newer.shop;newer.schema=2;assert.deepEqual(newer.reviewDecisions,[]);delete newer.reviewDecisions;assert.deepEqual(newer,old);
});

const shop=(seq,type,extra={})=>({seq,type:'shop-'+type,shop:'sim:corner-pilot',...extra});
const shopView=(f,token)=>f.request('/shop',{token});
test('shop owner cannot manufacture consent, training, or worker actions; only the applicant can apply and withdraw',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  assert.equal((await shopView(f,undefined)).status,401);
  assert.equal((await f.command(a.token,shop(1,'hire'))).body.error,'shop_consent_required');
  for(const type of ['train','apply','withdraw','shift-start','resign','shift-end'])
    assert.equal((await f.command(a.token,shop(1,type))).status,403);
  for(const type of ['hire','release'])assert.equal((await f.command(b.token,shop(1,type))).status,403);
  assert.equal((await f.command(b.token,shop(1,'apply'))).body.error,'shop_training_required');
  for(const extra of [{actor:A},{workerId:'pilot-worker-a'},{wage:150},{shop:'unknown'},{shop:['sim:corner-pilot']}])
    assert.equal((await f.command(b.token,shop(1,'train',extra))).status,400);
  assert.equal((await f.command(b.token,shop(1,'train'))).status,200);
  assert.equal((await shopView(f,a.token)).body.trained,undefined);
  assert.equal((await f.command(b.token,shop(2,'apply'))).status,200);
  assert.equal((await shopView(f,a.token)).body.application,true);
  assert.equal((await f.command(b.token,shop(3,'withdraw'))).status,200);
  assert.equal((await f.command(a.token,shop(1,'hire'))).body.error,'shop_consent_required');
  assert.equal((await f.command(b.token,shop(4,'apply'))).status,200);
  const hire=await Promise.all([f.command(a.token,shop(1,'hire')),f.command(a.token,shop(1,'hire'))]);
  assert.ok(hire.every(r=>r.status===200));assert.deepEqual(hire[0].body,hire[1].body);
  assert.equal((await f.command(a.token,shop(2,'hire'))).status,409);
  assert.equal((await shopView(f,b.token)).body.employed,true);
  assert.equal((await f.snapshot(a.token)).body.shop,undefined);
  assert.equal(f.dbRead().revision,5);
});
test('shop work needs an on-site timed shift, preserves exact retry and cannot mint money or repeat the day',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  await f.command(b.token,shop(1,'train'));await f.command(b.token,shop(2,'apply'));await f.command(a.token,shop(1,'hire'));
  assert.equal((await f.command(b.token,shop(3,'shift-start'))).body.error,'shop_window_closed');
  f.advance(540*60000);const a2=await f.login(A),b2=await f.login(B);
  await f.command(b2.token,move(3,'east'));await f.command(b2.token,move(4,'east'));
  assert.equal((await f.command(b2.token,shop(5,'shift-start'))).body.error,'shop_wrong_venue');
  await f.command(b2.token,move(5,'west'));
  assert.equal((await f.command(b2.token,shop(6,'shift-start'))).status,200);
  assert.equal((await f.command(a2.token,shop(2,'task',{task:'shelf-check'}))).status,403);
  assert.equal((await f.command(b2.token,shop(7,'task',{task:'shelf-check'}))).body.error,'shop_task_too_early');
  f.advance(2*60000);
  const completion=await f.command(b2.token,shop(7,'task',{task:'shelf-check'}));assert.equal(completion.status,200);
  assert.deepEqual((await f.command(b2.token,shop(7,'task',{task:'shelf-check'}))).body,completion.body);
  assert.equal((await f.command(b2.token,shop(8,'shift-start'))).body.error,'shop_already_completed_today');
  const state=(await shopView(f,b2.token)).body;
  assert.equal(state.payroll,'held-no-ledger-authority');assert.equal(state.shift,null);
  assert.equal(state.lastCompletion.completedAt-state.lastCompletion.start,2);
  assert.equal(Object.hasOwn(f.dbRead(),'balances'),false);
  assert.equal(Object.hasOwn(f.dbRead().shop,'wage'),false);
  await f.restart();const b3=await f.login(B);
  assert.deepEqual((await shopView(f,b3.token)).body.lastCompletion,state.lastCompletion);
  assert.deepEqual((await f.command(b3.token,shop(7,'task',{task:'shelf-check'}))).body,completion.body);
  assert.equal((await f.command(b3.token,shop(8,'resign'))).status,200);
  assert.equal((await shopView(f,b3.token)).body.employed,false);
});
test('block stops shop collaboration, hides worker progress, and permits worker withdrawal or owner release',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  await f.command(b.token,shop(1,'train'));await f.command(b.token,shop(2,'apply'));
  await f.command(a.token,block(1,B,true));
  assert.equal((await f.command(a.token,shop(2,'hire'))).body.error,'shop_collaboration_unavailable');
  assert.equal((await f.command(b.token,shop(3,'withdraw'))).status,200);
  assert.equal((await f.command(b.token,shop(4,'apply'))).body.error,'shop_collaboration_unavailable');
  await f.command(a.token,block(2,B,false));await f.command(b.token,shop(4,'apply'));await f.command(a.token,shop(3,'hire'));
  f.advance(540*60000);const a2=await f.login(A),b2=await f.login(B);
  await f.command(b2.token,shop(5,'shift-start'));await f.command(b2.token,block(6,A,true));
  const owner=(await shopView(f,a2.token)).body;assert.equal(owner.collaborationAvailable,false);
  assert.equal(Object.hasOwn(owner,'shift'),false);assert.equal(Object.hasOwn(owner,'lastCompletion'),false);
  f.advance(2*60000);
  assert.equal((await f.command(b2.token,shop(7,'task',{task:'shelf-check'}))).body.error,'shop_collaboration_unavailable');
  assert.equal((await f.command(a2.token,shop(4,'release'))).status,200);
  assert.equal((await shopView(f,b2.token)).body.shift,null);
  assert.equal((await shopView(f,b2.token)).body.lastCompletion,null);
});
test('shop shift and civic shift cannot overlap; stale shift expires and reconnect keeps employment',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  await f.command(b.token,shop(1,'train'));await f.command(b.token,shop(2,'apply'));await f.command(a.token,shop(1,'hire'));
  await f.command(b.token,{seq:3,type:'role-apply',role:'parks-steward'});
  await f.command(b.token,{seq:4,type:'role-orient'});
  f.advance(540*60000);const b2=await f.login(B);
  assert.equal((await f.command(b2.token,{seq:5,type:'role-shift-start'})).status,200);
  assert.equal((await f.command(b2.token,shop(6,'shift-start'))).body.error,'conflicting_civic_shift');
  await f.command(b2.token,{seq:6,type:'role-shift-end'});
  assert.equal((await f.command(b2.token,shop(7,'shift-start'))).status,200);
  assert.equal((await f.command(b2.token,{seq:8,type:'role-shift-start'})).body.error,'conflicting_shop_shift');
  await f.disconnect(b2.token);await f.restart();f.advance(60*60000);const b3=await f.login(B);
  assert.equal((await shopView(f,b3.token)).body.shift.status,'expired');
  assert.equal((await f.command(b3.token,shop(8,'task',{task:'shelf-check'}))).body.error,'shop_no_active_shift');
  assert.equal((await f.command(b3.token,shop(8,'shift-start'))).status,200);
  assert.equal((await f.command(b3.token,shop(9,'shift-end'))).status,200);
});
test('schema 3 checkpoint migrates without touching city, roles, contacts, reports, or receipts; malformed shop fails closed',async t=>{
  const f=await fixture(t),a=await f.login(A);
  await f.command(a.token,{seq:1,type:'role-apply',role:'library-assistant'});await f.command(a.token,report(2,B));
  const old=f.dbRead();delete old.shop;old.schema=3;delete old.reviewDecisions;old.reports=old.reports.map(({id,createdAtMs,...r})=>r);
  const path=join(f.directory,'fictional-city.sqlite'),db=new DatabaseSync(path);
  db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(old));db.close();
  await f.restart();const migrated=f.dbRead();assert.equal(migrated.schema,6);
  assert.deepEqual(migrated.shop,{trained:false,application:false,employed:false,shift:null,lastCompletion:null});
  assert.match(migrated.reports[0].id,/^[a-f0-9]{32}$/);assert.equal(migrated.reports[0].createdAtMs,100_000);
  delete migrated.shop;migrated.schema=3;assert.deepEqual(migrated.reviewDecisions,[]);delete migrated.reviewDecisions;migrated.reports=migrated.reports.map(({id,createdAtMs,...r})=>r);assert.deepEqual(migrated,old);
  const bad=f.dbRead();bad.shop.employed=true;const db2=new DatabaseSync(path);
  db2.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(bad));db2.close();
  await assert.rejects(f.restart(),/invalid sandbox checkpoint/);
});

test('a shop completion is atomic with its receipt: wrong venue and a rejected durable write never consume sequence',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  await f.command(b.token,shop(1,'train'));await f.command(b.token,shop(2,'apply'));await f.command(a.token,shop(1,'hire'));
  f.advance(540*60000);const b2=await f.login(B);
  await f.command(b2.token,shop(3,'shift-start'));
  await f.command(b2.token,move(4,'east'));await f.command(b2.token,move(5,'east'));
  f.advance(2*60000);
  assert.equal((await f.command(b2.token,shop(6,'task',{task:'shelf-check'}))).body.error,'shop_wrong_venue');
  await f.command(b2.token,move(6,'west'));
  const before=f.dbRead(),db=new DatabaseSync(join(f.directory,'fictional-city.sqlite'));
  t.after(()=>db.close());db.exec("CREATE TRIGGER fail_shop BEFORE UPDATE ON checkpoint BEGIN SELECT RAISE(ABORT,'synthetic disk failure'); END");
  assert.equal((await f.command(b2.token,shop(7,'task',{task:'shelf-check'}))).status,500);
  assert.deepEqual(f.dbRead(),before);
  db.exec('DROP TRIGGER fail_shop');
  const result=await f.command(b2.token,shop(7,'task',{task:'shelf-check'}));assert.equal(result.status,200);
  assert.deepEqual((await f.command(b2.token,shop(7,'task',{task:'shelf-check'}))).body,result.body);
  assert.equal(f.dbRead().shop.shift,null);assert.equal(f.dbRead().revision,before.revision+1);
});


// Voice permission is deliberately session-only, separate from the durable command seq.
const vPref=(seq,enabled,muted=false)=>({seq,enabled,muted});
const vGet=(f,token)=>f.request('/voice',{token});
const vSet=(f,token,seq,enabled,muted=false)=>f.request('/voice',{token,body:vPref(seq,enabled,muted)});
const vAllowed=(view,canSend,canReceive)=>{
  assert.equal(view.status,200,JSON.stringify(view.body));assert.equal(view.headers.get('cache-control'),'no-store');
  assert.equal(view.body.transport,'disabled');assert.equal(view.body.canSend,canSend);assert.equal(view.body.canReceive,canReceive);
};
async function moveNear(f,token) {
  assert.equal((await f.command(token,move(1,'east'))).status,200);
  assert.equal((await f.command(token,move(2,'east'))).status,200);
}
test('voice: default off, mutual opt-in and server-owned two-cell range; no peer detail or media grant',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);
  assert.equal((await vGet(f)).status,401);assert.equal((await vGet(f,newSecret())).status,401);
  const initial=await vGet(f,a.token);vAllowed(initial,false,false);assert.deepEqual(initial.body,{fictional:true,transport:'disabled',seq:0,enabled:false,muted:false,canSend:false,canReceive:false});
  const disk=f.dbRead();vAllowed(await vSet(f,a.token,1,true),false,false);
  vAllowed(await vSet(f,b.token,1,true),false,false);
  assert.deepEqual(f.dbRead(),disk,'no preference writes to checkpoint');
  await moveNear(f,a.token);
  vAllowed(await vGet(f,a.token),true,true);vAllowed(await vGet(f,b.token),true,true);
  assert.deepEqual(Object.keys((await vGet(f,a.token)).body).sort(),Object.keys(initial.body).sort());
  assert.equal((await f.command(a.token,move(3,'south'))).status,200);
  vAllowed(await vGet(f,a.token),false,false);vAllowed(await vGet(f,b.token),false,false);
  assert.equal((await f.request('/voice/media',{token:a.token})).status,404);
});
test('voice: listener mute is directional, block is bilateral, private report does not alter peer view',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);await moveNear(f,a.token);
  await vSet(f,a.token,1,true);await vSet(f,b.token,1,true);
  vAllowed(await vSet(f,b.token,2,true,true),true,false);vAllowed(await vGet(f,a.token),false,true);
  const peerBefore=(await vGet(f,b.token)).body;
  assert.equal((await f.command(a.token,report(3,B,'harassment'))).status,200);
  assert.deepEqual((await vGet(f,b.token)).body,peerBefore);
  assert.equal((await f.command(a.token,block(4,B,true))).status,200);
  vAllowed(await vGet(f,a.token),false,false);vAllowed(await vGet(f,b.token),false,false);
  assert.equal((await f.command(a.token,block(5,B,false))).status,200);
  vAllowed(await vGet(f,a.token),false,true);
  vAllowed(await vSet(f,b.token,3,true,false),true,true);
  vAllowed(await vSet(f,a.token,2,false),false,false);vAllowed(await vGet(f,b.token),false,false);
});
test('voice: actor-only strict request, retry-safe state and reordered revocation cannot be undone by older consent',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);await moveNear(f,a.token);
  const peerBefore=(await vGet(f,b.token)).body;
  for(const body of [null,{},vPref(0,true),vPref(1.5,true),vPref(Number.MAX_SAFE_INTEGER,true),vPref(1,'true'),{...vPref(1,true),actor:B},{...vPref(1,true),target:B},{...vPref(1,true),audio:'fake'}]){
    assert.equal((await f.request('/voice',{token:a.token,body})).status,400,JSON.stringify(body));
  }
  assert.deepEqual((await vGet(f,a.token)).body.seq,0); assert.deepEqual((await vGet(f,b.token)).body,peerBefore);
  await vSet(f,b.token,1,true);
  vAllowed(await vSet(f,a.token,2,false,true),false,false); // delivered before delayed seq 1
  assert.equal((await vSet(f,a.token,1,true)).body.error,'voice_sequence_retired');
  assert.equal((await vSet(f,a.token,2,true)).body.error,'voice_sequence_conflict');
  assert.deepEqual((await vSet(f,a.token,2,false,true)).body,(await vGet(f,a.token)).body);
  vAllowed(await vSet(f,a.token,3,true,false),true,true);
  assert.equal((await vSet(f,a.token,2,false,true)).status,409);
  vAllowed(await vGet(f,b.token),true,true);
  assert.equal(f.dbRead().revision,2);
});
test('voice: disconnect, login rotation, expiry and reboot revoke; durable city remains identical',async t=>{
  const f=await fixture(t),a=await f.login(A),b=await f.login(B);await moveNear(f,a.token);
  await vSet(f,a.token,1,true);await vSet(f,b.token,1,true);
  vAllowed(await vGet(f,b.token),true,true);
  const before=f.dbRead();await f.disconnect(a.token);
  assert.equal((await vGet(f,a.token)).status,401);vAllowed(await vGet(f,b.token),false,false);
  const a2=await f.login(A);assert.equal((await vGet(f,a2.token)).body.seq,0);
  vAllowed(await vSet(f,a2.token,1,true),true,true);
  const a3=await f.login(A);assert.equal((await vSet(f,a2.token,2,true)).status,401);
  vAllowed(await vGet(f,a3.token),false,false);vAllowed(await vGet(f,b.token),false,false);
  vAllowed(await vSet(f,a3.token,1,true),true,true);
  f.advance(300001);assert.equal((await vGet(f,b.token)).status,401);assert.equal((await vGet(f,a3.token)).status,401);
  const a4=await f.login(A),b2=await f.login(B);await vSet(f,a4.token,1,true);await vSet(f,b2.token,1,true);
  await f.restart();
  assert.equal((await vSet(f,a4.token,2,true)).status,401);assert.equal((await vGet(f,b2.token)).status,401);
  const a5=await f.login(A),b3=await f.login(B);vAllowed(await vGet(f,a5.token),false,false);vAllowed(await vGet(f,b3.token),false,false);
  assert.deepEqual(f.dbRead(),before);
});
test('voice: same native HTTP boundaries and per-seat request budgets; no extra access path',async t=>{
  const f=await fixture(t,{limit:3}),a=await f.login(A),b=await f.login(B);
  assert.equal((await f.request('/voice',{token:a.token,body:vPref(1,true),headers:{Origin:'https://example.invalid'}})).status,403);
  assert.equal((await vSet(f,a.token,1,true)).status,200);
  assert.equal((await vGet(f,a.token)).status,200);
  assert.equal((await vGet(f,a.token)).status,200);
  assert.equal((await vSet(f,a.token,2,false,true)).status,429);
  vAllowed(await vGet(f,b.token),false,false);
  f.advance(1000);vAllowed(await vSet(f,a.token,2,false,true),false,false);
  assert.equal((await f.request('/voice',{token:a.token,body:{junk:'x'.repeat(1500)}})).status,413);
  assert.equal((await f.request('/voice',{token:a.token,body:vPref(3,true),headers:{'Content-Type':'text/plain'}})).status,415);
  assert.equal(f.dbRead().revision,0);
});

test('voice policy: invalid trusted position and missing peer fail closed; Manhattan range',()=>{
  const on=vPref(1,true),p=(x,z,blocked=false)=>({x,z,blocked}),off=newVoicePreference();
  for(const [a,b,x,y] of [[on,null,p(1,1),p(1,1)],[on,on,p(-1,1),p(1,1)],
    [on,on,p(1,1),{x:1,z:1}],[on,on,p(1,1),p(3,2)],[on,on,p(1,1,true),p(1,1)],
    [on,{...on,extra:true},p(1,1),p(1,1)],[off,on,p(1,1),p(1,1)]]){
    const view=voiceView(a,b,x,y);assert.equal(view.canSend,false);assert.equal(view.canReceive,false);
  }
  assert.equal(voiceView(on,on,p(1,1),p(2,2)).canSend,true);
  assert.deepEqual(voiceView(off,on,p(1,1),p(1,1)),voiceView(off,null,p(1,1),p(1,1)));
  const next=voiceControl(Object.freeze(off),Object.freeze(on));assert.notEqual(next,on);assert.equal(off.seq,0);
  assert.equal(voiceControl(next,on),next);
});

const reports=(f,token)=>f.request('/moderation/reports',{token});
const decisions=(f,token)=>f.request('/moderation/decisions',{token});
const decision=(id,closedAtMs=100_000)=>({id,closedAtMs,outcome:'closed-no-sanction'});
const closeReport=(f,token,id)=>f.request('/moderation/close',{token,body:{id}});
const moderatorLogin=(f,secret)=>f.request('/moderation/session',{body:{secret}});
const reviewer=async(f,secret)=>{
  const r=await moderatorLogin(f,secret);
  assert.equal(r.status,200,JSON.stringify(r.body));return r.body.token;
};

test('moderation: disabled by default; separately provisioned capability is not a player or a grant',async t=>{
  const off=await fixture(t),a=await off.login(A);
  assert.equal((await reports(off,a.token)).status,404);
  assert.equal((await closeReport(off,newSecret(),'a'.repeat(32))).status,404);
  await assert.rejects(startSandbox({...off.config,moderatorSecret:off.credentials[A]}),/invalid sandbox configuration/);
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a2=await f.login(A),b=await f.login(B);
  for(const token of [undefined,a2.token,b.token,newSecret(),f.credentials[A],secret]){
    assert.equal((await reports(f,token)).status,401);
    assert.equal((await closeReport(f,token,'a'.repeat(32))).status,401);
  }
  const token=await reviewer(f,secret);
  assert.equal((await f.snapshot(token)).status,401);
  assert.equal((await f.command(token,move(1,'east'))).status,401);
  assert.equal((await f.snapshot(secret)).status,401);
  assert.equal((await f.command(secret,move(1,'east'))).status,401);
  assert.equal((await f.request('/session',{body:{seat:A,secret}})).status,401);
  assert.equal((await f.request('/moderation/reports',{token:secret,headers:{Origin:'https://example.invalid'}})).status,403);
  assert.deepEqual((await reports(f,token)).body,{fictional:true,reports:[]});
  assert.equal(f.dbRead().revision,0);
});

test('moderation: review projects only bounded synthetic fields; closing is private, durable and replay safe',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A),b=await f.login(B);
  let token=await reviewer(f,secret);
  const peerBefore=(await f.snapshot(b.token)).body;
  const receipt=await f.command(a.token,report(1,B,'harassment'));
  const list=await reports(f,token);
  assert.equal(list.status,200);assert.equal(list.headers.get('cache-control'),'no-store');
  const records=list.body.reports;assert.equal(records.length,1);
  const id=records[0].id;assert.match(id,/^[a-f0-9]{32}$/);
  assert.deepEqual(records,[{id,reporter:A,target:B,reason:'harassment',createdAtMs:100_000}]);
  assert.deepEqual((await f.snapshot(b.token)).body,peerBefore);
  for(const body of [null,{}, {id:'wrong'}, {id,reporter:B},{id,sanction:'ban'}, {id,notes:'free text'}]){
    assert.equal((await f.request('/moderation/close',{token,body})).status,400);
  }
  const stateBefore=f.dbRead();
  const closed=await Promise.all([closeReport(f,token,id),closeReport(f,token,id)]);
  assert.deepEqual(closed.map(r=>[r.status,r.body]),[[200,{accepted:true}],[200,{accepted:true}]]);
  assert.deepEqual((await closeReport(f,token,'a'.repeat(32))).body,{accepted:true});
  assert.deepEqual((await reports(f,token)).body.reports,[]);
  assert.deepEqual(f.dbRead(),{...stateBefore,reports:[],reviewDecisions:[decision(id)]});
  assert.deepEqual((await f.snapshot(b.token)).body,peerBefore);
  assert.deepEqual((await f.command(a.token,report(1,B,'harassment'))).body,receipt.body);
  assert.equal((await f.command(a.token,report(1,B,'spam'))).body.error,'sequence_conflict');
  assert.deepEqual((await reports(f,token)).body.reports,[]);
  await f.restart();token=await reviewer(f,secret);const again=await f.login(A);
  assert.deepEqual((await f.command(again.token,report(1,B,'harassment'))).body,receipt.body);
  assert.deepEqual((await reports(f,token)).body.reports,[]);
  assert.deepEqual((await decisions(f,token)).body,{fictional:true,decisions:[decision(id)]});
  const raw=readFileSync(join(f.directory,'fictional-city.sqlite'));
  assert.equal(raw.includes(secret),false);
});

test('moderation: closed reports free only their reporter capacity; no sanctions or cross-seat mutation',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A),b=await f.login(B);
  const token=await reviewer(f,secret);
  for(let i=1;i<=8;i++){
    assert.equal((await f.command(a.token,report(i,B))).status,200);
    assert.equal((await f.command(b.token,report(i,A))).status,200);
  }
  assert.equal((await f.command(a.token,report(9,B))).body.error,'report_queue_full');
  const list=(await reports(f,token)).body.reports;
  const aId=list.find(r=>r.reporter===A).id;
  await closeReport(f,token,aId);
  assert.equal((await f.command(a.token,report(9,B))).status,200);
  assert.equal((await f.command(b.token,report(9,A))).body.error,'report_queue_full');
  const after=(await reports(f,token)).body.reports;
  assert.equal(after.length,16);assert.ok(!after.some(r=>r.id===aId));
  assert.equal((await f.snapshot(b.token)).body.peers.length,1);
});

test('moderation: seven-day expiry uses server clock; restart prunes and receipts never resurrect reports',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A),b=await f.login(B);
  let token=await reviewer(f,secret);
  const first=await f.command(a.token,report(1,B));
  const oldId=(await reports(f,token)).body.reports[0].id;
  f.advance(REPORT_RETENTION_MS-1);
  token=await reviewer(f,secret);
  const a2=await f.login(A),b2=await f.login(B);
  assert.equal((await f.command(b2.token,report(1,A))).status,200);
  assert.equal((await reports(f,token)).body.reports.length,2);
  f.advance(1);
  assert.deepEqual((await reports(f,token)).body.reports.map(r=>r.reporter),[B]);
  assert.deepEqual((await f.command(a2.token,report(1,B))).body,first.body);
  assert.ok(!(await reports(f,token)).body.reports.some(r=>r.id===oldId));
  const bBefore=f.dbRead(); f.advance(REPORT_RETENTION_MS);
  await f.restart();token=await reviewer(f,secret);
  assert.deepEqual(f.dbRead(),{...bBefore,reports:[]});
  assert.deepEqual((await reports(f,token)).body.reports,[]);
});

test('moderation: expiry frees capacity on a new report even if review is disabled',async t=>{
  const f=await fixture(t),a=await f.login(A);
  for(let i=1;i<=8;i++)assert.equal((await f.command(a.token,report(i,B))).status,200);
  f.advance(REPORT_RETENTION_MS);const a2=await f.login(A);
  assert.equal((await f.command(a2.token,report(9,B))).status,200);
  assert.equal(f.dbRead().reports.length,1);
  assert.equal(f.dbRead().reports[0].revision,9);
  assert.equal((await f.command(a2.token,report(1,B))).status,200);
  assert.equal(f.dbRead().reports.length,1);
});

test('moderation: schema 4 retains legacy report until migration-window expiry and never changes other state',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A);
  await f.command(a.token,report(1,B));await f.command(a.token,move(2,'east'));
  const old=f.dbRead();old.schema=4;delete old.reviewDecisions;old.reports=old.reports.map(({id,createdAtMs,...r})=>r);
  const path=join(f.directory,'fictional-city.sqlite'),db=new DatabaseSync(path);
  db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(old));db.close();
  f.advance(5000);await f.restart();
  const migrated=f.dbRead(),r=migrated.reports[0];assert.equal(r.createdAtMs,105_000);assert.match(r.id,/^[a-f0-9]{32}$/);
  const legacyProjection={...migrated,schema:4,reports:migrated.reports.map(({id,createdAtMs,...r})=>r)};
  assert.deepEqual(legacyProjection.reviewDecisions,[]);delete legacyProjection.reviewDecisions;assert.deepEqual(legacyProjection,old);
  await f.restart();assert.deepEqual(f.dbRead(),migrated);
  f.advance(REPORT_RETENTION_MS);await f.restart();assert.deepEqual(f.dbRead(),{...migrated,reports:[]});
});

test('moderation: separate bounded quota and invalid persisted duplicate report IDs fail closed',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret,limit:3}),a=await f.login(A);
  const token=await reviewer(f,secret);
  for(let i=1;i<=2;i++)assert.equal((await f.command(a.token,report(i,B))).status,200);
  for(let i=0;i<3;i++)assert.equal((await reports(f,token)).status,200);
  assert.equal((await reports(f,token)).status,429);
  assert.equal((await f.snapshot(a.token)).status,200);
  f.advance(1000);assert.equal((await reports(f,token)).status,200);
  for(let i=0;i<3;i++)assert.equal((await reports(f,newSecret())).status,401);
  assert.equal((await reports(f,newSecret())).status,429);
  assert.equal((await reports(f,token)).status,200);
  const bad=f.dbRead();bad.reports[1].id=bad.reports[0].id;
  const path=join(f.directory,'fictional-city.sqlite'),db=new DatabaseSync(path);
  db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(bad));db.close();
  await assert.rejects(f.restart(),/invalid sandbox checkpoint/);
});

test('moderation: failed storage write cannot acknowledge a closure or discard the report',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A);
  const token=await reviewer(f,secret);
  await f.command(a.token,report(1,B));const before=f.dbRead();
  const id=(await reports(f,token)).body.reports[0].id;
  const db=new DatabaseSync(join(f.directory,'fictional-city.sqlite'));
  try {
    db.exec("CREATE TRIGGER fail_moderation BEFORE UPDATE ON checkpoint BEGIN SELECT RAISE(ABORT,'synthetic disk failure'); END");
    assert.deepEqual((await closeReport(f,token,id)).body,{error:'internal_error'});
    assert.deepEqual(f.dbRead(),before);
    assert.deepEqual((await decisions(f,token)).body,{fictional:true,decisions:[]});
    db.exec('DROP TRIGGER fail_moderation');
    assert.equal((await closeReport(f,token,id)).status,200);
    assert.deepEqual(f.dbRead(),{...before,reports:[],reviewDecisions:[decision(id)]});
  } finally {db.close();}
});

test('reviewer lease: only strict bootstrap login issues independent ephemeral bearer; bad login never rotates it',async t=>{
  const off=await fixture(t);
  assert.equal((await moderatorLogin(off,newSecret())).status,404);
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A);
  const issued=await moderatorLogin(f,secret);
  assert.equal(issued.status,200); assert.equal(issued.headers.get('cache-control'),'no-store');
  const {token,expires}=issued.body;
  assert.match(token,/^[A-Za-z0-9_-]{43}$/);assert.notEqual(token,secret);assert.notEqual(token,a.token);
  assert.equal(expires,100_000+MODERATOR_SESSION_MS);
  for(const body of [null,{}, {secret,role:'admin'}, {secret:a.token}, {secret:token},{secret:newSecret()}]){
    assert.equal((await f.request('/moderation/session',{body})).status,401);
  }
  assert.equal((await f.request('/moderation/session',{body:{secret},headers:{Origin:'https://example.invalid'}})).status,403);
  assert.equal((await reports(f,secret)).status,401);
  assert.equal((await reports(f,token)).status,200);
  assert.equal((await f.snapshot(token)).status,401);
  const raw=readFileSync(join(f.directory,'fictional-city.sqlite'));
  assert.equal(raw.includes(secret),false);assert.equal(raw.includes(token),false);
});

test('reviewer lease: rotation, stale-token disconnect, exact expiry and restart fail closed without state loss',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A);
  await f.command(a.token,report(1,B));
  const before=f.dbRead(),old=await reviewer(f,secret);
  const current=await reviewer(f,secret);assert.notEqual(current,old);
  const disconnect=token=>f.request('/moderation/disconnect',{method:'POST',token});
  assert.equal((await reports(f,old)).status,401);assert.equal((await disconnect(old)).status,401);
  const id=(await reports(f,current)).body.reports[0].id;
  f.advance(MODERATOR_SESSION_MS-1);
  assert.equal((await reports(f,current)).status,200);
  f.advance(1);assert.equal((await closeReport(f,current,id)).status,401);
  f.advance(-1);assert.equal((await reports(f,current)).status,401);
  const fresh=await reviewer(f,secret);
  assert.equal((await disconnect(fresh)).status,200);assert.equal((await reports(f,fresh)).status,401);
  const beforeRestart=await reviewer(f,secret);
  await f.restart();assert.equal((await reports(f,beforeRestart)).status,401);
  const afterRestart=await reviewer(f,secret);
  assert.equal((await reports(f,afterRestart)).body.reports[0].id,id);
  assert.deepEqual(f.dbRead(),before);
});

test('reviewer lease: observed clock rollback revokes active lease, forward clock cannot revive it',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret});
  const token=await reviewer(f,secret),before=f.dbRead();
  f.advance(2000);assert.equal((await reports(f,token)).status,200);
  f.advance(-1000);assert.equal((await reports(f,token)).status,401);
  f.advance(1000);assert.equal((await reports(f,token)).status,401);
  assert.equal((await reports(f,await reviewer(f,secret))).status,200);
  assert.deepEqual(f.dbRead(),before);
});

test('reviewer lease: failed bootstrap budget isolated; disconnect works despite exhausted review budget',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret,limit:2}),a=await f.login(A);
  const token=await reviewer(f,secret);
  assert.equal((await moderatorLogin(f,newSecret())).status,401);
  assert.equal((await moderatorLogin(f,secret)).status,429);
  assert.equal((await reports(f,token)).status,200);assert.equal((await reports(f,token)).status,200);
  assert.equal((await reports(f,token)).status,429);
  assert.equal((await f.snapshot(a.token)).status,200);
  assert.equal((await f.request('/moderation/disconnect',{token,method:'POST'})).status,200);
  assert.equal((await reports(f,token)).status,401);
  f.advance(1000);assert.equal((await reports(f,await reviewer(f,secret))).status,200);
});

test('reviewer lease: admitted partial close cannot commit after concurrent rotation',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret,limit:2}),a=await f.login(A);
  await f.command(a.token,report(1,B));
  const before=f.dbRead(),token=await reviewer(f,secret),id=(await reports(f,token)).body.reports[0].id;
  f.advance(1000);
  const payload=JSON.stringify({id});
  let req;
  const response=new Promise((resolve,reject)=>{
    req=httpRequest(f.url+'/moderation/close',{method:'POST',headers:{
      Authorization:'Bearer '+token,'Content-Type':'application/json','Content-Length':Buffer.byteLength(payload)
    }},res=>{
      let data='';res.setEncoding('utf8');res.on('data',chunk=>data+=chunk);
      res.on('end',()=>resolve({status:res.statusCode,body:JSON.parse(data)}));
    });
    req.on('error',reject);req.write(payload.slice(0,5));
  });
  try{
    // Confirm server already charged the in-flight request before rotation:
    // the two-request budget has only one remaining GET. If the close had
    // not been admitted, the second GET would incorrectly succeed.
    await new Promise(resolve=>setTimeout(resolve,40));
    assert.equal((await reports(f,token)).status,200);
    assert.equal((await reports(f,token)).status,429);
    const rotated=await reviewer(f,secret);
    req.end(payload.slice(5));
    assert.deepEqual(await response,{status:401,body:{error:'unauthorized'}});
    assert.deepEqual(f.dbRead(),before);
    f.advance(1000);assert.equal((await reports(f,rotated)).body.reports[0].id,id);
    assert.equal((await closeReport(f,rotated,id)).status,200);
    assert.equal((await decisions(f,rotated)).status,429); // shared reviewer quota
    f.advance(1000);assert.deepEqual((await decisions(f,rotated)).body,{fictional:true,decisions:[decision(id,102_000)]});
  }finally{req.destroy();}
});


test('review decisions: default off, independent lease, private fixed projection; no player metadata or sanctions',async t=>{
  const off=await fixture(t),a=await off.login(A);assert.equal((await decisions(off,a.token)).status,404);
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),p=await f.login(A),q=await f.login(B);
  const token=await reviewer(f,secret);
  for(const denied of [undefined,p.token,q.token,secret,newSecret()])assert.equal((await decisions(f,denied)).status,401);
  assert.equal((await f.request('/moderation/decisions',{token,headers:{Origin:'https://example.invalid'}})).status,403);
  const peer=(await f.snapshot(q.token)).body;
  await f.command(p.token,report(1,B,'harassment'));const id=(await reports(f,token)).body.reports[0].id;
  const before=f.dbRead();assert.equal((await closeReport(f,token,id)).status,200);
  const audit=await decisions(f,token);
  assert.equal(audit.headers.get('cache-control'),'no-store');
  assert.deepEqual(audit.body,{fictional:true,decisions:[decision(id)]});
  assert.deepEqual(f.dbRead(),{...before,reports:[],reviewDecisions:[decision(id)]});
  assert.deepEqual((await f.snapshot(q.token)).body,peer);
  assert.equal((await f.request('/moderation/decisions',{token,body:{id,outcome:'ban'}})).status,404);
  const next=await reviewer(f,secret);assert.equal((await decisions(f,token)).status,401);
  assert.deepEqual((await decisions(f,next)).body,audit.body);
});

test('review decisions: concurrent/restart retry adds exactly one closure; unknown and expired IDs add none',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A),token=await reviewer(f,secret);
  const receipt=(await f.command(a.token,report(1,B))).body;
  const id=(await reports(f,token)).body.reports[0].id;
  const results=await Promise.all([closeReport(f,token,id),closeReport(f,token,id),closeReport(f,token,'b'.repeat(32))]);
  assert.deepEqual(results.map(r=>[r.status,r.body]),Array(3).fill([200,{accepted:true}]));
  await f.restart();const fresh=await reviewer(f,secret),a2=await f.login(A);
  assert.deepEqual((await closeReport(f,fresh,id)).body,{accepted:true});
  assert.deepEqual((await f.command(a2.token,report(1,B))).body,receipt);
  assert.deepEqual((await decisions(f,fresh)).body.decisions,[decision(id)]);
  f.advance(REPORT_RETENTION_MS);const later=await reviewer(f,secret);
  assert.deepEqual((await closeReport(f,later,id)).body,{accepted:true});
  assert.deepEqual((await decisions(f,later)).body.decisions,[]);
});

test('review decisions: independent seven-day retention and startup prune, expiry is not a review outcome',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A);
  let token=await reviewer(f,secret);await f.command(a.token,report(1,B));await f.command(a.token,report(2,B));
  const [closed,open]=(await reports(f,token)).body.reports;
  f.advance(1000);await closeReport(f,token,closed.id);
  f.advance(REPORT_RETENTION_MS-1000);token=await reviewer(f,secret);
  assert.deepEqual((await reports(f,token)).body.reports,[]);
  assert.deepEqual((await closeReport(f,token,open.id)).body,{accepted:true});
  assert.deepEqual((await decisions(f,token)).body.decisions,[decision(closed.id,101_000)]);
  f.advance(999);assert.equal((await decisions(f,token)).body.decisions.length,1);
  f.advance(1);await f.restart();assert.deepEqual(f.dbRead().reviewDecisions,[]);
});

test('review decisions: 64-entry cap preserves unexpired decisions, refuses only new close, expiry restores capacity',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret});
  let a=await f.login(A),token=await reviewer(f,secret),seq=0;
  for(let i=0;i<MAX_REVIEW_DECISIONS;i++){
    if(i%8===0){f.advance(1000);a=await f.login(A);token=await reviewer(f,secret);}
    assert.equal((await f.command(a.token,report(++seq,B))).status,200);
    const id=(await reports(f,token)).body.reports[0].id;
    assert.equal((await closeReport(f,token,id)).status,200);
  }
  const history=(await decisions(f,token)).body.decisions;assert.equal(history.length,MAX_REVIEW_DECISIONS);
  assert.equal(new Set(history.map(d=>d.id)).size,MAX_REVIEW_DECISIONS);
  // Create a pending report later so old decisions expire before this report.
  f.advance(1000);assert.equal((await f.command(a.token,report(++seq,B))).status,200);
  const id=(await reports(f,token)).body.reports[0].id,before=f.dbRead();
  const full=await closeReport(f,token,id);assert.equal(full.status,409);assert.deepEqual(full.body,{error:'review_decisions_full'});
  assert.deepEqual(f.dbRead(),before);
  assert.deepEqual((await closeReport(f,token,history[0].id)).body,{accepted:true});
  assert.deepEqual((await closeReport(f,token,'c'.repeat(32))).body,{accepted:true});
  // Exact oldest decision boundary; the pending report remains within retention.
  f.advance(REPORT_RETENTION_MS-8000);token=await reviewer(f,secret);
  assert.equal((await closeReport(f,token,id)).status,200);
  const recovered=(await decisions(f,token)).body.decisions;
  assert.equal(recovered.length,MAX_REVIEW_DECISIONS-8+1);
  assert.equal(recovered.at(-1).id,id);assert.equal((await reports(f,token)).body.reports.length,0);
});

test('review decisions: schema 5 migration preserves existing report IDs, timestamps, city and receipts; no fabricated history',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A);
  await f.command(a.token,report(1,B));await f.command(a.token,move(2,'east'));
  const old=f.dbRead();old.schema=5;delete old.reviewDecisions;
  const db=new DatabaseSync(join(f.directory,'fictional-city.sqlite'));
  db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(old));db.close();
  f.advance(5000);await f.restart();
  assert.deepEqual(f.dbRead(),{...old,schema:6,reviewDecisions:[]});
  const token=await reviewer(f,secret);assert.deepEqual((await decisions(f,token)).body.decisions,[]);
  assert.equal((await reports(f,token)).body.reports[0].id,old.reports[0].id);
  assert.equal((await reports(f,token)).body.reports[0].createdAtMs,old.reports[0].createdAtMs);
});

test('review decisions: malformed schema 6 audit and simultaneous pending/closed IDs fail closed',async t=>{
  for(const mutate of [
    (state,id)=>{state.reviewDecisions=[decision(id),decision(id)];},
    (state,id)=>{state.reviewDecisions=[decision(id)];},
    (state)=>{state.reviewDecisions=[{...decision('f'.repeat(32)),outcome:'ban'}];},
    (state)=>{state.reviewDecisions=[{...decision('f'.repeat(32)),reason:'spam'}];},
    (state)=>{state.reviewDecisions=[decision('f'.repeat(32),-1)];},
  ]){
    const f=await fixture(t),a=await f.login(A);await f.command(a.token,report(1,B));
    const bad=f.dbRead();mutate(bad,bad.reports[0].id);
    const db=new DatabaseSync(join(f.directory,'fictional-city.sqlite'));
    db.prepare('UPDATE checkpoint SET state=? WHERE id=1').run(JSON.stringify(bad));db.close();
    await assert.rejects(f.restart(),/invalid sandbox checkpoint/);
    assert.deepEqual(f.dbRead(),bad);
  }
});

test('review decisions: reviewer cannot close a report with a clock earlier than its creation',async t=>{
  const secret=newSecret(),f=await fixture(t,{moderatorSecret:secret}),a=await f.login(A);
  await f.command(a.token,report(1,B));const before=f.dbRead(),id=before.reports[0].id;
  f.advance(-1);const token=await reviewer(f,secret);
  assert.deepEqual((await closeReport(f,token,id)).body,{error:'moderation_clock_unavailable'});
  assert.deepEqual(f.dbRead(),before);
  f.advance(1);assert.equal((await closeReport(f,token,id)).status,200);
  assert.deepEqual((await decisions(f,token)).body.decisions,[decision(id)]);
});

// Detached fixture protocol contract; no runtime import.
import "./authority-envelope.test.mjs";
