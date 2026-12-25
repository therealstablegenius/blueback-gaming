// Exact same built local site and local guest-only practice rooms; no production network.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=createRequire(new URL('../engine/axiom/package.json',import.meta.url))('playwright');
const base=process.env.EXCEED_BASE;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'engine/axiom/visual-output/driving-tabletop');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles=[['desktop',960,640,false],['mobile',390,844,true]];
const results=[];
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const snapshot=async(page,file)=>{await page.screenshot({path:out+'/'+file+'.png'});};
const init=async page=>{await page.addInitScript(()=>{localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false,vol:0}));localStorage.setItem('bb-narrator-off','1');window.__seed=7529;Math.random=()=>((window.__seed=Math.imul(window.__seed,1664525)+1013904223|0)>>>0)/4294967296;window.__pad={x:0,gas:0,brake:0,y:false,connected:true};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{const p=window.__pad,b=Array.from({length:17},()=>({pressed:false,value:0}));b[3].pressed=p.y;b[7].value=p.gas;b[6].value=p.brake;return p.connected?[{index:0,connected:true,mapping:'standard',axes:[p.x,0,0,0],buttons:b}]:[];}});});};
const context=([,width,height,mobile])=>browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
const click=(l,mobile)=>mobile?l.tap():l.click();
try{
for(const profile of profiles){
 const [name,width,height,mobile]=profile,paired=[];
 for(const version of ['before','after']){
  const ctx=await context(profile);try{
   const page=await ctx.newPage(),errors=[],missing=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))errors.push(m.text().slice(0,600));});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
   await init(page);await page.routeWebSocket('**/*',ws=>ws.close());
   await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||r.request().resourceType()==='media')return r.abort();
    const f=u.pathname.split('/').at(-1);
    if(f==='diesel.js'){
     let s=await readFile(version==='before'?base+'/axiom0-casino/floor/diesel.js':resolve('dist-casino/casino-floor/diesel.js'),'utf8');
     assert.ok(s.includes('requestAnimationFrame(loop); const raw'));s=s.replace('requestAnimationFrame(loop); const raw','if(!window.__freeze)requestAnimationFrame(loop); const raw');
     s+='\nwindow.__qa={THREE,scene,renderer,camera,st,trucks,rigs,depots,loop,boardTex,diceFrame,driveInput,get table(){return table}};';
     return r.fulfill({contentType:'text/javascript',body:s});}
    if(version==='before'&&['diesel.html','diesel.css'].includes(f))return r.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(base+'/axiom0-casino/floor/'+f,'utf8')});
    return r.continue();
   });
   const start=Date.now();await page.goto(origin+'/casino-floor/diesel.html?sky=day&wx=clear&ground=dry&quality=low',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__qa?.boardTex.image?.width>0);await page.evaluate(()=>window.__freeze=true);await page.bringToFront();
   if(version==='after'){
    await click(page.locator('#sd-garage summary'),mobile);await page.locator('#sd-seat-view').selectOption('raised');await page.locator('#sd-cab-trim').selectOption('saddle');await page.locator('#sd-gamepad').check();
    await snapshot(page,name+'-garage');
   }
   await click(page.locator('#sd-start'),mobile);await page.waitForFunction(()=>__qa.st.phase==='table');const tick=()=>page.evaluate(()=>__qa.loop(performance.now()));
   const bootMs=Date.now()-start;
   // Identical camera and resolution on actual yard: no simulated truck logic modified.
   const bay=await page.evaluate(()=>{const q=__qa,d=q.depots[0].doors[0],r=q.renderer,c=q.camera,g=r.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info'),w=r.domElement.width,h=r.domElement.height;
    c.near=.3;c.updateProjectionMatrix();c.position.set(d.x+Math.sin(d.hdg)*31,12,d.z+Math.cos(d.hdg)*31);c.lookAt(d.x,1,d.z);
    const pixels=new Uint8Array(w*h*4),times=[];for(let i=0;i<6;i++){const t=performance.now();r.render(q.scene,c);g.finish();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,pixels);if(i)times.push(performance.now()-t);}
    const m=q.scene.getObjectByName('Original loading bay guide paint');
    r.render(q.scene,c);return {gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[w,h],marks:m?.count||0,doors:q.depots.reduce((n,d)=>n+d.doors.length,0),draws:r.info.render.calls,triangles:r.info.render.triangles,times,png:r.domElement.toDataURL('image/png')};
   });
   assert.equal(bay.marks,version==='after'?bay.doors*3:0);await writeFile(out+'/'+name+'-'+version+'-yard.png',Buffer.from(bay.png.split(',')[1],'base64'));delete bay.png;
   await tick();await page.evaluate(()=>window.__seed=4130);
   await click(page.locator('#sd-roll'),mobile);await page.evaluate(()=>{for(let i=0;i<32;i++)__qa.diceFrame(.05);});
   await page.locator('#sd-broker').waitFor({state:'visible'});const rolled=await page.locator('#sd-dice').innerText(),opt=page.locator('#sd-options .pay').first(),selected=await opt.innerText();await click(opt,mobile);
   await page.waitForFunction(()=>__qa.st.phase==='drive');await tick();
   if(mobile)await page.locator('[data-k=KeyV]').tap();else await page.keyboard.press('v');await tick();assert.equal(await page.evaluate(()=>__qa.st.cam),'cab');
   const read=()=>page.evaluate(()=>{const q=__qa,t=q.trucks[0];return {x:t.x,z:t.z,v:t.v,throttle:q.driveInput().throttle,cam:q.st.cam,target:q.st.drive.target};});
   const first=await read();
   if(mobile){const c=await ctx.newCDPSession(page),b=await page.locator('[data-t=gas]').boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});assert.equal((await read()).throttle,1);await page.evaluate(()=>StartYoDiesel.simulate(3));await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await page.waitForFunction(()=>__qa.driveInput().throttle===0,{},{timeout:2000});await c.detach();}
   else{await page.keyboard.down('w');assert.equal((await read()).throttle,1);await page.evaluate(()=>StartYoDiesel.simulate(3));await page.keyboard.up('w');}
   const final=await read();assert.equal(final.throttle,0);assert.ok(Math.hypot(final.x-first.x,final.z-first.z)>.1);await tick();
   const seat=await page.evaluate(()=>({y:__qa.camera.position.y,trim:__qa.rigs[0].userData.cabTrim?.color.getHex(),ai:__qa.rigs[1].userData.cabTrim?.color.getHex()}));
   assert.equal(seat.y,version==='after'?3.6:3.45);if(version==='after'){assert.equal(seat.trim,0x76523b);assert.equal(seat.ai,0x444743);}
   await snapshot(page,name+'-'+version+'-cab');
   let controller=null;
   if(version==='after'&&!mobile){
    controller=await page.evaluate(()=>{const q=__qa,read=()=>q.driveInput();window.__pad.gas=.525;window.__pad.x=-.56;const analog=read();window.__pad.y=true;read();const cut=q.st.cam;read();const held=q.st.cam;window.__pad.y=false;window.__pad.gas=0;window.__pad.x=0;read();window.__pad.connected=false;read();window.__pad.connected=true;window.__pad.gas=1;const blocked=read();return {analog,cut,held,blocked};});
    assert.ok(Math.abs(controller.analog.throttle-.5)<1e-9);assert.ok(Math.abs(controller.analog.steer-.5)<1e-9);assert.equal(controller.cut,'dock');assert.equal(controller.held,'dock');assert.equal(controller.blocked.throttle,0);
   }
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   paired.push({version,bootMs,bay:{...bay,medianMs:median(bay.times)},seat,interaction:{rolled,selected,first,final},controller});
   results.push({game:'diesel',profile:name,...paired.at(-1)});await writeFile(out+'/report.json',JSON.stringify(results,null,2));
  }finally{await ctx.close();}
 }
 assert.deepEqual(paired[0].interaction,paired[1].interaction);
 console.log(JSON.stringify({profile:name,diesel:paired.map(v=>({version:v.version,marks:v.bay.marks,draws:v.bay.draws,triangles:v.bay.triangles,buffer:v.bay.buffer,median:v.bay.medianMs,seat:v.seat,controller:v.controller}))}));
}
// Actual local guest rooms plus a read-only long-chain fixture for identical screenshots.
for(const profile of profiles){
 const [name,,,mobile]=profile,ctx=await context(profile),peer=await context(profile);
 try{
  let version='after',posts=0;const errors=[];
  const wire=async(c,primary)=>{const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await init(p);await p.routeWebSocket('**/*',w=>w.close());await p.route('**/*',async r=>{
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
  const initial=await read(p),other=await read(q);assert.notEqual(initial.seat,other.seat);assert.deepEqual(initial.board,other.board);
  await click(p.getByRole('button',{name:'Inspect chain',exact:true}),mobile);await click(p.getByRole('button',{name:'Left end',exact:true}),mobile);
  assert.equal(posts,0);assert.deepEqual(await read(p),initial);
  const turn=initial.seat===initial.turn?p:q;await click(turn.locator('#game-area .cards .domino').first(),mobile);
  const left=turn.getByRole('button',{name:'Play left',exact:true}),right=turn.getByRole('button',{name:'Play right',exact:true});
  await click(await left.isEnabled()?left:right,mobile);
  await p.waitForFunction(()=>__roomQA.room.state.board.length===1);await q.waitForFunction(()=>__roomQA.room.state.board.length===1);
  const played=await read(p);assert.deepEqual(played.board,(await read(q)).board);
  assert.equal(await p.getByRole('button',{name:'Inspect chain',exact:true}).getAttribute('aria-pressed'),'true');
  // Long valid double-six chain fixture: unique tiles, continuous adjacent ends.
  const chain=[];const used=new Set();function walk(n){if(chain.length===20)return true;for(let b=0;b<=6;b++){const k=[n,b].sort((a,b)=>a-b).join();if(used.has(k))continue;used.add(k);chain.push([n,b]);if(walk(b))return true;chain.pop();used.delete(k);}return false;}assert.ok(walk(0));
  const fixture=await p.evaluate(()=>JSON.parse(JSON.stringify(__roomQA.room)));fixture.state.board=chain;
  fixture.version+=10000;await p.evaluate(r=>__roomQA.setFixture(r),fixture);
  await p.getByRole('button',{name:'Inspect chain',exact:true}).click();
  const board=p.locator('.domino-chain');await p.getByRole('button',{name:'Right end',exact:true}).click();
  const scroll=await board.evaluate(e=>({left:e.scrollLeft,max:e.scrollWidth-e.clientWidth,tile:e.firstElementChild.getBoundingClientRect().width,doc:document.documentElement.scrollWidth,viewport:innerWidth}));
  assert.ok(scroll.max>0&&Math.abs(scroll.left-scroll.max)<2);assert.ok(scroll.tile>=108&&scroll.doc<=scroll.viewport);
  await p.evaluate(()=>__roomQA.render());assert.ok(Math.abs(await board.evaluate(e=>e.scrollLeft)-scroll.left)<2);
  await p.getByRole('button',{name:'Left end',exact:true}).click();assert.equal(await board.evaluate(e=>e.scrollLeft),0);
  await p.locator('#game-area').scrollIntoViewIfNeeded();await snapshot(p,name+'-table-inspect');
  await p.getByRole('button',{name:'Overview',exact:true}).click();await snapshot(p,name+'-table-overview');
  // Same synthetic public board and hand in baseline; no extra action ever sent.
  version='before';await p.reload();await p.waitForFunction(()=>__roomQA?.room?.state);
  await p.evaluate(r=>__roomQA.setFixture(r),fixture);await p.locator('#game-area').scrollIntoViewIfNeeded();await snapshot(p,name+'-table-before');
  assert.equal(await p.locator('.domino-chain .domino').count(),20);assert.deepEqual(errors,[]);
  results.push({game:'dominoes',profile:name,actualLocalTwoSeat:{initial,peer:other,played},viewOnlyPostsBeforePlay:0,syntheticChain:20,inspect:scroll,actualPostsFromPrimary:posts});
  await writeFile(out+'/report.json',JSON.stringify(results,null,2));console.log(JSON.stringify({profile:name,dominoes:scroll,board:played.board,posts}));
 }finally{await ctx.close();await peer.close();}
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
