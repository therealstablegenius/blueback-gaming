// Local-only browser probe: no network accounts or mission rewards. Actual input
// plus fixed diagnostic camera poses for controlled visual comparisons.
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const before=process.env.BASELINE_ASSET_DIR;
if(!before)throw Error('BASELINE_ASSET_DIR required');
const evidence=resolve(process.env.EVIDENCE_DIR||'sky-run-evidence');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const records=[];
async function run(mobile,version){
 const w=mobile?Number(process.env.MOBILE_WIDTH||390):960,h=mobile?Number(process.env.MOBILE_HEIGHT||844):540,tag=version+'-'+(mobile?'mobile':'desktop');
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
 try{
  const p=await ctx.newPage(),errors=[],shader=[],missing=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,2500))});
  p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|glb|png|jpg|hdr)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=237982;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   const f=u.pathname.split('/').pop();
   if(['paramotor.js','paramotor.css','paramotor.html'].includes(f)){
    let body=await readFile(resolve(version==='before'?before:'dist-casino/casino-floor',f),'utf8');
    if(f==='paramotor.css')body+='\nbody[data-local-audit] :is(#pm-hud,#ez-nav,#pm-toast,#pm-credit,.bb-kcsky,.bb-jukebox){visibility:hidden!important}';
    if(f==='paramotor.js'){
     assert.ok(body.includes('function loop(now) {\n  requestAnimationFrame(loop);'));
     body=body.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if (!window.__auditFreeze) requestAnimationFrame(loop);');
     body+='\nwindow.__audit={renderer,rig,clouds,ground,draw:(view,alt,origin)=>{st.phase="audit";st.t=12;st.view=view;st.inp=null;pm.onGround=false;if(origin){pm.pos.x=origin.x;pm.pos.z=origin.z;}if("seatBlend" in rig.userData)rig.userData.seatBlend=1;pm.pos.y=ground(pm.pos.x,pm.pos.z)+alt;pm.bank=0;pm.hdg=-Math.PI/2;pm.rpm=6500;pm.inflate=1;camera.position.set(0,100000,0);last=performance.now();loop(last)}};';
    }
    return r.fulfill({contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body});
   }
   return r.continue();
  });
  const begin=Date.now();
  await p.goto(origin+'/casino-floor/paramotor.html?flat&noimagery&sky=day&wx=clear'+(mobile?'&quality=low':''),{waitUntil:'domcontentloaded',timeout:90000});
  await p.waitForFunction(()=>window.SkyRun&&document.querySelectorAll('.pm-mission').length===3,null,{timeout:90000});
  const readyMs=Date.now()-begin;
  const snapshot=()=>p.evaluate(()=>{
   const o=SkyRun,a=__audit,r=a.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const rect=el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
   const hit=el=>{const [x,y,w,h]=rect(el),v=document.elementFromPoint(x+w/2,y+h/2);return w>0&&h>0&&(v===el||el.contains(v))};
   const buttons=Array.from(document.querySelectorAll('.pm-touch button,.pm-bar button')).map(el=>({k:el.dataset.k||el.dataset.hold||el.id,rect:rect(el),hit:hit(el),name:el.getAttribute('aria-label')||el.textContent}));
   const panels=Object.fromEntries(['.pm-inst','#pm-map','#pm-gps','#pm-nav','#pm-score','#pm-ground','#pm-toast','#ez-nav','.pm-touch','.pm-bar','.bb-kcsky'].map(sel=>{const el=document.querySelector(sel);return[sel,el?rect(el):null]}));
   let cloudMeshes=0;const cloudGeometries=new Set();a.clouds.traverse(x=>{if(x.isMesh||x.isSprite){cloudMeshes++;cloudGeometries.add(x.geometry?.uuid)}});
   return {phase:o.st.phase,view:o.st.view,pos:{...o.pm.pos},agl:o.pm.agl,throttle:o.pm.throttle,inflate:o.pm.inflate,score:o.pm.score,runV:o.pm.runV,flightTime:o.pm.t,mission:o.st.mission?.id,onGround:o.pm.onGround,canvas:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],docWidth:document.documentElement.scrollWidth,buttons,panels,render:{...r.info.render},memory:{...r.info.memory},camera:o.camera.position.toArray(),fog:{near:o.scene.fog.near,far:o.scene.fog.far},cloudMeshes,cloudGeometries:cloudGeometries.size,seatBlend:a.rig.userData.seatBlend??null, pilotVisible:a.rig.userData.pilot.visible,hipAngle:a.rig.userData.pilot.userData.rig.legs[0].hip.rotation.x,kneeAngle:a.rig.userData.pilot.userData.rig.legs[0].knee.rotation.x,bank:o.pm.bank, reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
  });
  await p.screenshot({path:evidence+'/'+tag+'-menu.jpg',type:'jpeg',quality:85,timeout:90000});
  const menu=await snapshot();
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  const menuRepeat=await snapshot();
  if(version==='after'&&mobile)assert.deepEqual(menu.camera,menuRepeat.camera,'reduced-motion menu camera');
  const load=Date.now();
  const launch=p.getByRole('button',{name:/FREE FLIGHT/});
  if(mobile)await launch.tap({timeout:60000});else await launch.click({timeout:60000});
  await p.waitForFunction(()=>SkyRun.st.phase==='fly',null,{timeout:90000});
  const startMs=Date.now()-load,start=await snapshot();
  await p.screenshot({path:evidence+'/'+tag+'-launch.jpg',type:'jpeg',quality:87,timeout:90000});
  console.log(JSON.stringify({tag,stage:'launch',buttons:start.buttons,panels:start.panels,fog:start.fog}));
  const interactionErrors=[];let heldSnapshot=null,turnSnapshot=null;
  if(mobile){
   const cdp=await ctx.newCDPSession(p);
   const a=start.buttons.find(b=>b.k==='ShiftLeft'),b=start.buttons.find(b=>b.k==='KeyW');
   if(a?.hit&&b?.hit){
    const [ax,ay,aw,ah]=a.rect,[bx,by,bw,bh]=b.rect;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ax+aw/2,y:ay+ah/2,id:1},{x:bx+bw/2,y:by+bh/2,id:2}]});
    try{await p.waitForFunction(()=>!SkyRun.pm.onGround&&SkyRun.pm.agl>.3,null,{timeout:120000});heldSnapshot=await snapshot()}
    catch(e){interactionErrors.push('run/throttle hold: '+e.message.slice(0,300))}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   }else interactionErrors.push('run or throttle center blocked');
   if(version==='after'&&heldSnapshot){
     const b=(await snapshot()).buttons.find(b=>b.k==='KeyA');assert.ok(b?.hit);
     const [x,y,w,h]=b.rect;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2,id:1}]});
     try{await p.waitForFunction(()=>SkyRun.pm.bank<-.08,null,{timeout:30000});turnSnapshot=await snapshot()}
     finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   }
   const v=(await snapshot()).buttons.find(b=>b.k==='KeyV');
   if(v?.hit){const[x,y,w,h]=v.rect;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});try{await p.waitForFunction(()=>SkyRun.st.view==='pilot',null,{timeout:10000})}catch(e){interactionErrors.push('view tap: '+e.message.slice(0,250))}}
   else interactionErrors.push('view center blocked');
   if(version==='after'){
    const b=(await snapshot()).buttons.find(b=>b.k==='KeyP');
    assert.ok(b?.hit,'pause center reachable');const [x,y,w,h]=b.rect;
    for(const phase of ['paused','fly']){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await p.waitForFunction(phase=>SkyRun.st.phase===phase,phase,{timeout:10000});
    }
   }
   await cdp.detach();
  }else{
   await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');
   try{await p.waitForFunction(()=>!SkyRun.pm.onGround&&SkyRun.pm.agl>.3,null,{timeout:120000});heldSnapshot=await snapshot()}finally{await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft')}
   await p.keyboard.down('KeyA');try{await p.waitForFunction(()=>SkyRun.pm.bank<-.08,null,{timeout:30000});turnSnapshot=await snapshot()}finally{await p.keyboard.up('KeyA')}
   await p.keyboard.press('KeyV');await p.waitForFunction(()=>SkyRun.st.view==='pilot',null,{timeout:10000});
   await p.keyboard.press('KeyP');await p.waitForFunction(()=>SkyRun.st.phase==='paused',null,{timeout:10000});
   await p.keyboard.press('KeyP');try{await p.waitForFunction(()=>SkyRun.st.phase==='fly',null,{timeout:5000})}catch(e){interactionErrors.push('P did not resume paused flight');if(version==='after')throw e;}
  }
  const moved=await snapshot();assert.equal(moved.score,0);assert.equal(moved.mission,'free');
  if(version==='after'){assert.deepEqual(interactionErrors,[]);assert.ok(heldSnapshot&&!heldSnapshot.onGround&&heldSnapshot.agl>.3);assert.ok(turnSnapshot?.bank<-.08);assert.equal(moved.view,'pilot');if(mobile){assert.equal(moved.docWidth,w);assert.ok(start.buttons.every(b=>b.hit&&b.rect[2]>=44&&b.rect[3]>=44&&b.rect[0]>=0&&b.rect[1]>=0&&b.rect[0]+b.rect[2]<=w&&b.rect[1]+b.rect[3]<=h));const overlaps=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];for(const button of start.buttons){for(const sel of ['.pm-inst','#pm-map','#pm-gps','#pm-nav','#pm-score','#ez-nav'])assert.ok(!overlaps(button.rect,start.panels[sel]),button.k+' overlaps '+sel)}}}
  console.log(JSON.stringify({tag,stage:'input',throttle:moved.throttle,inflate:moved.inflate,runV:moved.runV,view:moved.view,actualTakeoff:heldSnapshot?.agl,actualTurn:turnSnapshot?.bank,interactionErrors}));
  await p.screenshot({path:evidence+'/'+tag+'-controls.jpg',type:'jpeg',quality:86,timeout:90000});
  await p.evaluate(()=>{window.__auditFreeze=true;});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.evaluate(()=>document.body.setAttribute('data-local-audit',''));
  // The diagnostic poses are not mission/flight completion; they avoid physics and awards.
  const samples={};
  for(const [name,view,alt] of [['chase','chase',300],['pilot','pilot',300],['side','side',300]]){
   await p.evaluate(([v,a,o])=>__audit.draw(v,a,o),[view,alt,start.pos]);const s=await snapshot();
   await p.screenshot({path:evidence+'/'+tag+'-'+name+'.jpg',type:'jpeg',quality:88,timeout:90000});
   let ms=null,finishedMs=null;
   if(name==='chase'){
    const cad=await p.evaluate(([v,a,o])=>new Promise(resolve=>{let prev;const intervals=[];function frame(n){if(prev!==undefined)intervals.push(n-prev);prev=n;__audit.draw(v,a,o);if(intervals.length>=25)resolve(intervals);else requestAnimationFrame(frame)}requestAnimationFrame(frame)}),[view,alt,start.pos]);
    cad.sort((a,b)=>a-b);ms={p50:cad[12],p95:cad[23],max:cad[24],n:cad.length};
    const sync=await p.evaluate(([v,a,o])=>new Promise(resolve=>{const x=[];function frame(){const t=performance.now();__audit.draw(v,a,o);__audit.renderer.getContext().finish();x.push(performance.now()-t);if(x.length>=12)resolve(x);else requestAnimationFrame(frame)}requestAnimationFrame(frame)}),[view,alt,start.pos]);
    sync.sort((a,b)=>a-b);finishedMs={p50:(sync[5]+sync[6])/2,p95:sync[11],max:sync[11],n:sync.length};
   }
   samples[name]={...s,frameMs:ms,finishedMs};
  }
  let weatherRanges=null;
  if(version==='after'){
    assert.equal(samples.chase.pilotVisible,true);assert.equal(samples.pilot.pilotVisible,false);assert.equal(samples.side.pilotVisible,true);assert.ok(samples.chase.hipAngle<-1&&samples.chase.kneeAngle>1.2);
    assert.equal(samples.chase.cloudMeshes,140);assert.equal(samples.chase.cloudGeometries,1);assert.ok(samples.chase.fog.far>10000);
    weatherRanges=await p.evaluate(()=>{
      const old=__kcSky.state.kind, out={};
      for(const kind of ['clear','partly','cloudy','fog','rain','snow','storm']){
        __kcSky.state.kind=kind;__audit.draw('pilot',300);
        out[kind]={near:SkyRun.scene.fog.near,far:SkyRun.scene.fog.far,clouds:__audit.clouds.visible};
      }
      __kcSky.state.kind=old;return out;
    });
    assert.ok(weatherRanges.clear.far>weatherRanges.partly.far&&weatherRanges.partly.far>weatherRanges.cloudy.far&&weatherRanges.cloudy.far>weatherRanges.rain.far&&weatherRanges.fog.far<weatherRanges.storm.far);
    assert.equal(weatherRanges.fog.clouds,false);assert.equal(weatherRanges.clear.clouds,true);
  }
  let endCheck=null;
  if(version==='after'){
    await p.evaluate(()=>{document.body.removeAttribute('data-local-audit');SkyRun.st.phase='fly';SkyRun.st.track=[];});
    const mute=p.locator('#ez-nav .ezn-mute');const was=await mute.getAttribute('aria-pressed');
    await mute.click({timeout:10000});assert.notEqual(await mute.getAttribute('aria-pressed'),was);
    await mute.click();assert.equal(await mute.getAttribute('aria-pressed'),was);
    // The actual local music box becomes active on takeoff. Verify its
    // compact panel neither blocks controls nor loses access to the player.
    const music=p.locator('#pm-map-column .bb-jukebox.on');
    await music.waitFor({state:'visible',timeout:10000});
    const musicToggle=music.locator('.pm-music-toggle');
    assert.equal(await musicToggle.getAttribute('aria-expanded'),'false');
    const mids=(await snapshot()).buttons.filter(b=>b.rect[2]);
    assert.ok(mids.every(b=>b.hit),'music panel must not cover flight controls');
    await musicToggle.click();assert.equal(await musicToggle.getAttribute('aria-expanded'),'true');
    await music.locator('iframe').waitFor({state:'visible'});
    await musicToggle.click();assert.equal(await musicToggle.getAttribute('aria-expanded'),'false');
    await music.locator('iframe').waitFor({state:'hidden'});
    await music.locator('.bbj-off').click();await music.waitFor({state:'hidden'});
    await p.locator('#pm-quit').click({timeout:10000});await p.waitForFunction(()=>SkyRun.st.phase==='end');
    await p.locator('#pm-gpx').click();await p.locator('#pm-toast').waitFor({state:'visible'});
    const gpxStatus=await p.locator('#pm-toast').textContent();assert.match(gpxStatus,/track is empty/);
    await p.locator('#pm-toast').waitFor({state:'hidden',timeout:5000});await p.locator('#pm-again').click();await p.waitForFunction(()=>SkyRun.st.phase==='menu');
    endCheck={zeroPoints:moved.score===0,gpxStatus,returnedToMenu:true,muteToggleRestored:true,musicToggleAndStop:true};
  }
  assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(missing,[]);
  const result={tag,readyMs,startMs,menu,menuRepeat,start,heldSnapshot,turnSnapshot,moved,samples,errors,shader,missing,interactionErrors,weatherRanges,endCheck};
  records.push(result);console.log(JSON.stringify({tag,readyMs,startMs,cloudMeshes:samples.chase.cloudMeshes,cloudGeometries:samples.chase.cloudGeometries,fog:samples.chase.fog,render:samples.chase.render,memory:samples.chase.memory,frameMs:samples.chase.frameMs,syncMs:samples.chase.finishedMs}));
 }finally{await ctx.close()}
}
try{for(const mobile of [false,true])for(const version of ['before','after'])if(!process.env.VISUAL_CASE||process.env.VISUAL_CASE===version+'-'+(mobile?'mobile':'desktop'))await run(mobile,version)}
finally{await writeFile(evidence+'/results.json',JSON.stringify(records,null,2));await browser.close();server.close()}
