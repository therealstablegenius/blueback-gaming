// Local-only demo, no external requests or real wagers. Build the candidate, and use the unchanged baseline-built.html as the before document.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import('playwright');
const out=resolve(process.env.EVIDENCE_DIR||'../cabinet-disclosure-evidence');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles={desktop:[1348,928,false,1,'no-preference'],mobile:[390,844,true,1,'reduce'],compact:[320,568,true,2,'reduce'],landscape:[568,320,true,1,'reduce']};
const results=[];
try{
for(const name of (process.env.PROFILES||'desktop,mobile,compact,landscape').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const store=openStore();
 const server=localServer(new MachineCore(store),{assetsDir:resolve(process.env.CABINET_ASSET_DIR||'dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
 const [width,height,mobile,dpr,motion]=profiles[name];
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
 const page=await ctx.newPage();page.setDefaultTimeout(25000);const errors=[],missing=[];
 try{
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(version==='before'&&(u.pathname==='/cabinet'||u.pathname==='/cabinet.html'))return r.fulfill({path:resolve(out,'baseline-built.html'),contentType:'text/html'});return r.continue()});
 const start=performance.now();await page.goto(origin+'/cabinet?mode=classic',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.classList.contains('rendered')&&!document.querySelector('#spin-button').disabled);
 const readyMs=performance.now()-start;
 const observe=()=>page.evaluate(()=>{
  const label=document.querySelector('.readouts div span'),spin=document.querySelector('#spin-button'),canvas=document.querySelector('.stage canvas'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
  const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};
  return {focused:document.body.classList.contains('focused'),label:label.innerText,labelRect:rect(label),labelVisible:visible(label),labelClipped:label.scrollWidth>label.clientWidth,spinRect:rect(spin),spinVisible:visible(spin),overflow:document.documentElement.scrollWidth>innerWidth,viewport:[innerWidth,innerHeight],buffer:[canvas.width,canvas.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',receiptVisible:!!document.querySelector('.spin-receipt').getClientRects().length,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
 });
 const modes={};
 for(const [mode,title] of [['classic','CLASSIC'],['single','SINGLE LINE'],['five','FIVE LINE'],['royale','ROYALE']]){
  await page.locator('nav.deck select').selectOption(mode);
  await page.waitForFunction(t=>document.querySelector('#machine-title').textContent.includes(t)&&!document.querySelector('#spin-button').disabled,title);
  modes[mode]=await observe();
  if(mode==='classic')await page.screenshot({path:out+'/'+version+'-'+name+'-focused.jpg',type:'jpeg',quality:85});
 }
 const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/spin'&&r.request().method()==='POST');
 if(mobile)await page.locator('#spin-button').tap();else await page.locator('#spin-button').press('Enter');
 const reply=await response;assert.equal(reply.status(),200);const result=await reply.json();
 await page.waitForFunction(()=>!document.querySelector('#spin-button').disabled&&document.querySelector('#receipt-kind').textContent!=='No spin recorded');
 await page.locator('#focus').click();await page.waitForFunction(()=>!document.body.classList.contains('focused'));
 const receipt=await page.evaluate(()=>({label:document.querySelector('.receipt-label').innerText,cost:document.querySelector('#receipt-cost').innerText,returned:document.querySelector('#receipt-return').innerText,net:document.querySelector('#receipt-net').innerText,visible:!!document.querySelector('.spin-receipt').getClientRects().length}));
 const num=s=>Number(s.replaceAll(',','').replace('−','-'));
 assert.equal(num(receipt.cost),result.totalBet);assert.equal(num(receipt.returned),result.totalAward??result.totalWin);assert.equal(num(receipt.net),(result.totalAward??result.totalWin)-result.totalBet);
 await page.locator('.spin-receipt').screenshot({path:out+'/'+version+'-'+name+'-receipt.jpg',type:'jpeg',quality:85});
 assert.equal(errors.length,0,errors.join('; '));assert.equal(missing.length,0,missing.join('; '));
 const record={name,version,readyMs,modes,receipt,errors,missing};results.push(record);console.log(JSON.stringify(record));await writeFile(out+'/report.json',JSON.stringify(results,null,2));
 for(const state of Object.values(modes)){assert.ok(state.focused);assert.ok(state.labelVisible&&!state.labelClipped);assert.ok(state.spinVisible&&!state.overflow);assert.equal(state.label.includes('NO CASH VALUE'),version==='after')}
 assert.ok(receipt.visible);assert.equal(receipt.label.includes('DEMO CREDITS'),version==='after');
 }catch(e){console.error(name,version,e,errors,missing,await page.evaluate(()=>({status:document.querySelector('#spin-status')?.textContent,body:document.body.className})).catch(()=>null));await page.screenshot({path:out+'/'+version+'-'+name+'-failure.jpg',type:'jpeg',quality:82}).catch(()=>{});process.exitCode=1;}finally{await ctx.close();await new Promise(r=>server.close(r));store.db.close();}
}
}finally{await browser.close()}
