// Build the parent into baseline-preview, candidate into dist-school-preview.
// Local static server serves exactly these preview outputs, no deploy.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const variants={before:'baseline-preview',after:'dist-school-preview'},dir=process.env.FORK_EVIDENCE||'forklift-sweep-evidence';
await mkdir(dir,{recursive:true});
const server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,'http://localhost').pathname.split('/').filter(Boolean);
 const [variant,room,file]=path;assert.equal(room,'simulation-lab');assert(Object.hasOwn(variants,variant));assert.match(file,/^[\w.-]+$/);
 const body=await readFile(resolve(variants[variant],'casino-floor',file));
 res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'}).end(body);
 }catch{res.writeHead(404).end('missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;
const ready=p=>p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace ready'&&document.querySelector('#object').options.length>0);
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:84,fullPage:true});
const summary=a=>{a.sort((x,y)=>x-y);return {n:a.length,p50:a[Math.floor(.5*(a.length-1))],p95:a[Math.floor(.95*(a.length-1))],p99:a[Math.floor(.99*(a.length-1))]};};
const raf=p=>p.evaluate(()=>new Promise(resolve=>{let a=[],prev;function f(t){if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else resolve(a);}requestAnimationFrame(f);}));
const exportRun=async p=>{const dl=p.waitForEvent('download');await p.locator('#export').click();return JSON.parse(await readFile(await (await dl).path(),'utf8')).run;};
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const mobile of [false,true]){
  const profile=mobile?'mobile':'desktop',viewport=mobile?{width:390,height:844}:{width:1280,height:800};
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',acceptDownloads:true});
  const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
  const act=async(dir,n=1)=>{const b=p.locator('[data-move="'+dir+'"]');for(let i=0;i<n;i++)mobile?await b.tap():await b.press('Enter');};
  const action=()=>p.locator('#action').click();
  const pickup=async()=>{await act('forward',21);await action();assert.equal(await p.locator('#count').innerText(),'1 / 3');await act('up',3);};
  const toBarrier=async()=>{await pickup();await act('back',6);await act('rightTurn',10);await act('forward',9);await act('rightTurn',10);await act('forward',1);};
  async function enter(variant){
   await p.goto(origin+'/'+variant+'/simulation-lab/practice3d.html?lab=forklift');await ready(p);
   assert.equal(await p.locator('#view').getAttribute('data-clearance'),null);
   await p.getByRole('link',{name:'Pallet lift exercise'}).click();await ready(p);
   await p.waitForFunction(()=>document.querySelector('#view').dataset.forkHeight==='0.180');
  }
  await enter('before');
  const renderer=await p.locator('#view').evaluate(c=>{const gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return {name:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unavailable',width:c.width,height:c.height};});
  const baselineRaf=summary(await raf(p));await toBarrier();
  const oldBefore=await exportRun(p);await act('forward');const oldAfter=await exportRun(p);
  assert.equal(oldAfter.collisions,0);assert(oldAfter.distance>oldBefore.distance);await p.locator('#focus').click();await p.evaluate(()=>scrollTo(0,0));await shot(p,profile+'-before-missed');
  await enter('after');const candidateRaf=summary(await raf(p));await toBarrier();
  const held=await exportRun(p);await act('forward');const blocked=await exportRun(p);
  assert.equal(blocked.clearance.state,'CONTACT');assert.equal(blocked.clearance.part,'cargo');assert.equal(blocked.clearance.fixture,'barrier');
  assert.deepEqual(blocked.objects,held.objects);assert.equal(blocked.distance,held.distance);assert.equal(blocked.step,held.step);assert.equal(blocked.collisions,held.collisions+1);
  assert.equal(await p.locator('#view').getAttribute('data-clearance-witness'),'true');assert.match(await p.locator('#feedback').innerText(),/Previous pose held/);
  await p.locator('#focus').click();await p.evaluate(()=>scrollTo(0,0));await shot(p,profile+'-after-blocked');
  await act('back');assert.equal(await p.locator('#view').getAttribute('data-clearance'),'CLEAR');assert.equal(await p.locator('#view').getAttribute('data-clearance-witness'),'false');
  await p.locator('#reset').click();assert.equal(await p.locator('#count').innerText(),'0 / 3');
  await pickup();await act('back',6);await act('rightTurn',10);await act('forward',22);await act('leftTurn',10);await act('forward',7);
  await action();assert.equal(await p.locator('#count').innerText(),'1 / 3');await act('down',3);await action();assert.equal(await p.locator('#count').innerText(),'2 / 3');
  await act('back',19);await action();assert.equal(await p.locator('#count').innerText(),'3 / 3');assert((await exportRun(p)).completed);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  let contextRecovery='not tested';
  if(!mobile){const has=await p.evaluate(()=>{const e=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');if(!e)return false;e.loseContext();return true;});
   if(has){await p.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('interrupted'));assert(await p.locator('#action').isDisabled());await p.reload();await ready(p);assert.equal(await p.locator('#count').innerText(),'0 / 3');contextRecovery='loss disables actions; reload resets';}}
  console.log(JSON.stringify({profile,browser:browser.version(),viewport,DPR:1,renderer,baselineRaf,candidateRaf,baselineMoved:oldAfter.distance-oldBefore.distance,heldDistance:held.distance,afterDistance:blocked.distance,contact:blocked.clearance,clearanceRestored:true,wholeRouteCompleted:true,reducedMotion:mobile,contextRecovery,errors,external}));
  await ctx.close();
 }
 const ctx=await browser.newContext();await ctx.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /^webgl/.test(t)?null:orig.call(this,t,...a);};});
 const p=await ctx.newPage();await p.goto(origin+'/after/simulation-lab/practice3d.html?lab=forklift&exercise=lift');await p.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('unavailable'));assert(await p.locator('#action').isDisabled());console.log(JSON.stringify({profile:'no-WebGL',actionDisabled:true}));await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
