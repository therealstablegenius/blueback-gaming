// Isolated local UI and software render diagnostic. No gameplay/server calls
// other than initial demo state; synthetic stage frame never enters ledger.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import('playwright');
const out=resolve(process.env.EVIDENCE_DIR);await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const results=[];
try{
for(const [w,h,dpr] of [[568,320,1],[844,390,2]])for(const version of ['before','after']){
 const store=openStore(),server=localServer(new MachineCore(store),{assetsDir:resolve(process.env.CABINET_ASSET_DIR)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const p=await ctx.newPage();p.setDefaultTimeout(20000);const errors=[];
 try{
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(version==='before'&&(u.pathname==='/cabinet'||u.pathname==='/cabinet.html'))return r.fulfill({path:resolve(out,'baseline-built.html'),contentType:'text/html'});if(version==='before'&&u.pathname==='/stage.css')return r.fulfill({path:resolve(out,'baseline-stage.css'),contentType:'text/css'});if(version==='before'&&u.pathname==='/stage.js')return r.fulfill({path:resolve(out,'baseline-stage.js'),contentType:'application/javascript'});return r.continue()});
 await p.goto(origin+'/cabinet?mode=classic');await p.waitForFunction(()=>document.body.classList.contains('rendered')&&!document.querySelector('#spin-button').disabled);
 // Same stage fixture, compare actual active layout render sizes; synchronous
 // stageFrame + GPU finish + one-pixel readback. Not continuous FPS.
 const timing=await p.evaluate(()=>{
  const c=document.querySelector('.stage canvas'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),samples=[];
  const f={game:'classic',grid:[['TENX7'],['SEVEN'],['BELL']],spinning:false,winning:[],paylines:[[0,0,0]]};
  for(let i=0;i<14;i++){const a=performance.now();stageFrame(f);gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));if(i>=4)samples.push(performance.now()-a)}
  return {samples,buffer:[c.width,c.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
 });
 let interaction=null;
 if(version==='after'){
  await p.locator('nav.deck select').selectOption('five');await p.waitForFunction(()=>document.querySelector('#machine-title').textContent.includes('FIVE LINES')&&!document.querySelector('#spin-button').disabled);
  await p.screenshot({path:out+'/after-'+w+'-five.jpg',type:'jpeg',quality:85});
  await p.locator('#bet-plus').tap();assert.equal(await p.locator('#bet').inputValue(),'2');await p.locator('#bet-minus').tap();assert.equal(await p.locator('#bet').inputValue(),'1');
  const fit=()=>p.evaluate(()=>{const b=document.querySelector('#spin-button').getBoundingClientRect();return {visible:b.top>=0&&b.bottom<=innerHeight,horizontal:document.documentElement.scrollWidth>innerWidth,display:getComputedStyle(document.querySelector('.cabinet')).display,focused:document.body.classList.contains('focused'),viewport:[innerWidth,innerHeight]}});
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(200);const portrait=await fit();assert.ok(portrait.visible&&!portrait.horizontal&&portrait.display!=='grid');
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);const landscape=await fit();assert.ok(landscape.visible&&!landscape.horizontal&&landscape.display==='grid');
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.body.classList.contains('focused'));const restored=await fit();assert.ok(!restored.focused&&restored.display!=='grid');
  await p.locator('#focus').click();await p.waitForFunction(()=>document.body.classList.contains('focused'));
  // Enlarge standard root font size (not a substitute for actual browser zoom).
  await p.evaluate(()=>document.documentElement.style.fontSize='200%');await p.waitForTimeout(100);const textLarge=await fit();
  await p.locator('#spin-button').scrollIntoViewIfNeeded();const largeReachable=await p.locator('#spin-button').isVisible();assert.ok(largeReachable);
  await p.evaluate(()=>{document.documentElement.style.fontSize='';window.scrollTo(0,0)});await p.waitForTimeout(100);
  const lost=await p.evaluate(()=>{const c=document.querySelector('.stage canvas'),gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)return false;window.__fixtureLoss=e;e.loseContext();return true});
  let contextRestore='unsupported';if(lost){await p.waitForFunction(()=>!document.body.classList.contains('rendered'));assert.equal(await p.locator('#reels').evaluate(x=>getComputedStyle(x).opacity),'1');await p.waitForTimeout(300);await p.evaluate(()=>__fixtureLoss.restoreContext());await p.waitForFunction(()=>document.body.classList.contains('rendered'));contextRestore='passed'}
  interaction={portrait,landscape,restored,textLarge,largeReachable,contextRestore};
 }
 assert.equal(errors.length,0,errors.join('; '));
 const record={w,h,dpr,version,timing,interaction,errors};results.push(record);console.log(JSON.stringify(record));await writeFile(out+'/extra-report.json',JSON.stringify(results,null,2));
 }catch(e){console.error(w,h,version,e,errors);process.exitCode=1;}finally{await ctx.close();await new Promise(r=>server.close(r));store.db.close()}
}
}finally{await browser.close()}
