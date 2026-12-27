// Local-only demo layout regression. Baseline HTML/CSS/JS are the unchanged production-format build; candidate served from immutable build.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import('playwright');
const out=resolve(process.env.EVIDENCE_DIR||'../cabinet-landscape-evidence');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles={desktop:[1348,928,false,1,'no-preference'],mobile:[390,844,true,1,'reduce'],compact:[320,568,true,2,'reduce'],landscape:[568,320,true,1,'reduce'],wide:[844,390,true,2,'reduce'],short:[480,320,true,1,'reduce'],shortMinus:[479,320,true,1,'reduce'],shortPlus:[481,320,true,1,'reduce'],mid:[667,375,true,1,'reduce'],boundary:[1024,560,false,1,'no-preference'],desktopshort:[1366,500,false,1,'no-preference']};
const results=[];
try{
for(const name of (process.env.PROFILES||'landscape,wide,short,mid,desktop,mobile,compact,boundary,desktopshort').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const store=openStore();
 const server=localServer(new MachineCore(store),{assetsDir:resolve(process.env.CABINET_ASSET_DIR||'dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
 const [width,height,mobile,dpr,motion]=profiles[name];
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
 const page=await ctx.newPage();page.setDefaultTimeout(25000);const errors=[],missing=[],requests=[],modes={},focusTrace=[];
 const saveTrace=async(outcome)=>{
  const trace=await page.evaluate(()=>({events:window.__bbCabTrace||[],snapshot:window.__bbCabSnapshot?.()})).catch(()=>null);
  await writeFile(out+'/'+version+'-'+name+'-input.json',JSON.stringify({name,version,outcome,modes,requests,errors,missing,trace,focusTrace},null,2));
 };
 try{
 // Observe actual trusted browser events, never inject or force an activation.
 // Bounded ring and route paths only: no credentials, URL queries, bodies, player data.
 await page.addInitScript(()=>{
  const ring=window.__bbCabTrace=[];
  const label=e=>e?.nodeType===1?e.tagName.toLowerCase()+(e.id?'#'+e.id:''):e===window?'window':e===document?'document':null;
  const snapshot=window.__bbCabSnapshot=()=>{const b=document.querySelector('#spin-button'),r=b?.getBoundingClientRect(),v=window.visualViewport,deck=document.querySelector('nav.deck'),dr=deck?.getBoundingClientRect();return {t:performance.now(),mode:document.querySelector('#game-select')?.value,title:document.querySelector('#machine-title')?.textContent,disabled:b?.disabled,status:document.querySelector('#spin-status')?.textContent,active:label(document.activeElement),body:document.body?.className,rect:r?[r.x,r.y,r.width,r.height]:null,deck:dr?{rect:[dr.x,dr.y,dr.width,dr.height],scrollLeft:deck.scrollLeft,scrollWidth:deck.scrollWidth,clientWidth:deck.clientWidth,sound:deck.querySelector('#voice')?.textContent,voice:deck.querySelector('#cab-host')?.textContent}:null,center:r?label(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)):null,scroll:[scrollX,scrollY],viewport:v?[v.width,v.height,v.offsetLeft,v.offsetTop,v.scale]:null}};
  for(const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click','change','input','focusin','focusout','keydown'])document.addEventListener(type,e=>{const p=e.changedTouches?.[0]||e;ring.push({type,trusted:e.isTrusted,defaultPrevented:e.defaultPrevented,target:label(e.target),path:e.composedPath().slice(0,7).map(label),x:p.clientX??null,y:p.clientY??null,pointerType:e.pointerType??null,key:e.key==='Enter'?'Enter':null,...snapshot()});if(ring.length>160)ring.shift();},{capture:true,passive:true});
 });
 page.on('request',r=>{const u=new URL(r.url());if(u.origin===origin&&!/\\.(js|css|html|png|jpg|webp|mp3|woff2?|ico)$/.test(u.pathname)&&requests.length<160)requests.push({phase:'request',t:performance.now(),method:r.method(),path:u.pathname})});
 page.on('response',r=>{const u=new URL(r.url());if(u.origin===origin&&!/\\.(js|css|html|png|jpg|webp|mp3|woff2?|ico)$/.test(u.pathname)&&requests.length<160)requests.push({phase:'response',t:performance.now(),method:r.request().method(),path:u.pathname,status:r.status()})});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(version==='before'&&(u.pathname==='/cabinet'||u.pathname==='/cabinet.html'))return r.fulfill({path:resolve(out,'baseline-built.html'),contentType:'text/html'});if(version==='before'&&u.pathname==='/stage.css')return r.fulfill({path:resolve(out,'baseline-stage.css'),contentType:'text/css'});if(version==='before'&&u.pathname==='/stage.js')return r.fulfill({path:resolve(out,'baseline-stage.js'),contentType:'application/javascript'});return r.continue()});
 const start=performance.now();await page.goto(origin+'/cabinet?mode=classic',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.classList.contains('rendered')&&!document.querySelector('#spin-button').disabled);
 const readyMs=performance.now()-start;
 const observe=()=>page.evaluate(()=>{
  const label=document.querySelector('.readouts div span'),spin=document.querySelector('#spin-button'),canvas=document.querySelector('.stage canvas'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
  const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};
  const hit=e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};
  const controls=[spin,document.querySelector('#bet-minus'),document.querySelector('#bet-plus')].map(e=>({id:e.id,rect:rect(e),visible:visible(e),hit:hit(e)}));
  const status=document.querySelector('#spin-status');
  return {controls,statusVisible:visible(status),statusRect:rect(status),reelsRect:rect(canvas),reelsVisible:visible(canvas),focused:document.body.classList.contains('focused'),label:label.innerText,labelRect:rect(label),labelVisible:visible(label),labelClipped:label.scrollWidth>label.clientWidth,spinRect:rect(spin),spinVisible:visible(spin),overflow:document.documentElement.scrollWidth>innerWidth,viewport:[innerWidth,innerHeight],buffer:[canvas.width,canvas.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',receiptVisible:!!document.querySelector('.spin-receipt').getClientRects().length,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
 });
 for(const [mode,title] of [['classic','CLASSIC'],['single','SINGLE LINE'],['five','FIVE LINE'],['royale','ROYALE']]){
  await page.locator('nav.deck select').selectOption(mode);
  await page.waitForFunction(t=>document.querySelector('#machine-title').textContent.includes(t)&&!document.querySelector('#spin-button').disabled,title);
  modes[mode]=await observe();
  if(mode==='classic')await page.screenshot({path:out+'/'+version+'-'+name+'-focused.jpg',type:'jpeg',quality:85});
 }
 await page.evaluate(()=>window.__bbCabTrace.push({type:'before-activation',...window.__bbCabSnapshot()}));
 const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/spin'&&r.request().method()==='POST');
 if(mobile)await page.locator('#spin-button').tap();else await page.locator('#spin-button').press('Enter');
 await page.evaluate(()=>window.__bbCabTrace.push({type:'after-activation',...window.__bbCabSnapshot()}));
 const reply=await response;assert.equal(reply.status(),200);const result=await reply.json();
 const activation=await page.evaluate(()=>window.__bbCabTrace.filter(e=>['before-activation','pointerdown','touchstart','pointerup','touchend','click','after-activation'].includes(e.type)));
 if(version==='after'&&mobile&&width>=440&&width<=600&&height<=560){
  const last=activation.slice(activation.findLastIndex(e=>e.type==='before-activation'));
  const down=last.find(e=>e.type==='pointerdown'&&e.path?.includes('button#spin-button'));
  const click=last.find(e=>e.type==='click'&&e.path?.includes('button#spin-button'));
  assert.ok(down?.trusted&&click?.trusted,'trusted spin activation must reach the button');
  assert.ok(Math.abs(down.rect[1]-click.rect[1])<=1,'spin button shifted vertically during activation');
  assert.ok(Math.abs(down.deck.rect[3]-click.deck.rect[3])<=1,'toolbar height shifted during activation');
 }
 await page.waitForFunction(()=>!document.querySelector('#spin-button').disabled&&document.querySelector('#receipt-kind').textContent!=='No spin recorded');
 if(mobile&&width>=440&&width<=600&&height<=560){
  // Native Tab/Shift+Tab through the seven controls. The initial focus sets the
  // traversal start only; no scroll or click is forced for individual targets.
  const order=await page.locator('nav.deck > :is(a,button,select)').evaluateAll(els=>els.map(el=>el.id||el.tagName));
  assert.equal(order.length,7);
  await page.locator('nav.deck > a').focus();
  const measure=()=>page.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect(),nav=document.querySelector('nav.deck'),d=nav.getBoundingClientRect();return {id:e.id||e.tagName,keyboard:e.matches(':focus-visible'),inView:r.left>=Math.max(0,d.left)-1&&r.right<=Math.min(innerWidth,d.right)+1&&r.top>=0&&r.bottom<=innerHeight,scroll:nav.scrollLeft,deckHeight:d.height,spinY:document.querySelector('#spin-button').getBoundingClientRect().y}});
  for(const [key,expected] of [['Tab',order.slice(1)],['Shift+Tab',order.slice(0,-1).reverse()]]){
   for(const id of expected){
    await page.keyboard.press(key);
    const state=await measure();focusTrace.push({...state,key,expected:id});
    if(id==='cab-host'&&key==='Tab')await page.screenshot({path:out+'/'+version+'-'+name+'-voice-focus.jpg',type:'jpeg',quality:85});
   }
  }
  if(version==='after')assert.ok(focusTrace.every(x=>x.id===x.expected&&x.keyboard&&x.inView),JSON.stringify(focusTrace));
  if(version==='after')assert.ok(focusTrace.every(x=>Math.abs(x.deckHeight-focusTrace[0].deckHeight)<=1&&Math.abs(x.spinY-focusTrace[0].spinY)<=1),'keyboard focus caused vertical shift');
 }
 await page.locator('#focus').click();await page.waitForFunction(()=>!document.body.classList.contains('focused'));
 const restoredOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 const receipt=await page.evaluate(()=>({label:document.querySelector('.receipt-label').innerText,cost:document.querySelector('#receipt-cost').innerText,returned:document.querySelector('#receipt-return').innerText,net:document.querySelector('#receipt-net').innerText,visible:!!document.querySelector('.spin-receipt').getClientRects().length}));
 const num=s=>Number(s.replaceAll(',','').replace('−','-'));
 assert.equal(num(receipt.cost),result.totalBet);assert.equal(num(receipt.returned),result.totalAward??result.totalWin);assert.equal(num(receipt.net),(result.totalAward??result.totalWin)-result.totalBet);
 await page.locator('.spin-receipt').screenshot({path:out+'/'+version+'-'+name+'-receipt.jpg',type:'jpeg',quality:85});
 assert.equal(errors.length,0,errors.join('; '));assert.equal(missing.length,0,missing.join('; '));
 const record={name,version,readyMs,modes,receipt,restoredOverflow,errors,missing};results.push(record);console.log(JSON.stringify(record));await writeFile(out+'/report.json',JSON.stringify(results,null,2));
 for(const state of Object.values(modes)){assert.ok(state.focused);assert.ok(state.labelVisible&&!state.labelClipped);assert.ok(!state.overflow);if(version==='after'){assert.ok(state.spinVisible&&state.statusVisible&&state.reelsVisible,JSON.stringify(state));for(const b of state.controls){assert.ok(b.visible&&b.hit&&b.rect.w>=43.5&&b.rect.h>=43.5,JSON.stringify(b))}}assert.equal(state.label.includes('NO CASH VALUE'),version==='after')}
 assert.ok(receipt.visible);assert.equal(receipt.label.includes('DEMO CREDITS'),version==='after');
 await saveTrace('passed');
 }catch(e){await saveTrace('failed').catch(err=>console.error('trace write',err));console.error(name,version,e,errors,missing,await page.evaluate(()=>({status:document.querySelector('#spin-status')?.textContent,body:document.body.className})).catch(()=>null));await page.screenshot({path:out+'/'+version+'-'+name+'-failure.jpg',type:'jpeg',quality:82}).catch(()=>{});process.exitCode=1;}finally{await ctx.close();await new Promise(r=>server.close(r));store.db.close();}
}
}finally{await browser.close()}
