// Paired offline accessibility fixture, real built section and game engines.
// No account, wagering, live moves, media or network. Seed is fixture-only.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
const baseline=process.env.BASELINE_ASSET_DIR;
assert.ok(baseline,'BASELINE_ASSET_DIR required');
const out=resolve(process.env.EVIDENCE_DIR||'../floor-domino-focus-evidence');
await mkdir(out,{recursive:true});
const built='dist-casino/casino-floor';
const html=await readFile(built+'/index.html','utf8');
const section=html.match(/<section class="dominoes"[^>]*>[\s\S]*?<\/section>/)?.[0];
assert.ok(section);
const css=await readFile(built+'/floor.css','utf8');
const engine=await readFile(built+'/dominoes-allfives.js','utf8');
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const results=[];
const profiles=[['desktop',1280,900,false,'no-preference'],['phone',390,844,true,'reduce'],['compact',320,568,true,'reduce'],['landscape',568,320,true,'reduce']];
try{
for(const [profile,width,height,mobile,motion] of profiles){
 for(const version of ['before','after']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[],requests=[];
   page.setDefaultTimeout(12000);
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.route('**/*',r=>{requests.push(r.request().url());return r.abort();});
   const js=await readFile(resolve(version==='before'?baseline:built,'dominoes.js'),'utf8');
   await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\';"><style>'+css+'</style></head><body data-room="dominoes" data-view="room"><main class="floor"><div class="room" id="room-dominoes">'+section+'</div></main></body></html>');
   await page.evaluate(()=>{let seed=314159;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};});
   await page.addScriptTag({content:engine});await page.addScriptTag({content:js});
   await page.evaluate(()=>document.dispatchEvent(new Event('DOMContentLoaded')));
   await page.waitForFunction(()=>document.querySelectorAll('#domHand button').length===7);
   assert.match(await page.locator('#domRules').textContent(),/not playing for cash/);
   const activate=async l=>{await l.focus();if(mobile)await l.tap();else await l.press('Enter');};
   const focus=()=>page.evaluate(()=>{
    const e=document.activeElement;
    return {id:e.id,tag:e.tagName,label:e.getAttribute('aria-label'),text:e.tagName==='BUTTON'?e.textContent:null,
      inHand:document.getElementById('domHand').contains(e),inChoice:!!e.closest('#domArmPick,#domEndPick'),disabled:!!e.disabled,visible:e.getClientRects().length>0&&!e.closest('[hidden]')};
   });
   const valid=f=>f.visible&&!f.disabled&&(f.inHand||f.inChoice||['domDraw','domNew','domPause'].includes(f.id));
   const snapshot=()=>page.evaluate(()=>{
    const get=id=>document.getElementById(id);
    return {hand:[...get('domHand').children].map(x=>[x.getAttribute('aria-label'),x.disabled]),board:[...get('domBoard').querySelectorAll('.dom-tile,.dom-ftile')].map(x=>[x.getAttribute('aria-label'),x.getAttribute('role')]),
       counts:get('domCounts').textContent,ends:get('domEnds').textContent,score:get('domScore').hidden?null:get('domScore').textContent,status:get('domStatus').textContent,
       width:document.documentElement.scrollWidth,viewport:innerWidth};
   });
   const evidence={},states={classicStart:await snapshot()};
   const first=page.locator('#domHand button:enabled').first();
   await activate(first);
   await page.waitForFunction(()=>document.querySelectorAll('#domHand button').length===6);
   evidence.classicImmediate=await focus();
   await page.waitForFunction(()=>!document.getElementById('domStatus').textContent.includes('thinking'));
   evidence.classicAfterAI=await focus();states.classicPlayed=await snapshot();
   assert.ok(states.classicPlayed.board.length>=1);
   await page.locator('section.dominoes').screenshot({path:resolve(out,version+'-'+profile+'-classic.jpg'),type:'jpeg',quality:88});
   // Pause/restart controls are stable; changing a setting must not pull focus into the hand.
   await activate(page.locator('#domPause'));assert.equal(await page.locator('#domHand button:enabled').count(),0);
   evidence.pause=await focus();assert.equal(evidence.pause.id,'domPause');
   await activate(page.locator('#domResume'));assert.equal(await page.locator('#domPause').getAttribute('aria-pressed'),'false');
   evidence.resume=await focus();
   await activate(page.locator('#domModeFives'));
   await page.waitForFunction(()=>document.getElementById('domModeFives').getAttribute('aria-pressed')==='true'&&!/thinking|Ezmerelda leads/.test(document.getElementById('domStatus').textContent));
   evidence.mode=await focus();assert.equal(evidence.mode.id,'domModeFives');states.fivesStart=await snapshot();
   const n=states.fivesStart.hand.length;
   const playable=page.locator('#domHand button:enabled');assert.ok(await playable.count()>0);
   await activate(playable.first());
   const arm=page.locator('#domArmPick:not([hidden]) button').first();
   if(await arm.isVisible()){evidence.fivesChoice=await focus();await activate(arm);}
   await page.waitForFunction(expected=>document.querySelectorAll('#domHand button').length===expected,n-1);
   evidence.fivesImmediate=await focus();
   await page.waitForFunction(()=>!/thinking|Ezmerelda leads/.test(document.getElementById('domStatus').textContent));
   evidence.fivesAfterAI=await focus();states.fivesPlayed=await snapshot();
   assert.ok(states.fivesPlayed.board.length>=1);
   await page.locator('section.dominoes').screenshot({path:resolve(out,version+'-'+profile+'-fives.jpg'),type:'jpeg',quality:88});
   // A separate state change while focus is on an external mode control must not steal it.
   await page.locator('#domModeClassic').focus();
   await page.evaluate(()=>document.getElementById('domPause').click());
   evidence.outside=await focus();assert.equal(evidence.outside.id,'domModeClassic');
   await page.evaluate(()=>document.getElementById('domPause').click());
   if(version==='after'){
    for(const key of ['classicImmediate','classicAfterAI','fivesImmediate','fivesAfterAI','resume'])assert.ok(valid(evidence[key]),profile+' '+key+' '+JSON.stringify(evidence[key]));
    if(evidence.fivesChoice)assert.ok(evidence.fivesChoice.inChoice,'arm choice focus');
   }else{
    assert.equal(evidence.classicImmediate.tag,'BODY','baseline focus loss expected');
    assert.equal(evidence.fivesImmediate.tag,'BODY','baseline focus loss expected');
   }
   assert.ok(Object.values(states).every(s=>s.width<=s.viewport));
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   const result={profile,version,width,height,mobile,motion,chromium:browser.version(),evidence,states,errors,requests};
   results.push(result);console.log(JSON.stringify({profile,version,evidence}));
  }finally{await ctx.close();}
 }
 const [a,b]=results.slice(-2);
 assert.deepEqual(a.states,b.states,profile+' game-state parity');
}
}finally{await writeFile(resolve(out,'results.json'),JSON.stringify(results,null,2));await browser.close();}
