// Local-only browser gate; run school-simulators/build.mjs first. Never invokes production.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve('dist-school-preview/casino-floor');
const server=createServer(async(req,res)=>{try{const name=new URL(req.url,'http://localhost').pathname.split('/').pop();assert.match(name,/^(rotor-mechanics[\w.-]*|three\.module\.js)$/);const body=await readFile(resolve(root,name));res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html','content-security-policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:"}).end(body);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const url=origin+'/simulation-lab/rotor-mechanics.html';
let browser;
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [label,options] of [['desktop',{viewport:{width:1200,height:820}}],['mobile-reduced',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}]]){
  const ctx=await browser.newContext(options);await ctx.addInitScript(()=>{window.draws=0;for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const f=WebGL2RenderingContext.prototype[n];WebGL2RenderingContext.prototype[n]=function(...args){window.draws++;return f.apply(this,args)}}});
  const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url())});
  assert.equal((await p.goto(url)).status(),200);await p.waitForFunction(()=>window.draws>0);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.equal(await p.locator('#play').isDisabled(),label==='mobile-reduced');
  const set=async(id,v)=>{await p.locator(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},v);};
  await set('#collective',100);await p.waitForFunction(()=>document.querySelector('#mean').textContent==='12.0°');
  const pitches=()=>p.locator('td[id^=p]').allTextContents();
  assert.deepEqual(await pitches(),Array(4).fill('12.0°'));
  await set('#cyclicX',100);await p.waitForFunction(()=>document.querySelector('#p1').textContent==='18.9°');
  assert.deepEqual(await pitches(),['12.0°','18.9°','12.0°','5.5°']);
  for(const angle of [0,90,180,270]){await set('#phase',angle);await p.waitForFunction(a=>document.querySelector('#phaseValue').textContent===a+'.0°',angle);}
  assert.match(await p.locator('#taskStatus').textContent(),/Inspection complete/);
  for(const id of ['overhead','side','perspective']){const before=await p.evaluate(()=>window.draws);await p.locator('#'+id).click();await p.waitForFunction(v=>window.draws>v,before);}
  if(label==='desktop'){await p.locator('#play').click();const before=await p.locator('#phaseValue').textContent();await p.waitForFunction(v=>document.querySelector('#phaseValue').textContent!==v,before);await p.locator('#play').click();const paused=await p.locator('#phaseValue').textContent();await p.waitForTimeout(120);assert.equal(await p.locator('#phaseValue').textContent(),paused);}
  await p.locator('#reset').click();await p.waitForFunction(()=>document.querySelector('#mean').textContent==='6.0°');
  await p.locator('#phase').focus();await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>document.querySelector('#phaseValue').textContent==='1.0°');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS',label,'draws, controls, pitches, view, bounds, keyboard, reduced motion');await ctx.close();
 }
 const fallback=await browser.newContext();await fallback.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:f.call(this,type,...args)}});
 const p=await fallback.newPage();await p.goto(url);await p.waitForFunction(()=>document.querySelector('#mean').textContent==='6.0°');assert.match(await p.locator('#renderStatus').textContent(),/3D unavailable/);await p.locator('#next').click();await p.waitForFunction(()=>document.querySelector('#phaseValue').textContent==='15.0°');await fallback.close();console.log('PASS no-WebGL numerical fallback');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
