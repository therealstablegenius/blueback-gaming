import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { handle } from '../worker.mjs';
const variant=process.argv[2]||'paired', root=resolve(variant+'-assets');
assert(['baseline','atc','paired'].includes(variant));
const env={ASSETS:{fetch:async req=>{try{const n=new URL(req.url).pathname.split('/').pop();const f=resolve(root,n);assert(f.startsWith(root+sep));const bytes=await readFile(f),content=n.endsWith('.js')?'text/javascript':n.endsWith('.css')?'text/css':'text/html';return new Response(bytes,{headers:{'content-type':content}});}catch{return new Response('Missing',{status:404});}}}};
const server=createServer(async(req,res)=>{try{const a=await handle(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method}),env,()=>{throw Error('Upstream prohibited')});res.writeHead(a.status,Object.fromEntries(a.headers));res.end(Buffer.from(await a.arrayBuffer()));}catch(e){res.writeHead(500).end(e.message);}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const out=resolve('evidence',variant);await mkdir(out,{recursive:true});const results=[];let browser;
async function snapshot(p){const [file]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()]);return JSON.parse(await readFile(await file.path(),'utf8'));}
async function project(p,pos){await p.locator('#view').scrollIntoViewIfNeeded();return p.evaluate(async pos=>{const T=await import('/simulation-lab/three.module.js');const r=document.querySelector('#view').getBoundingClientRect(),c=new T.PerspectiveCamera(45,r.width/r.height,.1,180);c.position.set(Math.sin(.55)*34*.78,34*.73,Math.cos(.55)*34*.78);c.lookAt(0,0,0);c.updateMatrixWorld(true);const q=new T.Vector3(...pos).project(c);return [r.left+(q.x+1)*r.width*.5,r.top+(1-q.y)*r.height*.5];},pos);}
async function drag(p,cdp,mobile,id,point){
  const before=await snapshot(p);const o=before.run.objects[id];assert(o&&o.movable&&!o.placed);
  const a=await project(p,[o.x,o.y+.38,o.z]),b=await project(p,[point[0],0,point[1]]);
  if(mobile){const fx=x=>({x:x[0],y:x[1]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[fx(a)]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[fx(b)]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b);await p.mouse.up();}
  await p.waitForTimeout(100);const state=await snapshot(p);
  assert.equal(state.run.selected,id,'physical model selection');
  return {before:before.run,after:state.run};
}
const d=(o,p)=>Math.hypot(o.x-p[0],o.z-p[1]);
async function check(mobile){
 const result={variant,mobile,checks:[],errors:[],blockedRequests:[],requests:0};results.push(result);
 const ctx=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
 try{
  await ctx.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')||r.request().method()!=='GET'){result.blockedRequests.push([r.request().method(),r.request().url()]);return r.abort();}result.requests++;return r.continue();});
  await ctx.addInitScript(()=>{window.qaEvents=[];for(const t of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(t,e=>{if(window.qaEvents.length>=120)window.qaEvents.shift();window.qaEvents.push([t,e.target.id||e.target.tagName,e.pointerType||'',e.timeStamp]);},true);window.qaDraws=0;window.qaContext=null;window.qaLost=0;window.qaRestored=0;let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){let g=old.apply(this,args);if(g&&args[0]==='webgl2'){window.qaContext=g;this.addEventListener('webglcontextlost',()=>window.qaLost++);this.addEventListener('webglcontextrestored',()=>window.qaRestored++);}return g;};for(const m of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){let f=WebGL2RenderingContext.prototype[m];WebGL2RenderingContext.prototype[m]=function(...args){window.qaDraws++;return f.apply(this,args);};}});
  const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);p.on('pageerror',e=>result.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)result.errors.push(r.status()+':'+r.url());});
  const resp=await p.goto(origin+'/casino-floor/flight-school.html?lab=atc');assert.equal(resp.status(),200);assert(p.url().endsWith('/simulation-lab/practice3d.html?lab=atc'));
  await p.waitForFunction(()=>window.qaDraws>0&&document.querySelector('#object')?.options.length===7,{},{timeout:25000});
  assert.equal(await p.locator('input[type=radio],[data-answer]').count(),0);assert(await p.locator('canvas').isVisible());assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));result.checks.push('legacy route, 3D draw, no Q&A, viewport');
  const click=async q=>{const el=p.locator(q);if(mobile){await el.scrollIntoViewIfNeeded();await p.waitForTimeout(200);const r=await el.boundingBox();const hit=await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('button')?.id||document.elementFromPoint(x,y)?.tagName,{x:r.x+r.width/2,y:r.y+r.height/2});if(q==='#action')result.actionHit=hit;const before=await p.evaluate(()=>window.qaEvents.filter(e=>e[0]==='click'&&e[1]==='action').length);await el.tap();if(q==='#action'){await p.waitForTimeout(400);let after=await p.evaluate(()=>window.qaEvents.filter(e=>e[0]==='click'&&e[1]==='action').length);if(after===before){result.touchRetries=(result.touchRetries||0)+1;result.firstTapWithoutClick=(await p.evaluate(()=>window.qaEvents.slice(-8)));await p.waitForTimeout(500);await el.tap();}}}else await el.click();};
  await click('#action');assert.equal((await snapshot(p)).run.step,0);
  let moved=await drag(p,cdp,mobile,'b',[-8,-5]);assert(d(moved.after.objects.b,[-8,-5])<.8,JSON.stringify(moved.after.objects.b));result.firstMove={selected:moved.after.selected,pos:moved.after.objects.b,target:moved.after.objects.hold};await click('#action');try{await p.waitForFunction(()=>Number(document.querySelector('#progress').value)===1,null,{timeout:6000});}catch(e){result.firstConfirm={feedback:await p.locator('#feedback').innerText(),actionDisabled:await p.locator('#action').isDisabled(),state:(await snapshot(p)).run};throw e;}let state=await snapshot(p);assert.equal(state.run.step,1);assert(state.run.objects.b.placed);
  result.checks.push('physical B drag and confirmation, premature rejected');
  let blocked=await drag(p,cdp,mobile,'a',[-8,-5]);result.blockedDrag={before:blocked.before.objects.a,after:blocked.after.objects.a,contacts:blocked.after.collisions,distanceDelta:blocked.after.distance-blocked.before.distance};
  if(variant==='baseline')assert(d(blocked.after.objects.a,[-8,-5])<.8);
  else{assert.deepEqual(blocked.after.objects.a,blocked.before.objects.a);assert.equal(blocked.after.distance,blocked.before.distance);assert.equal(blocked.after.collisions,1);assert.match(await p.locator('#feedback').innerText(),/Occupied/);}
  result.checks.push('actual swept drag against placed token');
  // Move A away from holding toward the taxi target using an actual directional input.
  if(variant==='baseline'){
    // An overlapped model cannot reliably be picked; use accessible object selection and move east.
    await p.locator('#object').selectOption('a');await click('[data-move=right]');
  }else{
    // From initial spawn approach the protected zone without entering it; north key/touch hold hits disc.
    moved=await drag(p,cdp,mobile,'a',[-8,-2]);assert(d(moved.after.objects.a,[-8,-2])<.8);
    await p.locator('#object').selectOption('a');await p.locator('[data-move=north]').scrollIntoViewIfNeeded();
    if(mobile){const r=await p.locator('[data-move=north]').boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});await p.waitForTimeout(1100);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    else{await p.locator('#view').focus();await p.keyboard.down('ArrowUp');await p.waitForTimeout(1100);await p.keyboard.up('ArrowUp');}
    state=await snapshot(p);assert(state.run.collisions>=2,'direction guard not reached '+JSON.stringify(state.run.objects.a));assert(d(state.run.objects.a,[-8,-5])>1.5);result.direction={contacts:state.run.collisions,pos:state.run.objects.a};result.checks.push('keyboard/touch north gesture blocked at occupied disc');
  }
  if(variant!=='baseline'){
    moved=await drag(p,cdp,mobile,'a',[0,-5]);assert(d(moved.after.objects.a,[0,-5])<.8);
    // Context loss while a valid physical placement is awaiting confirmation.
    const pre=await snapshot(p);assert.equal(pre.run.step,1);
    const drawsBefore=await p.evaluate(()=>window.qaDraws);
    await p.evaluate(()=>{window.qaExt=window.qaContext.getExtension('WEBGL_lose_context');window.qaExt.loseContext()});
    await p.waitForFunction(()=>window.qaLost===1);
    result.lossControls={actionDisabled:await p.locator('#action').isDisabled(),movementDisabled:await p.locator('[data-move=north]').isDisabled(),status:await p.locator('#graphics').innerText(),drawsBefore};
    if(variant==='paired'){assert(result.lossControls.actionDisabled&&result.lossControls.movementDisabled);assert.deepEqual((await snapshot(p)).run,pre.run);}
    else{assert(!result.lossControls.actionDisabled);await click('#action');assert.equal((await snapshot(p)).run.step,2);}
    await p.evaluate(()=>window.qaExt.restoreContext());
    await p.waitForFunction(()=>window.qaRestored===1,null,{timeout:20000});
    const beforeResume=await p.evaluate(()=>window.qaDraws);
    if(variant==='paired'){
      assert(await p.locator('#resume-graphics').isVisible());assert(await p.locator('#action').isDisabled());await click('#resume-graphics');await p.waitForFunction(n=>window.qaDraws>n,beforeResume,{timeout:20000});assert.deepEqual((await snapshot(p)).run,pre.run);
      await click('#action');assert.equal((await snapshot(p)).run.step,2);
      moved=await drag(p,cdp,mobile,'c',[8,-5]);assert(d(moved.after.objects.c,[8,-5])<.8);await click('#action');
      const final=await snapshot(p);assert.equal(final.run.step,3);assert(final.run.completed);assert.equal(final.run.actions.filter(x=>x.type==='place').length,3);assert.equal(final.trainingOnly,true);assert(!('student' in final));result.final=final;result.checks.push('held during context loss, actual draw after resume, full three-task completion');
    }else{
      await p.waitForTimeout(650);assert.equal(await p.evaluate(()=>window.qaDraws),beforeResume);result.checks.push('confirmed known blocked recovery and task mutation when lost');result.noRestoredDraw=true;
    }
  }
  result.eventTail=await p.evaluate(()=>window.qaEvents.slice(-15));result.storage=await p.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}));assert.deepEqual(result.storage,{local:0,session:0});
  assert.deepEqual(result.blockedRequests,[]);assert.deepEqual(result.errors,[]);result.pass=true;
 }catch(e){result.pass=false;result.error=e.stack;}finally{await ctx.close();}
}
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});for(const mobile of (process.env.ONLY_MOBILE==='1'?[true]:[false,true])){await check(mobile);console.log(JSON.stringify(results.at(-1)));}}finally{await browser?.close();await new Promise(r=>server.close(r));await writeFile(resolve(out,'results.json'),JSON.stringify({browser:browser?.version(),results},null,2));}
if(results.some(x=>!x.pass))process.exitCode=1;
