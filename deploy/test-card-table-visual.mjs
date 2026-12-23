// Paired browser fixture, original local application + in-memory practice
// rooms. No production session, real-money action or RNG replacement.
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=resolve(process.env.BASELINE_ASSET_DIR||'../card-room-base');
const out=resolve(process.env.EVIDENCE_DIR||'../card-room-evidence');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles={desktop:[960,540,false,'no-preference'],mobile:[390,844,true,'reduce'],landscape:[568,320,true,'reduce'],compact:[320,568,true,'reduce'],high:[960,540,false,'reduce']};
const logs=[];const profilesChosen=(process.env.PROFILES||'desktop,mobile,landscape,compact,high').split(',');
const games=(process.env.GAMES||'baccarat,poker').split(',');
async function run(profile,game,version){
 // Each independent local case owns its normal in-memory service. A shared
 // fixture across many pairs hits the real service IP rate limit; don't
 // disable rate limiting or patch production logic to obtain test results.
 const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const [width,height,mobile,motion]=profiles[profile];
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
 try{
  const page=await context.newPage(),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(/3D unavailable|WebGLProgram|shader error/i.test(m.text()))errors.push(m.text().slice(0,350))});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
  if(version==='before')await page.route('**/blueback3d.js',r=>r.fulfill({path:resolve(baseline,'blueback3d.js'),contentType:'text/javascript'}));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.fallback():r.abort());
  await page.addInitScript(()=>{
   const tally=window.__draw={calls:0,triangles:0};
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const proto=WebGL2RenderingContext.prototype,fn=proto[name];
    proto[name]=function(...args){tally.calls++;if(args[0]===this.TRIANGLES)tally.triangles+=(name.includes('Elements')?args[1]:args[2])/3*(name.includes('Instanced')?args.at(-1):1);return fn.apply(this,args)};
   }
  });
  const start=Date.now();await page.goto(origin+'/room?game='+game+(profile==='high'?'&quality=high':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:45000});
  const ready=Date.now()-start,stage=page.locator('.stage'),click=l=>mobile?l.tap():l.click();
  await stage.scrollIntoViewIfNeeded();await stage.screenshot({path:out+'/'+version+'-'+profile+'-'+game+'-preview.jpg',type:'jpeg',quality:92});
  const stats=await page.evaluate(()=>{
   const c=document.querySelector('.stage canvas'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info'),r=c.getBoundingClientRect();
   return {viewport:[innerWidth,innerHeight],css:[r.width,r.height],buffer:[c.width,c.height],gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,scrollWidth:document.documentElement.scrollWidth,stageAria:c.parentElement.getAttribute('aria-hidden'),controls:[...document.querySelectorAll('.deck button,#solo-table,#create-table')].map(x=>[x.id,x.textContent,x.disabled])};
  });
  assert.equal(stats.stageAria,'true');assert.ok(stats.scrollWidth<=width+1);
  await click(page.locator('#solo-table'));
  try{await page.waitForFunction(()=>document.body.classList.contains('focused')&&document.querySelector('#game-controls button'),null,{timeout:30000});}
  catch(error){console.error(JSON.stringify({profile,game,version,phase:'practice-start',errors,body:(await page.locator('body').innerText()).slice(-1000)}));throw error;}
  const controls=await page.locator('#game-controls button').evaluateAll(els=>els.map(e=>[e.textContent,e.disabled]));
  const target=game==='baccarat'?'PLAYER':'Stand pat';
  assert.ok(controls.some(c=>c[0]===target&&!c[1]));
  let selectionTest=null;
  if(game==='poker'){
   const first=page.locator('#game-area .hand-panel .playing-card').first();
   assert.equal(await first.isDisabled(),false);
   // Actual mouse/touch on the leftmost 3D card, not a direct JS call to stagePick.
   await stage.scrollIntoViewIfNeeded();const b=await stage.boundingBox();
   const aspect=b.width/b.height,d=Math.max(5/aspect,2)/.5359+.36;
   const x=b.x+b.width/2-1.745*b.height/(2*Math.tan(Math.PI/12)*(d+.10)),y=b.y+b.height/2;
   if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
   await page.waitForFunction(()=>document.querySelector('#game-area .playing-card.selected'),null,{timeout:6000});
   assert.ok(await first.evaluate(e=>e.classList.contains('selected')));
   assert.ok(await page.getByRole('button',{name:'Replace 1',exact:true}).isEnabled());
   selectionTest=await first.getAttribute('aria-label');
   await click(first);assert.equal(await first.evaluate(e=>e.classList.contains('selected')),false);
  }
  await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor();
  assert.ok(await page.getByRole('button',{name:target,exact:true}).isDisabled());
  await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor({state:'detached'});
  await page.getByRole('button',{name:target,exact:true}).focus();
  assert.equal(await page.getByRole('button',{name:target,exact:true}).evaluate(e=>e===document.activeElement),true);
  // Fixed public renderer projection: identical geometry inputs before/after,
  // no network mutation. Real practice room was only opened, selected/paused.
  const data={game,room:{id:'visual-fixture',version:100,seat:0,status:'finished',
   state:game==='baccarat'?{player:[0,8,14],banker:[26,38,51],totals:[1,1],finished:true,winner:null,message:'Visual fixture'}:{hand:[0,8,14,38,51],finished:true,winner:null,message:'Visual fixture'}},selection:game==='poker'?[1]:[]};
  const motionTest=await page.evaluate(async({data,motion})=>{
   window.__draw.calls=window.__draw.triangles=0;window.stageFrame(data);const initial=window.__draw.calls;
   await new Promise(r=>setTimeout(r,motion==='reduce'?150:1100));
   return {initial,additional:window.__draw.calls-initial};
  },{data,motion});
  if(motion==='reduce')assert.equal(motionTest.additional,0,'Reduced motion must settle immediately');
  else if(game==='baccarat')assert.ok(motionTest.additional>0,'Normal deal animation must render');
  await stage.screenshot({path:out+'/'+version+'-'+profile+'-'+game+'-result.jpg',type:'jpeg',quality:92});
  const perf=await page.evaluate(data=>{
   const c=document.querySelector('.stage canvas'),g=c.getContext('webgl2'),px=new Uint8Array(4);
   const durations=[],counts=[];
   for(let i=0;i<10;i++){window.__draw.calls=window.__draw.triangles=0;const t=performance.now();window.stageFrame(data);g.readPixels(c.width>>1,c.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,px);g.finish();
    if(i>=3){durations.push(performance.now()-t);counts.push([window.__draw.calls,window.__draw.triangles])}
   }
   return {durations,counts,buffer:[c.width,c.height]};
  },data);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.ok(await page.locator('body.rendered').count());
  return {profile,game,version,ready,stats,controls,selectionTest,motionTest,perf,errors,missing};
 }finally{await context.close();server.close()}
}
try{
 for(const profile of profilesChosen)for(const game of games){
  const versions=process.env.REVERSE_ORDER==='1'?['after','before']:['before','after'];
  const x=await run(profile,game,versions[0]),y=await run(profile,game,versions[1]);const [a,b]=versions[0]==='before'?[x,y]:[y,x];
  assert.deepEqual(a.stats,b.stats);assert.deepEqual(a.controls,b.controls);
  assert.deepEqual(a.perf.buffer,b.perf.buffer);
  logs.push(a,b);await writeFile(out+'/paired.json',JSON.stringify(logs,null,2));
  console.log(JSON.stringify({profile,game,before:a,after:b}));
 }
}finally{await browser.close()}
