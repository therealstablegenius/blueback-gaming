// Isolated built hallway markup + CSS + opening/hall scripts, no room backend
// or external destinations, controlled out-of-order
// image deliveries, same assets and route. Run from repository root:
// BASELINE_ASSET_DIR=<parent files> EVIDENCE_DIR=<dir> CHROME_PATH=<chrome>
// PLAYWRIGHT_MODULE=<absolute playwright index> node deploy/test-hallway-stream.mjs
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {createServer} from 'node:http';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;
if(!base)throw Error('BASELINE_ASSET_DIR required');
const out=resolve(process.env.EVIDENCE_DIR||'../hallway-stream-evidence');
await mkdir(out,{recursive:true});
const staticRoot=resolve('dist-casino');
const assets=['index.html','floor.css','hall-v2.js'];
const manifest=JSON.parse(await readFile(resolve(staticRoot,'casino-floor/hall/scenes.json'),'utf8'));
const catalogCount=manifest.scenes.length+1;
assert.equal(catalogCount,101);
const catalogIds=new Set(['flagship',...manifest.scenes.map(x=>x.id)]);
// The full lobby contains external news/media links unrelated to the test.
// Use only the actual corridor header, all ten doors, the ambience picker,
// and movement controls copied verbatim from the two built HTML files.
// Strict CSP and allowlisted localhost assets; no third-party scripts/media,
// other room gameplay, membership, API traffic or external navigation.
function fixture(html){
 const start=html.indexOf('<section class="hallway" id="hallway"');
 const end=html.indexOf('<nav class="worlds"',start);
 const m=html.match(/<div class="hallway-controls"[\s\S]*?<\/div>/);
 assert.ok(start>=0&&end>start&&m);
 const corridor=html.slice(start,end),progress='<p class="hallway-progress" id="hallwayProgress" aria-live="polite"></p>';
 assert.ok(!/https?:\/\//i.test(corridor+m[0]),'fixture must not contain an external URL');
 return '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"><link rel="stylesheet" href="floor.css"><link rel="stylesheet" href="/doors.css"><link rel="stylesheet" href="phone-hud.css"></head><body><section id="opening" hidden><button id="openingSkip">Skip</button><button id="openingEnter">Enter</button></section>'+corridor+m[0]+progress+'</section><section id="casinoMain" hidden><p id="roomProbe">Local route fixture</p></section><script src="fixture-stub.js"></script><script src="opening.js"></script><script src="hall-v2.js"></script></body></html>';
}
const versions={before:fixture(await readFile(resolve(base,'index.html'),'utf8')),after:fixture(await readFile(resolve(staticRoot,'casino-floor/index.html'),'utf8'))};
let selected='after';
const CSP="default-src 'none'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; media-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 res.setHeader('Content-Security-Policy',CSP);
 if(p==='/casino-floor/'||p==='/casino-floor/index.html'){res.setHeader('Content-Type','text/html');return res.end(versions[selected]);}
 if(p==='/casino-floor/fixture-stub.js'){res.setHeader('Content-Type','text/javascript');return res.end("window.BBAudio={speak(){},tone(){}};window.Axiom0Rooms={showRoom(room){document.querySelector('#roomProbe').textContent=room}};");}
 const file=basename(p);
 if(p==='/doors.css'||(p.startsWith('/casino-floor/')&&['floor.css','hall-v2.js','opening.js','phone-hud.css','scenes.json'].includes(file))||(p.startsWith('/casino-floor/hall/')&&file.endsWith('.webp')&&catalogIds.has(file.slice(0,-5)))){
  try{
   const path=selected==='before'&&['floor.css','hall-v2.js'].includes(file)?resolve(base,file):resolve(staticRoot,p.slice(1));
   const bytes=await readFile(path);res.setHeader('Content-Type',p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'image/webp');return res.end(bytes);
  }catch{}
 }
 res.statusCode=404;res.end('not in local fixture');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;const results=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const profiles=[['desktop',960,720,false,'no-preference'],['phone',390,844,true,'reduce'],['compact',320,568,true,'reduce']];
const nav='/casino-floor/#/hallway';
async function open(variant,[profile,width,height,touch,motion],mode='race'){
 selected=variant;
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:motion,serviceWorkers:'block'});
 const page=await context.newPage(),requests=[],responses=[],errors=[],consoleErrors=[];
 const state={fail004:mode==='race',mode};
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&/CSP|Content Security Policy|WebGLProgram|shader error/i.test(m.text()))consoleErrors.push(m.text().slice(0,300))});
 if(mode==='saved-fail')await context.addInitScript(()=>localStorage.setItem('bb-hall-scene','BBH-007'));
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),p=u.pathname;
  if(u.origin!==origin||/\.(?:mp3|mp4|wav|ogg|m4a)$/i.test(p))return r.abort();
  const file=basename(p);
  if(p==='/casino-floor/hall/scenes.json'&&mode==='catalog-fail')return r.fulfill({status:503,body:'unavailable'});
  if(p.startsWith('/casino-floor/hall/')&&file.endsWith('.webp')){
   const rec={file,requestMs:performance.now()};requests.push(rec);
   const delay=mode==='race'?({'BBH-001.webp':2400,'BBH-002.webp':1400,'BBH-003.webp':100}[file]||0):0;
   if(delay)await sleep(delay);
   if((file==='BBH-004.webp'&&state.fail004)||(file==='BBH-007.webp'&&mode==='saved-fail')){
    try{await r.fulfill({status:404,body:'test failure'});responses.push({file,status:404,bytes:0})}catch{};return;
   }
   // Serve the original bytes, never substitute a synthetic image.
   try{const bytes=await readFile(resolve(staticRoot,'casino-floor/hall',file));await r.fulfill({body:bytes,contentType:'image/webp'});responses.push({file,status:200,bytes:bytes.length})}catch{};return;
  }
  return r.continue();
 });
 const start=performance.now();
 await page.goto(origin+nav,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.view==='hallway'&&document.querySelector('#corridor').dataset.scene==='flagship',null,{timeout:40000});
 const readyMs=performance.now()-start;
 const scroll=l=>l.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
 const click=async l=>{
  await scroll(l);
  const point=await l.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:e.contains(document.elementFromPoint(x,y))}});
  assert.ok(point.hit,'real control center not hit-testable');
  if(touch)await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
 };
 const shot=async (label,full=false)=>{
  if(process.env.SCREENSHOTS==='0')return;
  const path=out+'/'+profile+'-'+variant+'-'+mode+'-'+label+'.jpg';
  if(!full)await scroll(page.locator('#corridor'));
  await page.screenshot({path,type:'jpeg',quality:87,timeout:20000});
 };
 const snap=()=>page.evaluate(()=>{
  const co=document.querySelector('#corridor'), layers=[...co.querySelectorAll('.hall-scene')].map(e=>({on:e.classList.contains('on'),opacity:Number(getComputedStyle(e).opacity),z:getComputedStyle(e).zIndex,img:e.querySelector('img')?.getAttribute('src')||null,background:e.style.backgroundImage,decoded:!!e.querySelector('img')?.naturalWidth,transition:getComputedStyle(e).transitionDuration}));
  return {scene:co.dataset.scene,name:document.querySelector('#hallSceneName').textContent,status:document.querySelector('#hallSceneStatus')?.textContent||'',saved:localStorage.getItem('bb-hall-scene'),collection:document.querySelector('#hallCollection').value,look:co.style.getPropertyValue('--look-x'),progress:co.style.getPropertyValue('--hall-progress'),scrollY:window.scrollY,layers,glints:co.querySelectorAll('.hall-glints i').length,sceneNameVisible:!!document.querySelector('#hallSceneName').getClientRects().length};
 });
 const doorLayout=()=>page.evaluate(()=>{
  const all=[...document.querySelectorAll('#corridor .fp-door')];
  return all.map(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {href:e.getAttribute('href'),w:r.width,h:r.height,x:r.x,y:r.y,hit:e.contains(hit)}});
 });
 const pickerLayout=()=>page.evaluate(()=>[...document.querySelectorAll('.hall-scene-picker :is(button,select)')].map(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:e.id,w:r.width,h:r.height,hit:e.contains(hit),disabled:e.disabled}}));
 return {context,page,state,click,scroll,shot,snap,doorLayout,pickerLayout,requests,responses,errors,consoleErrors,readyMs,profile,width,height,touch,motion};
}
async function run(variant,profile){
 const p=await open(variant,profile);
 const {context,page,state,click,scroll,shot,snap,doorLayout,pickerLayout}=p;
 try{
  const initial=await snap(); console.log('ready',p.profile,variant,p.readyMs);
  await shot('initial');
  const start=performance.now();
  for(let i=0;i<3;i++)await click(page.locator('#hallNext'));
  const pending=await snap();
  await page.waitForFunction(()=>document.querySelector('#corridor').dataset.scene==='BBH-003',null,{timeout:10000});
  const firstLatestMs=performance.now()-start;
  // While fading, the incoming and outgoing layers should both exist,
  // with the outgoing fully opaque. Reduced motion should settle immediately.
  const firstLatest=await snap();
  await page.waitForTimeout(3000);
  const race=await snap(); console.log('race',p.profile,variant,race.scene,race.saved);
  const raceRequests=p.requests.map(x=>x.file),raceResponses=p.responses.slice();
  await shot('race');
  // Failure: user-visible name + saved selection must remain the last displayed plate.
  await click(page.locator('#hallNext'));
  await page.waitForTimeout(500);
  const failed=await snap(); console.log('failed-image case',p.profile,variant,failed.scene,failed.saved);
  await scroll(page.locator('.hall-scene-picker'));
  const picker=await pickerLayout();
  await shot('picker',true);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  state.fail004=false;
  if(variant==='after'){
   assert.equal(race.scene,'BBH-003','late response overwrote latest choice');
   assert.equal(race.saved,'BBH-003');
   assert.equal(race.name,manifest.scenes[2].name);
   assert.equal(race.layers.filter(x=>x.on).length,1);
   assert.equal(race.layers.filter(x=>x.img).length,1);
   assert.ok(race.layers.some(x=>x.on&&x.decoded&&x.img==='hall/BBH-003.webp'));
   assert.equal(failed.scene,'BBH-003');assert.equal(failed.saved,'BBH-003');
   assert.equal(failed.name,race.name);assert.match(failed.status,/unavailable/);
   assert.ok(picker.every(x=>x.w>=44&&x.h>=44&&x.hit),'picker targets blocked or too small');
   assert.equal(overflow,false);
   assert.ok(failed.sceneNameVisible);
   if(p.motion==='no-preference')assert.ok(firstLatest.layers.some(x=>x.img==='hall/flagship.webp'&&x.opacity===1)||firstLatest.layers.some(x=>x.img!=='hall/BBH-003.webp'&&x.opacity===1),'outgoing layer not opaque during fade');
   else{assert.equal(firstLatest.layers.filter(x=>x.on).length,1);assert.ok(firstLatest.layers.every(x=>x.transition==='0s'))}
   await click(page.locator('#hallNext'));
   await page.waitForFunction(()=>document.querySelector('#corridor').dataset.scene==='BBH-004',null,{timeout:12000});
   await page.waitForTimeout(1300);
   const retry=await snap();assert.equal(retry.saved,'BBH-004');assert.equal(retry.status,'');
   // Reload from last committed selection (asset paths remain identical).
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('#corridor').dataset.scene==='BBH-004',null,{timeout:30000});
   await scroll(page.locator('#corridor'));
   const saved=await snap();assert.equal(saved.saved,'BBH-004');
   // Actual keyboard movement keeps camera state in the established CSS vars.
   await page.locator('body').evaluate(e=>e.focus());
   await page.keyboard.down('KeyW');await page.waitForTimeout(250);await page.keyboard.up('KeyW');
   const moved=await snap();assert.ok(Number(moved.progress)>0);
   await page.keyboard.press('ArrowRight');const looked=await snap();assert.ok(Number(looked.look)>Number(moved.look));
   // Scroll corridor into view then count actual DOM hit centers; no picker overlay.
   await scroll(page.locator('#corridor'));
   const doors=await doorLayout();
   assert.equal(doors.length,10);
   assert.ok(doors.every(x=>x.hit),'live door blocked');
   await shot('doors',true);
   // Reduced-motion route activation and normal-mode transition alike.
   await click(page.locator('.door-floor'));
   await page.waitForFunction(()=>location.hash==='#/floor'&&document.body.dataset.view==='room',null,{timeout:10000});
   const navigation=await page.evaluate(()=>location.hash);
   assert.equal(navigation,'#/floor');
   assert.deepEqual(p.errors,[]);assert.deepEqual(p.consoleErrors,[]);
   return {profile:p.profile,variant,viewport:[p.width,p.height],motion:p.motion,readyMs:p.readyMs,firstLatestMs,initial,pending,firstLatest,race,failed,picker,overflow,retry,saved,moved,looked,doors,navigation,raceRequests,raceResponses,errors:p.errors,consoleErrors:p.consoleErrors};
  }
  await scroll(page.locator('#corridor'));
  const doors=await doorLayout();
  return {profile:p.profile,variant,viewport:[p.width,p.height],motion:p.motion,readyMs:p.readyMs,firstLatestMs,initial,pending,firstLatest,race,failed,picker,overflow,doors,raceRequests,raceResponses,errors:p.errors,consoleErrors:p.consoleErrors};
 }finally{await context.close()}
}
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
 for(const profile of profiles){
  if(process.env.CASES&&!process.env.CASES.split(',').includes(profile[0]))continue;
  for(const variant of ['before','after']){
   try{const row=await run(variant,profile);results.push({...row,passed:true});console.log(JSON.stringify({profile:row.profile,variant,scene:row.race.scene,saved:row.race.saved,failed:row.failed.name,hit:row.doors.filter(x=>x.hit).length,requests:row.raceRequests.length,passed:true}))}
   catch(e){results.push({profile:profile[0],variant,passed:false,error:String(e)});console.error(profile[0],variant,e);process.exitCode=1}
   finally{await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n')}
  }
 }
 if(!process.env.CASES)for(const mode of ['saved-fail','catalog-fail']){
  const p=await open('after',profiles[1],mode);
  try{
   const row=await p.snap();assert.equal(row.scene,'flagship');assert.equal(row.saved,'flagship');
   if(mode==='catalog-fail'){assert.match(row.status,/list unavailable/);assert.ok((await p.pickerLayout()).every(x=>x.disabled))}
   await p.click(p.page.locator('.door-floor'));await p.page.waitForFunction(()=>location.hash==='#/floor',null,{timeout:10000});
   results.push({mode,passed:true,row,errors:p.errors,consoleErrors:p.consoleErrors});assert.deepEqual(p.errors,[]);
  }catch(e){results.push({mode,passed:false,error:String(e)});console.error(mode,e);process.exitCode=1}
  finally{await p.context.close();await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n')}
 }
}finally{await browser?.close();server.close()}
