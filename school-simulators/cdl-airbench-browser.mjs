import assert from 'node:assert/strict';
import {chromium} from 'playwright';import {createServer} from 'node:http';import {readFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import {handle} from './worker.mjs';
const root=resolve('dist-school-preview/casino-floor');const asset={fetch:async request=>{try{const name=new URL(request.url).pathname.split('/').pop();assert.match(name,/^[\w.-]+$/);const body=await readFile(resolve(root,name));return new Response(body,{headers:{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'}});}catch{return new Response('missing',{status:404});}}};
const server=createServer(async(req,res)=>{try{const out=await handle(new Request('http://localhost'+req.url,{method:req.method}),{ASSETS:asset});res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));}catch(e){res.writeHead(500).end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const dir=process.env.AIRBENCH_EVIDENCE||'airbench-evidence';await mkdir(dir,{recursive:true});let browser;
const ready=async p=>{await p.waitForFunction(()=>window.__airbenchQA?.().renders>2,{},{timeout:30000});};
function checkLinkage(q){
 assert.equal(q.feed.length,2);for(const f of q.feed){assert.equal(f.terminalInHousing,f.terminalVertices);assert(f.hoseInHousing>=11&&f.hoseInCollar>0&&f.collarInHousing>0,JSON.stringify(f));}
 const near=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} != ${b}`);
 const ends=([x,y,angle,l])=>[[x-Math.cos(angle)*l/2,y-Math.sin(angle)*l/2],[x+Math.cos(angle)*l/2,y+Math.sin(angle)*l/2]];
 for(let i=0;i<2;i++){const c=q.linkage[i],t=q.state.travel[i],r=ends(c.rocker),l=ends(c.coupler);
  near(c.rodLength,.9);near(c.rodX+c.rodLength/2,.4+.24*t);near(c.slideX,.4+.24*t);
  assert(c.rodX-c.rodLength/2<-.175);near(c.rocker[3],.2);near(c.coupler[3],.18);
  near(r[0][0],.54);near(r[0][1],-.20);near(l[0][0],c.slideX);near(l[0][1],0);
  for(let j=0;j<2;j++){near(r[1][j],c.elbow[j]);near(l[1][j],c.elbow[j]);}
 }
}
function stats(f){const a=f.slice(3).sort((x,y)=>x-y);return {samples:a.length,p50:a[Math.floor(.5*(a.length-1))],p95:a[Math.floor(.95*(a.length-1))],p99:a[Math.floor(.99*(a.length-1))]};}
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1,acceptDownloads:true});const p=await ctx.newPage();let errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
 await p.goto(origin+'/simulation-lab/practice3d.html?lab=cdl');await p.waitForSelector('canvas',{state:'visible'});await p.waitForFunction(()=>document.querySelector('#object')?.options.length>0);await p.screenshot({path:dir+'/prior-cdl-room.png',fullPage:true});await p.goto(origin+'/simulation-lab/');assert(await p.getByRole('link',{name:'Air circuit workshop'}).isVisible());assert.equal(await p.locator('a[href="/simulation-lab/practice3d.html?lab=cdl"]').count(),1);
 const response=await p.goto(origin+'/simulation-lab/cdl-airbench.html?qa=1');assert.equal(response.status(),200);assert.match(response.headers()['content-security-policy'],/default-src 'self'/);await ready(p);
 checkLinkage(await p.evaluate(()=>window.__airbenchQA()));await p.screenshot({path:dir+'/desktop-before.png',fullPage:true});const hit=await p.evaluate(()=>window.__airbenchQA().hitPoint);await p.mouse.click(hit.x,hit.y);assert.equal(await p.evaluate(()=>window.__airbenchQA().view),'a');await p.locator('[data-view=b]').click();assert.equal(await p.evaluate(()=>window.__airbenchQA().view),'b');
 await p.locator('[data-fault="1"]').click();await p.waitForFunction(()=>window.__airbenchQA().state.charge[1]<.64,{},{timeout:30000});
 let s=await p.evaluate(()=>window.__airbenchQA().state);assert.equal(s.charge[0],.85);assert(s.spring>.36);
 await p.locator('#pedal').focus();await p.keyboard.press('End');await p.waitForFunction(()=>window.__airbenchQA().state.travel[0]>.5,{},{timeout:30000});await p.locator('[data-view=actuator]').click();
 checkLinkage(await p.evaluate(()=>window.__airbenchQA()));await p.screenshot({path:dir+'/desktop-fault-actuator.png',fullPage:true});await p.locator('#release').click();await p.waitForFunction(()=>window.__airbenchQA().state.travel[0]<.12,{},{timeout:30000});
 await p.locator('#pause').click();s=await p.evaluate(()=>window.__airbenchQA().state);await p.waitForTimeout(350);assert.deepEqual(await p.evaluate(()=>window.__airbenchQA().state),s);
 const download=p.waitForEvent('download');await p.locator('#export').click();const d=await download;const data=JSON.parse(await readFile(await d.path(),'utf8'));assert.equal(data.units,'normalized');assert.equal(data.state.tick,s.tick);assert(Math.abs(data.imbalance[0])<1e-9);
 const contextSupported=await p.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2');const ext=gl?.getExtension('WEBGL_lose_context');if(!ext)return false;window.__airbenchTestLoss=ext;ext.loseContext();return true;});
 assert(contextSupported,'context loss extension required for gate');
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Graphics context lost.'));
 await p.waitForTimeout(250);assert.deepEqual(await p.evaluate(()=>window.__airbenchQA().state),s);
 const beforeRestore=await p.evaluate(()=>window.__airbenchQA().renders);
 await p.evaluate(()=>window.__airbenchTestLoss.restoreContext());
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Graphics restored.'));
 await p.waitForFunction(n=>window.__airbenchQA().renders>n,beforeRestore,{timeout:30000});
 assert.deepEqual(await p.evaluate(()=>window.__airbenchQA().state),s);checkLinkage(await p.evaluate(()=>window.__airbenchQA()));
 await p.locator('#reset').click();await p.waitForFunction(()=>window.__airbenchQA().state.fault===-1);await p.waitForFunction(()=>document.querySelector('#b').textContent==='85%');await p.locator('[data-view=overview]').click();
 const q=await p.evaluate(()=>window.__airbenchQA());assert(q.drawCalls>0&&q.triangles>0);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log(JSON.stringify({desktop:{browser:await browser.version(),three:q.three,renderer:q.renderer,drawCalls:q.drawCalls,triangles:q.triangles,frameIntervalsMs:stats(q.frames),viewport:'1280x900 DPR1'},checks:'menu/link, CSP, real WebGL, isolated fault A/B, keyboard slider, 3D picking, camera, release, pause, export, reset, no external requests or page errors'}));await ctx.close();
 const mobile=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'});const m=await mobile.newPage();const merr=[];m.on('pageerror',e=>merr.push(e.message));await m.goto(origin+'/simulation-lab/cdl-airbench.html?qa=1');await ready(m);assert(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert(await m.evaluate(()=>window.__airbenchQA().paused&&window.__airbenchQA().state.tick===0));await m.locator('#pause').tap();await m.locator('[data-view=a]').tap();assert.equal(await m.evaluate(()=>window.__airbenchQA().view),'a');await m.locator('[data-fault="0"]').tap();await m.waitForFunction(()=>window.__airbenchQA().state.charge[0]<.75,{},{timeout:30000});assert.equal(await m.evaluate(()=>window.__airbenchQA().state.charge[1]),.85);await m.screenshot({path:dir+'/mobile-fault.png',fullPage:true});const mq=await m.evaluate(()=>window.__airbenchQA());checkLinkage(mq);assert.deepEqual(merr,[]);console.log(JSON.stringify({mobile:{viewport:'390x844 DPR2, renderer capped DPR1.5, touch emulation',drawCalls:mq.drawCalls,triangles:mq.triangles,frameIntervalsMs:stats(mq.frames)},checks:'no horizontal overflow, reduced motion starts paused, touch resume/focus/fault'}));await mobile.close();
 const fallback=await browser.newContext();await fallback.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:f.call(this,type,...args);};});const f=await fallback.newPage();await f.goto(origin+'/simulation-lab/cdl-airbench.html');await f.waitForFunction(()=>document.querySelector('#fallback').textContent.includes('unavailable'));assert(await f.locator('#supply').isDisabled());assert(await f.locator('#pedal').isDisabled());console.log('PASS: no-WebGL safe blocked controls and visible local fallback');await fallback.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
