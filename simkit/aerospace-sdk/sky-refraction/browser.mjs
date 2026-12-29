import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../../engine/axiom/node_modules/playwright/index.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const three=resolve(here,'../../../engine/axiom/node_modules/three/build');
const files={'/':resolve(here,'fixture.html'),'/fixture.mjs':resolve(here,'fixture.mjs'),'/refraction.mjs':resolve(here,'refraction.mjs'),'/vendor/astronomia-refraction.mjs':resolve(here,'vendor/astronomia-refraction.mjs'),'/three.module.js':resolve(three,'three.module.js'),'/three.core.js':resolve(three,'three.core.js')};
const out=resolve(here,'../../../artifacts/sky-refraction');
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(req.method!=='GET'||!Object.hasOwn(files,path)){res.writeHead(404);return res.end();}
 try{const buf=await readFile(files[path]);res.writeHead(200,{'content-type':path==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8','cache-control':'no-store'});res.end(buf);}
 catch {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
let browser,results=[];
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [tier,viewport,touch,triangles] of [['high',{width:1000,height:720},false,48],['medium',{width:820,height:720},false,32],['mobile',{width:390,height:844},true,16]]){
  const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  try{
   const page=await ctx.newPage(),errors=[],outside=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{if(route.request().url().startsWith(origin+'/'))return route.continue();outside.push(route.request().url());return route.abort()});
   await page.goto(origin+'/?tier='+tier);
   await page.waitForFunction(()=>window.skyFixture?.webgl===true);
   const state=()=>page.evaluate(()=>window.skyFixture);
   const before=await state();assert.equal(before.three,'170');assert.equal(before.triangles,triangles);assert.equal(before.calls,2);assert.equal(before.lines,1);
   await page.screenshot({path:resolve(out,tier+'-before.png'),animations:'disabled'});
   const btn=page.getByRole('button',{name:'Refracted'});
   if(touch){await btn.tap()}else{await btn.focus();await page.keyboard.press('Enter')}
   await page.waitForFunction(()=>window.skyFixture?.mode==='refracted');
   const after=await state();
   assert.deepEqual(after.camera,before.camera);assert.deepEqual(after.projection,before.projection);assert.deepEqual(after.size,before.size);
   assert.equal(after.triangles,before.triangles);assert.equal(after.calls,before.calls);
   assert.ok(after.liftArcmin>28&&after.liftArcmin<30);assert.ok(after.pixel[1]<before.pixel[1]-10);
   assert.ok(Math.abs(after.pixel[0]-before.pixel[0])<1e-8);
   assert.equal(await btn.getAttribute('aria-pressed'),'true');
   await page.screenshot({path:resolve(out,tier+'-after.png'),animations:'disabled'});
   await page.getByLabel('True elevation').selectOption('1');
   await page.waitForFunction(()=>window.skyFixture?.trueAltitudeDeg===1);
   assert.ok((await state()).liftArcmin<after.liftArcmin);
   const airless=page.getByRole('button',{name:'Airless'});
   if(touch){await airless.tap()}else{await airless.focus();await page.keyboard.press('Space')}
   await page.waitForFunction(()=>window.skyFixture?.mode==='airless');
   const reset=await state();assert.equal(reset.displayAltitudeDeg,1);assert.equal(reset.liftArcmin,0);
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
   results.push({tier,viewport,touch,before,after,reset,errors,outside});
  }finally{await ctx.close()}
 }
 // No-WebGL fallback must retain both mode controls and numerical comparison.
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const page=await ctx.newPage();
  await page.addInitScript(()=>{const base=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /^webgl/.test(kind)||kind==='experimental-webgl'?null:base.call(this,kind,...args);}});
  await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  await page.goto(origin+'/?tier=mobile');await page.waitForFunction(()=>window.skyFixture?.webgl===false);
  assert.ok(await page.locator('#fallback').isVisible());
  await page.getByRole('button',{name:'Refracted'}).tap();
  assert.match(await page.locator('#reading').textContent(),/28\.98 arcmin/);
  results.push({fallback:true,after:await page.evaluate(()=>window.skyFixture)});
 }finally{await ctx.close()}
 console.log(JSON.stringify(results,null,2));
}finally{
 await writeFile(resolve(out,'results.json'),JSON.stringify(results,null,2)+'\n');
 if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
}
