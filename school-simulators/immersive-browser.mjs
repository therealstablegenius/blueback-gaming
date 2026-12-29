import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
let server,origin=process.env.SIMULATOR_ORIGIN;
if(!origin){const root=resolve('dist-school-preview/casino-floor');server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost'),name=u.pathname.slice('/simulation-lab/'.length)||'index.html';let path=resolve(root,name);assert(path.startsWith(root+sep));let body=await readFile(path);res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html','content-security-policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:"}).end(body);}catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;}

async function verifyGraphicsRecovery(context,origin,mobile){
 const page=await context.newPage(),errors=[],outbound=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>{
   if(new URL(route.request().url()).origin===origin)return route.continue();
   outbound.push(route.request().url());
   return route.abort();
 });
 const url=origin+'/simulation-lab/practice3d.html?lab=airplane-preflight';
 const response=await page.goto(url);
 assert.equal(response.status(),200);
 const canvas=page.locator('#view'),progress=page.locator('#progress'),action=page.locator('#action');
 const resume=page.getByRole('button',{name:'Resume exercise'});
 const activate=locator=>mobile?locator.tap():locator.click();
 await page.waitForFunction(()=>window.draws>0&&!document.querySelector('#action').disabled);
 await activate(action);
 assert.equal(await progress.evaluate(element=>element.value),1);
 await page.locator('#object').selectOption('wheel');
 await canvas.evaluate(element=>{
   const extension=element.getContext('webgl2').getExtension('WEBGL_lose_context');
   if(!extension)throw Error('WEBGL_lose_context unavailable');
   window.contextRecoveryTest=extension;
   extension.loseContext();
 });
 await page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('Exercise paused'));
 assert.equal(await action.isDisabled(),true);
 assert.equal(await page.locator('#object').isDisabled(),true);
 assert.equal(await page.locator('#reset').isDisabled(),true);
 assert.equal(await resume.isVisible(),false);
 await canvas.focus();
 await page.keyboard.press('Enter');
 assert.equal(await progress.evaluate(element=>element.value),1);
 const drawsBeforeRestore=await page.evaluate(()=>window.draws);
 await page.evaluate(()=>window.contextRecoveryTest.restoreContext());
 await page.waitForFunction(count=>document.querySelector('#graphics').textContent.includes('3D restored')&&window.draws>count,drawsBeforeRestore);
 assert.equal(await action.isDisabled(),true);
 assert.equal(await page.locator('#object').inputValue(),'wheel');
 await page.keyboard.press('Enter');
 assert.equal(await progress.evaluate(element=>element.value),1);
 await activate(resume);
 assert.equal(await resume.isVisible(),false);
 assert.equal(await action.isEnabled(),true);
 if(mobile)await action.tap();else await page.keyboard.press('Enter');
 assert.equal(await progress.evaluate(element=>element.value),2);
 assert.equal(page.url(),url);
 const download=page.waitForEvent('download');
 await activate(page.getByRole('button',{name:'Export practice log'}));
 const exported=await download;
 assert.equal(exported.suggestedFilename(),'blueback-airplane-preflight-practice.json');
 const record=JSON.parse(await readFile(await exported.path(),'utf8'));
 assert.equal(record.trainingOnly,true);
 assert.equal(record.lab,'airplane-preflight');
 assert.equal(record.run.step,2);
 assert.equal(record.run.selected,'wheel');
 assert.equal(record.run.actions.length,2);
 assert.deepEqual(errors,[]);
 assert.deepEqual(outbound,[]);
 console.log('PREFLIGHT GRAPHICS RECOVERY PASS',mobile?'390px touch':'1140px keyboard');
 await page.close();
}
let browser;
try{browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let context=await browser.newContext({viewport:{width:1140,height:800}});await context.addInitScript(()=>{window.draws=0;for(let method of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){let f=WebGL2RenderingContext.prototype[method];WebGL2RenderingContext.prototype[method]=function(...args){window.draws++;return f.apply(this,args)}}});let page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/simulation-lab/');let links=await page.locator('main section a[href^="/simulation-lab/"]').evaluateAll(a=>a.map(x=>x.getAttribute('href')));assert.ok(links.includes('/simulation-lab/doctor-academy.html'));links=links.filter(l=>l!=='/simulation-lab/doctor-academy.html');assert.equal(links.length,28);
 for(const link of links){errors=[];let res=await page.goto(origin+link,{waitUntil:'domcontentloaded',timeout:30000});assert.equal(res.status(),200,link);await page.waitForFunction(()=>window.draws>0&&document.querySelector('h1')?.textContent.trim(),{},{timeout:20000});assert.equal(await page.locator('input[type="radio"],[data-answer]').count(),0,link);assert.ok(await page.locator('canvas').isVisible(),link);
 if(link.includes('practice3d.html')){await page.waitForFunction(()=>document.querySelector('#object')?.options.length>0&&!document.querySelector('#action')?.disabled);const label=await page.locator('#action').textContent();if(/Inspect|Observe|Run|Read|Queue|Operate/i.test(label)){await page.locator('#action').click();await page.waitForFunction(()=>Number(document.querySelector('#progress').value)>0,{},{timeout:10000});}else{let d=await page.locator('#distance').textContent();await page.locator('[data-move="right"]').click({delay:100});await page.waitForFunction(d=>document.querySelector('#distance').textContent!==d,d,{timeout:10000});}}
 else if(link.includes('vehicle-practice')){await page.locator('#start').click();let k=link.includes('helicopter')?'KeyR':link.includes('aircraft')?'KeyR':'KeyW';await page.locator('#view').focus();await page.keyboard.down(k==='KeyR'?'r':'w');await page.waitForTimeout(1500);await page.keyboard.up(k==='KeyR'?'r':'w');await page.waitForFunction(()=>parseInt(document.querySelector('#time').textContent)>0,{},{timeout:10000});if(!link.includes('aircraft')&&!link.includes('helicopter'))assert(parseInt(await page.locator('#fourth').textContent())>0,link);if(link.includes('helicopter'))assert(parseInt(await page.locator('#second').textContent())>0,link);await page.locator('#pause').click();}
 else if(link.includes('engine-study'))await page.locator('[data-zone="core"]').click();else if(link.includes('preflight-study')){await page.locator('[data-region="wing"]').click();await page.locator('[data-mode="sample"]').click();assert.equal(await page.locator('[data-mode="sample"]').getAttribute('aria-pressed'),'true');}else if(link.includes('atc-replay'))await page.locator('#next').click();
 assert.deepEqual(errors,[],link);console.log('3D ACTION PASS',link);
 }
 if(!process.env.SIMULATOR_ORIGIN)await verifyGraphicsRecovery(context,origin,false);
 await page.close();await context.close();
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});let p=await mobile.newPage();await p.goto(origin+'/simulation-lab/vehicle-practice.html?vehicle=triples');await p.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('ready'));await p.locator('#start').tap();assert.ok(await p.locator('[data-key="KeyW"]').isVisible());assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);console.log('MOBILE TRUCK CONTROLS PASS');
 if(!process.env.SIMULATOR_ORIGIN){
  await mobile.addInitScript(()=>{
   window.draws=0;
   for(const method of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
    const original=WebGL2RenderingContext.prototype[method];
    WebGL2RenderingContext.prototype[method]=function(...args){window.draws++;return original.apply(this,args);};
   }
  });
  await verifyGraphicsRecovery(mobile,origin,true);
 }
 await mobile.close();
 if(process.env.SIMULATOR_ORIGIN){let page=await browser.newPage();await page.goto(origin+'/university-directory.html#labs');await page.waitForURL('**/simulation-lab/',{timeout:25000});await page.goto(origin+'/diesel',{waitUntil:'domcontentloaded'});assert.ok(await page.locator('#blueback-fleet-mode').isVisible());console.log('SCHOOL AND TRUCK GAME NAVIGATION PASS');}
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));}
