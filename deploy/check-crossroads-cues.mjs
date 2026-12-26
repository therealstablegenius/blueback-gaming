// Crossroads cue timing/layout paired on exact built assets. No user data, network writes, or paid media.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
const root = resolve('dist-casino'), out = resolve(process.env.EVIDENCE_DIR), beforeDir = resolve(process.env.BASELINE_ASSET_DIR);
const floor = resolve(root, 'casino-floor');
const { BOOK, ACTS } = await import(pathToFileURL(resolve(floor, 'crossroads-book.js')));
const headings = ACTS.flatMap(a=>a.beats).concat(BOOK.finale).filter(b=>['place','cue','title'].includes(b.k)).map(b=>({ text:b.text, id:b.k==='cue'?'cue':'slug' }));
const longSlug=headings.filter(b=>b.id==='slug').sort((a,b)=>b.text.length-a.text.length)[0].text;
const longCue=headings.filter(b=>b.id==='cue').sort((a,b)=>b.text.length-a.text.length)[0].text;
await mkdir(out,{recursive:true});
const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles = [
  {name:'desktop',width:1280,height:720,reduce:false},
  {name:'desktop-still',width:1280,height:720,reduce:true},
  {name:'portrait',width:390,height:844,touch:true,reduce:false},
  {name:'compact-still',width:320,height:568,touch:true,reduce:true},
  {name:'landscape-still',width:568,height:320,touch:true,reduce:true},
];
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm','.glb':'model/gltf-binary'};
const rows=[], app=[];
async function pageFor(p,version){
 const page=await browser.newPage({viewport:{width:p.width,height:p.height},deviceScaleFactor:1,isMobile:!!p.touch,hasTouch:!!p.touch,reducedMotion:p.reduce?'reduce':'no-preference',serviceWorkers:'block'});
 await page.routeWebSocket(/.*/,ws=>ws.close());
 await page.route('**/*',async route=>{
   const req=route.request(), url=new URL(req.url());
   if(url.origin!=='https://blueback.test'||req.method()!=='GET'||url.pathname.startsWith('/api/')||/\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(url.pathname))return route.abort();
   let file=resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+'/'))return route.abort();
   if(version==='before'&&['/casino-floor/crossroads.js','/casino-floor/crossroads.css'].includes(url.pathname))file=resolve(beforeDir,url.pathname.split('/').at(-1));
   const body=await readFile(file).catch(()=>null);
   return body?route.fulfill({body,contentType:mime[extname(file)]||'application/octet-stream'}):route.fulfill({status:404,body:''});
 });
 page.setDefaultTimeout(45000);
 return page;
}
function functionLine(js,re){const line=js.match(re)?.[0];assert.ok(line,'exact source function missing');return line;}
try{
 for(const p of profiles)for(const version of ['before','after']){
   const page=await pageFor(p,version);
   try{
     const source=await readFile(resolve(version==='before'?beforeDir:floor,'crossroads.js'),'utf8');
     const slug=functionLine(source,/^async function slug\(text\).*$/m);
     const cue=functionLine(source,/^const cueCard = async \(text\).*$/m);
     const css=await readFile(resolve(version==='before'?beforeDir:floor,'crossroads.css'),'utf8');
     const walk=await readFile(resolve(floor,'walk-kit.css'),'utf8');
     const radio=await readFile(resolve(floor,'sexchun8.css'),'utf8');
     await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>'+walk+'\n'+css+'\n'+radio+'</style><canvas id="view"></canvas><p id="slug"></p><p id="cue"></p><aside class="sx8 sx8-tr on tv"><div class="sx8-h"><span>Radio fixture</span><button>On</button></div><div class="sx8-v"><div style="width:200px;height:200px;background:#171717"></div></div><div class="sx8-c"><button>Move</button></div></aside>');
     // Exact source handlers + styles; only clock/squelch replaced with an isolated wall-clock/silent spy.
     await page.addScriptTag({content:`const $=id=>document.getElementById(id), STILL=matchMedia('(prefers-reduced-motion: reduce)').matches; let hits=0; const snd={hit(){hits++}}, pause=s=>new Promise(r=>setTimeout(r,s*1000)); ${slug}\n${cue}\nwindow.testCue={slug,cueCard,hits:()=>hits};`});
     const fit = await page.evaluate(heads=>{
       return heads.map(({id,text})=>{const e=document.getElementById(id);e.textContent=text;const r=document.createRange();r.selectNodeContents(e);const rects=[...r.getClientRects()];return {id,text,fit:rects.every(r=>r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1),maxOverflow:Math.max(0,...rects.map(r=>Math.max(-r.left,r.right-innerWidth,-r.top,r.bottom-innerHeight)))}});
     },headings);
     const opacity=id=>page.$eval('#'+id,e=>Number(getComputedStyle(e).opacity));
     const durations=[];
     for(const [id,t] of [['slug',longSlug],['cue',longCue]]){
       await page.evaluate(({id,t})=>{document.getElementById('slug').textContent='';document.getElementById('cue').textContent='';window.started=performance.now();window.finished=null;const f=id==='slug'?testCue.slug:testCue.cueCard;window.pending=f(t).then(()=>{window.finished=performance.now();});},{id,t});
       await page.waitForTimeout(450);
       const at450=await opacity(id);
       const radioDuring=await page.$eval('.sx8',e=>getComputedStyle(e).visibility);
       await page.screenshot({path:resolve(out,p.name+'-'+version+'-'+id+'.png')});
       const delay=await page.evaluate(async()=>{await window.pending;return window.finished-window.started;});
       await page.waitForTimeout(300);
       const final=await opacity(id);
       const radioAfter=await page.$eval('.sx8',e=>getComputedStyle(e).visibility);
       durations.push({id,at450,delayMs:Math.round(delay),final,radioDuring,radioAfter});
       assert.equal(radioAfter,'visible','radio not restored after cue');
       assert.equal(radioDuring,version==='after'?'hidden':'visible','cue/radio priority mismatch');
       if(version==='after'){
         assert.ok(at450>=0.95,`${p.name} ${id} hidden: ${at450}`);
         assert.ok(final<=.01,`${p.name} ${id} did not clear`);
         assert.ok(delay>=(id==='slug'?2380:1580),'hold shortened');
       }
     }
     const hits=await page.evaluate(()=>testCue.hits());
     assert.equal(hits,1,'squelch call lost');
     if(version==='after')assert.ok(fit.every(b=>b.fit),JSON.stringify(fit.filter(b=>!b.fit)));
     rows.push({profile:p.name,version,viewport:[p.width,p.height],reduced:p.reduce,fit:fit.filter(b=>b.fit).length,total:fit.length,overflow:fit.filter(b=>!b.fit),durations,hits});
   }finally{await page.close();}
 }
 assert.ok(rows.filter(r=>r.version==='before'&&r.reduced).every(r=>r.durations.every(d=>d.at450<.1)),'baseline reduced motion issue not reproduced');
 assert.ok(rows.some(r=>r.version==='before'&&r.overflow.length),'baseline narrow cropping not reproduced');
 // Actual built runtime: start through normal user interface; accelerate the existing test-only game clock
 // after boot, not the fixture measurement. Only same-origin static resources, muted media; no live state.
 for(const p of [profiles[0],profiles[3]]){
   const page=await pageFor(p,'after'), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
     await page.goto('https://blueback.test/casino-floor/crossroads.html?quality=low',{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>!!globalThis.crossroads&&!!globalThis.BBStation);
     await page.evaluate(()=>{
       const st=BBStation, cues=['slug','cue'];
       window.radioCueChecks=[];
       const record=e=>window.radioCueChecks.push({id:e.id,active:e.classList.contains('on'),visibility:getComputedStyle(st.box).visibility,power:st.on,volume:st.set.vol});
       const observer=new MutationObserver(records=>{for(const e of new Set(records.map(r=>r.target))) record(e);});
       for(const id of cues)observer.observe(document.getElementById(id),{attributes:true,attributeFilter:['class']});
       window.radioInitial={power:st.on,volume:st.set.vol};
     });
     const enter=page.locator('#enter'); if(p.touch)await enter.tap();else await enter.press('Enter');
     // Keep the renderer active but use provided accelerated clock to reach first playable studio task.
     await page.evaluate(()=>{crossroads.g.fast=8;});
     const deadline=Date.now()+120000;
     while(Date.now()<deadline){
       if(await page.evaluate(()=>!!crossroads.g.spots?.length))break;
       const button=page.locator('#talk:not([hidden]) button.go').first();
       if(await button.isVisible()){if(p.touch)await button.tap();else await button.press('Enter');}
       await page.waitForTimeout(150);
     }
     const initial=await page.evaluate(()=>({act:document.getElementById('act').textContent, task:crossroads.g.spots?.[0]?.label, cue:document.getElementById('cue').textContent, on:document.getElementById('cue').classList.contains('on'),x:crossroads.eye.x,z:crossroads.eye.z,renderer:crossroads.W.renderer.getContext().getParameter(crossroads.W.renderer.getContext().RENDERER), canvas:[crossroads.W.renderer.domElement.width,crossroads.W.renderer.domElement.height]}));
     assert.match(initial.act,/Dead Air/);assert.match(initial.task,/Search the soundboard/i);assert.equal(initial.cue,'PLAYER CONTROL ENABLED');assert.equal(initial.on,false);
     await page.evaluate(()=>{crossroads.g.fast=1;});
     const radioChecks=await page.evaluate(()=>({initial:window.radioInitial,checks:window.radioCueChecks,visible:getComputedStyle(BBStation.box).visibility,power:BBStation.on,volume:BBStation.set.vol}));
     assert.ok(radioChecks.checks.some(r=>r.active&&r.id==='cue'),'real control cue not observed');
     assert.ok(radioChecks.checks.filter(r=>r.active).every(r=>r.visibility==='hidden'),'radio obscured actual cinematic cue');
     assert.equal(radioChecks.visible,'visible');
     assert.equal(radioChecks.power,radioChecks.initial.power);assert.equal(radioChecks.volume,radioChecks.initial.volume);
     // Keyboard and touch-pad input at the same initial scene, no forced player position.
     const b=page.locator('#pad [data-k=KeyW]');
     const hitTargets=p.touch?await page.evaluate(()=>['#pad [data-k=KeyW]','#use'].map(sel=>{const e=document.querySelector(sel),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {sel,accessible:!!hit&&e.contains(hit),hit:hit?.id||hit?.className||hit?.tagName};})):[];
     assert.ok(hitTargets.every(r=>r.accessible),JSON.stringify(hitTargets));
     if(p.touch)await b.dispatchEvent('pointerdown',{pointerType:'touch',pointerId:1});else await page.keyboard.down('KeyW');
     await page.waitForFunction(({x,z})=>Math.hypot(crossroads.eye.x-x,crossroads.eye.z-z)>.04,initial,{timeout:15000});
     if(p.touch)await b.dispatchEvent('pointerup',{pointerType:'touch',pointerId:1});else await page.keyboard.up('KeyW');
     await page.screenshot({path:resolve(out,p.name+'-after-studio.png')});
     assert.deepEqual(errors,[]);
     app.push({profile:p.name,...initial,moved:true,radioChecks,hitTargets,errors});
   }catch(e){await page.screenshot({path:resolve(out,p.name+'-app-failed.png')}).catch(()=>{});throw e;}
   finally{await page.close();}
 }
}finally{
 await writeFile(resolve(out,'results.json'),JSON.stringify({method:'Chromium SwiftShader, DPR 1; fixture clock wall-time, app accelerated test clock; no physical GPU, touch pointer events on mobile emulation, no audio listening',cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,platform:os.platform(),chromium:browser.version(),longSlug,longCue,rows,app},null,2));
 await browser.close();
}
console.log(JSON.stringify({rows:rows.map(({profile,version,fit,total,durations})=>({profile,version,fit,total,durations})),app},null,2));
