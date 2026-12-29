import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
const root=resolve('dist-school-preview/casino-floor');
const type=n=>n.endsWith('.js')?'text/javascript':n.endsWith('.css')?'text/css':n.endsWith('.html')?'text/html':'application/octet-stream';
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');const n=u.pathname.replace(/^\/(?:baseline|simulation-lab)\//,'')||'index.html';const p=resolve(root,n);assert(p.startsWith(root+sep));const b=await readFile(u.pathname.startsWith('/baseline/')&&['maritime-duo.js','maritime-duo.html'].includes(n)?resolve('maritime-qa-baseline',n):p);res.writeHead(200,{'content-type':type(n),'content-security-policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:"}).end(b)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const origin='http://127.0.0.1:'+server.address().port,evidence=[];
try{
 for(const mobile of [false,true]){
  const profile=mobile?'touch-390x844':'keyboard-1280x800',ctx=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile,acceptDownloads:true,reducedMotion:mobile?'reduce':'no-preference'});
  let outgoing=[],pageErrors=[];
  await ctx.addInitScript(()=>{window.__draws=0;for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){window.__draws++;return f.apply(this,a)}}});
  const p=await ctx.newPage();p.setDefaultTimeout(45000);p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('blob:'))outgoing.push(r.url())});p.on('pageerror',e=>pageErrors.push(e.message));
  const cdp=mobile?await ctx.newCDPSession(p):null;
  const hold=async(label,key,predicate)=>{if(mobile){const btn=p.locator('[data-input="'+label+'"]');await btn.scrollIntoViewIfNeeded();const box=await btn.boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});try{await predicate()}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}}else{await p.locator('#view').focus();await p.keyboard.down(key);try{await predicate()}finally{await p.keyboard.up(key)}}};
  const download=async()=>{const dl=p.waitForEvent('download');await p.locator('#export').click();const d=await dl;return JSON.parse(await readFile(await d.path(),'utf8'))};
  const ready=()=>p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace ready'&&window.__draws>0);
  const lose=()=>p.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2');const ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('No context-loss extension');window.__loss=ext;ext.loseContext()});
  const restore=()=>p.evaluate(()=>{window.__restored=false;document.querySelector('#view').addEventListener('webglcontextrestored',()=>window.__restored=true,{once:true});window.__loss.restoreContext()});
  // Reproduce prior room's real loss/restore with no available resume control.
  await p.goto(origin+'/baseline/maritime-duo.html');await ready();
  await hold('forward','w',()=>p.waitForFunction(()=>Number(document.querySelector('#distance').textContent)<21.7));
  await lose();await p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace unavailable');
  await p.waitForTimeout(700);await restore();await p.waitForFunction(()=>window.__restored===true);const before=await download();
  assert.equal(await p.locator('#resume').count(),0);assert(await p.locator('[data-input="forward"]').isDisabled());assert.equal(await p.locator('#graphics').textContent(),'3D workspace unavailable');
  await p.waitForTimeout(300);assert.deepEqual(await download(),before);
  console.log('BASELINE REPRODUCED:',profile,'returned WebGL context but controls permanently disabled');
  await p.goto(origin+'/simulation-lab/');await p.getByText('Cruise and cargo bridge',{exact:true}).click();assert(p.url().includes('/maritime-duo.html'));await ready();assert.equal(await p.locator('input[type="radio"],[data-answer]').count(),0);
  await p.locator('#dock').click();assert.equal(await p.locator('#count').textContent(),'0 / 2');
  await hold('forward','w',async()=>{await p.waitForFunction(()=>Number(document.querySelector('#distance').textContent)<20);await lose();await p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace unavailable')});
  assert(await p.locator('[data-input="forward"]').isDisabled());assert(await p.locator('#dock').isDisabled());assert(await p.locator('#resume').isHidden());
  const frozen=await download();await p.waitForTimeout(700);await restore();await p.waitForFunction(()=>window.__restored&&document.querySelector('#graphics').textContent.includes('restored'));
  assert(await p.locator('#resume').isEnabled());assert(await p.locator('#dock').isDisabled());assert.equal(await p.locator('#count').textContent(),'0 / 2');await p.waitForTimeout(350);assert.deepEqual(await download(),frozen);
  const draws=await p.evaluate(()=>window.__draws);await p.locator('#resume')[mobile?'tap':'click']();await ready();
  assert(await p.locator('#resume').isHidden());await p.waitForFunction(d=>window.__draws>d,draws);
  await hold('brake','Space',()=>p.waitForFunction(()=>Math.abs(Number(document.querySelector('#speed').textContent))<=.01));
  const stopped=Number(await p.locator('#distance').textContent());await p.waitForTimeout(900);assert(Math.abs(Number(await p.locator('#distance').textContent())-stopped)<.11);
  for(const ship of ['cargo','cruise']){
    if(ship==='cruise')await p.locator('[data-ship="cruise"]')[mobile?'tap':'click']();
    assert.equal(await p.locator('#active').textContent(),ship==='cargo'?'Cargo':'Cruise');
    await hold('forward','w',()=>p.waitForFunction(()=>Number(document.querySelector('#distance').textContent)<1.2));
    await hold('brake','Space',()=>p.waitForFunction(()=>Math.abs(Number(document.querySelector('#speed').textContent))<=.10));
    await p.locator('#dock')[mobile?'tap':'click']();assert.equal(await p.locator('#count').textContent(),ship==='cargo'?'1 / 2':'2 / 2',await p.locator('#feedback').textContent());
  }
  const end=await download();assert(end.trainingOnly&&end.completed&&end.contacts===0&&Object.values(end.ships).every(x=>x.docked));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
  const privacy=await p.evaluate(()=>({local:localStorage.length,session:sessionStorage.length,cookies:document.cookie}));assert.deepEqual(privacy,{local:0,session:0,cookies:''});assert.deepEqual(outgoing,[]);assert.deepEqual(pageErrors,[]);
  await p.screenshot({path:'maritime-'+profile+'.png'});const row={profile,chromium:b.version(),baselineDefect:true,frozenTick:frozen.tick,resumedTick:end.tick,completed:end.completed,contacts:end.contacts,privacy,external:outgoing,pageErrors,noQAndA:true,draws:await p.evaluate(()=>window.__draws)};evidence.push(row);console.log('MARITIME_QA_RESULT '+JSON.stringify(row));await ctx.close();
 }
 const no=await b.newContext();await no.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /^webgl/.test(k)?null:get.call(this,k,...a)}});const p=await no.newPage();await p.goto(origin+'/simulation-lab/maritime-duo.html');await p.waitForFunction(()=>document.querySelector('#graphics').textContent==='3D workspace unavailable');assert(await p.locator('#dock').isDisabled());assert(await p.locator('#resume').isHidden());assert.equal(await p.locator('#count').textContent(),'0 / 2');console.log('NO WEBGL FAIL CLOSED PASS');await no.close();
}finally{await writeFile('maritime-recovery-results.json',JSON.stringify(evidence,null,2));await b.close();await new Promise(r=>server.close(r))}
