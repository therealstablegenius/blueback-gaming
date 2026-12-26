// Actual built floor navigation and local practice table. No external calls, wagers, accounts or media.
import {chromium} from '../engine/axiom/node_modules/playwright/index.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist-casino'),out=resolve(process.env.EVIDENCE_DIR);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const results=[];
try{
for(const [width,height] of [[1280,900],[390,844],[568,320]]){
 const touch=width<1000;
 for(const version of ['before','after']){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference',serviceWorkers:'block'});
 page.setDefaultTimeout(30000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.type()==='confirm'&&d.message().startsWith('Switch game?')?d.accept():d.dismiss());
 await page.routeWebSocket(/.*/,ws=>ws.close());
 await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!=='https://blueback.test'||req.method()!=='GET'||url.pathname.startsWith('/api/')||/\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(url.pathname))return route.abort();
   let file=resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+'/'))return route.abort();
   if(version==='before'&&['/casino-floor/dominoes.js','/casino-floor/floor.css'].includes(url.pathname))file=resolve(process.env.BASELINE_ASSET_DIR,url.pathname.split('/').at(-1));
   const body=await readFile(file).catch(()=>null);
   return body?route.fulfill({body,contentType:mime[extname(file)]||'application/octet-stream'}):route.fulfill({status:404,body:''});
 });
 await page.addInitScript(()=>{let seed=314159;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}});
 const act=async l=>touch?l.tap():l.press('Enter');
 try{
   await page.goto('https://blueback.test/casino-floor/index.html#/dominoes',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.body.dataset.room==='dominoes'&&document.body.dataset.view==='room'&&document.querySelectorAll('#domHand button').length===7);
   const table=page.locator('section.dominoes'), hand=page.locator('#domHand button'), counts=page.locator('#domCounts');
   await table.waitFor({state:'visible'});
   assert.match(await page.locator('#domRules').textContent(),/not playing for cash/);
   await act(hand.first());
   await page.waitForFunction(()=>document.querySelectorAll('#domHand button').length===6&&!document.getElementById('domStatus').textContent.includes('thinking'));
   const snap=async()=>await page.evaluate(()=>({counts:document.getElementById('domCounts').textContent,ends:document.getElementById('domEnds').textContent,tiles:[...document.querySelectorAll('#domBoard .dom-tile,#domBoard .dom-ftile')].map(x=>({label:x.getAttribute('aria-label'),tab:x.tabIndex,tag:x.tagName,role:x.getAttribute('role')})),w:document.documentElement.scrollWidth,v:innerWidth}));
   const classic=await snap();assert.ok(classic.tiles.length>0);
   if(version==='after')assert.ok(classic.tiles.every(t=>t.tab===-1&&t.role==='img'));
   await page.locator('#domHand').scrollIntoViewIfNeeded();
   await page.screenshot({path:out+'/'+width+'-'+version+'-full-classic.jpg',quality:85});
   await act(page.locator('#domPause'));assert.equal(await page.locator('#domHand button:enabled').count(),0);
   await act(page.locator('#domResume'));assert.equal(await page.locator('#domPause').getAttribute('aria-pressed'),'false');
   await act(page.locator('#domModeFives'));await page.waitForFunction(()=>document.getElementById('domModeFives').getAttribute('aria-pressed')==='true'&&!/thinking|Ezmerelda leads/.test(document.getElementById('domStatus').textContent));
   const eligible=page.locator('#domHand button:enabled');assert.ok(await eligible.count()>0);
   const n=await hand.count();await act(eligible.first());
   const arm=page.locator('#domArmPick:not([hidden]) button').first();if(await arm.isVisible())await act(arm);
   await page.waitForFunction(n=>document.querySelectorAll('#domHand button').length===n-1&&!/thinking|Ezmerelda leads/.test(document.getElementById('domStatus').textContent),n);
   const fives=await snap();if(version==='after')assert.ok(fives.tiles.every(t=>t.tab===-1&&t.role==='img'));
   await page.locator('#domHand').scrollIntoViewIfNeeded();
   await page.screenshot({path:out+'/'+width+'-'+version+'-full-fives.jpg',quality:85});
   const exit=table.locator('a[href="#/hallway"]');await act(exit);
   await page.waitForFunction(()=>document.body.dataset.view==='hallway');
   const doors=page.locator('#hallway a[href="#/floor"]');assert.ok(await doors.count()>0);await act(doors.first());
   await page.waitForFunction(()=>document.body.dataset.view==='room'&&document.body.dataset.room==='floor');
   // The dedicated cabinet view hides the room-tabs. Browser history restores the visited room.
   await page.goBack({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.body.dataset.view==='hallway');
   await page.goBack({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.body.dataset.room==='dominoes'&&document.body.dataset.view==='room');
   assert.ok(await table.isVisible());
   assert.deepEqual(errors,[]);
   assert.ok(classic.w<=classic.v+1&&fives.w<=fives.v+1);
   results.push({width,height,version,classic,fives,errors});
   console.log({width,height,version,classic:classic.counts,fives:fives.counts,errors,door:true});
 }catch(e){await page.screenshot({path:out+'/'+width+'-'+version+'-failed.jpg',timeout:10000}).catch(()=>{});throw e}
 finally{await page.close()}
 }
}
}finally{await writeFile(out+'/full-results.json',JSON.stringify(results,null,2));await browser.close()}
