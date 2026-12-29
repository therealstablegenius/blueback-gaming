// Use two independently assembled local school previews; no production calls.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const dirs={before:'baseline-preview',after:'dist-school-preview'},e=process.env.TUG_EVIDENCE||'tug-bollard-evidence';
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
  const page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',x=>errors.push(x.message));
  await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();external.push(r.request().url());return r.abort();});
  async function navigate(v){await page.goto(origin+'/'+v+'/simulation-lab/practice3d.html?lab=tugboat');await ready(page);}
  async function act(d,n=1){const b=page.locator('[data-move="'+d+'"]');for(let i=0;i<n;i++)mobile?await b.tap():await b.press('Enter');}
  const approach=async()=>{await act('right',32);await act('north',14);await act('leftTurn',2);assert.equal(await page.locator('#contacts').innerText(),'0');};
  await navigate('before');await approach();
  const before=await exported(page),beforeRaf=await raf(page);
  assert(Math.abs(before.objects.vehicle.x-9.28)<1e-8);assert(Math.abs(before.objects.vehicle.z-.44)<1e-8);
  await act('leftTurn');const falsePass=await exported(page);
  assert.equal(falsePass.collisions,0);assert(Math.abs(falsePass.objects.vehicle.heading-.48)<1e-8);
  await page.locator('#focus').click();await shot(page,profile+'-before-bollard');
  await navigate('after');await approach();const original=await exported(page),afterRaf=await raf(page);
  assert.deepEqual(original,before);
  await act('leftTurn');assert.match(await page.locator('#feedback').innerText(),/East quay bollard/);
  const heldRun=await exported(page);assert.equal(heldRun.collisions,1);
  assert.deepEqual(heldRun.objects,original.objects);assert.equal(heldRun.distance,original.distance);assert.equal(heldRun.step,original.step);
  assert.equal(heldRun.actions.at(-1).boundary,'East quay bollard');
  await page.locator('#focus').click();await shot(page,profile+'-after-held');
  await act('rightTurn');await act('left');assert.equal(await page.locator('#contacts').innerText(),'1');
  await page.locator('#reset').click();assert.equal(await page.locator('#contacts').innerText(),'0');
  const legs=[[['north',13],['right',6]],[['north',9],['right',16]],[['right',6],['north',9]]];
  for(let i=0;i<legs.length;i++){for(const [d,n] of legs[i])await act(d,n);if(i===2)await act('leftTurn',10);await page.locator('#action').click();}
  const done=await exported(page);assert(done.completed);assert.equal(done.collisions,0);assert(done.actions.at(-1).berth.ready);
  await shot(page,profile+'-after-complete');
  const gpu=await page.evaluate(()=>{const c=document.querySelector('#view'),g=c.getContext('webgl2'),ext=g.getExtension('WEBGL_debug_renderer_info');return {name:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),width:c.width,height:c.height};});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({profile,browser:browser.version(),viewport,DPR:1,gpu,beforeRaf,afterRaf,baselineHeading:falsePass.objects.vehicle.heading,heldHeading:heldRun.objects.vehicle.heading,contact:heldRun.actions.at(-1),canonicalCompleted:done.completed,canonicalContacts:done.collisions,external,errors,reducedMotion:mobile}));
  await ctx.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
