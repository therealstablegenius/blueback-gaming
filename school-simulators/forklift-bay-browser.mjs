import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const root=resolve('dist-school-preview/casino-floor'), mime={js:'text/javascript',css:'text/css',html:'text/html'};
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;assert(p.startsWith('/simulation-lab/'));const n=p.slice('/simulation-lab/'.length)||'index.html';const file=resolve(root,n);assert(file.startsWith(root+sep));res.writeHead(200,{'content-type':mime[n.split('.').pop()]||'application/octet-stream','content-security-policy':"default-src 'self';script-src 'self' 'wasm-unsafe-eval';style-src 'self';img-src 'self' data: blob:;connect-src 'self';media-src 'self' blob:"});res.end(await readFile(file));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
await mkdir('forklift-qa-evidence',{recursive:true});
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const mobile of [false,true]){
  const kind=mobile?'touch':'keyboard';let context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1140,height:800},hasTouch:mobile,isMobile:mobile,acceptDownloads:true,serviceWorkers:'block'});
  await context.addInitScript(()=>{window.draws=0;for(const c of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(c)for(const k of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){const f=c.prototype[k];if(f)c.prototype[k]=function(...args){window.draws++;return f.apply(this,args)}}});
  // Chrome can limit repeated automatic downloads from a single document.
  // Preserve the real export handler for every snapshot: observe the exact
  // Blob it emits, but exercise the browser's OS-facing download only once
  // per context. This harness does not access or mutate application state.
  await context.addInitScript(()=>{
   const originalCreate=URL.createObjectURL, originalClick=HTMLAnchorElement.prototype.click, blobs=new Map();
   window.forkliftQACaptureCount=0;window.forkliftQARealDownload=false;
   URL.createObjectURL=function(blob){const u=originalCreate.call(this,blob);if(blob instanceof Blob&&blob.type==='application/json')blobs.set(u,blob);return u;};
   HTMLAnchorElement.prototype.click=function(){
    if(this.download==='blueback-forklift-practice.json'&&blobs.has(this.href)){
     window.forkliftQACaptureCount++;window.forkliftQAExportText=blobs.get(this.href).text();blobs.delete(this.href);
     if(!window.forkliftQARealDownload)return;
    }
    return originalClick.call(this);
   };
  });
  const remote=[],errors=[];await context.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();remote.push(r.request().url());return r.abort()});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/simulation-lab/');await page.getByRole('link',{name:/Forklift academy/}).click();await page.waitForFunction(()=>window.draws>0&&document.querySelector('#graphics')?.textContent==='3D workspace ready');
  assert.equal(await page.locator('input[type=radio],[data-answer]').count(),0);assert(await page.locator('canvas').isVisible());
  const press=async loc=>mobile?loc.tap():loc.press('Enter');
  const exportRun=async(realDownload=false)=>{
   const before=await page.evaluate(real=>{window.forkliftQARealDownload=real;return window.forkliftQACaptureCount;},realDownload);
   const pending=realDownload?page.waitForEvent('download'):null;
   await press(page.locator('#export'));
   await page.waitForFunction(n=>window.forkliftQACaptureCount===n+1,before,{timeout:10000});
   const raw=await page.evaluate(()=>window.forkliftQAExportText),body=JSON.parse(raw);
   if(pending){const download=await pending;assert.equal(download.suggestedFilename(),'blueback-forklift-practice.json');assert.equal(await readFile(await download.path(),'utf8'),raw);}
   assert(body.trainingOnly);assert.equal(body.lab,'forklift');assert.equal(body.ledger,undefined);assert.equal(body.paper,null);return body.run;
  };
  const progress=()=>page.locator('#progress').evaluate(el=>Number(el.value));
  const move=async(dir,n)=>{for(let i=0;i<n;i++)await press(page.locator('[data-move="'+dir+'"]'))};
  const moveAxis=async(axis,target)=>{for(let i=0;i<10;i++){const r=await exportRun(),d=target-r.objects.vehicle[axis];if(Math.abs(d)<=.45)return r;const dir=axis==='x'?(d>0?'right':'left'):(d>0?'south':'north');await move(dir,Math.max(1,Math.min(24,Math.round(Math.abs(d)/.54))));}throw Error('Movement did not converge '+axis+' '+target)};
  const perform=()=>press(page.locator('#action'));
  await moveAxis('z',-5);await moveAxis('x',-5);await perform();assert.equal(await progress(),1);
  await moveAxis('z',-2.5);let before=await exportRun();await perform();assert.equal(await progress(),1);assert.deepEqual(await exportRun(),before);
  await moveAxis('z',-5);await perform();assert.equal(await progress(),2);await moveAxis('x',7);await perform();assert.equal(await progress(),3);
  await moveAxis('z',-2.5);before=await exportRun();await perform();assert.equal(await progress(),3);assert.deepEqual(await exportRun(),before);
  await moveAxis('z',-5);await perform();assert.equal(await progress(),4);const stored=(await exportRun()).objects.pallet;assert(stored.placed);assert(Math.hypot(stored.x-7,stored.z+5)<=1.5);
  await moveAxis('z',7);await moveAxis('x',8);await perform();assert.equal(await progress(),5);const final=await exportRun(true);assert(final.completed);assert.deepEqual(final.objects.pallet,stored);assert.equal(final.cargo,null);
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);assert.equal(await page.evaluate(()=>localStorage.length),0);assert.equal(await page.evaluate(()=>sessionStorage.length),0);
  await page.screenshot({path:'forklift-qa-evidence/'+kind+'.png'});await press(page.locator('#reset'));assert.equal(await progress(),0);assert.equal((await exportRun()).cargo,null);
  console.log('FORKLIFT_BROWSER_PASS',JSON.stringify({kind,goals:final.step,distance:final.distance,contacts:final.collisions,pallet:stored,actionOnly:true,remote:0,localStorage:0,realJsonDownload:true}));await context.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
