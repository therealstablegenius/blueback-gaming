// Exact isolated school previews only; all external requests blocked.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const dirs={before:'baseline-preview',after:'dist-school-preview'};
const evidence='tug-hold-evidence';await mkdir(evidence,{recursive:true});
const server=createServer(async(req,res)=>{try{
 const [variant,room,file,extra]=new URL(req.url,'http://localhost').pathname.split('/').filter(Boolean);
 assert.equal(room,'simulation-lab');assert(Object.hasOwn(dirs,variant));assert(!extra);assert.match(file,/^[\w.-]+$/);
 const body=await readFile(resolve(dirs[variant],'casino-floor',file));
 res.writeHead(200,{'content-type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'}).end(body);
 }catch{res.writeHead(404).end('missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const distance=p=>p.locator('#distance').innerText().then(Number);
const untilDistance=(p,n)=>p.waitForFunction(n=>Number(document.querySelector('#distance').textContent)>=n,n,{timeout:15000});
const shot=(p,n)=>p.screenshot({path:evidence+'/'+n+'.jpg',type:'jpeg',quality:82,fullPage:true});
const ready=p=>p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace ready'&&document.querySelector('#object').options.length>0);
let browser;
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const mobile of [false,true]){
  const profile=mobile?'mobile':'desktop',viewport=mobile?{width:390,height:844}:{width:1280,height:800};
  const ctx=await browser.newContext({viewport,deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
  const page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();external.push(r.request().url());return r.abort();});
  const navigate=async v=>{await page.goto(origin+'/'+v+'/simulation-lab/practice3d.html?lab=tugboat');await ready(page);};
  const metric=async()=>page.evaluate(async()=>{const c=document.querySelector('#view'),g=c.getContext('webgl2'),ext=g.getExtension('WEBGL_debug_renderer_info');const intervals=await new Promise(resolve=>{let a=[],last;function tick(t){if(last!==undefined)a.push(t-last);last=t;if(a.length>=42)resolve(a.slice(2));else requestAnimationFrame(tick);}requestAnimationFrame(tick);});intervals.sort((a,b)=>a-b);return{gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),width:c.width,height:c.height,n:intervals.length,p50:intervals[Math.floor(.5*(intervals.length-1))],p95:intervals[Math.floor(.95*(intervals.length-1))],p99:intervals[Math.floor(.99*(intervals.length-1))]};});
  await navigate('before');const beforeFrame=await metric();await shot(page,profile+'-before');
  let baselineAlias=null;
  if(!mobile){
   await page.keyboard.down('d');await page.keyboard.down('ArrowRight');await untilDistance(page,.7);
   await page.keyboard.up('d');const released=await distance(page);await delay(650);
   baselineAlias={released,after:await distance(page)};assert.equal(baselineAlias.after,released);
   await page.keyboard.up('ArrowRight');
  }
  await navigate('after');const afterFrame=await metric();await shot(page,profile+'-after');
  let input;
  if(!mobile){
   await page.keyboard.down('d');await page.keyboard.down('ArrowRight');await untilDistance(page,.7);
   await page.keyboard.up('d');const released=await distance(page);await untilDistance(page,released+.3);
   await page.keyboard.up('ArrowRight');const stopped=await distance(page);await delay(500);assert.equal(await distance(page),stopped);
   await page.keyboard.down('d');await untilDistance(page,stopped+.3);await page.locator('#reset').click();
   await delay(500);assert.equal(await distance(page),0);await page.keyboard.up('d');
   await page.evaluate(()=>document.activeElement.blur());await page.keyboard.down('d');await untilDistance(page,.3);
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));const blur=await distance(page);await delay(500);assert.equal(await distance(page),blur);await page.keyboard.up('d');
   input={released,stopped,resetStops:true,blurStops:true};
  }else{
   const target=page.locator('[data-move="right"]');await target.scrollIntoViewIfNeeded();
   const b=await target.boundingBox(),client=await ctx.newCDPSession(page);
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
   await untilDistance(page,.85);await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const stopped=await distance(page);await delay(500);assert.equal(await distance(page),stopped);
   input={touchHeld:true,stopped,touchReleaseStops:true};await client.detach();
  }
  await shot(page,profile+'-after-input');assert.equal(await page.locator('#contacts').innerText(),'0');
  await page.evaluate(()=>{const g=document.querySelector('#view').getContext('webgl2');g.getExtension('WEBGL_lose_context').loseContext();});
  await page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('interrupted'));
  assert(await page.locator('[data-move="right"]').isDisabled());assert(await page.locator('#action').isDisabled());
  await navigate('after');assert.equal(await distance(page),0);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({profile,browser:browser.version(),viewport,dpr:mobile?2:1,beforeFrame,afterFrame,baselineAlias,input,contextLossDisables:true,reloadRecovers:true,errors,external}));
  await ctx.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
