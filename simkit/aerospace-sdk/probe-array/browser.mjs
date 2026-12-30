import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../../engine/axiom/node_modules/playwright/index.mjs';
import {arrayPlan} from './array.mjs';
const here=dirname(fileURLToPath(import.meta.url)),three=resolve(here,'../../../engine/axiom/node_modules/three/build');
const files={'/probe-array/':resolve(here,'fixture.html'),'/probe-array/fixture.mjs':resolve(here,'fixture.mjs'),'/probe-array/array.mjs':resolve(here,'array.mjs'),'/orbital-light/eclipse.mjs':resolve(here,'../orbital-light/eclipse.mjs'),'/orbital-light/vendor/astronomy-engine-disc.mjs':resolve(here,'../orbital-light/vendor/astronomy-engine-disc.mjs'),'/probe-array/three.module.js':resolve(three,'three.module.js'),'/probe-array/three.core.js':resolve(three,'three.core.js')};
const out=resolve(here,'../../../artifacts/probe-array');await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(req.method!=='GET'||!Object.hasOwn(files,path)){res.writeHead(404);return res.end()}
 try{const buf=await readFile(files[path]);res.writeHead(200,{'content-type':path.endsWith('/')?'text/html; charset=utf-8':'text/javascript; charset=utf-8','cache-control':'no-store'});res.end(buf)}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser,results=[];
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [tier,viewport,touch,baselineTriangles] of [['high',{width:1000,height:720},false,348],['medium',{width:820,height:720},false,252],['mobile',{width:390,height:844},true,204]]){
  const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  try{
   const page=await ctx.newPage(),errors=[],outside=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();outside.push(r.request().url());return r.abort()});
   await page.goto(origin+'/probe-array/?tier='+tier);await page.waitForFunction(()=>window.probeArrayFixture?.webgl===true);
   const state=()=>page.evaluate(()=>window.probeArrayFixture);const snap=name=>page.locator('#stage').screenshot({path:resolve(out,tier+'-'+name+'.png'),animations:'disabled'});
   const press=async name=>{const b=page.getByRole('button',{name});if(touch)await b.tap();else{await b.focus();await page.keyboard.press('Enter')}};
   const fit=v=>{assert.ok(v.bounds.maxX>v.bounds.minX&&v.bounds.maxY>v.bounds.minY);
    assert.ok(v.bounds.minX>=12&&v.bounds.maxX<=v.size[0]-13&&v.bounds.minY>=12&&v.bounds.maxY<=v.size[1]-13,JSON.stringify(v.bounds))};
   const before=await state();fit(before);assert.equal(before.three,'170');assert.equal(before.triangles,baselineTriangles);assert.equal(before.calls,14);assert.equal(before.fraction,1);await snap('before');
   await press('Cell array');await page.waitForFunction(()=>window.probeArrayFixture?.mode==='cells');const after=await state();fit(after);
   assert.equal(after.zoom,before.zoom);assert.deepEqual(after.camera,before.camera);assert.deepEqual(after.projection,before.projection);assert.deepEqual(after.size,before.size);
   const plan=arrayPlan(tier);assert.equal(after.triangles-before.triangles,plan.additionalTriangles);assert.equal(after.calls-before.calls,plan.additionalDrawCalls);
   assert.equal(after.cellCount,64);assert.notEqual(after.hash,before.hash);await snap('after');
   await page.getByLabel('Lighting').selectOption('5.739');await page.waitForFunction(()=>window.probeArrayFixture?.degrees===5.739);const partial=await state();assert.ok(partial.fraction>.49&&partial.fraction<.51);assert.notEqual(partial.hash,after.hash);
   await page.getByLabel('Lighting').selectOption('0');await page.waitForFunction(()=>window.probeArrayFixture?.degrees===0);assert.equal((await state()).fraction,0);
   await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');window.loss=gl.getExtension('WEBGL_lose_context');if(!window.loss)throw new Error('context loss unavailable');window.loss.loseContext()});
   await page.waitForFunction(()=>window.probeArrayFixture?.graphics==='lost');assert.equal(await page.locator('#fallback').isVisible(),true);assert.equal((await state()).cellCount,64);
   await page.getByLabel('Lighting').selectOption('10');await page.evaluate(()=>window.loss.restoreContext());await page.waitForFunction(()=>window.probeArrayFixture?.graphics==='ready');
   const restored=await state();assert.equal(restored.hash,after.hash);assert.equal(restored.triangles,after.triangles);await snap('restored');
   await press('Plain panels');await page.waitForFunction(()=>window.probeArrayFixture?.mode==='plain');assert.equal((await state()).hash,before.hash);
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);results.push({tier,viewport,touch,before,after,partial,restored,errors,outside});
  }finally{await ctx.close()}
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const page=await ctx.newPage();await page.addInitScript(()=>{const base=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return /^webgl/.test(k)?null:base.call(this,k,...args)}});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());await page.goto(origin+'/probe-array/?tier=mobile');await page.waitForFunction(()=>window.probeArrayFixture?.webgl===false);
  await page.getByRole('button',{name:'Cell array'}).tap();assert.match(await page.locator('#reading').textContent(),/64 illustrative cells/);assert.ok(await page.locator('#fallback').isVisible());results.push({fallback:await page.evaluate(()=>window.probeArrayFixture)});
 }finally{await ctx.close()}
 console.log(JSON.stringify(results,null,2));
}finally{await writeFile(resolve(out,'results.json'),JSON.stringify(results,null,2)+'\n');if(browser)await browser.close();await new Promise(r=>server.close(r))}
