import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES,pokerScore,puntoBanco} from './src/table-games.ts';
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
