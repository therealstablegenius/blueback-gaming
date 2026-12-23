import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {WebSocket} from 'ws';
import {Sh9Hub} from './src/sh9-hub.ts';
import {attachRealtime} from './azure/realtime.mjs';

const host='games.example.test',origin='https://'+host;
const endpoint='/slaughterhouse9/ws?act=';
const state={t:'state',stage:'route',progress:.42,phase:'play',lane:0};
const early=Date.parse('2026-12-23T17:00:00-06:00');
const later=Date.parse('2026-12-24T19:00:00-06:00');
function makeRoom(){
 let time=early;
 const peers=new Map();
 const ctx={
  acceptWebSocket(s,tags){peers.set(s,tags);},
  getWebSockets(tag){return [...peers].filter(([,tags])=>tags.includes(tag)).map(([s])=>s);}
 };
 let hub=new Sh9Hub(ctx,()=>time);
 function open(q='1',from=origin,upgrade='websocket'){
  const prior=globalThis.WebSocketPair,Native=globalThis.Response;
  const ws={mail:[],send(raw){this.mail.push(JSON.parse(raw));},
   serializeAttachment(v){this.p=structuredClone(v);},deserializeAttachment(){return structuredClone(this.p);},
   say(v){hub.message(this,JSON.stringify(v));},close(){hub.close(this);},last(){return this.mail.at(-1);}};
  globalThis.WebSocketPair=function(){return {0:{},1:ws}};
  globalThis.Response=class{constructor(body,init){this.status=init.status}};
  try{
   const res=hub.accept({url:origin+endpoint+q,headers:new Headers({origin:from,upgrade})});
   ws.status=res.status;
   return ws;
  }finally{
   if(prior)globalThis.WebSocketPair=prior;else delete globalThis.WebSocketPair;
   globalThis.Response=Native;
  }
 }
 return {open,at(x){time=x},wake(){hub=new Sh9Hub(ctx,()=>time)},raw(s,x){hub.message(s,x)}};
}
test('reject malformed, cross-origin and early upgrades, including at the release boundary',()=>{
 const r=makeRoom();
 for(const q of ['','-1','01','1.0','0','10','1&act=2','1&room=abc123','1&room=AA','1&room=ABC123&room=ABC123'])
  assert.equal(r.open(q).status,400,q);
 assert.equal(r.open('1','https://elsewhere.test').status,403);
 assert.equal(r.open('1',origin,'http').status,426);
 assert.equal(r.open('1&room=ABC123').status,404);
 r.at(later-1);assert.equal(r.open('2').status,404);
 r.at(later);assert.equal(r.open('2').status,101);
});
test('private rooms retain presence through hibernation, cap at four and recycle vacant seats',()=>{
 const r=makeRoom(),a=r.open('1&room='),room=a.last().room,key='1&room='+room;
 assert.match(room,/^[A-Z0-9]{6}$/);
 assert.deepEqual(a.last(),{t:'welcome',room,id:1,peers:[]});
 a.say({...state,id:4,privateKey:'never relayed'});
 r.wake();const b=r.open(key);
 assert.deepEqual(b.last().peers,[{id:1,stage:'route',phase:'play',progress:.42,lane:0}]);
 assert.deepEqual(a.last(),{t:'join',id:2});
 const c=r.open(key),d=r.open(key);
 assert.equal(c.p.id,3);assert.equal(d.p.id,4);assert.equal(r.open(key).status,409);
 r.at(later);assert.equal(r.open('2&room='+room).status,404);
 r.wake();a.close();a.close();
 assert.equal(b.mail.filter(m=>m.t==='leave'&&m.id===1).length,1);
 const next=r.open(key);assert.equal(next.p.id,1);
 for(const s of [b,c,d,next])s.close();
 assert.equal(r.open(key).status,404);
});
test('only whitelisted state and stage-valid assists reach other team members',()=>{
 const r=makeRoom(),a=r.open(),b=r.open('1&room='+a.p.room),other=r.open();
 const n=a.mail.length;
 for(const mutation of [{stage:'estate'},{phase:'paused'},{progress:-1},{progress:1.01},{progress:'1'},{lane:1.1},{lane:3}])a.say({...state,...mutation});
 for(const raw of ['{','[]','null','a'.repeat(321),new ArrayBuffer(8)])r.raw(a,raw);
 a.say({t:'chat',text:'hello'});a.say({t:'signal',index:3});a.say({t:'kill',index:0});
 assert.equal(b.mail.length,1);
 r.at(early+1000);
 a.say({...state,room:other.p.room,id:4,name:'chat',save:5});
 assert.deepEqual(b.last(),{...state,id:1});
 for(const index of [-1,11,1.5,null,'0'])a.say({t:'signal',index});
 a.say({t:'kill',index:1});assert.equal(b.mail.length,2);
 a.say({t:'signal',index:10,id:4});assert.deepEqual(b.last(),{t:'signal',index:10,id:1});
 a.say({...state,stage:'den'});a.say({t:'signal',index:5});a.say({t:'kill',index:32});
 assert.equal(b.mail.length,4);
 a.say({t:'kill',index:31,name:'no',id:2});
 assert.deepEqual(b.last(),{t:'kill',id:1,index:31});
 a.say({...state,stage:'den',phase:'pause'});a.say({t:'kill',index:3});
 assert.equal(b.last().phase,'pause');assert.equal(a.mail.length,n);assert.equal(other.mail.length,1);
 r.at(later);
 const p=r.open('2'),q=r.open('2&room='+p.p.room);
 p.say(state);p.say({t:'signal',index:0});assert.equal(q.last().t,'state');
});
test('six-second cover cooldown and bounded state rate are stored on the sending socket',()=>{
 const r=makeRoom(),a=r.open(),b=r.open('1&room='+a.p.room);
 a.say({t:'cover',id:7,act:9});r.wake();assert.deepEqual(b.last(),{t:'cover',id:1});
 r.at(early+5999);a.say({t:'cover'});assert.equal(b.mail.length,2);
 r.at(early+6000);a.say({t:'cover'});assert.equal(b.mail.length,3);
 b.say({t:'cover'});assert.deepEqual(a.last(),{t:'cover',id:2});
 for(let i=0;i<200;i++)a.say(state);
 assert.ok(b.mail.length<=19);
 r.at(early+8000);a.say({...state,lane:2});assert.equal(b.last().lane,2);
});
test('Azure loopback adapter carries sanitized events and rejects unavailable rooms',async()=>{
 const server=http.createServer();
 const tenants=new Map([[host,{id:'blueback',host,origin}]]);
 const rt=attachRealtime(server,{tenants,storeById:new Map([['blueback',{exec:()=>[],tx:fn=>fn()}]])});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 function connect(q,from=origin){
  const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+endpoint+q,{origin:from,headers:{Host:host}});
  const seen=[],wakes=[];
  function record(m){seen.push(m);wakes.splice(0).forEach(f=>f());}
  ws.on('message',b=>record(JSON.parse(b)));
  ws.on('unexpected-response',(_,r)=>{record({t:'refused',status:r.statusCode});r.resume();ws.terminate();});
  ws.on('error',()=>{});
  return {ws,get:t=>new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Waiting for '+t)),2500);
   function check(){const e=seen.find(x=>x.t===t);if(!e)wakes.push(check);else{clearTimeout(timer);resolve(e);}}
   check();
  })};
 }
 try{
  assert.equal((await connect('1&room=NOPE23').get('refused')).status,404);
  assert.equal((await connect('1','https://other.test').get('refused')).status,403);
  const host=connect('1'),invite=await host.get('welcome'),p2=connect('1&room='+invite.room);
  const welcome=await p2.get('welcome');assert.equal(welcome.id,2);assert.equal(welcome.peers[0].id,1);
  assert.equal((await host.get('join')).id,2);
  p2.ws.send(JSON.stringify({...state,id:3}));assert.deepEqual(await host.get('state'),{...state,id:2});
  host.ws.send(JSON.stringify({t:'cover'}));assert.deepEqual(await p2.get('cover'),{t:'cover',id:1});
  p2.ws.close();assert.equal((await host.get('leave')).id,2);
 }finally{rt.close();await new Promise(done=>server.close(done));}
});
