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

test('public queue validates bounded shapes and projects only public display fields',async()=>{
 const {validatePublicQueue}=await import('./public/radio-queue-client.js');
 const active={id:'a',name:'Listener',message:'Hello',starts_at:now,ends_at:now+20,url:'https://youtu.be/reference',source_hash:'private'};
 const valid={serverTime:now,active,upcoming:[],requests:[{id:'b',message:'Track',created:now,url:'private',name:'private'}]};
 const clean=validatePublicQueue(valid);
 assert.deepEqual(clean.active,{id:'a',name:'Listener',message:'Hello',starts_at:now,ends_at:now+20});
 assert.deepEqual(clean.requests,[{id:'b',message:'Track',created:now}]);
 for(const malformed of [null,{}, {...valid,serverTime:'abc'}, {...valid,active:{...active,ends_at:now}}, {...valid,upcoming:null}, {...valid,requests:[{id:'b',message:'x'.repeat(161),created:now}]}, {...valid,upcoming:Array(31).fill(active)}]){
  assert.throws(()=>validatePublicQueue(malformed),/invalid queue/);
 }
});

test('radio network boundary times out stalled headers and bodies without retrying writes',async()=>{
 const {radioApi}=await import('./public/radio-queue-client.js');
 let count=0;
 const wait=signal=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
 const stalled=(_path,{signal})=>{count++;return wait(signal);};
 await assert.rejects(radioApi('/api/radio/queue',{}, {fetchImpl:stalled,timeoutMs:15}),/connection interrupted/i);
 assert.equal(count,1);
 await assert.rejects(radioApi('/api/radio/queue',{method:'POST'}, {fetchImpl:stalled,timeoutMs:15}),/may have been received/);
 assert.equal(count,2);
 const stalledBody=async(_path,{signal})=>({ok:true,json:()=>wait(signal)});
 await assert.rejects(radioApi('/api/admin/radio/queue',{}, {fetchImpl:stalledBody,timeoutMs:15}),/connection interrupted/i);
 assert.equal(await radioApi('/api/radio/queue',{}, {fetchImpl:async(path,options)=>{
  assert.equal(path,'/api/radio/queue');assert.equal(options.cache,'no-store');assert.equal(options.credentials,'same-origin');
  return {ok:true,json:async()=>123};
 }}),123);
 await assert.rejects(radioApi('https://example.invalid/music',{}, {fetchImpl:()=>{throw Error('must not fetch')}}),/Invalid station endpoint/);
});

test('paused or offline standalone queue clears stale moderated content and discards late polls',async()=>{
 // Minimal DOM fixture, not a browser accessibility or layout test.
 class Element {
  constructor(){this.children=[];this.events={};this.value='';this.textContent='';}
  addEventListener(name,fn){this.events[name]=fn;}
  setAttribute(){}
  replaceChildren(...children){this.children=children;this.textContent='';}
 }
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
 const previous={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,setInterval:globalThis.setInterval};
 const pending=[],windowEvents={},documentEvents={};
 try{
  globalThis.document={getElementById:get,createElement:()=>new Element(),addEventListener(name,fn){documentEvents[name]=fn;},hidden:false};
  globalThis.window={addEventListener(name,fn){windowEvents[name]=fn;}};
  globalThis.setInterval=()=>0;
  globalThis.fetch=(_path,_options)=>new Promise(resolve=>pending.push(resolve));
  await import('./public/sexchun8-radio.js');
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  assert.equal(pending.length,1);
  const present={serverTime:now,active:{id:'a',name:'DJ',message:'Approved',starts_at:now,ends_at:now+20},upcoming:[],requests:[]};
  const reply=(i,data)=>pending[i]({ok:true,json:async()=>data});
  reply(0,present);await flush();
  assert.equal(get('onair').children[1].textContent,'Approved');
  get('refresh').events.click();assert.equal(pending.length,2);
  get('monitor').events.click();assert.equal(get('connection').textContent,'QUEUE PAUSED');
  assert.equal(get('onair').textContent,'Queue paused.');
  get('monitor').events.click();assert.equal(pending.length,3);
  reply(1,present);await flush();assert.equal(get('onair').textContent,'Queue paused.');
  reply(2,{serverTime:now,active:null,upcoming:[],requests:[]});await flush();
  assert.equal(get('onair').children[0].textContent,'No approved shout-out on air.');
  get('refresh').events.click();reply(3,present);await flush();
  assert.equal(get('onair').children[1].textContent,'Approved');
  get('refresh').events.click();reply(4,{});await flush();
  assert.match(get('onair').textContent,/unavailable/);assert.equal(get('connection').textContent,'QUEUE OFFLINE · RETRYING');
  get('refresh').events.click();reply(5,{serverTime:now,active:null,upcoming:[],requests:[]});await flush();
  assert.equal(get('connection').textContent,'QUEUE CONNECTED');assert.equal(get('onair').children[0].textContent,'No approved shout-out on air.');

  // A hidden tab, browser offline transition or cached page must not display
  // approved text from a previous session until it receives a fresh response.
  get('refresh').events.click();reply(6,present);await flush();
  get('refresh').events.click();assert.equal(pending.length,8);
  globalThis.document.hidden=true;documentEvents.visibilitychange();
  assert.match(get('onair').textContent,/hidden/i);
  assert.equal(get('source-label').textContent,'STATION SCHEDULE');
  reply(7,present);await flush();assert.match(get('onair').textContent,/hidden/i);
  get('refresh').events.click();assert.equal(pending.length,8);
  globalThis.document.hidden=false;documentEvents.visibilitychange();
  assert.equal(pending.length,9);
  reply(8,present);await flush();assert.equal(get('onair').children[1].textContent,'Approved');

  get('refresh').events.click();assert.equal(pending.length,10);
  windowEvents.offline();
  assert.match(get('onair').textContent,/offline/i);
  reply(9,present);await flush();assert.match(get('onair').textContent,/offline/i);
  get('refresh').events.click();assert.equal(pending.length,10);
  windowEvents.online();assert.equal(pending.length,11);
  reply(10,present);await flush();assert.equal(get('onair').children[1].textContent,'Approved');

  get('refresh').events.click();assert.equal(pending.length,12);
  windowEvents.pagehide({persisted:true});
  assert.match(get('onair').textContent,/hidden/i);
  reply(11,present);await flush();assert.match(get('onair').textContent,/hidden/i);
  windowEvents.pageshow({persisted:true});assert.equal(pending.length,13);
  reply(12,{serverTime:now,active:null,upcoming:[],requests:[]});await flush();
  assert.equal(get('connection').textContent,'QUEUE CONNECTED');
  assert.equal(get('onair').children[0].textContent,'No approved shout-out on air.');

  // Intentional pause takes precedence over lifecycle events.
  get('monitor').events.click();windowEvents.offline();windowEvents.online();
  assert.equal(get('onair').textContent,'Queue paused.');assert.equal(pending.length,13);
 }finally{
  Object.assign(globalThis,previous);
 }
});

test('queue client module is available on both local and production asset routes',async()=>{
 const {localServer,openStore}=await import('./local.mjs');
 const {MachineCore}=await import('./src/machine.ts');
 const store=openStore();
 const core=new MachineCore(store,'radio-test-only-admin-key-'.repeat(2));
 const server=localServer(core);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  const response=await fetch(origin+'/radio-queue-client.js');
  assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/javascript/);
  assert.match(await response.text(),/export async function radioApi/);
  assert.equal(siteAssetPath('/radio-queue-client.js'),'/radio-queue-client.js');
  for(const path of ['/mandingo-wave-radio','/sexchun8-radio']){
   const page=await fetch(origin+path);assert.equal(page.status,200);
   assert.match(page.headers.get('content-security-policy'),/frame-src 'none'/);
   assert.match(await page.text(),/MANDINGO WAVE RADIO/);
  }
 }finally{
  await new Promise(resolve=>server.close(resolve));store.db.close();
 }
});

test('private DJ inbox ignores stale authorization and review responses across lock, relogin and navigation',async()=>{
 // Controlled async mock DOM fixture; tests UI isolation, not browser layout.
 class Element {
  constructor(tag='div',text=''){this.tag=tag;this.textContent=text;this.value='';this.children=[];this.events={};this.hidden=false;this.disabled=false;}
  addEventListener(name,fn){this.events[name]=fn;}
  setAttribute(){}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;this.textContent='';}
  get text(){return [this.textContent,...this.children.map(child=>child.text)].join(' ');}
  querySelectorAll(tag){return this.children.flatMap(child=>[...(child.tag===tag?[child]:[]),...child.querySelectorAll(tag)]);}
 }
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
 const previous={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,setInterval:globalThis.setInterval};
 const pending=[],windowEvents={};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 const rows=message=>({rows:[{id:'one',kind:'request',name:'Private listener',message,url:'https://youtu.be/reference-only',status:'pending'}]});
 const submit=key=>{get('dj-key').value=key;get('dj-form').events.submit({preventDefault(){}});};
 const reply=(entry,data,ok=true)=>entry.resolve({ok,json:async()=>data});
 const latest=()=>pending.at(-1);
 const status=()=>get('dj-status').textContent;
 try{
  globalThis.document={getElementById:get,createElement:tag=>new Element(tag),addEventListener(){},hidden:false};
  globalThis.window={addEventListener(name,fn){windowEvents[name]=fn;}};
  globalThis.setInterval=()=>0;
  globalThis.fetch=(path,options)=>new Promise(resolve=>pending.push({path,options,resolve}));
  await import('./public/sexchun8-radio.js?test=inbox-session');
  reply(latest(),{serverTime:now,active:null,upcoming:[],requests:[]});await flush();

  submit('same-key');const old=latest();assert.equal(old.path,'/api/admin/radio/queue');
  assert.equal(get('dj-key').value,'');assert.equal(get('dj-close').hidden,false);
  get('dj-close').events.click();assert.equal(get('dj-rows').text,'');
  submit('same-key');const fresh=latest();
  reply(old,rows('OLD PRIVATE MESSAGE'));await flush();
  assert.doesNotMatch(get('dj-rows').text,/OLD PRIVATE MESSAGE/);
  reply(fresh,rows('CURRENT PRIVATE MESSAGE'));await flush();
  assert.match(get('dj-rows').text,/CURRENT PRIVATE MESSAGE/);

  // A failed previous login must not lock a successful new session.
  submit('old-key');const denied=latest();assert.equal(get('dj-rows').text,'');
  submit('new-key');const valid=latest();
  reply(valid,rows('VALID SESSION'));await flush();
  reply(denied,{error:'Unauthorized old key'},false);await flush();
  assert.match(get('dj-rows').text,/VALID SESSION/);
  assert.doesNotMatch(status(),/Unauthorized/);
  const staleButton=get('dj-rows').querySelectorAll('button')[0];
  staleButton.events.click();const write=latest();assert.equal(write.options.method,'POST');
  assert.equal(write.options.headers['x-admin-key'],'new-key');
  assert.equal(get('dj-rows').text,'');
  get('dj-close').events.click();submit('other-key');const other=latest();
  reply(other,rows('OTHER SESSION'));await flush();
  reply(write,{ok:true});await flush();
  // Review completion may refresh public data, but cannot issue a GET using
  // the new operator's credentials or overwrite their inbox.
  assert.equal(latest().path,'/api/radio/queue');
  reply(latest(),{serverTime:now,active:null,upcoming:[],requests:[]});await flush();
  assert.match(get('dj-rows').text,/OTHER SESSION/);
  const number=pending.length;staleButton.events.click();assert.equal(pending.length,number);

  // In-flight responses cannot survive navigation / bfcache restoration.
  get('dj-refresh').events.click();const closing=latest();
  windowEvents.pagehide({persisted:true});
  reply(closing,rows('AFTER NAVIGATION'));await flush();
  assert.equal(get('dj-rows').text,'');assert.equal(get('dj-close').hidden,true);
  assert.match(status(),/locked/i);
 }finally{
  Object.assign(globalThis,previous);
 }
});

test('radio private requests and review credentials remain isolated in separate tenant stores',async()=>{
 const {MachineCore}=await import('./src/machine.ts');
 const alpha=setup(),beta=setup();
 const keyA='alpha-radio-test-key-only-not-real-'.repeat(2),keyB='beta-radio-test-key-only-not-real-'.repeat(2);
 const a=new MachineCore(alpha.store,keyA),b=new MachineCore(beta.store,keyB);
 const call=(core,base,path,method='GET',body,key)=>core.fetch(new Request(base+path,{method,headers:{Origin:base,...(body?{'Content-Type':'application/json'}:{}),...(key?{'x-admin-key':key}:{})},...(body?{body:JSON.stringify(body)}:{})}));
 const A='https://alpha.example',B='https://beta.example';
 const pub='/api/radio/queue',admin='/api/admin/radio/queue';
 try{
  const before=[alpha.store,beta.store].map(store=>store.exec('SELECT COUNT(*) AS n FROM ledger')[0].n);
  const made=await call(a,A,pub,'POST',req());assert.equal(made.status,201);const row=await made.json();
  assert.equal((await call(b,B,admin,'GET',undefined,keyA)).status,401);
  assert.deepEqual((await (await call(b,B,admin,'GET',undefined,keyB)).json()).rows,[]);
  assert.equal((await call(b,B,admin,'POST',{id:row.id,action:'approve'},keyB)).status,404);
  assert.equal((await call(a,A,admin,'POST',{id:row.id,action:'approve'},keyA)).status,200);
  const viewA=await (await call(a,A,pub)).json(),viewB=await (await call(b,B,pub)).json();
  assert.equal(viewA.requests.length,1);assert.equal(viewB.requests.length,0);assert.ok(!Object.hasOwn(viewA.requests[0],'url'));
  assert.deepEqual([alpha.store,beta.store].map(store=>store.exec('SELECT COUNT(*) AS n FROM ledger')[0].n),before);
 }finally{alpha.db.close();beta.db.close();}
});
