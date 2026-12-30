// Exact workshop assets served by an intercepted synthetic school-only origin.
// No production requests. Run with CHROMIUM_PATH to select a local Chromium.
// On the historical unmodified CSS, EXPECT_FALLBACK_RED=1 confirms the regression.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const root=new URL('./',import.meta.url);
const origin='https://school-preview.invalid',entry=origin+'/simulation-lab/engine-workshop.html';
const built=new URL('../../dist-school-preview/casino-floor/',root);
const files=new Set(['index.html','laboratory.css','engine-workshop.html','engine-workshop.css','engine-workshop.js','engine-workshop-core.js','engine-workshop-model.js','three.module.js']);
const mime=name=>name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':'text/javascript';
const injection=()=>{
 window.injectDrawFailure=false;window.injectedDrawFailures=0;
 for(const ctor of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
  if(!ctor)continue;
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   const orig=ctor.prototype[name];if(typeof orig!=='function')continue;
   ctor.prototype[name]=function(...args){if(window.injectDrawFailure){window.injectDrawFailure=false;window.injectedDrawFailures++;throw Error('synthetic-scoped-draw-failure');}return orig.apply(this,args);};
  }
 }
};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 for(const mobile of [false,true]){
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'});
  const errors=[],blocked=[]; await ctx.addInitScript(injection);
  await ctx.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url()),name=u.pathname.split('/').at(-1);
   if(u.origin!==origin||u.pathname!=='/simulation-lab/'+name||r.method()!=='GET'||!files.has(name)){blocked.push(r.url());return route.abort();}
   let body;if(process.env.CHECK_BUILT_GALLERY==='1'){body=readFileSync(new URL(name,built));}else if(name==='three.module.js'){body=readFileSync(require.resolve('three'));}else body=readFileSync(new URL(name,root));
   await route.fulfill({status:200,contentType:mime(name),body});
  });
  const page=await ctx.newPage();page.on('pageerror',err=>errors.push(err.message));page.setDefaultTimeout(45000);
  if(process.env.CHECK_BUILT_GALLERY==='1'){
   await page.goto(origin+'/simulation-lab/index.html');
   const card=page.getByRole('link',{name:'Aircraft engine cutaway workshop'});
   assert.equal(await card.count(),1);assert.equal(await card.getAttribute('href'),'/simulation-lab/engine-workshop.html');
   if(mobile)await card.tap();else{await card.focus();await page.keyboard.press('Enter');}
   await page.waitForURL(entry);console.log('PASS '+(mobile?'390px touch':'desktop keyboard')+': gallery card opens the independent engine workshop.');
  }else await page.goto(entry);
  await page.waitForFunction(()=>document.querySelector('#graphics').textContent.startsWith('3D ready')&&+document.querySelector('#view').dataset.triangles>0);
  const press=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
  const snap=()=>page.evaluate(()=>{const v=document.querySelector('#view').dataset;return {core:document.querySelector('#core').value,fan:document.querySelector('#fan').value,indicator:document.querySelector('#indicator').value,pose:[v.fanAngle,v.coreAngle,v.coreDialAngle,v.indicatorDialAngle],triangles:+v.triangles};});
  if(mobile)await press('[data-spool="core"][data-dir="-1"]');else{await page.locator('#view').focus();await page.keyboard.press('KeyJ');}
  await press('[data-spool="fan"][data-dir="1"]');await press('#fault');await page.selectOption('#camera','dial');
  const before=await snap();assert.equal(before.core,'345°');assert.equal(before.fan,'15°');assert.equal(before.indicator,'15°');assert(before.triangles>0);
  await page.evaluate(()=>window.injectDrawFailure=true);
  await press('[data-spool="core"][data-dir="1"]');
  assert.equal(await page.evaluate(()=>window.injectedDrawFailures),1);assert.deepEqual(await snap(),before);
  assert(await page.locator('#fault').isDisabled());assert(await page.locator('#reset').isDisabled());assert(await page.locator('#camera').isDisabled());
  assert.match(await page.locator('#graphics').textContent(),/paused/);assert(await page.locator('#fallback').isVisible());
  if(process.env.EXPECT_FALLBACK_RED==='1'){
   assert.equal(await page.locator('#view').isHidden(),false,'historical regression must reproduce');console.log('EXPECTED RED '+(mobile?'390px touch':'desktop')+': hidden attribute set, but failed canvas remains visible because CSS display:block overrides hidden UA style; state uncredited.');
  }else{
   assert(await page.locator('#view').isHidden(),'failed canvas must be actually hidden, not just marked hidden');
   await page.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2');window.syntheticContextLoss=gl.getExtension('WEBGL_lose_context');assertAvailable(window.syntheticContextLoss);window.syntheticContextLoss.loseContext();function assertAvailable(x){if(!x)throw Error('loss extension unavailable');}});
   await page.waitForFunction(()=>document.querySelector('#view').getContext('webgl2').isContextLost());
   await page.waitForTimeout(200);await page.evaluate(()=>window.syntheticContextLoss.restoreContext());
   await page.waitForFunction(()=>document.querySelector('#graphics').textContent.startsWith('3D ready'));
   assert(await page.locator('#view').isVisible());assert(await page.locator('#fallback').isHidden());assert.deepEqual(await snap(),before);
   await press('[data-spool="core"][data-dir="1"]');assert.equal((await snap()).core,'0°');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'reflow');
   console.log('PASS '+(mobile?'390px touch + reduced motion':'desktop keyboard/click')+': actual WebGL draw fault hides failed canvas, blocks commands, displays fallback; actual context loss/restoration redraws original committed state, then indexing succeeds.');
  }
  assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);await ctx.close();
 }
}finally{await browser.close();}
