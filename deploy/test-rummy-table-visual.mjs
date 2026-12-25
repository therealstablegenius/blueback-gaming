// Matched local-only practice room. The same room ID and same public
// projection survive reload. No production accounts, wagers or wallet calls.
// Requires existing Playwright + Chromium and a matching baseline build.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;
assert.ok(base,'BASELINE_ASSET_DIR with parent blueback3d.js, stage.css, room.js and room.css');
const output=resolve(process.env.EVIDENCE_DIR||'../rummy-table-evidence');
await mkdir(output,{recursive:true});
const store=openStore(),server=localServer(new MachineCore(store),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const assets=['blueback3d.js','stage.css','room.js','room.css'];
const cases=[
 ['tunk-desktop','tunk',960,720,false,'reduce',''],
 ['pitty-mobile','pitty-pat',390,844,true,'reduce',''],
 ['tunk-compact','tunk',320,568,true,'reduce',''],
 ['pitty-high','pitty-pat',960,720,false,'no-preference','&quality=high'],
 ['dominoes-control','dominoes',390,844,true,'reduce',''],
];
let browser;
const results=[];
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 for(const [name,game,w,h,touch,motion,quality] of cases){
  if(process.env.CASES&&!process.env.CASES.split(',').includes(name))continue;
  const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:motion,serviceWorkers:'block'});
  const errors=[],warnings=[],page=await context.newPage();
  const result={name,game,viewport:[w,h],touch,motion,quality,errors,warnings};
  try{
   await context.addInitScript(()=>{
    // Count the actual WebGL submissions during synchronous settled-frame
    // render+readback only, not PMREM creation, browser compositor, or FPS.
    for(const C of [globalThis.WebGL2RenderingContext,globalThis.WebGLRenderingContext]){
     if(!C)continue;
     for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=C.prototype[method];if(!fn||fn.__counted)continue;
      const wrapped=function(...args){if(window.__drawStats){const num=method.startsWith('drawElements')?args[1]:args[2],instances=method.endsWith('Instanced')?args[method.startsWith('drawElements')?4:3]:1;window.__drawStats.calls++;if(args[0]===this.TRIANGLES)window.__drawStats.triangles+=(num/3)*instances;}return fn.apply(this,args)};wrapped.__counted=true;
      C.prototype[method]=wrapped;
     }
    }
   });
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('console',m=>{
    if(/WebGLProgram|shader error|GL_INVALID|3D unavailable/i.test(m.text()))errors.push(m.text().slice(0,300));
    if(/context lost|context restored/i.test(m.text()))warnings.push(m.text().slice(0,300));
   });
   let variant='before';
   // Exactly the same local server and all other assets. Only four visual
   // assets are replaced in parent view. No remote connections.
   await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin!==origin)return r.abort();
    const file=url.pathname.slice(1);
    if(variant==='before'&&assets.includes(file))return r.fulfill({path:resolve(base,file),contentType:file.endsWith('.css')?'text/css':'text/javascript'});
    return r.continue();
   });
   const click=l=>touch?l.tap():l.click();
   const ready=()=>page.waitForFunction(()=>document.body.classList.contains('focused')&&document.body.classList.contains('rendered')&&document.querySelector('#game-area .cards'),null,{timeout:40000});
   const stage=page.locator('.stage'),canvas=stage.locator('canvas');
   const hand=()=>game==='dominoes'?page.locator('#game-area .cards .domino'):page.locator('#game-area .hand-panel').filter({has:page.locator('.hand-label',{hasText:/^Your hand$/})}).locator('.cards button');
   const labels=()=>hand().evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')));
   const capture=async()=>{
    const obj=await page.evaluate(()=>{
     const c=document.querySelector('.stage canvas'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
     const rect=c.getBoundingClientRect(),snap=()=>({phase:room?.state?.phase,version:room?.version,seat:room?.seat,hand:room?.state?.hand,selection:[...selection]});
     const settled=snap(),measure=()=>{
      window.__drawStats={calls:0,triangles:0};const t=performance.now();
      window.stageFrame({game,room,selection});gl.finish();
      const pixel=new Uint8Array(4);gl.readPixels(Math.floor(c.width/2),Math.floor(c.height/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      const ms=performance.now()-t,draw=window.__drawStats;window.__drawStats=null;
      return {...draw,ms,error:gl.getError()};
     };
     measure();measure();const samples=Array.from({length:6},measure);
     const own=[...document.querySelectorAll('#game-area .hand-panel')].find(e=>e.querySelector('.hand-label')?.textContent==='Your hand'),bar=document.querySelector('#game-controls').getBoundingClientRect();
     const hitCards=Array.from(own?.querySelectorAll('.cards button')||[],e=>{const b=e.getBoundingClientRect(),px=(b.left+b.right)/2,py=(b.top+b.bottom)/2;return {label:e.getAttribute('aria-label'),top:b.top,bottom:b.bottom,width:b.width,height:b.height,hit:e.contains(document.elementFromPoint(px,py)),barOverlap:Math.max(0,Math.min(b.bottom,bar.bottom)-Math.max(b.top,bar.top))*Math.max(0,Math.min(b.right,bar.right)-Math.max(b.left,bar.left))}});
     return {quality:new URLSearchParams(location.search).get('quality'),scrollY:window.scrollY,hitCards,settled,after:snap(),samples,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,buffer:[c.width,c.height],css:[rect.width,rect.height],bodyWidth:document.documentElement.scrollWidth,status:document.querySelector('#table-status').textContent,controls:[...document.querySelectorAll('#game-controls button')].map(e=>[e.textContent,e.disabled]),buttons:[...document.querySelectorAll('#game-controls button')].map(e=>({label:e.textContent,rect:[e.offsetWidth,e.offsetHeight]}))};
    });
    assert.deepEqual(obj.settled,obj.after,'public state changed during render-only capture');
    assert.ok(obj.samples.every(x=>x.error===0&&x.calls>0));
    return obj;
   };
   // Actual no-account local practice opening; sample must be clearly
   // distinguished from the authoritative hand in the candidate.
   await page.goto(origin+'/room?game='+game+quality,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:40000});
   result.beforePreview=await stage.evaluate(e=>({label:getComputedStyle(e,'::after').content,flag:e.dataset.rummyPreview??null}));
   await stage.screenshot({path:output+'/'+name+'-before-preview.jpg',type:'jpeg',quality:92});
   await click(page.locator('#solo-table'));await ready();
   // Seating currently canonicalizes the URL to the room id. Restore the
   // explicit high-tier request for the same tier after the candidate reload.
   if(quality) await page.evaluate(()=>{const u=new URL(location.href);u.searchParams.set('quality','high');history.replaceState(null,'',u)});
   await page.waitForTimeout(motion==='reduce'?150:1000);
   const oldURL=page.url();const oldLabels=await labels();assert.ok(oldLabels.length);
   result.before=await capture();result.before.labels=oldLabels;
   await stage.screenshot({path:output+'/'+name+'-before.jpg',type:'jpeg',quality:93});
   await page.screenshot({path:output+'/'+name+'-before-room.jpg',type:'jpeg',quality:85});
   // Real stage centre-ray selection is left to the authoritative DOM hook.
   const stagePick=async()=>{
    const list=await labels(),n=list.length,i=Math.floor(n/2),r=await canvas.boundingBox();
    assert.ok(r&&r.height>0);
    const aspect=r.width/r.height,d=Math.max(5/aspect,2)/.5359+.36;
    const width=Math.min(game==='dominoes'?.71:.88,4.95/n);
    const x=(i-(n-1)/2)*width,pixel=r.x+r.width/2+x*r.height/(2*Math.tan(Math.PI/12)*(d+.17));
    if(touch)await page.touchscreen.tap(pixel,r.y+r.height/2);else await page.mouse.click(pixel,r.y+r.height/2);
    const selected=await hand().evaluateAll(es=>es.filter(e=>e.classList.contains('selected')).map(e=>e.getAttribute('aria-label')));
    assert.deepEqual(selected,[list[i]],'3D centre click mapped to the wrong canonical card/tile');
    return {index:i,selected};
   };
   result.beforePick=await stagePick();
   variant='after';const t=performance.now();
   await page.reload({waitUntil:'domcontentloaded'});await ready();
   result.afterReadyMs=performance.now()-t;
   await page.waitForTimeout(motion==='reduce'?150:1000);
   assert.equal(page.url(),oldURL);
   const afterLabels=await labels();assert.deepEqual(afterLabels,oldLabels);
   result.after=await capture();result.after.labels=afterLabels;
   assert.deepEqual(result.after.settled,result.before.settled,'different room projection');
   assert.deepEqual(result.after.controls,result.before.controls,'different control availability');
   assert.deepEqual(result.after.buffer,result.before.buffer);
   assert.equal(result.after.quality,result.before.quality);
   if(quality)assert.equal(result.after.quality,'high');
   if(game!=='dominoes'){
    assert.ok(result.after.hitCards.every(c=>c.barOverlap===0),'action bar overlaps the actual hand');
    assert.ok(result.after.hitCards.every(c=>c.width>=44&&c.height>=44),'touch target too small');
    await hand().first().scrollIntoViewIfNeeded();
    assert.ok(await hand().evaluateAll(es=>es.every(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})),'hand centers not available after scrolling');
   }
   assert.ok(result.after.bodyWidth<=w,'horizontal page overflow');
   await stage.screenshot({path:output+'/'+name+'-after.jpg',type:'jpeg',quality:93});
   await page.screenshot({path:output+'/'+name+'-after-room.jpg',type:'jpeg',quality:85});
   result.afterPick=await stagePick();assert.deepEqual(result.afterPick,result.beforePick);
   await stage.screenshot({path:output+'/'+name+'-after-selected.jpg',type:'jpeg',quality:93});
   // Pause and resume through existing real UI; keyboard card selection
   // remains available even though the decorative canvas is aria-hidden.
   if(game!=='dominoes'){
    assert.equal(await stage.getAttribute('data-rummy-preview'),'false');
    await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor();
    assert.ok(await page.locator('#game-controls button').evaluateAll(es=>es.every(e=>e.disabled)));
    await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor({state:'detached'});
    const k=(result.afterPick.index+1)%oldLabels.length;
    await hand().nth(k).press('Enter');
    const keyboardSelected=await hand().evaluateAll(es=>es.filter(e=>e.classList.contains('selected')).map(e=>e.getAttribute('aria-label')));
    assert.ok(keyboardSelected.includes(oldLabels[k]));
    result.keyboardSelected=keyboardSelected;
    assert.equal(await hand().nth(k).getAttribute('aria-pressed'),'true');
    assert.equal(await hand().nth(k).evaluate(e=>e===document.activeElement),true,'keyboard selection lost focus');
    if(name==='tunk-desktop'){
     const supported=await page.evaluate(()=>{const gl=document.querySelector('.stage canvas').getContext('webgl2');window.__lose=gl.getExtension('WEBGL_lose_context');if(!window.__lose)return false;window.__lose.loseContext();return true;});
     assert.ok(supported,'test context-loss extension unavailable');
     await page.waitForFunction(()=>!document.body.classList.contains('rendered'));
     await page.evaluate(()=>window.stageFrame({game,room,selection}));
     assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('rendered')),false);
     assert.equal(await hand().count(),oldLabels.length);
     await hand().first().press('Enter');
     await page.waitForTimeout(200);
     await page.evaluate(()=>window.__lose.restoreContext());
     await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:40000});
     result.contextRecovery=true;
     assert.deepEqual(await labels(),oldLabels);
    }
    // Candidate preview on independent navigation (never creates a second seat).
    await page.goto(origin+'/room?game='+game+quality);
    await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:40000});
    result.afterPreview=await stage.evaluate(e=>({label:getComputedStyle(e,'::after').content,flag:e.dataset.rummyPreview??null}));
    assert.equal(result.afterPreview.flag,'true');assert.match(result.afterPreview.label,/not your hand/);
    await stage.screenshot({path:output+'/'+name+'-after-preview.jpg',type:'jpeg',quality:92});
   }
   assert.deepEqual(errors,[]);
   result.passed=true;
  }catch(e){result.passed=false;result.failure=String(e);process.exitCode=1;}
  finally{await context.close();results.push(result);await writeFile(output+'/results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify({name,passed:result.passed,failure:result.failure,before:result.before?.samples,after:result.after?.samples,errors}));}
 }
}finally{await browser?.close();server.close();store.db.close();}
