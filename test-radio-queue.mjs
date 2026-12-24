import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {RadioQueue,validateRadioSubmission,RadioFault} from './src/radio-queue.ts';
import {siteAssetPath,sitePagePolicy} from './src/site-assets.ts';
import {readFileSync} from 'node:fs';
const now=1760000000;
const shout=(message='Hello KC',name='DJ Fan')=>({kind:'shoutout',name,message,url:''});
const req=(url='https://youtu.be/example')=>({kind:'request',name:'Listener',message:'Artist – Song',url});
const setup=()=>{const db=new DatabaseSync(':memory:');const store={exec:(sql,...args)=>db.prepare(sql).all(...args),tx:fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};return {db,store,q:new RadioQueue(store)};};
const fault=(status)=>e=>e instanceof RadioFault&&e.status===status;
test('requests accept supported HTTPS references but never unsigned schemes or unknown hosts',()=>{
 assert.equal(validateRadioSubmission(req()).url,'https://youtu.be/example');
 for(const url of ['javascript:alert(1)','http://youtu.be/example','https://youtu.be.evil.test/a','https://a:secret@youtu.be/a','https://127.0.0.1/a','https://youtube.com:444/a']) assert.throws(()=>validateRadioSubmission(req(url)),fault(400));
 assert.throws(()=>validateRadioSubmission({...shout(),url:'https://youtu.be/hi'}),fault(400));
 assert.throws(()=>validateRadioSubmission({...shout(),message:'a'.repeat(201)}),fault(400));
 assert.throws(()=>validateRadioSubmission({...shout(),status:'approved'}),fault(400));
});
test('submissions persist in private queue; only approved messages reach player',()=>{
 const {db,store,q}=setup();
 const a=q.submit(shout('<script>literal</script>'),'user1',now),b=q.submit(req(),'user2',now);
 assert.equal(a.status,'pending');
 assert.deepEqual(q.publicView(now).requests,[]);
 assert.equal(q.publicView(now).active,null);
 const recreated=new RadioQueue(store);
 assert.equal(recreated.adminView(now).rows.length,2);
 assert.ok(recreated.adminView(now).rows.every(x=>!Object.hasOwn(x,'source_hash')));
 recreated.review({id:a.id,action:'approve'},now+2);
 recreated.review({id:b.id,action:'approve'},now+2);
 const pub=recreated.publicView(now+2);
 assert.equal(pub.active.message,'<script>literal</script>');
 assert.equal(pub.requests[0].message,'Artist – Song');
 assert.ok(!Object.hasOwn(pub.requests[0],'url'));
 assert.ok(!Object.hasOwn(pub.requests[0],'name'));
 db.close();
});
test('moderated shout-outs play in deterministic FIFO approval order without overlap',()=>{
 const {db,q}=setup();
 const a=q.submit(shout('first'),'a',now),b=q.submit(shout('second'),'b',now),c=q.submit(shout('third'),'c',now);
 q.review({id:a.id,action:'approve'},now);q.review({id:b.id,action:'approve'},now);q.review({id:c.id,action:'approve'},now);
 assert.equal(q.publicView(now).active.id,a.id);
 assert.deepEqual(q.publicView(now).upcoming.map(x=>x.id),[b.id,c.id]);
 assert.equal(q.publicView(now+20).active.id,b.id);assert.equal(q.publicView(now+40).active.id,c.id);assert.equal(q.publicView(now+60).active,null);
 assert.throws(()=>q.review({id:b.id,action:'approve'},now+5),fault(409));
 db.close();
});
test('reject and remove suppress public announcements and retain rate limiting',()=>{
 const {db,q}=setup();const a=q.submit(shout(),'a',now);q.review({id:a.id,action:'reject'},now);
 assert.equal(q.publicView(now).active,null);
 const b=q.submit(shout('approved'),'a',now);
 q.review({id:b.id,action:'approve'},now);assert.equal(q.publicView(now).active.id,b.id);
 q.review({id:b.id,action:'remove'},now);assert.equal(q.publicView(now).active,null);
 assert.ok(q.adminView(now).rows.find(x=>x.id===b.id).message==='');
 q.submit(shout(),'a',now);q.submit(shout(),'a',now);assert.throws(()=>q.submit(shout(),'a',now),fault(429));
 db.close();
});
test('source rate limit, queue retention and hard capacity remain bounded',()=>{
 const {db,q}=setup();
 for(let i=0;i<4;i++)q.submit(shout(),'same',now);
 assert.throws(()=>q.submit(shout(),'same',now),fault(429));
 q.submit(shout(),'same',now+61);
 for(let i=0;i<495;i++)q.submit(shout(),'source'+i,now+61);
 assert.throws(()=>q.submit(shout(),'overflow',now+62),fault(503));
 q.submit(shout(),'fresh',now+8*86400);
 assert.equal(q.adminView(now+8*86400).rows.length,1);db.close();
});
test('radio page is same-origin, never embeds user links or initiates network music playback',()=>{
 assert.equal(siteAssetPath('/mandingo-wave-radio'),'/sexchun8-radio.html');assert.equal(siteAssetPath('/mandingo-wave-radio/'),'/sexchun8-radio.html');
 assert.equal(siteAssetPath('/sexchun8-radio'),'/sexchun8-radio.html');assert.equal(siteAssetPath('/sexchun8-radio/'),'/sexchun8-radio.html');
 assert.match(sitePagePolicy('/sexchun8-radio.html'),/frame-src 'none'/);assert.match(sitePagePolicy('/sexchun8-radio.html'),/connect-src 'self'/);assert.match(sitePagePolicy('/sexchun8-radio.html'),/media-src 'self' blob:/);
 const html=readFileSync('public/sexchun8-radio.html','utf8'),js=readFileSync('public/sexchun8-radio.js','utf8'),index=readFileSync('public/index.html','utf8'),worker=readFileSync('src/index.ts','utf8');
 assert.match(html,/meta name="sx8-directory-only"/);assert.doesNotMatch(html,/<iframe|autoplay/);assert.doesNotMatch(js,/\.innerHTML\s*=|\.play\(|fetch\(row\.url/);assert.match(js,/textContent/);assert.match(index,/href="\/mandingo-wave-radio"/);assert.match(html,/<h1>MANDINGO WAVE RADIO<\/h1>/);assert.match(html,/WITH DJ SEXCHUN8/);assert.match(worker,/'\/api\/radio\/queue','\/api\/admin\/radio\/queue'/);
});

test('real MachineCore routes enforce admin access, same origin, safe request limits and leave ledger unchanged',async()=>{
 const {MachineCore}=await import('./src/machine.ts');
 const {db,store}=setup();
 const adminKey='radio-test-only-admin-key-'.repeat(2), core=new MachineCore(store,adminKey), base='https://blueback.example';
 const call=(path,method='GET',body,headers={})=>core.fetch(new Request(base+path,{method,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})}));
 const first=store.exec('SELECT COUNT(*) AS n FROM ledger')[0].n;
 assert.equal((await call('/api/admin/radio/queue')).status,401);
 assert.equal((await call('/api/radio/queue','POST',shout(),{origin:'https://evil.example'})).status,403);
 const post=await call('/api/radio/queue','POST',shout('Hello from KC'),{origin:base,'CF-Connecting-IP':'192.0.2.1'});
 assert.equal(post.status,201);const a=await post.json();
 const request=await call('/api/radio/queue','POST',req(),{origin:base,'CF-Connecting-IP':'192.0.2.2'});assert.equal(request.status,201);
 assert.equal((await (await call('/api/radio/queue')).json()).active,null);
 const admin={'x-admin-key':adminKey};
 assert.equal((await (await call('/api/admin/radio/queue','GET',undefined,admin)).json()).rows.length,2);
 assert.equal((await call('/api/admin/radio/queue','POST',{id:a.id,action:'approve'},{...admin,origin:'https://evil.example'})).status,403);
 const approval=await call('/api/admin/radio/queue','POST',{id:a.id,action:'approve'},{...admin,origin:base});assert.equal(approval.status,200);
 assert.equal((await (await call('/api/radio/queue')).json()).active.message,'Hello from KC');
 assert.equal((await call('/api/radio/queue','DELETE')).status,405);
 assert.equal(store.exec('SELECT COUNT(*) AS n FROM ledger')[0].n,first);
 db.close();
});

 test('worldwide radio can be opened directly and shared with an independent app identity',()=>{
 const page=readFileSync('public/sexchun8-radio.html','utf8'), script=readFileSync('public/sexchun8-radio.js','utf8'),manifest=JSON.parse(readFileSync('public/mandingo-wave-radio.webmanifest','utf8'));
 assert.equal(manifest.name,'Mandingo Wave Radio');assert.equal(manifest.start_url,'/mandingo-wave-radio');assert.equal(manifest.display,'standalone');assert.match(page,/rel="manifest" href="\/mandingo-wave-radio.webmanifest"/);assert.match(page,/id="local-clock"/);assert.match(page,/id="share-station"/);assert.match(page,/no game account required/i);assert.match(script,/navigator\.share/);assert.match(script,/beforeinstallprompt/);
 });
