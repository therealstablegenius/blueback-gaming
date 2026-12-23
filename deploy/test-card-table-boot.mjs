// Dedicated startup diagnostic; local static menu only, no account or gameplay actions.
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=resolve(process.env.BASELINE_ASSET_DIR||'../card-room-base'),out=resolve(process.env.EVIDENCE_DIR||'../card-room-boot');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const result=[];
async function sample(game,version,profile,round){
 const [width,height,mobile]=profile==='desktop'?[960,540,false]:[390,844,true];
 const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  if(version==='before')await page.route('**/blueback3d.js',r=>r.fulfill({path:resolve(base,'blueback3d.js'),contentType:'text/javascript'}));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.fallback():r.abort());
  await page.addInitScript(()=>{
   const stages=window.__boot={mount:0,first:0,frames:0,calls:{}};
   let mount;
   Object.defineProperty(window,'mountBlueback',{configurable:true,get:()=>mount,set:fn=>{mount=(...a)=>{
    const t=performance.now(),f=fn(...a);stages.mount=performance.now()-t;
    return (...args)=>{const start=performance.now(),ret=f(...args);if(!stages.frames++)stages.first=performance.now()-start;return ret};
   }}});
   for(const k of ['compileShader','linkProgram','texImage2D','texSubImage2D','drawElements','drawArrays','drawElementsInstanced','getProgramParameter']){
    const proto=WebGL2RenderingContext.prototype,old=proto[k];if(!old)continue;
    proto[k]=function(...a){const start=performance.now(),ret=old.apply(this,a),item=stages.calls[k]??={count:0,ms:0};item.count++;item.ms+=performance.now()-start;return ret};
   }
  });
  const start=Date.now();await page.goto(origin+'/room?game='+game,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:45000});
  const ready=Date.now()-start;
  const stats=await page.evaluate(()=>{const c=document.querySelector('.stage canvas');return {stages:window.__boot,now:performance.now(),viewport:[innerWidth,innerHeight],buffer:[c.width,c.height]}});
  assert.equal(errors.length,0);assert.ok(stats.stages.frames>0);
  return {game,version,profile,round,ready,...stats};
 }finally{await ctx.close()}
}
try{
 for(const profile of (process.env.PROFILES||'desktop,mobile').split(','))for(const game of (process.env.GAMES||'baccarat').split(','))for(let round=0;round<Number(process.env.ROUNDS||3);round++){
  for(const version of (round%2?['after','before']:['before','after'])){
   const row=await sample(game,version,profile,round);result.push(row);console.log(JSON.stringify(row));await writeFile(out+'/startup.json',JSON.stringify(result,null,2));
  }
 }
}finally{await browser.close();server.close()}
