// Independent action-room regression, exact packaged school Worker with loopback-only assets.
// Actual desktop and mobile-viewport Chromium; WEBGL_lose_context is a synthetic fault.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { handle } from '../worker.mjs';
const baseline=process.argv.includes('--baseline'),assetRoot=resolve(process.env.SIMKIT_ASSET_DIR||'dist-school-preview/casino-floor');
const mode=baseline?'baseline':'candidate',results=[];
const env={ASSETS:{fetch:async req=>{try{
 const n=new URL(req.url).pathname;
 const file=resolve(assetRoot,n.split('/').pop());assert(file.startsWith(assetRoot+sep));
 const bytes=await readFile(file),type=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
 return new Response(bytes,{headers:{'content-type':type}});
 }catch{return new Response('Missing',{status:404});}}}};
const server=createServer(async(req,res)=>{try{
 const response=await handle(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method}),env,()=>{throw Error('Network upstream prohibited');});
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(e.message);}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
async function exported(page){
 const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
 return JSON.parse(await readFile(await file.path(),'utf8'));
}
async function check(mobile){
 const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
 const problem=[],outbound=[],writes=[];
 try{
 await context.route('**/*',r=>{const p=r.request();if(p.method()!=='GET')writes.push(p.method()+' '+p.url());if(p.url().startsWith(origin+'/')&&p.method()==='GET')return r.continue();outbound.push(p.url());return r.abort();});
 await context.addInitScript(()=>{
  window.simDraws=0;window.glLost=0;window.glRestored=0;
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const fn=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...args){if(!this.isContextLost())window.simDraws++;return fn.apply(this,args);};}
  document.addEventListener('webglcontextlost',()=>window.glLost++,true);
  document.addEventListener('webglcontextrestored',()=>window.glRestored++,true);
 });
 const page=await context.newPage();page.on('pageerror',e=>problem.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))problem.push(r.status()+' '+r.url());});
 await page.goto(origin+'/specialty-school?track=airplane-preflight');
 await page.waitForFunction(()=>document.querySelector('#graphics')?.textContent==='3D workspace ready'&&window.simDraws>0);
 assert.match(page.url(),/practice3d.html\?lab=airplane-preflight$/);
 assert.equal(await page.locator('input[type=radio],[data-answer]').count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
 const act=()=>mobile?page.locator('#action').tap():page.locator('#action').press('Enter');
 const select=x=>page.locator('#object').selectOption(x);
 const step=()=>page.locator('#progress').evaluate(e=>e.value);
 await select('tag');await act();assert.equal(await step(),0);
 await select('wing');await act();assert.equal(await step(),1);
 await select('wheel');const before=await exported(page);
 assert.equal(before.run.step,1);assert.equal(before.run.objects.wheel.inspected,false);
 await page.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2');window.lose=gl.getExtension('WEBGL_lose_context');if(!window.lose)throw Error('WEBGL_lose_context unavailable');window.lose.loseContext();});
 await page.waitForFunction(()=>window.glLost===1&&document.querySelector('#graphics')?.textContent.includes('3D interrupted'));
 const lostDraws=await page.evaluate(()=>window.simDraws);
 if(baseline){
  assert.equal(await page.locator('#action').isEnabled(),true);
  await act();assert.equal(await step(),2,'reproduce baseline progression without valid 3D');
  const progressed=await exported(page);assert.equal(progressed.run.objects.wheel.inspected,true);
  await page.waitForTimeout(1200);await page.evaluate(()=>window.lose.restoreContext());
  await page.waitForFunction(()=>window.glRestored===1);
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(()=>window.simDraws),lostDraws);
  results.push({mode,viewport:mobile?'390 touch':'1280 keyboard',before:1,afterLost:2,restoredEvent:1,drawsResumed:false,issue:'confirmed'});
 }else{
  assert.ok(await page.locator('#action').isDisabled());
  assert.ok(await page.locator('#reset').isDisabled());
  assert.ok(await page.locator('#object').isDisabled());
  assert.equal(await page.locator('#resume-graphics').isVisible(),false);
  await page.locator('#view').focus();await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  assert.equal(await step(),1);assert.deepEqual((await exported(page)).run,before.run);
  assert.equal(await page.evaluate(()=>window.simDraws),lostDraws);
  await page.waitForTimeout(1200);await page.evaluate(()=>window.lose.restoreContext());
  await page.waitForFunction(()=>window.glRestored===1&&document.querySelector('#graphics')?.textContent.includes('resume exercise'));
  assert.ok(await page.locator('#resume-graphics').isVisible());
  assert.ok(await page.locator('#action').isDisabled());assert.deepEqual((await exported(page)).run,before.run);
  if(mobile)await page.locator('#resume-graphics').tap();else await page.locator('#resume-graphics').press('Enter');
  await page.waitForFunction(n=>window.simDraws>n,lostDraws);
  await act();assert.equal(await step(),2);await act();assert.equal(await step(),3);
  await select('tag');await act();assert.equal(await step(),4);
  await select('light');await act();assert.equal(await step(),5);await act();assert.equal(await step(),6);
  const complete=await exported(page);assert.equal(complete.trainingOnly,true);assert.equal(complete.lab,'airplane-preflight');assert.ok(complete.run.completed);
  assert.deepEqual(complete.run.actions.map(x=>[x.type,x.id]),[['inspect','wing'],['inspect','wheel'],['report','wheel'],['inspect','tag'],['inspect','light'],['report','light']]);
  assert.deepEqual(Object.values(complete.run.objects).filter(o=>o.reported).map(o=>o.id).sort(),['light','wheel']);
  assert.equal(complete.paper,null);assert.equal('ledger' in complete,false);
  if(mobile)await page.locator('#reset').tap();else await page.locator('#reset').press('Enter');assert.equal(await step(),0);
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(await context.cookies(),[]);
  results.push({mode,viewport:mobile?'390 touch':'1280 keyboard',before:1,afterLost:1,restoredEvent:1,explicitResume:true,drawsResumed:true,actions:6,wrongObjectRejected:true,reset:true,storage:0,remote:outbound.length,writes:writes.length});
 }
 assert.deepEqual(problem,[]);assert.deepEqual(outbound,[]);assert.deepEqual(writes,[]);
 console.log('PREFLIGHT_RESULT',JSON.stringify(results.at(-1)));
 }finally{await context.close();}
}
try{browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});await check(false);await check(true);}
finally{await mkdir('simkit-preflight-evidence',{recursive:true});await writeFile('simkit-preflight-evidence/'+mode+'.json',JSON.stringify(results,null,2));await browser?.close();await new Promise(r=>server.close(r));}
