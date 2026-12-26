// Exact same built local site and local guest-only practice rooms; no production network.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=createRequire(new URL('../engine/axiom/package.json',import.meta.url))('playwright');
const base=process.env.EXCEED_BASE;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'engine/axiom/visual-output/domino-inspect');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles=[['desktop',960,640,false,'no-preference'],['desktop-reduced',960,640,false,'reduce'],['portrait',390,844,true,'reduce'],['landscape',844,390,true,'no-preference']];
const results=[];
const snapshot=async(page,file)=>{await page.screenshot({path:out+'/'+file+'.png'});};
const init=async page=>{await page.addInitScript(()=>{localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false,vol:0}));localStorage.setItem('bb-narrator-off','1');});};
const context=([,width,height,mobile,motion])=>browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
const click=(l,mobile)=>mobile?l.tap():l.click();

// Practice-only local guest rooms, no production request. Baseline compared at
// the same board and hand state with the pinned source and current build shell.
try {
for(const profile of profiles){
 const [name,width,height,mobile,motion]=profile,ctx=await context(profile),peer=await context(profile);
 try{
  let version='after',posts=0;const errors=[],missing=[];
  const wire=async(c,primary)=>{const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});await init(p);await p.routeWebSocket('**/*',w=>w.close());await p.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin||r.request().resourceType()==='media')return r.abort();
   if(primary&&r.request().method()==='POST'&&/\/rooms\/[^/]+\/action$/.test(u.pathname))posts++;
   if(u.pathname==='/room.js'){const s=await readFile(primary&&version==='before'?base+'/public/room.js':resolve('dist-casino/room.js'),'utf8');
    return r.fulfill({contentType:'text/javascript',body:s+'\nwindow.__roomQA={get room(){return room},setFixture(r){room=r;render()},render};'});}
   if(primary&&version==='before'&&u.pathname==='/room.css')return r.fulfill({contentType:'text/css',body:await readFile(base+'/public/room.css','utf8')});
   return r.continue();
  });return p;};
  const p=await wire(ctx,true),q=await wire(peer,false);
  await p.goto(origin+'/room?game=dominoes');await click(p.locator('#create-table'),mobile);
  await p.waitForFunction(()=>window.__roomQA?.room?.id);const url=p.url();
  await q.goto(url);await q.locator('#join-table').waitFor({state:'visible'});await click(q.locator('#join-table'),mobile);
  await p.waitForFunction(()=>__roomQA?.room?.status==='active');await q.waitForFunction(()=>__roomQA?.room?.status==='active');
  const read=page=>page.evaluate(()=>{const r=__roomQA.room;return {seat:r.seat,version:r.version,turn:r.state.turn,board:r.state.board,hand:r.state.hand,opponentCount:r.state.opponentCount};});
  const initial=await read(p),other=await read(q);assert.notEqual(initial.seat,other.seat);assert.deepEqual(initial.board,other.board);assert.equal(initial.hand.length,7);assert.equal(other.hand.length,7);
  const inspector=p.getByRole('button',{name:'Inspect chain',exact:true});
  await click(inspector,mobile);await click(p.getByRole('button',{name:'Right end',exact:true}),mobile);
  assert.equal(posts,0);assert.deepEqual(await read(p),initial);
  const turn=initial.seat===initial.turn?p:q;await click(turn.locator('#game-area .cards .domino').first(),mobile);
  const left=turn.getByRole('button',{name:'Play left',exact:true}),right=turn.getByRole('button',{name:'Play right',exact:true});
  await click(await left.isEnabled()?left:right,mobile);
  await p.waitForFunction(()=>__roomQA.room.state.board.length===1);await q.waitForFunction(()=>__roomQA.room.state.board.length===1);
  const played=await read(p);assert.deepEqual(played.board,(await read(q)).board);
  assert.equal(await inspector.getAttribute('aria-pressed'),'true');
  const actionPosts=posts;
  const chain=[];const used=new Set();function walk(n){if(chain.length===21)return true;for(let b=0;b<=6;b++){const k=[n,b].sort((a,b)=>a-b).join();if(used.has(k))continue;used.add(k);chain.push([n,b]);if(walk(b))return true;chain.pop();used.delete(k);}return false;}assert.ok(walk(0));
  const fixture=await p.evaluate(()=>JSON.parse(JSON.stringify(__roomQA.room)));fixture.state.board=chain.slice(0,20);fixture.version+=10000;
  await p.evaluate(r=>__roomQA.setFixture(r),fixture);
  const board=p.locator('.domino-chain');
  const metrics=()=>board.evaluate(e=>({left:e.scrollLeft,max:e.scrollWidth-e.clientWidth,tile:e.firstElementChild.getBoundingClientRect().width,doc:document.documentElement.scrollWidth,viewport:innerWidth,pip:e.querySelector('.domino-pip')?.getBoundingClientRect().width??0}));
  await click(p.getByRole('button',{name:'Overview',exact:true}),mobile);
  const overview=await metrics();await p.locator('#game-area').scrollIntoViewIfNeeded();await snapshot(p,name+'-after-overview');
  await click(inspector,mobile);await click(p.getByRole('button',{name:'Right end',exact:true}),mobile);
  const inspect=await metrics();assert.ok(inspect.max>0&&Math.abs(inspect.left-inspect.max)<2);assert.ok(inspect.tile>=108&&inspect.doc<=inspect.viewport);
  assert.equal(await board.getAttribute('aria-describedby'),'domino-chain-summary');
  // Focus restoration on rerender and reset after a public board grows at the right.
  const rightEnd=p.getByRole('button',{name:'Right end',exact:true});await rightEnd.focus();
  await p.evaluate(()=>__roomQA.render());assert.equal(await rightEnd.evaluate(e=>e===document.activeElement),true);
  const grown={...fixture,version:fixture.version+1,state:{...fixture.state,board:chain}};
  await p.evaluate(r=>__roomQA.setFixture(r),grown);const growth=await metrics();
  assert.ok(growth.max>inspect.max&&Math.abs(growth.left-growth.max)<2);
  assert.equal(await rightEnd.evaluate(e=>e===document.activeElement),true);
  await p.evaluate(r=>__roomQA.setFixture(r),fixture);
  const leftEnd=p.getByRole('button',{name:'Left end',exact:true});
  if(mobile)await leftEnd.tap();else{await leftEnd.focus();await p.keyboard.press('Enter');}
  assert.equal((await metrics()).left,0);
  await p.evaluate(()=>__roomQA.render());assert.equal((await metrics()).left,0);
  await p.locator('#game-area').scrollIntoViewIfNeeded();await snapshot(p,name+'-after-inspect');
  // Mid-chain position and focus survive update when no end is pinned.
  await board.focus();await board.evaluate(e=>e.scrollLeft=Math.floor((e.scrollWidth-e.clientWidth)/2));
  const mid=(await metrics()).left;await p.evaluate(()=>__roomQA.render());assert.ok(Math.abs((await metrics()).left-mid)<2);
  assert.equal(await board.evaluate(e=>e===document.activeElement),true);
  // A different room must not inherit inspector state.
  await p.evaluate(r=>__roomQA.setFixture(r),{...fixture,id:'qa-other-room'});
  assert.equal(await inspector.getAttribute('aria-pressed'),'false');
  assert.equal(posts,actionPosts);
  version='before';await p.reload();await p.waitForFunction(()=>__roomQA?.room?.state);
  await p.evaluate(r=>__roomQA.setFixture(r),fixture);await p.locator('#game-area').scrollIntoViewIfNeeded();
  assert.equal(await board.locator('.domino').count(),20);
  const baseline=await metrics();await snapshot(p,name+'-before');
  assert.ok(inspect.tile>baseline.tile);assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  const result={profile:name,width,height,mobile,motion,baseline,overview,inspect,growth,actualLocalTwoSeat:true,publicBoardSynchronized:true,inspectorActionPosts:0,keyboardOrTouch:true,focusPreserved:true,newRoomReset:true};
  results.push(result);console.log(JSON.stringify(result));await writeFile(out+'/report.json',JSON.stringify(results,null,2));
 }finally{await ctx.close();await peer.close();}
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
