// Actual local browser comparison; no live play, no wager, no external asset.
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=resolve(process.env.BASELINE_ASSET_DIR||'../solitaire-base-1347'),out=resolve(process.env.EVIDENCE_DIR||'../solitaire-evidence-1347');await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles={desktop:[1363,936,false,'no-preference'],mobile:[390,844,true,'reduce'],landscape:[568,320,true,'reduce'],compact:[320,568,true,'reduce'],high:[960,540,false,'reduce'],retina:[1363,936,false,'reduce']};
const fixture={game:'solitaire',room:{id:'visual-fixture',version:999,seat:0,status:'active',state:{board:{stockCount:16,waste:[35,14],foundations:[[0,1,2],[],[26,27],[]],tableau:[{cards:[null,23,48],open:2},{cards:[],open:0},{cards:[null,null,7],open:1},{cards:[49],open:1},{cards:[null,null,15],open:1},{cards:[null,42],open:1},{cards:[],open:0}],moves:23},opponentFoundations:4}},selection:[]};
const rows=[];
async function run(profile,version){
 const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const [width,height,mobile,motion]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:profile==='retina'?2:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
 try{const page=await ctx.newPage(),errors=[],missing=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(/3D unavailable|WebGLProgram|shader error|GL_INVALID|INVALID_OPERATION|INVALID_VALUE/i.test(m.text()))errors.push(m.text())});page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+':'+new URL(r.url()).pathname)});
 if(version==='before')for(const f of ['blueback3d.js','room.css'])await page.route('**/'+f,r=>r.fulfill({path:resolve(baseline,f),contentType:f.endsWith('.css')?'text/css':'text/javascript'}));
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.fallback():r.abort());
 await page.addInitScript(()=>{const d=window.__draw={calls:0,triangles:0,uploads:[]};const tp=WebGL2RenderingContext.prototype,ts=tp.texSubImage2D;tp.texSubImage2D=function(...args){const src=args.at(-1);if(src?.width&&src?.height)d.uploads.push([src.width,src.height]);return ts.apply(this,args)};for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const p=WebGL2RenderingContext.prototype,f=p[name];p[name]=function(...args){d.calls++;if(args[0]===this.TRIANGLES)d.triangles+=(name.includes('Elements')?args[1]:args[2])/3*(name.includes('Instanced')?args.at(-1):1);return f.apply(this,args)}}});
 const click=l=>mobile?l.tap():l.click(),started=Date.now();await page.goto(origin+'/room?game=solitaire'+(['high','retina'].includes(profile)?'&quality=high':''),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:45000});const ready=Date.now()-started;
 const stage=page.locator('.stage');await stage.scrollIntoViewIfNeeded();await stage.screenshot({path:`${out}/${version}-${profile}-menu.jpg`,type:'jpeg',quality:92});
 await click(page.locator('#solo-table'));await page.locator('.tableau-col').first().waitFor({timeout:30000});assert.equal(await page.locator('.tableau-col').count(),7);
 const stats=await page.evaluate(()=>{const c=document.querySelector('.stage canvas'),g=c.getContext('webgl2'),ex=g.getExtension('WEBGL_debug_renderer_info'),bounds=e=>{const r=e.getBoundingClientRect();return [r.width,r.height]};const buttons=[...document.querySelectorAll('.column-target')],card=document.querySelector('.tableau .playing-card'),index=card.querySelector('.card-index');return {viewport:[innerWidth,innerHeight],buffer:[c.width,c.height],gpu:ex?g.getParameter(ex.UNMASKED_RENDERER_WEBGL):'unknown',scrollWidth:document.documentElement.scrollWidth,stageAria:c.parentElement.getAttribute('aria-hidden'),targets:buttons.map(bounds),card:bounds(card),rankPx:parseFloat(getComputedStyle(index).fontSize),rankDirection:getComputedStyle(index).flexDirection,boardHeight:document.querySelector('.tableau').getBoundingClientRect().height,controls:[...document.querySelectorAll('.deck button')].map(e=>e.id),motion:matchMedia('(prefers-reduced-motion:reduce)').matches}});
 assert.equal(stats.stageAria,'true');assert.ok(stats.scrollWidth<=width+1);assert.ok(stats.targets.every(([w,h])=>w>=24&&h>=24));
 await page.locator('.tableau').scrollIntoViewIfNeeded();
 const occlusion=await page.evaluate(()=>{const b=document.querySelector('#game-controls').getBoundingClientRect();return [...document.querySelectorAll('.tableau .playing-card:not(:disabled)')].map(c=>{const a=c.getBoundingClientRect();return Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))*Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))})});
 if(version==='after')assert.ok(occlusion.every(x=>x===0),'game control strip must not cover playable cards');
 await page.locator('.tableau').screenshot({path:`${out}/${version}-${profile}-board.jpg`,type:'jpeg',quality:92});
 const stock=page.getByRole('button',{name:'Stock 24',exact:true});assert.ok(await stock.isEnabled());await stock.focus();assert.ok(await stock.evaluate(e=>e===document.activeElement));
 await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor();assert.ok(await page.locator('.pause-veil').count());await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor({state:'detached'});
 const t=Date.now();if(mobile)await stock.tap();else await stock.press('Enter');await page.getByRole('button',{name:'Stock 23',exact:true}).waitFor({timeout:12000});const actionMs=Date.now()-t;
 const waste=await page.locator('.sol-head .playing-card').getAttribute('aria-label');assert.ok(waste&&!/face.down/i.test(waste));
 // One card selection and clear, no game rule or RNG override.
 const playable=version==='after'?page.locator('.tableau .playing-card:not(:disabled)').last():page.locator('.tableau .playing-card:not(:disabled)').first();await click(playable);assert.ok(await page.locator('.tableau .playing-card.selected').count());await page.getByRole('button',{name:'Clear selection',exact:true}).click();assert.equal(await page.locator('.tableau .playing-card.selected').count(),0);
 await stage.scrollIntoViewIfNeeded();
 const animation=await page.evaluate(async fixture=>{window.__draw.calls=window.__draw.triangles=0;window.stageFrame(fixture);const initial=window.__draw.calls;await new Promise(r=>setTimeout(r,1000));return {initial,additional:window.__draw.calls-initial}},fixture);
 if(motion==='reduce'||version==='after')assert.equal(animation.additional,0,'overview should settle without background animation');
 await stage.screenshot({path:`${out}/${version}-${profile}-fixture.jpg`,type:'jpeg',quality:92});
 const perf=await page.evaluate(fixture=>{const c=document.querySelector('.stage canvas'),g=c.getContext('webgl2'),px=new Uint8Array(4),durations=[],counts=[];for(let i=0;i<10;i++){window.__draw.calls=window.__draw.triangles=0;let t=performance.now();window.stageFrame(fixture);g.readPixels(c.width>>1,c.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,px);g.finish();if(i>=3){durations.push(performance.now()-t);counts.push([window.__draw.calls,window.__draw.triangles])}}return {durations,counts,buffer:[c.width,c.height]}},fixture);
 let resizeTier=null;
 if(profile==='retina'&&version==='after'){
  const large=await page.evaluate(()=>window.__draw.uploads);
  assert.ok(large.some(([w,h])=>w===832&&h===1280),'high-density atlas uploaded');
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.querySelector('.stage canvas').width<1000);
  const small=await page.evaluate(f=>{window.stageFrame({...f,room:{...f.room,version:1000}});const g=document.querySelector('.stage canvas').getContext('webgl2');g.finish();return {uploads:window.__draw.uploads,error:g.getError()}},fixture);
  assert.equal(small.error,0);assert.ok(small.uploads.some(([w,h])=>w===416&&h===640),'low-density atlas uploaded after resize');
  await page.setViewportSize({width:1363,height:936});
  await page.waitForFunction(()=>document.querySelector('.stage canvas').width>1500);
  const again=await page.evaluate(f=>{window.stageFrame({...f,room:{...f.room,version:1001}});const g=document.querySelector('.stage canvas').getContext('webgl2');g.finish();return {uploads:window.__draw.uploads,error:g.getError()}},fixture);
  assert.equal(again.error,0);assert.ok(again.uploads.filter(([w,h])=>w===832&&h===1280).length>=2,'large atlas recreated after second resize');resizeTier={large,small,again};
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);return {profile,version,ready,stats,occlusion,actionMs,waste,animation,perf,resizeTier,errors,missing};
 }finally{await ctx.close();server.close()}
}
try{for(const profile of (process.env.PROFILES||'desktop,mobile,landscape,compact,high').split(',')){const order=process.env.REVERSE_ORDER==='1'?['after','before']:['before','after'];const x=await run(profile,order[0]),y=await run(profile,order[1]),[a,b]=order[0]==='before'?[x,y]:[y,x];assert.deepEqual(a.stats.controls,b.stats.controls);assert.deepEqual(a.perf.buffer,b.perf.buffer);rows.push(a,b);await writeFile(out+'/paired.json',JSON.stringify(rows,null,2));console.log(JSON.stringify({profile,before:a,after:b}))}}finally{await browser.close()}
