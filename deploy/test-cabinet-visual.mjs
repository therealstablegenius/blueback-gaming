// Optional, actual production-format local browser regression. No live wagers.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'cabinet-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[1348,928,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
let results=[];
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
try{
 for(const name of (process.env.PROFILES||'desktop').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
  const [width,height,mobile,dpr]=profiles[name],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],missing=[];page.setDefaultTimeout(30000);
  try{
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|3D unavailable/i.test(m.text()))errors.push(m.text().slice(0,200));});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
   await page.route('**/*',r=>{let u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const f=u.pathname.split('/').at(-1);
    if(version==='before'&&['blueback3d.js','app.js','stage.js','stage.css'].includes(f))return r.fulfill({path:resolve(base,f),contentType:f.endsWith('.css')?'text/css':'text/javascript'});
    return r.continue();
   });
   // Count draw calls/triangles for staged synchronous render probes. Instrument
   // WebGL only in this test context, no changes to the shipped renderer.
   await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype;
    window.__cabDraws=null;
    for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     const old=proto[method];if(!old)continue;
     proto[method]=function(mode,...args){if(window.__cabDraws){const count=method.includes('Elements')?args[0]:args[1],instances=method.endsWith('Instanced')?args.at(-1):1;__cabDraws.calls++;if(mode===this.TRIANGLES)__cabDraws.tris+=Math.floor(count/3)*instances;}return old.call(this,mode,...args)};
    }
   });
   const t=Date.now();await page.goto(origin+'/cabinet?mode=classic'+(process.env.QUALITY?'&quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.body.classList.contains('rendered')&&!document.querySelector('#spin-button').disabled);
   const readyMs=Date.now()-t;await page.waitForTimeout(850);
   const observed=()=>page.evaluate(()=>{
    const b=e=>{const r=e.getBoundingClientRect();return[xround(r.x),xround(r.y),xround(r.width),xround(r.height)]},xround=x=>Math.round(x*10)/10;
    const canvas=document.querySelector('.stage canvas'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',viewport:[innerWidth,innerHeight],buffer:[canvas.width,canvas.height],stage:b(canvas),aria:document.querySelector('#reels').getAttribute('aria-label'),overflow:document.documentElement.scrollWidth>innerWidth,scrollHeight:document.documentElement.scrollHeight,buttons:[...document.querySelectorAll('.deck button,.deck select,.stepper button,#spin-button')].map(e=>({id:e.id||e.getAttribute('aria-label'),rect:b(e),disabled:e.disabled})),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
   });
   const initial=await observed();
   await page.screenshot({path:out+'/'+version+'-'+name+'-classic.jpg',type:'jpeg',quality:86});
   // Neutral, synthetic render-only presentation fixture; never sent to backend.
   const metrics=await page.evaluate(()=>{
    const gl=document.querySelector('.stage canvas').getContext('webgl2'),grid=[['TENX7'],['SEVEN'],['BELL']];
    const frame={game:'classic',grid,spinning:false,winning:[],paylines:[[0,0,0]]},samples=[];
    for(let k=0;k<7;k++){
     window.__cabDraws={calls:0,tris:0};const a=performance.now();stageFrame(frame);gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));const ms=performance.now()-a;
     if(k>=2)samples.push({ms,...__cabDraws});window.__cabDraws=null;
    }return samples;
   });
   await page.locator('nav.deck select').selectOption('single');
   await page.waitForFunction(()=>document.querySelector('#reels').getAttribute('aria-label').includes('Reel 5:')&&document.querySelector('#machine-title').textContent.includes('SINGLE LINE'));
   const single=await observed();assert.ok(!single.overflow);
   await page.locator('nav.deck select').selectOption('five');
   await page.waitForFunction(()=>document.querySelector('#reels').getAttribute('aria-label').includes('Reel 5:'));
   const five=await observed();
   await page.screenshot({path:out+'/'+version+'-'+name+'-five.jpg',type:'jpeg',quality:86});
   // Render-only fixture: center line and three positions on one V line, with
   // the server projection explicitly provided, not inferred. No local wager.
   if(version==='after'){
    await page.evaluate(()=>stageFrame({game:'five',grid:[['BAR','BAR','CHERRY'],['BELL','BAR','SEVEN'],['CHERRY','BAR','BAR'],['BELL','BAR','WILD'],['SEVEN','BAR','CHERRY']],spinning:false,winning:[{lineIndex:0,count:5},{lineIndex:3,count:3}],paylines:[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2]]}));
    await page.locator('.stage canvas').screenshot({path:out+'/after-'+name+'-synthetic-markers.jpg',type:'jpeg',quality:90});
    // Switch away immediately to restore the app-owned display.
   }
   await page.locator('nav.deck select').selectOption('royale');
   await page.waitForFunction(()=>document.querySelector('#machine-title').textContent.includes('ROYALE')&&!document.querySelector('#spin-button').disabled);
   const royale=await observed();assert.ok(!royale.aria.includes('Reel 4'));
   await page.screenshot({path:out+'/'+version+'-'+name+'-royale.jpg',type:'jpeg',quality:86});
   // Use real local demo spin, check the exact backend reply against canvas labels and receipt.
   const spinReply=page.waitForResponse(r=>new URL(r.url()).pathname==='/spin'&&r.request().method()==='POST');
   const spin=page.locator('#spin-button');if(mobile)await spin.tap();else await spin.press('Enter');
   const response=await spinReply;assert.equal(response.status(),200);const result=await response.json();
   await page.waitForFunction(()=>!document.querySelector('#spin-button').disabled&&document.querySelector('#receipt-kind').textContent!=='No spin recorded');
   const names={TENX7:'10× 7',WILD:'WILD',SEVEN:'7',DIAMOND:'◆',BAR:'BAR',BELL:'🔔',CHERRY:'🍒'};
   const expected=result.grid.map((col,i)=>'Reel '+(i+1)+': '+col.map(x=>names[x]).join(', ')).join('; ');
   assert.equal(await page.locator('#reels').getAttribute('aria-label'),expected);
   const receipt=await page.evaluate(()=>({cost:document.querySelector('#receipt-cost').textContent,returned:document.querySelector('#receipt-return').textContent,proof:document.querySelector('#proof-status').textContent,kind:document.querySelector('#receipt-kind').textContent}));
   assert.equal(Number(receipt.cost.replaceAll(',','')),result.totalBet);assert.equal(Number(receipt.returned.replaceAll(',','')),result.totalAward??result.totalWin);
   await page.locator('#focus').click();await page.waitForFunction(()=>!document.body.classList.contains('focused'));await page.locator('#theme-select').selectOption('emerald');
   await page.locator('#limits-deck').click();await page.locator('#limits-dialog').waitFor({state:'visible'});await page.locator('#limits-close').click();
   const restored=await observed();let contextRestored=null;
   if(version==='after'){
    assert.ok(!initial.overflow&&!five.overflow&&!royale.overflow);
    for(const btn of initial.buttons)assert.ok(btn.rect[3]>=44&&btn.rect[2]>=44,JSON.stringify(btn));
    if(name==='desktop'){
     // Browser extension simulates loss/restoration; real 2D fallback must stay
     // visible while lost, even if resize triggers another frame.
     const contextLoss=await page.evaluate(()=>{const gl=document.querySelector('.stage canvas').getContext('webgl2'),x=gl.getExtension('WEBGL_lose_context');if(!x)return false;window.__cabLoss=x;x.loseContext();return true});
     if(contextLoss){await page.waitForFunction(()=>!document.body.classList.contains('rendered'));await page.evaluate(()=>dispatchEvent(new Event('resize')));assert.equal(await page.locator('#reels').evaluate(e=>getComputedStyle(e).opacity),'1');await page.waitForTimeout(300);await page.evaluate(()=>__cabLoss.restoreContext());await page.waitForFunction(()=>document.body.classList.contains('rendered'));assert.equal(await page.locator('#reels').getAttribute('aria-label'),expected);contextRestored=true}
    }
   }
   assert.equal(errors.length,0,errors.join('; '));assert.equal(missing.length,0,missing.join('; '));
   const record={name,version,readyMs,initial,single,five,royale,restored,receipt,contextRestored,quality:process.env.QUALITY||'auto',metrics,medianMs:median(metrics.map(x=>x.ms)),errors,missing};
   results.push(record);console.log(JSON.stringify(record));await writeFile(out+'/report.json',JSON.stringify(results,null,2));
  }catch(e){console.error(name,version,e);process.exitCode=1;}finally{await ctx.close();}
 }
}finally{await browser.close();server.close();}
