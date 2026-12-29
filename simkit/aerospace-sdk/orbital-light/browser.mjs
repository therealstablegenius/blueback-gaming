import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../../engine/axiom/node_modules/playwright/index.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const three=resolve(here,'../../../engine/axiom/node_modules/three/build');
const files={'/':resolve(here,'fixture.html'),'/fixture.mjs':resolve(here,'fixture.mjs'),'/eclipse.mjs':resolve(here,'eclipse.mjs'),'/vendor/astronomy-engine-disc.mjs':resolve(here,'vendor/astronomy-engine-disc.mjs'),'/three.module.js':resolve(three,'three.module.js'),'/three.core.js':resolve(three,'three.core.js')};
const root=resolve(here,'../../..');
const baselineRef='cb2dcdb158c372454935b9ec46482c32e740c971';
const baseline=Object.fromEntries(['fixture.html','fixture.mjs'].map(name=>[name,
 execFileSync('git',['show',`${baselineRef}:simkit/aerospace-sdk/orbital-light/${name}`],{cwd:root})]));
const out=resolve(here,'../../../artifacts/orbit-light');await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 let path=new URL(req.url,'http://127.0.0.1').pathname;
 const isBaseline=path.startsWith('/baseline/');
 if(isBaseline) path=path.slice('/baseline'.length);
 const name=path==='/'?'fixture.html':path.slice(1);
 if(req.method!=='GET'||!Object.hasOwn(files,path)){res.writeHead(404);return res.end()}
 try{const buf=isBaseline&&Object.hasOwn(baseline,name)?baseline[name]:await readFile(files[path]);res.writeHead(200,{'content-type':path==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8','cache-control':'no-store'});res.end(buf)}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;let browser,results=[];
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 // Exact immutable baseline, same browser/scene: a lost context leaves the
 // fixture claiming WebGL is available, even after a numeric interaction.
 for(const [tier,viewport,touch] of [['high',{width:1000,height:720},false],['medium',{width:820,height:720},false],['mobile',{width:390,height:844},true]]){
  const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  try{
   const page=await ctx.newPage(),errors=[],outside=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{if(route.request().url().startsWith(origin+'/'))return route.continue();outside.push(route.request().url());return route.abort()});
   await page.goto(origin+'/baseline/?tier='+tier);
   await page.waitForFunction(()=>window.orbitLightFixture?.webgl===true);
   await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');
    if(!ext)throw new Error('WEBGL_lose_context unavailable');ext.loseContext()});
   await page.waitForFunction(()=>document.querySelector('canvas').getContext('webgl2').isContextLost());
   const oldBtn=page.getByRole('button',{name:'Disc attenuated'});
   if(touch)await oldBtn.tap();else{await oldBtn.focus();await page.keyboard.press('Enter')}
   await page.waitForFunction(()=>window.orbitLightFixture?.mode==='attenuated');
   const baselineLost=await page.evaluate(()=>({state:window.orbitLightFixture,fallback:!document.getElementById('fallback').hidden}));
   assert.equal(baselineLost.state.webgl,true);assert.equal(baselineLost.fallback,false);
   await page.screenshot({path:resolve(out,tier+'-baseline-lost.png'),animations:'disabled'});
   await page.goto(origin+'/?tier='+tier);await page.waitForFunction(()=>window.orbitLightFixture?.webgl===true);
   const state=()=>page.evaluate(()=>window.orbitLightFixture);
   const before=await state();assert.equal(before.three,'170');assert.equal(before.fraction,1);
   assert.ok(before.triangles>0&&before.calls>0);
   await page.screenshot({path:resolve(out,tier+'-before.png'),animations:'disabled'});
   const afterBtn=page.getByRole('button',{name:'Disc attenuated'});
   if(touch)await afterBtn.tap();else{await afterBtn.focus();await page.keyboard.press('Enter')}
   await page.waitForFunction(()=>window.orbitLightFixture?.mode==='attenuated');
   const after=await state();
   assert.deepEqual(after.camera,before.camera);assert.deepEqual(after.projection,before.projection);assert.deepEqual(after.size,before.size);
   assert.equal(after.triangles,before.triangles);assert.equal(after.calls,before.calls);
   assert.ok(after.fraction>.49&&after.fraction<.51);assert.ok(after.meanLuma<before.meanLuma);
   assert.equal(await afterBtn.getAttribute('aria-pressed'),'true');
   await page.screenshot({path:resolve(out,tier+'-after.png'),animations:'disabled'});
   await page.getByLabel('Geometry').selectOption('0');
   await page.waitForFunction(()=>window.orbitLightFixture?.degrees===0);
   const umbra=await state();assert.equal(umbra.fraction,0);assert.equal(umbra.light,0);assert.ok(umbra.meanLuma<after.meanLuma);
   await page.getByLabel('Geometry').selectOption('10');
   await page.waitForFunction(()=>window.orbitLightFixture?.degrees===10);
   const clear=await state();assert.equal(clear.fraction,1);assert.equal(clear.meanLuma,before.meanLuma);
   const reset=page.getByRole('button',{name:'Unattenuated'});
   if(touch)await reset.tap();else{await reset.focus();await page.keyboard.press('Space')}
   await page.waitForFunction(()=>window.orbitLightFixture?.mode==='unattenuated');
   // Lose context after normal gameplay-style interaction; the numerical
   // comparator must remain usable and the selected geometry must survive.
   await page.getByLabel('Geometry').selectOption('5.739');
   if(touch)await afterBtn.tap();else{await afterBtn.focus();await page.keyboard.press('Enter')}
   await page.waitForFunction(()=>window.orbitLightFixture?.mode==='attenuated'&&window.orbitLightFixture?.degrees===5.739);
   const preLoss=await state();
   await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');
    window.fixtureLossExtension=gl.getExtension('WEBGL_lose_context');
    if(!window.fixtureLossExtension)throw new Error('WEBGL_lose_context unavailable');window.fixtureLossExtension.loseContext()});
   await page.waitForFunction(()=>window.orbitLightFixture?.graphics==='lost');
   const display=await page.evaluate(()=>{const c=document.querySelector('canvas'),f=document.getElementById('fallback');
    return {canvasHidden:c.hidden,canvasDisplay:getComputedStyle(c).display,fallbackHidden:f.hidden,fallbackDisplay:getComputedStyle(f).display}});
   console.log(tier+' context loss presentation '+JSON.stringify(display));
   await page.screenshot({path:resolve(out,tier+'-candidate-lost.png'),animations:'disabled'});
   assert.equal(display.canvasHidden,true);assert.equal(display.canvasDisplay,'none');assert.equal(display.fallbackHidden,false);
   assert.equal(await page.locator('canvas').isVisible(),false);assert.equal(await page.locator('#fallback').isVisible(),true);
   const lost=await state();assert.equal(lost.webgl,false);assert.equal(lost.fraction,preLoss.fraction);assert.ok(!Object.hasOwn(lost,'meanLuma'));
   await page.getByLabel('Geometry').selectOption('0');
   await page.waitForFunction(()=>window.orbitLightFixture?.degrees===0);
   assert.equal((await state()).fraction,0);
   assert.match(await page.locator('#reading').textContent(),/0\.00%/);
   await page.evaluate(()=>window.fixtureLossExtension.restoreContext());
   await page.waitForFunction(()=>window.orbitLightFixture?.graphics==='ready');
   const recovered=await state();assert.equal(recovered.mode,'attenuated');assert.equal(recovered.degrees,0);assert.equal(recovered.light,0);
   assert.deepEqual(recovered.camera,preLoss.camera);assert.deepEqual(recovered.projection,preLoss.projection);
   assert.deepEqual(recovered.size,preLoss.size);assert.equal(recovered.triangles,preLoss.triangles);
   assert.equal(recovered.calls,preLoss.calls);assert.equal(await page.locator('#fallback').isVisible(),false);
   await page.getByLabel('Geometry').selectOption('5.739');
   await page.waitForFunction(()=>window.orbitLightFixture?.degrees===5.739);
   const recoveredPartial=await state();assert.equal(recoveredPartial.fraction,preLoss.fraction);
   assert.ok(Math.abs(recoveredPartial.meanLuma-preLoss.meanLuma)<.01);
   await page.screenshot({path:resolve(out,tier+'-candidate-restored.png'),animations:'disabled'});
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
   results.push({tier,viewport,touch,before,after,umbra,clear,baselineLost,preLoss,lost,recovered,recoveredPartial,errors,outside});
  }finally{await ctx.close()}
 }
 assert.ok(results[0].before.triangles>results[1].before.triangles&&results[1].before.triangles>results[2].before.triangles);
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const p=await ctx.newPage();await p.addInitScript(()=>{const base=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return /^webgl/.test(k)||k==='experimental-webgl'?null:base.call(this,k,...args)}});
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await p.goto(origin+'/?tier=mobile');await p.waitForFunction(()=>window.orbitLightFixture?.webgl===false);
  assert.ok(await p.locator('#fallback').isVisible());await p.getByRole('button',{name:'Disc attenuated'}).tap();
  assert.match(await p.locator('#reading').textContent(),/50\.45%/);
  results.push({fallback:true,state:await p.evaluate(()=>window.orbitLightFixture)});
 }finally{await ctx.close()}
 console.log(JSON.stringify(results,null,2));
}finally{
 await writeFile(resolve(out,'results.json'),JSON.stringify(results,null,2)+'\n');
 if(browser)await browser.close();await new Promise(r=>server.close(r));
}