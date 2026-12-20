import test from 'node:test';
import assert from 'node:assert/strict';
import {RULES,MATH,spin,evaluate,bestLine,freshSeed,sha256,fromHex} from './src/slot-engine.ts';
import {MachineCore,OPERATIONAL_RATES} from './src/machine.ts';
import {openStore,localServer} from './local.mjs';
import {checkoutIntent,createApprovedCheckout} from './peer-checkout.mjs';
const testSeed='a'.repeat(64),client='b'.repeat(64);
test('three game formats, reel weights and exact math',()=>{
 assert.equal(RULES.classic.cols,3);assert.equal(RULES.single.lines.length,1);assert.equal(RULES.five.lines.length,5);
 assert.equal(RULES.five.reelStrips[0].length,64);assert.equal(MATH.five.denominator,'1073741824');
 assert.equal(MATH.five.numerator,'718652096');assert.equal(MATH.classic.numerator,'181101');
 for(const r of Object.values(RULES))for(const strip of r.reelStrips)for(const s of r.symbols)assert.equal(strip.filter(x=>x===s.id).length,s.weight);
});
test('classic 10x only when all 3 special symbols align',()=>{
 const all=evaluate('classic',[['TENX7'],['TENX7'],['TENX7']],2);assert.equal(all.totalWin,500);assert.equal(all.bonusTriggered,true);
 assert.equal(evaluate('classic',[['TENX7'],['SEVEN'],['TENX7']],2).totalWin,0);
 assert.equal(evaluate('classic',[['SEVEN'],['SEVEN'],['SEVEN']],2).totalWin,50);
 assert.equal(bestLine('five',['WILD','WILD','WILD','CHERRY','BELL']).multiplier,35);
 // Blueback Royale flagship: exact enumeration over all 64³ outcomes, 97–98% RTP band
 // the prize reserve takes in more than any game pays back on average (no slow drain)
 for(const [m,op] of Object.entries(OPERATIONAL_RATES))assert.ok(100-op-1>MATH[m].rtp*100,m+' contribution covers RTP');
 assert.equal(MATH.royale.numerator,'255583');assert.equal(MATH.royale.denominator,'262144');assert.ok(MATH.royale.rtp>0.97&&MATH.royale.rtp<0.98);
 assert.equal(bestLine('royale',['WILD','SEVEN','SEVEN']).multiplier,60);assert.equal(bestLine('royale',['WILD','WILD','WILD']).multiplier,500);
 for(const r of [0,1,2]){const st=RULES.royale.reelStrips[r];assert.equal(st.length,64);for(const sym of RULES.royale.symbols)assert.equal(st.filter(x=>x===sym.id).length,sym.weight)}
});
test('HMAC outcomes deterministic and seed commitment correct',async()=>{
 for(const mode of ['classic','single','five','royale']){const a=await spin(mode,testSeed,client,1,2),b=await spin(mode,testSeed,client,1,2);assert.deepEqual(a,b);assert.equal(a.proof.serverSeedHash,await sha256(fromHex(testSeed)));assert.equal(a.grid.length,RULES[mode].cols);}
});
test('Peer hosted checkout validates an authorized intent, live disabled by default',async()=>{
 const rec={id:'deposit_test_123',state:'AUTHORIZED_DEPOSIT',verifiedCustomer:true,amountCents:1025},cfg={merchantWallet:'0x1111111111111111111111111111111111111111',successUrl:'https://example.test/success',cancelUrl:'https://example.test/cancel'};
 assert.equal(checkoutIntent(rec,cfg).requestedFiatAmount,'10.25');assert.equal(checkoutIntent(rec,cfg).idempotencyKey,rec.id);
 await assert.rejects(()=>createApprovedCheckout(rec,cfg,{}),/disabled/);
});
test('full authenticated machine flow and accounting',async()=>{
 const adminKey='test-only-administrator-secret-1234567890';const store=openStore(),core=new MachineCore(store,adminKey),server=localServer(core);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const home=await fetch(base+'/');assert.ok(home.ok);assert.match(await home.text(),/AXIOM VLT/);
  assert.equal((await fetch(base+'/balance')).status,401);
  assert.equal((await fetch(base+'/demo/session',{method:'POST'})).status,403);
  const session=await fetch(base+'/demo/session',{method:'POST',headers:{Origin:base}});const cookie=session.headers.get('set-cookie').split(';')[0];const account=(await session.json()).account;
  const call=async(method,path,data,key,over={})=>{const headers={Origin:base,Cookie:cookie,...over};if(data!==undefined)headers['Content-Type']='application/json';if(key)headers['Idempotency-Key']=key;const r=await fetch(base+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data)});return {status:r.status,data:await r.json()};};
  assert.equal((await call('GET','/balance')).data.availableCredits,1000);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1000},'add-credit-test-123')).data.availableCredits,2000);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1000},'add-credit-test-123')).data.availableCredits,2000);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1001},'add-credit-test-123')).status,409);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1000},'cross-origin-123456',{Origin:'https://evil.test'})).status,403);
  let wager=0,paid=0,progressivePaid=0,ops=0;
  for(const mode of ['classic','single','five','royale']){
   const c=(await call('POST','/fairness/commitment',{mode})).data;assert.equal(c.serverSeed,undefined);
   assert.equal((await call('POST','/fairness/commitment',{mode})).data.commitmentId,c.commitmentId);
   const data={mode,betPerLine:2,clientSeed:freshSeed(),commitmentId:c.commitmentId};
   const key='spin-valid-'+mode+'-123456';const [a,b]=await Promise.all([call('POST','/spin',data,key),call('POST','/spin',data,key)]);
   assert.equal(a.status,200);assert.deepEqual(a.data,b.data);assert.equal(a.data.proof.serverSeedHash,c.serverSeedHash);assert.equal(a.data.proof.rulesHash,c.rulesHash);
   const v=await spin(mode,a.data.proof.serverSeed,data.clientSeed,c.nonce,2);assert.deepEqual(v.grid,a.data.grid);assert.equal(v.totalWin,a.data.totalWin);
   assert.equal((await call('POST','/spin',data,key+'-new')).status,409);wager+=a.data.totalBet;paid+=a.data.totalWin;progressivePaid+=a.data.progressiveWin;ops+=a.data.totalBet*OPERATIONAL_RATES[mode];
  }
  const f=(await call('GET','/machine-math')).data;assert.equal(f.wageredHundredths,wager*100);assert.equal(f.operationalHundredths,ops);assert.equal(f.progressiveHundredths,wager-progressivePaid*100);assert.equal(f.paidHundredths,(paid+progressivePaid)*100);
  assert.equal(f.prizeHundredths,500000+wager*99-ops-paid*100);
  const before=(await call('GET','/balance')).data.availableCredits;
  const p=await call('POST','/request-payout',{amountCredits:500},'withdrawal-test-123');assert.equal(p.status,202);assert.equal(p.data.realMoneyTransferred,false);
  assert.equal((await call('GET','/balance')).data.reservedCredits,500);
  assert.equal((await call('POST','/request-payout',{amountCredits:500},'withdrawal-test-123')).data.payoutId,p.data.payoutId);
  store.exec('UPDATE payouts SET created=? WHERE id=?',[Math.floor(Date.now()/1000)-10][0],p.data.payoutId);core.settleDue();
  assert.equal((await call('GET','/balance')).data.reservedCredits,0);assert.equal((await call('GET','/balance')).data.availableCredits,before-500);
  assert.equal((await call('GET','/payouts')).data.payouts[0].status,'SIMULATED_SETTLED');
  assert.equal((await call('POST','/deposit',{})).status,503);assert.equal((await call('POST','/webhook',{})).status,503);
  assert.equal(core.audit(),true);assert.throws(()=>store.exec('DELETE FROM ledger'),/append only/);
  assert.equal((await call('GET','/api/admin/audit')).status,401);
  const admin={'X-Admin-Key':adminKey};assert.equal((await call('GET','/api/admin/audit',undefined,undefined,admin)).data.auditPassed,true);
  const sw=await call('POST','/api/admin/sweep-rake',{amountHundredths:8},'operator-sweep-123456',admin);
  assert.equal(sw.status,200);assert.equal(sw.data.realMoneyTransferred,false);assert.deepEqual((await call('POST','/api/admin/sweep-rake',{amountHundredths:8},'operator-sweep-123456',admin)).data,sw.data);
  assert.equal((await call('GET','/machine-math')).data.operationalHundredths,f.operationalHundredths-8);
  assert.equal((await call('GET','/machine-math')).data.prizeHundredths,f.prizeHundredths);assert.equal(core.audit(),true);
  const noFunds=(await call('POST','/fairness/commitment',{mode:'five'})).data;
  const prior=store.exec('SELECT prize FROM machine_funds WHERE id=1')[0].prize;
  store.exec('UPDATE machine_funds SET prize=0 WHERE id=1');
  const rejected=await call('POST','/spin',{mode:'five',betPerLine:20,clientSeed:freshSeed(),commitmentId:noFunds.commitmentId},'reserve-check-123456');assert.equal(rejected.status,409);
  assert.equal(store.exec('SELECT used FROM commitments WHERE id=?',noFunds.commitmentId)[0].used,0);
  store.exec('UPDATE machine_funds SET prize=? WHERE id=1',prior);assert.equal(core.audit(),true);
  assert.ok(account.startsWith('player-'));
 }finally{await new Promise(r=>server.close(r));store.db.close();}
});
test('admin settings, fleet pairing, telemetry, OTA and protected fairness',async()=>{
 const adminKey='test-admin-key-very-long-not-a-real-key',readKey='test-oracle-read-key-very-long-not-real',signingKey='test-oracle-sign-key-very-long-not-real';
 const store=openStore(),core=new MachineCore(store,adminKey,{readKey,signingKey,peerWalletAddress:'0x1111111111111111111111111111111111111111'}),server=localServer(core);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const request=async(path,method='GET',data,headers={})=>{const r=await fetch(base+path,{method,headers:{Origin:base,...(data!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:data===undefined?undefined:JSON.stringify(data)});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
  const auth={'X-Admin-Key':adminKey};
  for(const path of ['/admin','/display','/pair'])assert.equal((await fetch(base+path)).status,200);
  assert.equal((await request('/api/admin/settings')).status,401);
  const initial=(await request('/api/admin/settings','GET',undefined,auth)).data;
  assert.equal(initial.revision,1);
  const next={...initial.settings,theme:'emerald',screen:'compact',soundProfile:'synth',voiceEnabled:true,paused:true};
  const saveHeaders={...auth,'Idempotency-Key':crypto.randomUUID()};
  assert.equal((await request('/api/admin/settings','PUT',{revision:1,settings:next},saveHeaders)).data.revision,2);
  assert.equal((await request('/api/admin/settings','PUT',{revision:1,settings:next},saveHeaders)).data.revision,2);
  assert.equal((await request('/api/admin/settings','PUT',{revision:1,settings:next},{...auth,'Idempotency-Key':crypto.randomUUID()})).status,409);
  assert.equal((await request('/api/admin/settings','PUT',{revision:2,settings:{...next,progressiveRate:20}},{...auth,'Idempotency-Key':crypto.randomUUID()})).status,400);
  assert.equal((await request('/cabinet-settings')).data.settings.screen,'compact');
  const session=await request('/demo/session','POST');const playerCookie=session.cookie;
  assert.equal((await request('/fairness/commitment','POST',{mode:'classic'},{Cookie:playerCookie})).status,423);
  assert.equal((await request('/api/admin/settings','PUT',{revision:2,settings:{...next,paused:false}},{...auth,'Idempotency-Key':crypto.randomUUID()})).status,200);
  const node=(await request('/api/admin/fleet/enroll','POST',{label:'Pi Zero WH 01'},auth)).data;assert.ok(node.browserCode&&node.agentCode);
  const browser=await request('/fleet/pair','POST',{code:node.browserCode,kind:'browser'});assert.equal(browser.status,200);
  assert.equal((await request('/fleet/pair','POST',{code:node.browserCode,kind:'browser'})).status,401);
  const agent=await request('/fleet/pair','POST',{code:node.agentCode,kind:'agent'});assert.equal(agent.status,200);
  const bt={release:'4.0.0',uptimeSec:10,width:390,height:844,platform:'ios',displayMode:'standalone',appliedEpoch:0},agentT={release:'4.0.0',uptimeSec:20,diskFreeMiB:2000,memAvailableMiB:230,sensors:{cabinetTempC:null,cpuTempC:42,doorOpen:null,humidityPct:null,underVoltage:false,vibrationRms:null}};
  assert.equal((await request('/fleet/heartbeat','POST',bt)).status,401);
  assert.equal((await request('/fleet/heartbeat','POST',bt,{Cookie:browser.cookie})).status,200);
  assert.equal((await request('/fleet/heartbeat','POST',agentT,{Authorization:'Bearer '+agent.data.token})).status,200);
  const command=await request('/api/admin/fleet/command','POST',{nodeId:node.nodeId,command:'ota'},{...auth,'Idempotency-Key':crypto.randomUUID()});assert.equal(command.data.otaEpoch,1);
  assert.equal((await request('/fleet/heartbeat','POST',{...bt,appliedEpoch:1},{Cookie:browser.cookie})).data.otaEpoch,1);
  const fleet=(await request('/api/admin/fleet','GET',undefined,auth)).data;assert.equal(fleet.totals.enrolled,1);assert.equal(fleet.nodes[0].ota_applied,1);assert.equal(fleet.nodes[0].agent_telemetry.sensors.cpuTempC,42);assert.equal(fleet.nodes[0].browser_telemetry.platform,'ios');assert.equal(fleet.nodes[0].browser_telemetry.displayMode,'standalone');assert.equal(fleet.nodes[0].agent_token,undefined);
  assert.equal((await request('/api/admin/fleet/report?node='+node.nodeId,'GET',undefined,auth)).data.samples.length,3);
  // Resolve a deterministic classic bonus, after accumulating a pool through accepted wagers.
  const account=session.data.account;let contribution=0;
  for(let i=0;i<22;i++){
   const c=await core.commit(account,'five');const r=await core.play(account,crypto.randomUUID(),{mode:'five',betPerLine:1,clientSeed:freshSeed(),commitmentId:c.commitmentId},node.nodeId);contribution+=r.oracle.contributionHundredths;
  }
  const c=await core.commit(account,'classic'),seed=store.exec('SELECT seed FROM commitments WHERE id=?',c.commitmentId)[0].seed;
  let clientSeed,selected;for(let i=0;i<10000;i++){clientSeed=i.toString(16).padStart(64,'0');selected=await spin('classic',seed,clientSeed,c.nonce,1);if(selected.bonusTriggered)break;}
  assert.ok(selected.bonusTriggered);const result=await core.play(account,crypto.randomUUID(),{mode:'classic',betPerLine:1,clientSeed,commitmentId:c.commitmentId},node.nodeId);
  assert.equal(result.totalWin,250);assert.ok(result.progressiveWin>0);assert.equal(result.progressiveWin,Math.floor((contribution+1)/100));assert.equal(result.totalAward,result.totalWin+result.progressiveWin);assert.equal(result.oracle.poolAfterHundredths,(contribution+1)%100);
  assert.equal(core.audit(),true);assert.throws(()=>store.exec('DELETE FROM oracle_journal'),/append only/);
  const nonce=freshSeed(),e=await request('/api/oracle/events?after=0&nonce='+nonce,'GET',undefined,{'X-Oracle-Key':readKey});assert.equal(e.status,200);const p=JSON.parse(e.data.payload);assert.equal(p.rows.length,23);assert.equal(p.nonce,nonce);assert.equal(p.auditPassed,true);
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(signingKey),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  assert.ok(await crypto.subtle.verify('HMAC',key,fromHex(e.data.signature),new TextEncoder().encode(e.data.payload)));
  const ob=await request('/api/oracle/heartbeat','POST',{seq:p.head,status:'VERIFIED',axiom0Reachability:'UNKNOWN',ollamaReachability:'UNKNOWN'},{'X-Oracle-Key':readKey});assert.equal(ob.status,200);
  const state=(await request('/api/admin/status','GET',undefined,auth)).data;assert.equal(state.oracle.observer.seq,23);assert.equal(state.oracle.walletConnectionVerified,false);
  assert.equal((await request('/api/admin/fleet','GET',undefined,auth)).data.nodes[0].spins,23);
  const revoked=await request('/api/admin/fleet/command','POST',{nodeId:node.nodeId,command:'revoke'},{...auth,'Idempotency-Key':crypto.randomUUID()});assert.equal(revoked.status,200);
  assert.equal((await request('/fleet/heartbeat','POST',bt,{Cookie:browser.cookie})).status,401);
 }finally{await new Promise(r=>server.close(r));store.db.close();}
});

import {GAMES,newGame,action,playerView,blackjackValue,crapsStart,settleCraps} from './src/table-games.ts';
test('casino lobby: all ten two-seat game modes, account isolation, room joining, redaction and idempotency',async()=>{
 const store=openStore(),core=new MachineCore(store),server=localServer(core);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const call=async(path,method='GET',body,session)=>{const r=await fetch(base+path,{method,headers:{Origin:base,...(body!==undefined?{'Content-Type':'application/json'}:{}),...(session?{Cookie:session}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}};
  assert.equal((await fetch(base+'/')).status,200);assert.equal((await fetch(base+'/cabinet')).status,200);assert.equal((await fetch(base+'/room?game=craps')).status,200);
  const media=await fetch(base+'/media/blueback-opening.mp4',{headers:{Range:'bytes=0-99'}});assert.equal(media.status,206);assert.equal((await media.arrayBuffer()).byteLength,100);
  assert.equal((await call('/casino/rooms')).status,401);
  const a=await call('/casino/register','POST',{username:'player_one',password:'long-demo-passphrase-1'}),b=await call('/casino/register','POST',{username:'player_two',password:'long-demo-passphrase-2'}),c=await call('/casino/register','POST',{username:'player_three',password:'long-demo-passphrase-3'});
  assert.equal(a.status,201);assert.equal(b.status,201);assert.equal(c.status,201);assert.ok(a.cookie);assert.equal((await call('/casino/me','GET',undefined,a.cookie)).data.user.username,'player_one');
  const login=await call('/casino/login','POST',{username:'player_one',password:'long-demo-passphrase-1'});assert.equal(login.status,200);assert.equal((await call('/casino/login','POST',{username:'player_one',password:'incorrect-long-pass'})).status,401);
  for(const game of GAMES){
   const key=crypto.randomUUID(),create=await call('/casino/rooms','POST',{game,key},a.cookie);assert.equal(create.status,201);const id=create.data.id;
   assert.equal((await call('/casino/rooms','POST',{game,key},a.cookie)).data.id,id);
   assert.ok((await call('/casino/rooms','GET',undefined,b.cookie)).data.rooms.some(x=>x.id===id&&x.status==='waiting'));
   assert.equal((await call('/casino/rooms/'+id,'GET',undefined,c.cookie)).status,403);
   const join=await call('/casino/rooms/'+id+'/join','POST',{},b.cookie);assert.equal(join.status,200);assert.equal(join.data.seat,1);assert.equal((await call('/casino/rooms/'+id+'/join','POST',{},c.cookie)).status,409);
   const r=(await call('/casino/rooms/'+id,'GET',undefined,a.cookie)).data;assert.equal(r.seat,0);assert.equal(r.state.stock,undefined);assert.equal(r.state.boards,undefined);if(game!=='blackjack'||!r.state.finished)assert.equal(r.state.hands,undefined);
   if(game==='slots'){
    const data={version:r.version,key:crypto.randomUUID(),action:{type:'spin'}};const t=await call('/casino/rooms/'+id+'/action','POST',data,a.cookie);assert.equal(t.status,200);assert.equal(t.data.state.rounds[0],1);const replay=await call('/casino/rooms/'+id+'/action','POST',data,a.cookie);assert.equal(replay.data.state.rounds[0],1);assert.equal((await call('/casino/rooms/'+id+'/action','POST',{...data,key:crypto.randomUUID()},b.cookie)).status,409);
   }
   if(game==='solitaire'){assert.ok(r.state.board.tableau.some(t=>t.cards.includes(null)));const t=await call('/casino/rooms/'+id+'/action','POST',{version:r.version,key:crypto.randomUUID(),action:{type:'stock'}},a.cookie);assert.equal(t.status,200);assert.equal(t.data.state.board.waste.length,1)}
   if(game==='craps'){const t=await call('/casino/rooms/'+id+'/action','POST',{version:r.version,key:crypto.randomUUID(),action:{type:'roll'}},a.cookie);assert.equal(t.status,409)}
   if(game==='dominoes'){const t=await call('/casino/rooms/'+id+'/action','POST',{version:r.version,key:crypto.randomUUID(),action:{type:'play',end:'right',index:0}},a.cookie);assert.equal(t.status,200);assert.equal(t.data.state.board.length,1)}
   await call('/casino/rooms/'+id+'/leave','POST',{},a.cookie);
  }
 }finally{await new Promise(r=>server.close(r));store.db.close()}
});
test('table rules: blackjack values, Tunk spreads, Pitty Pat matching, craps contract + odds settlement and field',()=>{
 assert.equal(blackjackValue([0,12]).natural,true);assert.equal(blackjackValue([0,12,8]).total,20);
 const t={game:'tunk',stock:[20],hands:[[0,1,2,18,34],[4,5,6,7,8]],discard:[10],melds:[],phase:'draw',turn:0,finished:false};
 action(t,0,{type:'draw',source:'stock'});action(t,0,{type:'meld',cards:[0,1,2]});assert.equal(t.melds.length,1);assert.equal(t.hands[0].length,3);
 const p={game:'pitty-pat',stock:[20],hands:[[0,5],[7,8]],discard:[13],phase:'draw',turn:0,finished:false};action(p,0,{type:'pair',index:0});action(p,0,{type:'discard',index:0});assert.equal(p.winner,0);
 const s=crapsStart();action(s,0,{type:'bet',kind:'pass',stake:60});action(s,1,{type:'bet',kind:'dont',stake:60});settleCraps(s,2,2);assert.equal(s.point,4);action(s,0,{type:'bet',kind:'odds',parent:1,stake:180});assert.throws(()=>action(s,0,{type:'bet',kind:'odds',parent:1,stake:60}));settleCraps(s,2,2);assert.equal(s.bank[0],6420);assert.equal(s.bank[1],5940);assert.equal(s.point,null);
 action(s,0,{type:'bet',kind:'field',stake:60});settleCraps(s,6,6);assert.equal(s.bank[0],6600);
 const h=crapsStart();h.point=6;action(h,0,{type:'bet',kind:'hard6',stake:60});settleCraps(h,3,3);assert.equal(h.bank[0],6540);
});

test('Blueback Royale is offered once to cabinets that predate it; an operator who turns it off keeps it off',()=>{
 const store=openStore();let core=new MachineCore(store);
 assert.ok(core.settings().settings.enabledGames.includes('royale'),'new cabinets ship with the flagship');
 // an operator turns it off
 const cur=core.settings();core.saveSettings('turn-royale-off-1',{revision:cur.revision,settings:{...cur.settings,enabledGames:['classic','single','five']}});
 core=new MachineCore(store);assert.deepEqual(core.settings().settings.enabledGames,['classic','single','five'],'restart keeps the operator choice');
 // a cabinet whose journal never mentioned royale gets it once
 const old=openStore();old.exec("CREATE TABLE IF NOT EXISTS cabinet_settings(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL CHECK(revision>=1),settings_json TEXT NOT NULL,changed INTEGER NOT NULL)");
 const legacy=JSON.stringify({...new MachineCore(openStore()).settings().settings,enabledGames:['classic','single','five'],voiceEnabled:true,announcement:'all'});
 old.exec('INSERT INTO cabinet_settings VALUES(1,4,?,?)',legacy,1);
 const migrated=new MachineCore(old);assert.ok(migrated.settings().settings.enabledGames.includes('royale'));assert.equal(migrated.settings().revision,5);
 assert.equal(new MachineCore(old).settings().revision,5,'runs once');
});

test('responsible play is enforced by the server: daily loss cap (lower now, raise in 24 h), reality check every 30 min, spin-rate cap',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,11,20,12,0,0)});
 const store=openStore(),core=new MachineCore(store);
 const session=await core.newSession(new Request('http://x/demo/session',{method:'POST'}));const account=(await session.json()).account;
 const play=async()=>{const c=await core.commit(account,'classic');return core.play(account,crypto.randomUUID(),{mode:'classic',betPerLine:2,clientSeed:freshSeed(),commitmentId:c.commitmentId})};
 let v=core.limitsView(account);assert.equal(v.dailyLossCap,5000);assert.equal(v.enforcedBy,'server');
 // lowering applies at once; raising waits 24 h
 v=core.setLossCap(account,100);assert.equal(v.dailyLossCap,100);
 v=core.setLossCap(account,3000);assert.equal(v.dailyLossCap,100);assert.equal(v.pendingLossCap,3000);
 // Seed only this in-memory guard row. Random wins can keep 400 spins below the cap.
 store.exec('UPDATE play_guard SET wagered=100,won=2 WHERE account=?',account);
 assert.equal(core.limitsView(account).netLossToday,98);
 const atBoundary=await play(); // exactly 100 at risk is allowed
 v=core.limitsView(account);
 assert.equal(v.wageredToday,102);
 assert.equal(v.wonToday,2+atBoundary.totalAward);
 assert.equal(v.netLossToday,Math.max(0,100-atBoundary.totalAward));
 store.exec('UPDATE play_guard SET wagered=102,won=3 WHERE account=?',account);
 t.mock.timers.tick(2000);
 const before=core.limitsView(account);
 assert.equal(before.netLossToday,99);
 await assert.rejects(play(),e=>e.status===409&&/loss limit/.test(e.message));
 assert.deepEqual(core.limitsView(account),before,'rejected spin must not change guard counters');
 // next UTC day: counters reset; 24 h later the raise is live
 t.mock.timers.tick(86400*1000);v=core.limitsView(account);assert.equal(v.netLossToday,0);assert.equal(v.dailyLossCap,3000);assert.equal(v.pendingLossCap,null);
 // reality check: after 30 minutes the server refuses spins until the player reviews the session
 t.mock.timers.tick(31*60*1000);await assert.rejects(play(),(e)=>e.status===428);
 v=core.realityAck(account);assert.equal(v.realityCheckDue,false);t.mock.timers.tick(2000);await play();
 // spin-rate cap: 60 settled spins a minute
 let rate=null;for(let i=0;i<70&&!rate;i++){try{await play()}catch(e){if(e.status===429&&/rate|Too many|many/i.test(e.message))rate=e;else if(e.status!==429)throw e}}
 assert.ok(rate,'rate cap enforced');
});
