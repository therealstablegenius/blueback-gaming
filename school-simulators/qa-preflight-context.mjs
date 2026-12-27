import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('evidence',{recursive:true});
const mode=process.env.QA_MODE||'fixed',root=resolve('axiom0-casino/floor'),out=process.env.QA_OUTPUT||'evidence/preflight-browser.json';
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost'),name=u.pathname.slice('/simulation-lab/'.length);let path=name==='three.module.js'?resolve('node_modules/three/build/three.module.js'):resolve(root,name);
assert(name==='three.module.js'||path.startsWith(root+sep));const body=await readFile(path);
res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html','content-security-policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:"}).end(body);
}catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;const results=[];
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [device,options] of [['desktop',{viewport:{width:1140,height:800}}],['emulated-mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
  const ctx=await browser.newContext({...options,acceptDownloads:true});let page=await ctx.newPage(),errors=[],external=[];
  await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin))return r.continue();external.push(r.request().url());return r.abort()});
  await ctx.addInitScript(()=>{window.draws=0;let f=WebGL2RenderingContext.prototype.drawElements;WebGL2RenderingContext.prototype.drawElements=function(...a){window.draws++;return f.apply(this,a)};});
  page.on('pageerror',e=>errors.push(e.message));
  const resp=await page.goto(origin+'/simulation-lab/practice3d.html?lab=airplane-preflight',{waitUntil:'domcontentloaded'});
  assert.equal(resp.status(),200);
  await page.waitForFunction(()=>window.draws>0&&document.querySelector('#action').disabled===false);
  assert.equal(await page.locator('input[type=radio],[data-answer]').count(),0);
  assert.equal(await page.locator('h1').innerText(),'Aircraft walkaround');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
  let action=page.locator('#action'),object=page.locator('#object'),progress=()=>page.locator('#progress').evaluate(e=>e.value);
  if(mode==='fixed'){
   await object.selectOption('light');await action.click();assert.equal(await progress(),0);
   assert.match(await page.locator('#feedback').innerText(),/Wing sample/);await object.selectOption('wing');
  }
  if(device==='desktop'){await action.focus();await page.keyboard.press('Enter');}else await action.tap();
  await page.waitForFunction(()=>document.querySelector('#progress').value===1);
  await object.selectOption('wheel');
  await page.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2'); window.qaLose=gl.getExtension('WEBGL_lose_context');if(!window.qaLose)throw Error('WEBGL_lose_context unsupported');window.qaLose.loseContext();});
  await page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('3D interrupted'));
  const disabled=await action.isDisabled();
  if(mode==='baseline'){if(device==='desktop'){await action.focus();await page.keyboard.press('Enter');}else await action.tap();await page.waitForFunction(()=>document.querySelector('#progress').value===2);}
  else{
    assert.equal(disabled,true,'action must be disabled during context loss');
    assert.equal(await object.isDisabled(),true);
    assert.equal(await page.locator('#reset').isDisabled(),true);
    await page.locator('#view').focus();await page.keyboard.press('Enter');
    await page.evaluate(()=>document.querySelector('#action').click());
    assert.equal(await progress(),1,'progress advanced without visible graphics');
  }
  const lostProgress=await progress();
  await page.evaluate(()=>window.qaLose.restoreContext());
  if(mode==='fixed'){
   await page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('3D workspace ready'));
   let beforeDraw=await page.evaluate(()=>window.draws);await page.waitForFunction(n=>window.draws>n,beforeDraw);
   assert.equal(await progress(),1,'restore must preserve progress');
   assert.equal(await action.isDisabled(),false);assert.equal(await object.isDisabled(),false);assert.equal(await page.locator('#reset').isDisabled(),false);
   if(device==='desktop'){await action.focus();await page.keyboard.press('Enter');}else await action.tap();
   await page.waitForFunction(()=>document.querySelector('#progress').value===2);
   // Report modeled wheel discrepancy, inspect tag, inspect/report lamp.
   const intended=[['wheel',3],['tag',4],['light',5],['light',6]];
   for(const [id,n] of intended){await object.selectOption(id);if(device==='desktop'){await action.focus();await page.keyboard.press('Enter');}else await action.tap();await page.waitForFunction(n=>document.querySelector('#progress').value===n,n);}
   assert.equal(await progress(),6);
   const download=page.waitForEvent('download');await page.locator('#export').click();const d=await download;const path=await d.path();let log=JSON.parse(await readFile(path,'utf8'));assert.equal(log.trainingOnly,true);assert.equal(log.run.completed,true);assert.equal(log.run.actions.length,6);assert.deepEqual(log.run.actions.map(x=>x.id),['wing','wheel','wheel','tag','light','light']);assert.deepEqual(log.run.actions.map(x=>x.type),['inspect','inspect','report','inspect','inspect','report']);assert.equal(log.run.objects.wheel.reported,true);assert.equal(log.run.objects.light.reported,true);assert.equal(log.run.objects.tag.reported,false);assert.equal(log.paper,null);assert.equal(log.ledger,undefined); // absent for non-ledger room
   assert.ok(!JSON.stringify(log).includes('@'));writeFileSync('evidence/'+device+'-practice-log.json',JSON.stringify(log,null,2)+'\n');
  }else{
   await page.waitForTimeout(1000);
  }
  const status=await page.locator('#graphics').textContent();
  const evidence={device,mode,disabledDuringLoss:disabled,progressBeforeLoss:1,progressAfterLoss:lostProgress,progressEnd:await progress(),graphicsAfterRestore:status,drawCalls:await page.evaluate(()=>window.draws),errors,external};
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  results.push(evidence);console.log(JSON.stringify(evidence));await ctx.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));writeFileSync(out,JSON.stringify(results,null,2)+'\n');}
