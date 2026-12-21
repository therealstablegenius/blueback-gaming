// Optional local browser regression; requires ambient Playwright and Chromium.
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir} from 'node:fs/promises';
const baseline=process.env.BASELINE_ASSET_DIR;
if(!baseline)throw Error('Set BASELINE_ASSET_DIR to the previous built room.css, room.js and blueback3d.js');
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-setuid-sandbox']});
const out=resolve(process.env.EVIDENCE_DIR||'blackjack-visual-evidence');
await mkdir(out,{recursive:true});
const assets=['room.css','room.js','blueback3d.js'];
async function setup(name,viewport,mobile,game='blackjack'){
 const ctx=await b.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader/i.test(m.text()))errors.push(m.text().slice(0,300))});
 for(const asset of assets)await page.route('**/'+asset,r=>r.fulfill({path:resolve(baseline,asset),contentType:asset.endsWith('.css')?'text/css':'text/javascript'}));
 await page.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin)return r.abort();return r.fallback()});
 const click=async l=>mobile?l.tap():l.click();
 await page.goto(origin+'/room?game='+game,{waitUntil:'domcontentloaded'});await page.locator('#solo-table').waitFor();
 await click(page.locator('#solo-table'));
 await page.locator('#game-area .hand-panel').first().waitFor({timeout:30000});
 // A shuffled opening can finish immediately. Start a fresh local practice
 // round until a live decision state exists; never alter the RNG or rules.
 for(let i=0;i<4&&game==='blackjack'&&await page.locator('#game-area .scoreboard').count();i++){
  const old=page.url();await click(page.locator('#restart-game'));await page.waitForURL(u=>u.href!==old,{timeout:15000});await page.locator('#game-area .hand-panel').first().waitFor();
 }
 await page.waitForFunction(()=>document.body.classList.contains('focused')&&document.body.classList.contains('rendered')&&document.querySelector('#game-area .hand-panel'),null,{timeout:30000});
 const cardLabels=()=>page.locator('#game-area .hand-panel').last().locator('button').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')||e.textContent));
 const stats=()=>page.evaluate(()=>{
  const area=document.querySelector('#game-area'),hand=[...area.querySelectorAll('.hand-panel')].find(e=>e.querySelector('.hand-label')?.textContent==='Your hand'),ctrl=document.querySelector('#game-controls'),canvas=document.querySelector('.stage canvas'),rect=e=>e.getBoundingClientRect();
  const cards=[...(hand?.querySelectorAll('button')||[])].map(e=>{const r=rect(e),bar=rect(ctrl),overlap=Math.max(0,Math.min(r.bottom,bar.bottom)-Math.max(r.top,bar.top))*Math.max(0,Math.min(r.right,bar.right)-Math.max(r.left,bar.left));const visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(0,r.top))*Math.max(0,Math.min(r.right,innerWidth)-Math.max(0,r.left));return {label:e.getAttribute('aria-label'),top:r.top,bottom:r.bottom,visibleFraction:Math.max(0,visible-overlap)/(r.width*r.height),overlap}});
  const gl=canvas?.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
  return {viewport:[innerWidth,innerHeight],canvas:[canvas?.width,canvas?.height],stageHeight:rect(document.querySelector('.stage')).height,hand:cards,barTop:rect(ctrl).top,barBottom:rect(ctrl).bottom,barPosition:getComputedStyle(ctrl).position,bodyWidth:document.documentElement.scrollWidth,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',labels:[...area.querySelectorAll('.hand-label')].map(e=>e.textContent),controls:[...ctrl.querySelectorAll('button')].map(e=>[e.textContent,e.disabled])};
 });
 const before=await stats(),beforeLabels=await cardLabels();
 await page.screenshot({path:out+'/before-'+name+'.jpg',type:'jpeg',quality:87});
 for(const asset of assets)await page.unroute('**/'+asset);
 const t=Date.now();await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.classList.contains('focused')&&document.body.classList.contains('rendered')&&document.querySelector('#game-area .hand-panel'),null,{timeout:30000});
 const bootMs=Date.now()-t;
 const afterInitial=await stats(),afterLabels=await cardLabels();
 if(game==='blackjack'&&viewport.height<650)await page.locator('#game-controls').scrollIntoViewIfNeeded();
 const after=await stats();
 await page.screenshot({path:out+'/after-'+name+'.jpg',type:'jpeg',quality:87});
 if(JSON.stringify(beforeLabels)!==JSON.stringify(afterLabels))throw new Error('Mismatched card identity: '+JSON.stringify({beforeLabels,afterLabels}));
 if(game==='blackjack'){
  if(after.hand.some(c=>c.visibleFraction<.999||c.overlap!==0)||after.barBottom>viewport.height||after.bodyWidth>viewport.width)throw new Error('Player hand or actions still obscured: '+JSON.stringify(after));
  await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor();
  if(!await page.getByRole('button',{name:'Stand',exact:true}).isDisabled())throw Error('Pause not disabling actions');
  await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor({state:'detached'});
  // Practice-only, in-memory local server. No wallet or payment calls.
  const stand=page.getByRole('button',{name:'Stand',exact:true});
  if(mobile)await stand.tap();else await stand.press('Enter');
  await page.locator('#game-area .scoreboard').waitFor({timeout:15000});
  const result=await stats(); if(!result.labels.includes('Your hand'))throw Error('Finished hand missing');
  await page.screenshot({path:out+'/after-'+name+'-finished.jpg',type:'jpeg',quality:85});
  console.log(JSON.stringify({name,game,before,afterInitial,after,bootMs,result,errors,interaction:'pause/resume/stand local practice'}));
 }else{
  // ensure dominoes unaffected: same action availability, same stage height, tile labels and no overflow.
  console.log(JSON.stringify({name,game,before,after,bootMs,errors,interaction:'unchanged view, no tile played'}));
  if(before.stageHeight!==after.stageHeight||JSON.stringify(before.controls)!==JSON.stringify(after.controls))throw Error('Dominoes layout/action change');
 }
 if(errors.length)throw new Error(errors.join('; '));
 await ctx.close();
}
try{
 for(const [n,v,m,g] of [['desktop',{width:1363,height:936},false],['mobile',{width:390,height:844},true],['short-desktop',{width:960,height:540},false],['short-mobile',{width:320,height:568},true],['dominoes-mobile',{width:390,height:844},true,'dominoes']]){
  if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==n)continue;
  try{await setup(n,v,m,g)}catch(e){console.error(JSON.stringify({name:n,error:String(e)}));process.exitCode=1;}
 }
}finally{await b.close();server.close()}
