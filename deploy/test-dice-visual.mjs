// Optional paired browser fixture. All server state is in-memory and local;
// result projections are synthetic test inputs, not wagers or RNG changes.
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;
if(!baseline)throw Error('Set BASELINE_ASSET_DIR to the parent build');
const out=resolve(process.env.EVIDENCE_DIR||'craps-visual-evidence');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[['desktop',{width:1363,height:936},false,'no-preference'],['mobile',{width:390,height:844},true,'reduce'],['compact',{width:320,height:568},true,'reduce']];
const logs=[];
async function run(label,viewport,mobile,motion,version){
 const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
 try{
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(/3D unavailable|WebGLProgram|shader error/i.test(m.text()))errors.push(m.text())});
  if(version==='before')await page.route('**/blueback3d.js',r=>r.fulfill({path:resolve(baseline,'blueback3d.js'),contentType:'text/javascript'}));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.fallback():r.abort());
  // Count actual WebGL submission; no renderer internals or production hooks.
  await page.addInitScript(()=>{
   const tally=window.__draw={calls:0,triangles:0};
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const proto=WebGL2RenderingContext.prototype,fn=proto[name];
    proto[name]=function(...args){tally.calls++;if(args[0]===this.TRIANGLES)tally.triangles+=(name.includes('Elements')?args[1]:args[2])/3*(name.includes('Instanced')?args.at(-1):1);return fn.apply(this,args)};
   }
  });
  await page.goto(origin+'/room?game=craps'+(process.env.DICE_QUALITY?'&quality='+process.env.DICE_QUALITY:''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:30000});
  const stage=page.locator('.stage');
  await stage.scrollIntoViewIfNeeded();
  await stage.screenshot({path:out+'/'+version+'-'+label+'-preview.jpg',type:'jpeg',quality:91});
  const stats=await page.evaluate(()=>{
   const canvas=document.querySelector('.stage canvas'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),r=canvas.getBoundingClientRect();
   return {viewport:[innerWidth,innerHeight],css:[r.width,r.height],buffer:[canvas.width,canvas.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,scrollWidth:document.documentElement.scrollWidth,stageAria:canvas.parentElement.getAttribute('aria-hidden'),controls:[...document.querySelectorAll('.deck button,#solo-table,#create-table')].map(e=>[e.id,e.textContent,e.disabled])};
  });
  assert.equal(stats.stageAria,'true');assert.ok(stats.scrollWidth<=viewport.width);assert.ok(stats.buffer[0]>0&&stats.buffer[1]>0);
  // Local, nonredeemable practice room: no pick/spin/bet submitted.
  const click=l=>mobile?l.tap():l.click();
  await click(page.locator('#solo-table'));
  await page.waitForFunction(()=>document.body.classList.contains('focused')&&document.querySelector('#game-controls button'),null,{timeout:30000});
  const controls=await page.locator('#game-controls button').evaluateAll(els=>els.map(e=>[e.textContent,e.disabled]));
  for(const name of ['Place practice bet','Ready to roll'])assert.ok(controls.some(e=>e[0]===name&&!e[1]),name+' enabled');
  await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor();
  for(const name of ['Place practice bet','Ready to roll'])assert.ok(await page.getByRole('button',{name,exact:true}).isDisabled());
  await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor({state:'detached'});
  await page.getByRole('button',{name:'Ready to roll',exact:true}).focus();assert.equal(await page.getByRole('button',{name:'Ready to roll',exact:true}).evaluate(e=>e===document.activeElement),true);
  // Room creation drops the URL's extra query parameters. The renderer
  // preserves the quality override captured at mount, so the result should
  // continue using the intended model tier without injecting any production state.
  // Synthetic renderer-only completed projection. No API mutation. Fixed
  // results exercise the existing settle orientation and both motion modes.
  const animations=[];
  for(const [i,dice] of [[1,6],[2,5],[3,4],[5,3]].entries()){
   const result=await page.evaluate(async({i,dice,motion})=>{
    const start=performance.now();window.__draw.calls=window.__draw.triangles=0;
    window.stageFrame({game:'craps',room:{id:'fixture',version:i+100,seat:0,status:'finished',state:{dice,rolls:i+1,finished:true,winner:null,message:'Visual fixture'}}});
    if(motion==='reduce'){
     const initial=window.__draw.calls;await new Promise(r=>setTimeout(r,120));
     return {dice,initial,additional:window.__draw.calls-initial};
    }
    const times=[];let last=start;
    await new Promise(done=>{const tick=t=>{times.push(Math.max(0,t-last));last=t;if(t-start<1050)requestAnimationFrame(tick);else done()};requestAnimationFrame(tick)});
    return {dice,times,drawCalls:window.__draw.calls};
   },{i,dice,motion});
   animations.push(result);
   assert.ok(await page.locator('body.rendered').count());
   await stage.screenshot({path:out+'/'+version+'-'+label+'-result-'+dice.join('-')+'.jpg',type:'jpeg',quality:91});
  }
  // Same warmed, already-built scene, identical result, repeated render+
  // one-pixel readback + gl.finish. Synchronous software draw proxy, not real presentation FPS.
  const unchanged=await page.evaluate(async()=>{
   const base={game:'craps',room:{id:'fixture',version:104,seat:0,status:'finished',state:{dice:[5,3],rolls:4,finished:true,winner:null,message:'Visual fixture'}}};
   window.__draw.calls=window.__draw.triangles=0;window.stageFrame(base);const initial=window.__draw.calls;
   await new Promise(r=>setTimeout(r,150));return {initial,additional:window.__draw.calls-initial}
  });
  const repeated=await page.evaluate(async()=>{
   const base={game:'craps',room:{id:'fixture',version:105,seat:0,status:'finished',state:{dice:[5,3],rolls:5,finished:true,winner:null,message:'Visual fixture'}}};
   window.__draw.calls=window.__draw.triangles=0;window.stageFrame(base);const initial=window.__draw.calls;
   await new Promise(r=>setTimeout(r,1000));return {initial,additional:window.__draw.calls-initial}
  });
  if(version==='after'){
   assert.equal(unchanged.additional,0,'readiness/version-only changes do not animate');
   if(motion==='reduce')assert.equal(repeated.additional,0,'reduced motion settles immediately');
   else assert.ok(repeated.additional>0,'consecutive identical outcomes animate on real new rolls');
  }
  const perf=await page.evaluate(()=>{
   const c=document.querySelector('.stage canvas'),gl=c.getContext('webgl2');
   const data={game:'craps',room:{id:'fixture',version:105,seat:0,status:'finished',state:{dice:[5,3],rolls:5,finished:true,winner:null,message:'Visual fixture'}}};
   const durations=[],counts=[],pixel=new Uint8Array(4);
   for(let i=0;i<15;i++){
    window.__draw.calls=window.__draw.triangles=0;const t=performance.now();window.stageFrame(data);gl.readPixels(Math.floor(c.width/2),Math.floor(c.height/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);gl.finish();
    if(i>=3){durations.push(performance.now()-t);counts.push([window.__draw.calls,window.__draw.triangles]);}
   }
   return {durations,counts,buffer:[c.width,c.height]};
  });
  assert.deepEqual(errors,[]);
  return {label,version,stats,controls,animations,unchanged,repeated,perf,errors,interaction:'local solo setup, focus, pause/resume + keyboard focus; no actual ready, roll or wager'};
 }finally{await context.close()}
}
try{
 for(const [label,viewport,mobile,motion] of cases){
  if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==label)continue;
  const [first,second]=process.env.REVERSE_ORDER==='1'?['after','before']:['before','after'];
  const x=await run(label,viewport,mobile,motion,first),y=await run(label,viewport,mobile,motion,second);
  const [a,b]=first==='before'?[x,y]:[y,x];
  assert.deepEqual(a.stats,b.stats,'identical UI viewport, controls and rendered dimensions');assert.deepEqual(a.controls,b.controls);
  // The actual GPU submissions prove that a quality override exercised the
  // intended geometry tier; avoid mistaking an auto fallback for full PBR.
  const [calls,triangles]=b.perf.counts[0];assert.ok(calls<=4);
  assert.equal(triangles,process.env.DICE_QUALITY==='high'?4634:2570);
  logs.push(a,b);console.log(JSON.stringify({label,before:a,after:b}));
 }
 await writeFile(out+'/paired.json',JSON.stringify(logs,null,2));
}finally{await browser.close();server.close()}
