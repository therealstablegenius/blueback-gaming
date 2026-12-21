// Optional local production-build visual/interaction fixture; no live APIs or credit activity.
import { resolve } from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=process.env.BASELINE_ASSET_DIR,root=resolve('dist-casino'),out=resolve(process.env.EVIDENCE_DIR||'arena-touch-evidence');
if(!base)throw Error('Set BASELINE_ASSET_DIR to the original built killa-city.{html,css,js}');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:root});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const names=['killa-city.html','killa-city.css','killa-city.js'], data={};
for(const name of names)data[name]=await Promise.all([readFile(resolve(base,name),'utf8'),readFile(resolve(root,'casino-floor',name),'utf8')]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[['portrait',390,844,true],['small',320,568,true],['landscape',844,390,true],['tablet',1024,768,true],['desktop',960,540,false]];
const allActions=['fire','aim','jump','sprint','crouch','reload','next','frag','more','emp','stim','shield','dart','blade','music','shop','pause'].sort();
function checkLayout(l){
 assert.ok(l.stick&&l.stick.hit,'stick center must be hit-testable');
 for(const b of l.buttons){assert.ok(b.width>=44&&b.height>=44,b.id+' target '+b.width+'×'+b.height);assert.ok(b.hit,b.id+' center blocked');assert.ok(b.x>=-.1&&b.y>=-.1&&b.right<=l.width+.1&&b.bottom<=l.height+.1,b.id+' outside viewport')}
 assert.deepEqual(l.targetOverlaps,[],'overlapping touch targets');
 assert.deepEqual(l.hudOverlaps,[],'touch targets overlap HUD');
 assert.deepEqual(l.hudPairOverlaps,[],'overlapping essential HUD');
 assert.ok(!l.overflow,'horizontal overflow');
}
async function run([name,width,height,mobile],version){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await ctx.newPage(),errors=[],shader=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,300))});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html)$/.test(new URL(r.url()).pathname))failed.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T16:52:00Z'});
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
    const file=u.pathname.split('/').pop();
    if(names.includes(file)){const types={'html':'text/html','css':'text/css','js':'text/javascript'};return r.fulfill({contentType:types[file.split('.').pop()],body:data[file][version==='before'?0:1]+(file.endsWith('.js')?'\nwindow.__audit={renderer,scene,camera,colliders,draw};':'')})}
    return r.continue()});
  const t=Date.now();await page.goto(origin+'/casino-floor/killa-city.html?wx=clear&quality=low',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__audit&&window.KillaCity&&__audit.renderer.info.render.frame>2,null,{timeout:60000});const readyMs=Date.now()-t;
  const titleStart=await page.evaluate(()=>({yaw:KillaCity.yaw,frame:__audit.renderer.info.render.frame,heading:document.querySelector('#screen-title h1').getBoundingClientRect().top,scrollHeight:document.querySelector('#screen-title').scrollHeight,clientHeight:document.querySelector('#screen-title').clientHeight}));
  await page.waitForFunction(f=>__audit.renderer.info.render.frame>=f+4,titleStart.frame,{timeout:30000});
  const titleYaw=await page.evaluate(()=>KillaCity.yaw);
  if(version==='after')assert.equal(titleYaw,titleStart.yaw,'reduced-motion title orbit');
  await page.screenshot({path:out+'/'+version+'-'+name+'-title.jpg',type:'jpeg',quality:84,timeout:60000});
  const tap=async l=>mobile?l.tap({timeout:15000}):l.click({timeout:15000});
  let titleTap=true;try{await tap(page.locator('#btn-deploy-solo'))}catch(e){if(version==='after')throw e;titleTap=false;await page.evaluate(()=>KillaCity.deploy(false))}
  await page.waitForFunction(()=>KillaCity.state.phase==='playing',null,{timeout:60000});
  // Fixture-only stationary pose for matched screenshots and layout measurement.
  await page.evaluate(()=>{KillaCity.state.paused=true;KillaCity.core.setPosition(0,30);KillaCity.look(0,0);__audit.camera.position.set(0,1.7,30);__audit.camera.rotation.set(0,0,0);__audit.camera.fov=75;__audit.camera.updateProjectionMatrix()});
  const layout=()=>page.evaluate(()=>{
   const rect=e=>{if(!e||!e.getClientRects().length)return null;let r=e.getBoundingClientRect();if(r.width<1||r.height<1)return null;
    let x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return{id:e.dataset.t||e.id||e.className,x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom,hit:!!hit&&(hit===e||e.contains(hit)),text:e.textContent,expanded:e.getAttribute('aria-expanded')}};
   const buttons=[...document.querySelectorAll('#touch [data-t]')].map(rect).filter(Boolean),stick=rect(document.querySelector('#stick')),targets=[...buttons,...(stick?[stick]:[])];
   const hud=['#combat-top','#kc-extract','#kc-vitals','#weapon-panel','#kc-banner','#tac-belt','#kc-leaderboard','.bb-kcsky','#voice-caption','#event-toast'].map(s=>rect(document.querySelector(s))).filter(Boolean);
   const area=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y));
   const pairs=(a,b,same)=>a.flatMap((x,i)=>b.flatMap((y,j)=>same&&j<=i?[]:area(x,y)>1?[[x.id,y.id,Math.round(area(x,y))]]:[]));
   const A=__audit,K=KillaCity,g=A.renderer.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info');
   return{width:innerWidth,height:innerHeight,buttons,stick,hud,targetOverlaps:pairs(targets,targets,true),hudOverlaps:pairs(targets,hud,false),hudPairOverlaps:pairs(hud,hud,true),overflow:document.documentElement.scrollWidth>innerWidth,canvas:[A.renderer.domElement.width,A.renderer.domElement.height],render:{...A.renderer.info.render},memory:{...A.renderer.info.memory},gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',health:K.state.health,credits:K.save.afk,kills:K.state.kills,online:K.state.online,core:[K.core.x,K.core.z],colliders:A.colliders};
  });
  const primary=await layout();await page.screenshot({path:out+'/'+version+'-'+name+'.jpg',type:'jpeg',quality:87,timeout:60000});
  let secondary=null,actions=[],drawerHit=true,moreCenterSame=null,interaction=null;
  if(mobile){
   const more=page.locator('[data-t=more]');
   try{await tap(more)}catch(e){if(version==='after')throw e;drawerHit=false;await page.evaluate(()=>document.querySelector('#touch').classList.add('more-open'))}
   secondary=await layout();await page.screenshot({path:out+'/'+version+'-'+name+'-more.jpg',type:'jpeg',quality:84,timeout:60000});
   actions=[...new Set([...primary.buttons,...secondary.buttons].map(b=>b.id))].sort();
   if(version==='after'){
    checkLayout(primary);checkLayout(secondary);assert.deepEqual(actions,allActions);
    const p=primary.buttons.find(b=>b.id==='more'),s=secondary.buttons.find(b=>b.id==='more');
    moreCenterSame=p.x===s.x&&p.y===s.y&&p.width===s.width&&p.height===s.height;
    assert.ok(moreCenterSame);assert.equal(p.expanded,'false');assert.equal(s.expanded,'true');
    // Actual touchscreen controls, no purchases or combat.
    await tap(more);await page.evaluate(()=>{KillaCity.state.paused=false;KillaCity.core.setPosition(0,30);KillaCity.look(0,0)});
    const box=await page.locator('#stick').boundingBox(),cdp=await ctx.newCDPSession(page),x=box.x+box.width/2,y=box.y+box.height/2;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-42}]});
    try{await page.waitForFunction(()=>KillaCity.core.z<29.7,null,{timeout:30000})}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
    const moved=await layout();
    await tap(page.locator('[data-t=pause]'));await page.waitForFunction(()=>KillaCity.state.paused);const paused=await layout();await page.waitForTimeout(250);assert.deepEqual((await layout()).core,paused.core);
    await tap(page.locator('#btn-resume'));await page.waitForFunction(()=>!KillaCity.state.paused);
    await tap(more);await tap(page.locator('[data-t=shop]'));await page.waitForFunction(()=>KillaCity.state.shop&&!document.querySelector('#kc-armory').classList.contains('hidden'));
    await tap(page.locator('#kc-shop-close'));await page.waitForFunction(()=>!KillaCity.state.shop);
    const musicBefore=await page.evaluate(()=>KillaCity.state.music);await tap(page.locator('[data-t=music]'));const musicAfter=await page.evaluate(()=>KillaCity.state.music);assert.notEqual(musicAfter,musicBefore);await tap(page.locator('[data-t=music]'));
    await tap(page.locator('[data-t=pause]'));await page.waitForFunction(()=>KillaCity.state.paused);
    await tap(page.locator('#btn-settings2'));await page.waitForFunction(()=>!document.querySelector('#kc-settings').classList.contains('hidden'));await tap(page.locator('#kc-settings-close'));
    const last=await layout();assert.equal(last.credits,primary.credits);assert.equal(last.kills,0);await tap(page.locator('#btn-quit'));await page.waitForFunction(()=>KillaCity.state.phase==='title');
    interaction={moved:moved.core,paused:paused.core,shop:true,musicToggle:true,settings:true,quit:true,creditsBefore:primary.credits,creditsAfter:last.credits};
   }
  }else if(version==='after'){
   await page.evaluate(()=>document.querySelector('#screen-pause').classList.remove('hidden'));
   await page.keyboard.press('KeyP');await page.waitForFunction(()=>!KillaCity.state.paused);
   await page.keyboard.down('KeyW');try{await page.waitForFunction(()=>KillaCity.core.z<29.7,null,{timeout:30000})}finally{await page.keyboard.up('KeyW')}
   const moved=await layout();await page.keyboard.press('KeyP');await page.waitForFunction(()=>KillaCity.state.paused);const paused=await layout();await page.waitForTimeout(250);assert.deepEqual((await layout()).core,paused.core);
   await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()});await page.waitForFunction(()=>!document.pointerLockElement);await tap(page.locator('#btn-settings2'));await page.waitForFunction(()=>!document.querySelector('#kc-settings').classList.contains('hidden'));await tap(page.locator('#kc-settings-close'));await tap(page.locator('#btn-quit'));
   await page.waitForFunction(()=>KillaCity.state.phase==='title');interaction={moved:moved.core,paused:paused.core,settings:true,quit:true,creditsBefore:primary.credits,creditsAfter:paused.credits};
   assert.equal(primary.credits,paused.credits);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(failed,[]);
  return {name,version,readyMs,titleTap,titleStart,titleYaw,primary,secondary,actions,drawerHit,moreCenterSame,interaction,errors,shader,failed};
 }finally{await ctx.close()}
}
try{for(const c of cases){if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==c[0])continue;const a=await run(c,'before');console.log(JSON.stringify(a));const b=await run(c,'after');console.log(JSON.stringify(b));for(const k of ['canvas','colliders','health','credits','kills','online'])assert.deepEqual(b.primary[k],a.primary[k],k);if(!c[3]){let geom=l=>l.hud.map(({id,x,y,width,height})=>({id,x,y,width,height}));assert.deepEqual(geom(b.primary),geom(a.primary),'desktop HUD anchors');}}}
finally{await browser.close();server.close()}
