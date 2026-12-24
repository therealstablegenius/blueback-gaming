import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES,action,pack,playerView,pokerScore,puntoBanco,botAction,botCanAct} from './src/table-games.ts';
import {MachineCore} from './src/machine.ts';
import {openStore,localServer} from './local.mjs';
test('poker kickers, wheel, full house and straight flush',()=>{
 assert.ok(pokerScore([0,14,28,42,4])<pokerScore([1,15,29,43,5]));
 assert.ok(pokerScore([0,13,2,16,30])>pokerScore([0,13,2,16,27]));
 assert.ok(pokerScore([0,9,10,11,12])>pokerScore([0,13,26,1,14]));
});
test('baccarat natural and banker three vs player third card eight',()=>{
 assert.deepEqual(puntoBanco([0,6,0,0]).totals,[8,2]);
 const b=puntoBanco([7,1,0,0,0]);assert.equal(b.banker.length,2);assert.equal(b.player.length,3)
});
test('Pitty Pat resolves an impossible match without recycling forever',()=>{
 // Both hands together hold all four twos. No remaining card can match.
 const rest=pack().filter(c=>c%13!==1);
 for(const hands of [[[27,40,1],[14]],[[14],[27,40,1]]]){
  const s={game:'pitty-pat',hands,stock:rest.slice(0,29),discard:rest.slice(29),phase:'draw',turn:0,finished:false};
  action(s,0,{type:'turn'});
  assert.equal(s.finished,true);
  for(const p of [0,1]){
   const view=playerView(s,p);
   assert.equal(view.winner,hands[0].length===1?0:1);
   assert.equal(view.hands,undefined);
  }
  assert.throws(()=>action(s,0,{type:'turn'}),/Game finished/);
 }
});
test('Pitty Pat keeps a possible match in the recycle pile playable',()=>{
 // Only seat two can match a recycled card. The stock and upcard cannot help.
 const discard=pack().filter(c=>![1,14,27,2,0].includes(c));
 const s={game:'pitty-pat',hands:[[1,14,27],[2]],stock:[0],discard:[...discard],phase:'draw',turn:0,finished:false};
 action(s,0,{type:'turn'});
 assert.equal(s.finished,false);
 assert.equal(s.turn,1);
 action(s,1,{type:'turn'});
 assert.equal(s.finished,false);
 assert.equal(s.stock.length,discard.length-1);
});
test('ten two-seat rooms over HTTP with retries, private hands and reconnect',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.now()});
 const store=openStore(),server=localServer(new MachineCore(store));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port,cookies=[];
 async function call(p,path,body){
  const res=await fetch(base+'/casino/'+path,{method:body?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json',Cookie:cookies[p]||''},body:JSON.stringify(body)});
  const data=await res.json();assert.ok(res.ok,path+' '+data.error);
  if(path==='register')cookies[p]=res.headers.get('set-cookie').split(';')[0];
  return data
 }
 try{
  for(const p of [0,1])await call(p,'register',{username:'guest'+p,password:crypto.randomUUID()});
  for(const game of GAMES){
   const path='rooms/'+(await call(0,'rooms',{game,key:crypto.randomUUID()})).id;
   let r=await call(1,path+'/join',{}),moves=0;
   async function play(p,action){
    t.mock.timers.tick(3000); // Simulate turn pacing without relaxing production rate limits.
    const req={key:crypto.randomUUID(),version:r.version,action};
    const next=await call(p,path+'/action',req);
    assert.equal(next.version,r.version+1);
    assert.deepEqual(await call(p,path+'/action',req),next);
    r=await call(1-p,path);assert.equal(r.version,next.version);moves++;
   }
   if(game==='slots'){
    for(let i=0;i<10;i++)await play(i%2,{type:'spin'});
    assert.deepEqual(r.state.rounds,[5,5]);
   }else if(game==='dominoes'){
    while(!r.state.finished&&moves<80){
     const p=r.state.turn,{state:s}=await call(p,path),a=s.board[0]?.[0],b=s.board.at(-1)?.[1];
     const i=s.hand.findIndex(t=>!s.board.length||t.includes(a)||t.includes(b));
     await play(p,i<0?{type:s.stockCount?'draw':'pass'}:{type:'play',index:i,end:s.hand[i].includes(a)?'left':'right'});
    }
   }else if(game==='blackjack'){
    while(!r.state.finished)await play(r.state.turn,{type:'stand'});
   }else if(game==='tunk'){
    if(!r.state.finished)await play(0,{type:'drop'});
   }else if(game==='pitty-pat'){
    while(!r.state.finished&&moves<300){
     const p=r.state.turn,{state:s}=await call(p,path),i=s.hand.findIndex(c=>c%13===s.upcard%13);
     await play(p,s.phase==='finish-pair'?{type:'discard',index:0}:i<0?{type:'turn'}:{type:'pair',index:i});
    }
   }else if(r.state.legal!==undefined){
    // Parlor games list each seat's legal moves; play the first until the table closes.
    while(!r.state.finished&&moves<900){let acted=false;
     for(const p of [0,1]){const {state:s}=await call(p,path);if(s.finished)break;const a=game==='holdem'?s.legal.find(x=>x.type!=='fold')??s.legal[0]:s.legal[0];if(!a)continue;await play(p,a);acted=true}
     if(!acted)break}
   }else if(game==='solitaire'||game==='craps'){
    if(game==='solitaire')await play(0,{type:'stock'});
    else{await play(0,{type:'ready'});await play(1,{type:'ready'});await play(0,{type:'roll'})}
    await call(0,path+'/leave',{});continue
   }else{
    for(const p of [0,1]){
     await play(p,game==='poker'?{type:'draw',indices:[1,3]}:{type:'pick',choice:(game==='roulette'?['red','black']:['player','banker'])[p]});
     if(!p){assert.equal(r.state.picks[0],null);assert.equal(r.state.hands,undefined)}
    }
   }
   assert.equal(r.status,'finished',game);
   assert.equal((await call(0,path)).state.winner,(await call(1,path)).state.winner);
  }
 }finally{server.closeAllConnections();server.close();store.db.close()}
});
import {hostSelector} from './src/ezmerelda.ts';
test('Ezmerelda accepts only a style choice and defaults locally on model errors',async()=>{
 for(const [response,expected] of [['1',1],['0',0],['win 100',-1],[null,-1]]){
  const select=hostSelector({fetch:async req=>{
   if(response===null)throw Error('offline');
   return Response.json({response})
  }},'test-model');
  assert.equal(await select('poker'),expected)
 }
});

test('solo tables: the house takes seat two in all ten games, keeps its cards private and cannot sign in',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.now()});
 const store=openStore(),server=localServer(new MachineCore(store));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;let cookie='';
 async function call(path,body,ok=true){
  t.mock.timers.tick(3000);
  const res=await fetch(base+'/casino/'+path,{method:body?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});
  const data=await res.json();if(ok)assert.ok(res.ok,path+' '+data.error);
  if(path==='register'&&res.ok)cookie=res.headers.get('set-cookie').split(';')[0];
  return Object.assign(data,{http:res.status})
 }
 // Rebuild the seat-0 view into the shape the scripted player reads, so the test drives the real HTTP API.
 function mine(v){const s={...v.state};
  if(s.hand){s.hands={0:s.hand};s.discard=s.upcard==null?[]:[s.upcard];s.stock={length:s.stockCount||0}}
  if(s.board&&s.game==='solitaire'){s.boards={0:{...s.board,stock:{length:s.board.stockCount}}}}
  return s}
 try{
  await call('register',{username:'soloist',password:crypto.randomUUID()});
  const house=await call('login',{username:'ezmerelda.house',password:'x'.repeat(16)},false);assert.equal(house.http,401);
  const taken=await call('register',{username:'ezmerelda.house',password:crypto.randomUUID()},false);assert.equal(taken.http,409);
  for(const game of GAMES){
   let r=await call('rooms',{game,key:crypto.randomUUID(),solo:true});
   assert.equal(r.solo,true);assert.equal(r.seat,0);assert.equal(r.players[1],'Ezmerelda · AI house');assert.ok(['active','finished'].includes(r.status),game+' '+r.status);
   if(['poker','baccarat','roulette'].includes(game))assert.deepEqual(r.state.locked,[false,true],game+' house commits first, blind');
   let moves=0;const cap=game==='solitaire'?40:900;
   while(r.status==='active'&&moves<cap){
    const s=mine(r);
    if(r.state.hands===undefined&&r.state.hand)assert.equal(r.state.hands,undefined,'house cards stay hidden');
    let a=null;
    if(r.state.legal!==undefined)a=game==='holdem'?r.state.legal.find(x=>x.type!=='fold')??r.state.legal[0]:r.state.legal[0]??null;
    else if(game==='slots')a={type:'spin'};else if(botCanAct(s,0)||game==='solitaire')a=botAction(s,0);
    if(!a)break;
    const next=await call('rooms/'+r.id+'/action',{key:crypto.randomUUID(),version:r.version,action:a});
    assert.ok(next.version>r.version);r=next;moves++;
   }
   if(game!=='solitaire'&&game!=='tunk')assert.equal(r.status,'finished',game+' should finish solo after '+moves+' moves');
   if(game==='slots')assert.deepEqual(r.state.rounds,[5,5]);
   if(game==='craps')assert.equal(r.state.rolls,30);
  }
  const bj=await call('rooms',{game:'blackjack',key:crypto.randomUUID(),solo:true});
  if(bj.status==='active'){const left=await call('rooms/'+bj.id+'/leave',{});assert.equal(left.status,'finished');assert.equal(left.state.winner,1)}
 }finally{server.close()}
});

test('no sign-in wall: a guest seat in one call, solo vs the labeled AI house, open tables public, guest can claim a name',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.now()});
 const store=openStore(),server=localServer(new MachineCore(store));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(path,body,cookie=''){
  t.mock.timers.tick(3000);
  const res=await fetch(base+'/casino/'+path,{method:body?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json',Cookie:cookie},body:body&&JSON.stringify(body)});
  const data=await res.json();return Object.assign(data,{http:res.status,cookie:(res.headers.get('set-cookie')||'').split(';')[0]});
 }
 try{
  // browsing needs no account
  const open0=await call('open');assert.equal(open0.http,200);assert.deepEqual(open0.tables,[]);assert.equal(open0.mode,'DEMO_ONLY');
  assert.equal((await call('rooms')).http,401);
  // one tap → guest seat → solo table with the AI house, every game
  const g=await call('guest',{});assert.equal(g.http,201);assert.match(g.user.username,/^guest-[0-9a-f]{8}$/);assert.equal(g.user.guest,true);const c=g.cookie;
  const me=await call('me',undefined,c);assert.equal(me.user.guest,true);
  for(const game of GAMES){const r=await call('rooms',{game,key:crypto.randomUUID(),solo:true},c);assert.equal(r.http,201,game);assert.equal(r.players[1],'Ezmerelda · AI house');}
  // a guest's invite table shows up publicly, host shown as Guest
  const inv=await call('rooms',{game:'dominoes',key:crypto.randomUUID()},c);const open1=await call('open');
  assert.ok(open1.tables.some(x=>x.id===inv.id&&x.host==='Guest'&&x.game==='dominoes'));
  assert.equal(open1.counts.games.dominoes.waiting,1);assert.equal(open1.counts.online,1,'one person seated');assert.ok(open1.counts.games.blackjack.solo<=1&&open1.counts.tables>=1);
  // guests can't be signed into, can't be registered as names, and can claim a real name keeping their tables
  assert.equal((await call('login',{username:g.user.username,password:'x'.repeat(16)})).http,401);
  assert.equal((await call('register',{username:'guest-abcdef12',password:crypto.randomUUID()})).http,409);
  const cl=await call('claim',{username:'qriket_runner',password:'long-demo-passphrase-9'},c);assert.equal(cl.http,200);assert.equal(cl.user.username,'qriket_runner');
  assert.equal((await call('me',undefined,c)).user.guest,false);
  assert.ok((await call('rooms',undefined,c)).rooms.length>=GAMES.length,'tables kept after claiming');
  assert.equal((await call('claim',{username:'another_name',password:'long-demo-passphrase-9'},c)).http,409,'only guest seats can be claimed');
  assert.equal((await call('login',{username:'qriket_runner',password:'long-demo-passphrase-9'})).http,200);
 }finally{server.close()}
});

// The initial session probe may complete after a first-tap guest has already
// been seated. An older response must not revert the new session or room.
test('late initial session success or failure cannot undo a first-tap guest',async()=>{
 const {runInNewContext}=await import('node:vm'),{readFileSync}=await import('node:fs');
 const code=readFileSync(new URL('./public/club-api.js',import.meta.url),'utf8');
 for(const failed of [false,true]){
  let resolveMe,rejectMe;const me=new Promise((resolve,reject)=>{resolveMe=resolve;rejectMe=reject});
  const nodes=new Map(),document={getElementById(id){if(!nodes.has(id))nodes.set(id,{textContent:'',addEventListener(){}});return nodes.get(id)}};
  const window={document};window.window=window;runInNewContext(code,window);
  const BB=window.BB,guest={username:'guest-test',guest:true},updates=[];
  BB.api=(path,method)=>path==='/me'?me:Promise.resolve({user:guest});
  const auth=BB.auth(u=>updates.push(u));
  assert.equal(await auth.guest(),guest);
  if(failed)rejectMe(Object.assign(new Error('Unauthorized'),{status:401}));
  else resolveMe({user:{username:'older-session'}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(auth.user,guest);
  assert.deepEqual(updates,[guest]);
  assert.equal(nodes.get('signin').textContent,'Guest · Save progress');
  // An ordinary uncontested probe still restores an existing session.
  BB.api=()=>Promise.resolve({user:guest});
  const restored=BB.auth(()=>{});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(restored.user,guest);
  // An ordinary anonymous response still initializes the signed-out UI.
  BB.api=()=>Promise.reject(Object.assign(new Error('Unauthorized'),{status:401}));
  const anonymousUpdates=[],anonymous=BB.auth(u=>anonymousUpdates.push(u));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(anonymous.user,null);
  assert.deepEqual(anonymousUpdates,[null]);
  assert.equal(nodes.get('signin').textContent,'Sign in');
 }
});
