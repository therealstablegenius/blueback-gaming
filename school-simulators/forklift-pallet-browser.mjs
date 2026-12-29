// Parent #368 -> baseline-preview; candidate -> dist-school-preview. Local files only.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const variants={before:'baseline-preview',after:'dist-school-preview'};
const output=process.env.FORK_PALLET_EVIDENCE||'forklift-pallet-browser-evidence';
await mkdir(output,{recursive:true});
const server=createServer(async(req,res)=>{try{
 const [variant,room,file]=new URL(req.url,'http://localhost').pathname.split('/').filter(Boolean);
 assert.equal(room,'simulation-lab');assert(Object.hasOwn(variants,variant));assert.match(file,/^[\w.-]+$/);
 const body=await readFile(resolve(variants[variant],'casino-floor',file));
 res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'}).end(body);
 }catch{res.writeHead(404).end('missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const ready=p=>p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace ready'&&document.querySelector('#object').options.length>0);
const exported=async p=>{const dl=p.waitForEvent('download');await p.locator('#export').click();return JSON.parse(await readFile(await (await dl).path(),'utf8')).run;};
const snapshot=r=>({objects:r.objects,distance:r.distance,cargo:r.cargo,step:r.step});
const photo=(p,name)=>p.screenshot({path:output+'/'+name+'.jpg',type:'jpeg',quality:86,fullPage:true});
let browser;
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const mobile of [false,true]){
  const profile=mobile?'touch':'desktop',viewport=mobile?{width:390,height:844}:{width:1280,height:800};
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',acceptDownloads:true});
  const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
  const act=async(dir,n=1)=>{const b=p.locator('[data-move="'+dir+'"]');for(let i=0;i<n;i++)mobile?await b.tap():await b.press('Enter');};
  const action=()=>p.locator('#action').click();
  const enter=async variant=>{await p.goto(origin+'/'+variant+'/simulation-lab/practice3d.html?lab=forklift');await ready(p);
   assert.equal(await p.locator('#view').getAttribute('data-clearance'),null);await p.getByRole('link',{name:'Pallet lift exercise'}).click();await ready(p);};
  await enter('before');await act('forward',24);const before=await exported(p);
  assert.equal(before.collisions,0);assert(Math.abs(before.objects.vehicle.z-before.objects.pallet.z)<.1);
  await p.locator('#focus').click();await p.evaluate(()=>scrollTo(0,0));await photo(p,profile+'-before-overlap');
  await enter('after');await act('forward',21);const held=await exported(p);
  await act('forward');const blocked=await exported(p);
  assert.equal(blocked.clearance.state,'CONTACT');assert.equal(blocked.clearance.part,'chassis');assert.equal(blocked.clearance.fixture,'pallet');assert.deepEqual(snapshot(blocked),snapshot(held));
  assert.equal(await p.locator('#view').getAttribute('data-clearance-witness'),'true');assert.match(await p.locator('#feedback').innerText(),/Previous pose held/);
  await p.locator('#focus').click();await p.evaluate(()=>scrollTo(0,0));await photo(p,profile+'-after-held');
  await action();let attached=await exported(p);assert.deepEqual(attached.objects.pallet,held.objects.pallet);assert.equal(attached.cargo,'pallet');
  await act('up',3);await photo(p,profile+'-after-raised');
  await act('back',6);await act('rightTurn',10);await act('forward',22);await act('leftTurn',10);await act('forward',7);await act('down',3);
  const beforeDeposit=await exported(p);await action();const deposited=await exported(p);
  assert.equal(deposited.cargo,null);assert.deepEqual(deposited.objects.pallet,{...beforeDeposit.objects.pallet,y:0});
  await act('forward');const secondHold=await exported(p);assert.equal(secondHold.clearance.fixture,'pallet');assert.deepEqual(snapshot(secondHold),snapshot(deposited));
  await act('back',19);await action();assert((await exported(p)).completed);
  const rendering=await p.locator('#view').evaluate(c=>{const gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',width:c.width,height:c.height};});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  let contextLoss='not tested';if(!mobile){const has=await p.evaluate(()=>{const e=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');if(!e)return false;e.loseContext();return true;});
   if(has){await p.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('interrupted'));assert(await p.locator('#action').isDisabled());await p.reload();await ready(p);assert.equal(await p.locator('#count').innerText(),'0 / 3');contextLoss='action disabled; reload resets';}}
  console.log(JSON.stringify({profile,viewport,rendering,baselineCrossed:true,held:true,pickupNoTeleport:true,depositNoTeleport:true,wholeRouteCompleted:true,reducedMotion:mobile,contextLoss,errors,external}));
  await ctx.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
