// Use two independently assembled local school previews; no production calls.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const dirs={before:'baseline-preview',after:'dist-school-preview'},e=process.env.TUG_EVIDENCE||'tug-berth-evidence';
await mkdir(e,{recursive:true});
const server=createServer(async(req,res)=>{try{
 const [variant,room,file]=new URL(req.url,'http://localhost').pathname.split('/').filter(Boolean);
 assert.equal(room,'simulation-lab');assert(Object.hasOwn(dirs,variant));assert.match(file,/^[\w.-]+$/);
 const body=await readFile(resolve(dirs[variant],'casino-floor',file));res.writeHead(200,{'content-type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'}).end(body);
 }catch{res.writeHead(404).end('missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;
const shot=(p,name)=>p.screenshot({path:e+'/'+name+'.jpg',type:'jpeg',quality:82,fullPage:true});
const ready=p=>p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace ready'&&document.querySelector('#object').options.length>0);
const exported=async p=>{const event=p.waitForEvent('download');await p.locator('#export').click();return JSON.parse(await readFile(await (await event).path(),'utf8')).run;};
const raf=async p=>{let a=await p.evaluate(()=>new Promise(resolve=>{let a=[],last;function tick(t){if(last!==undefined)a.push(t-last);last=t;if(a.length<72)requestAnimationFrame(tick);else resolve(a.slice(12));}requestAnimationFrame(tick);}));a.sort((a,b)=>a-b);return {n:a.length,p50:a[Math.floor(.5*(a.length-1))],p95:a[Math.floor(.95*(a.length-1))],p99:a[Math.floor(.99*(a.length-1))]};};
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const mobile of [false,true]){
  const profile=mobile?'mobile':'desktop',viewport=mobile?{width:390,height:844}:{width:1280,height:800};
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',acceptDownloads:true});
  const page=await ctx.newPage(),errors=[],external=[];page.on('pageerror',x=>errors.push(x.message));page.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
  const navigate=async v=>{await page.goto(origin+'/'+v+'/simulation-lab/practice3d.html?lab=tugboat');await ready(page);};
  async function act(d,n=1){const b=page.locator('[data-move="'+d+'"]');for(let i=0;i<n;i++)mobile?await b.tap():await b.press('Enter');}
  const confirm=()=>page.locator('#action').click();
  const clearance=async()=>{await act('right',13);await act('north',4);assert.equal(await page.locator('#contacts').innerText(),'1');assert.match(await page.locator('#feedback').innerText(),/Hull clearance blocked by Buoy/);await page.locator('#reset').click();assert.equal(await page.locator('#contacts').innerText(),'0');};
  const route=async()=>{await act('north',13);await act('right',6);await confirm();assert.equal(await page.locator('#count').innerText(),'1 / 3');await act('north',9);await act('right',16);await confirm();assert.equal(await page.locator('#count').innerText(),'2 / 3');await act('right',6);await act('north',9);};
  const renderer=()=>page.evaluate(()=>{const c=document.querySelector('#view'),g=c.getContext('webgl2'),ext=g.getExtension('WEBGL_debug_renderer_info');return {name:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),width:c.width,height:c.height};});
  await navigate('before');await clearance();await route();await page.locator('#focus').click();await page.waitForTimeout(100);const beforeRaf=await raf(page);const wrongBefore=await exported(page);
  await confirm();assert.equal(await page.locator('#count').innerText(),'3 / 3');const baseline=await exported(page);assert(baseline.completed);
  await shot(page,profile+'-before-false-pass');
  await navigate('after');await clearance();await route();await page.locator('#focus').click();await page.waitForTimeout(100);const afterRaf=await raf(page);
  const gpu=await renderer(),wrong=await exported(page);assert.deepEqual(wrong,wrongBefore);
  assert.equal(await page.locator('#view').getAttribute('data-berth'),'adjust');
  await confirm();assert.equal(await page.locator('#count').innerText(),'2 / 3');assert.match(await page.locator('#feedback').innerText(),/bow/);assert.deepEqual(await exported(page),wrong);
  await shot(page,profile+'-after-held');
  await act('leftTurn',10);assert.equal(await page.locator('#view').getAttribute('data-berth'),'ready');assert.match(await page.locator('#system').innerText(),/READY/);
  // Move off alignment and restore it; confirm only when ready.
  await act('rightTurn',3);assert.equal(await page.locator('#view').getAttribute('data-berth'),'adjust');
  await act('leftTurn',3);assert.equal(await page.locator('#view').getAttribute('data-berth'),'ready');
  await confirm();const done=await exported(page);assert(done.completed);assert.equal(done.collisions,0);assert(done.actions.at(-1).berth.ready);
  assert.equal(await page.locator('#count').innerText(),'3 / 3');
  await shot(page,profile+'-after-aligned');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.locator('#reset').click();assert.equal(await page.locator('#count').innerText(),'0 / 3');assert.equal(await page.locator('#view').getAttribute('data-berth'),'approach');assert(await page.locator('#system').isHidden());
  let recovery='not tested';
  if(!mobile){
   await page.evaluate(()=>document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
   await page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('interrupted'));
   assert(await page.locator('#action').isDisabled());assert(await page.locator('[data-move="north"]').isDisabled());
   await page.reload();await ready(page);assert.equal(await page.locator('#count').innerText(),'0 / 3');recovery='loss disables; reload restores';
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({profile,browser:browser.version(),viewport,DPR:1,gpu,beforeRaf,afterRaf,baselineWrongHeading:baseline.objects.vehicle.heading,candidateBefore:wrong.objects.vehicle.heading,finalHeading:done.objects.vehicle.heading,finalBerth:done.actions.at(-1).berth,contact:done.collisions,rollback:true,legacyClearance:true,recovery,errors,external,reducedMotion:mobile}));
  await ctx.close();
 }
 const ctx=await browser.newContext();await ctx.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t.startsWith('webgl')||t==='experimental-webgl')return null;return g.apply(this,[t,...a]);};});
 const p=await ctx.newPage();await p.goto(origin+'/after/simulation-lab/practice3d.html?lab=tugboat');await p.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('unavailable')&&document.querySelector('#object').options.length>0);
 assert(await p.locator('#action').isDisabled());assert(await p.locator('[data-move="north"]').isDisabled());console.log(JSON.stringify({profile:'no-WebGL',disabled:true}));await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
