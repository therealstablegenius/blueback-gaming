// Isolated browser fixture: actual built Floor table section, CSS and local engines. No networking, audio or outer app scripts.
// npm run build:casino; BASELINE_ASSET_DIR=/path/to/prior/built/casino-floor CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-floor-domino-pips.mjs
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'../engine/axiom/node_modules/playwright/index.mjs');
const baseline=process.env.BASELINE_ASSET_DIR;
assert.ok(baseline,'BASELINE_ASSET_DIR required');
const out=resolve(process.env.EVIDENCE_DIR||'../floor-domino-evidence');
await mkdir(out,{recursive:true});
const html=await readFile('dist-casino/casino-floor/index.html','utf8');
const table=html.match(/<section class="dominoes"[^>]*>[\s\S]*?<\/section>/)?.[0];
assert.ok(table);
const engine=await readFile('dist-casino/casino-floor/dominoes-allfives.js','utf8');

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const canonical=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const results=[];
const profiles=[['desktop',1280,900,false,'no-preference'],['phone',390,844,true,'reduce'],['compact',320,568,true,'reduce'],['landscape',568,320,true,'reduce']];
try{
for(const [profile,width,height,mobile,motion] of profiles){
 if(process.env.PROFILE&&profile!==process.env.PROFILE)continue;
 for(const version of ['before','after']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[],failed=[];
   page.setDefaultTimeout(12000);
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   const js=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor','dominoes.js'),'utf8');
   // Test-only geometry hook, not present in the shipping module.
   const fixture=js.replace('  function say(line)', '  window.__auditTile = tileEl;\n  function say(line)');
   assert.notEqual(fixture,js);
   // No external navigation or assets; absolute and relative requests are blocked.
   await page.route('**/*',r=>r.abort());
   const css=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor','floor.css'),'utf8');
   let start=performance.now();
   await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';"><style>${css}</style></head><body data-room="dominoes" data-view="room"><main class="floor"><div class="room" id="room-dominoes">${table}</div></main></body></html>`);
   await page.evaluate(()=>{let seed=314159;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};});
   await page.addScriptTag({content:engine});await page.addScriptTag({content:fixture});
   await page.evaluate(()=>document.dispatchEvent(new Event('DOMContentLoaded')));
   await page.waitForFunction(()=>document.querySelectorAll('#domHand button').length===7);
   const readyMs=performance.now()-start;
   assert.match(await page.locator('#domRules').textContent(),/not playing for cash/);
   const click=async l=>mobile?l.tap():l.press('Enter');
   const snapshot=()=>page.evaluate(()=>{
    const get=id=>document.getElementById(id);
    return {hand:[...get('domHand').children].map(x=>({label:x.getAttribute('aria-label'),disabled:x.disabled,w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height})),
       board:[...get('domBoard').querySelectorAll('.dom-tile,.dom-ftile')].map(x=>({label:x.getAttribute('aria-label'),tag:x.tagName,role:x.getAttribute('role'),tab:x.tabIndex})),
       counts:get('domCounts').textContent,ends:get('domEnds').textContent,score:get('domScore').hidden?null:get('domScore').textContent,status:get('domStatus').textContent,
       docWidth:document.documentElement.scrollWidth,viewport:innerWidth,motion:matchMedia('(prefers-reduced-motion: reduce)').matches};
   });
   const gallery=await page.evaluate(pattern=>{
    const g=document.createElement('div');g.className='dom-hand';g.style.cssText='position:absolute;left:-10000px;top:0;width:450px';document.body.append(g);
    let correct=0,blanks=0,dimensions=[],details=[];
    for(let a=0;a<=6;a++)for(let b=0;b<=6;b++){
      const t=window.__auditTile([a,b],'in-hand',()=>{});g.append(t);
      const halves=[...t.querySelectorAll('.dom-half')];
      const observed=halves.map((h,i)=>{
       const r=h.getBoundingClientRect(),value=[a,b][i];
       const cells=[...h.querySelectorAll('.dom-pip')].map(p=>{const q=p.getBoundingClientRect();return Math.floor((q.y+q.height/2-r.y)*3/r.height)*3+Math.floor((q.x+q.width/2-r.x)*3/r.width);});
       if(value===0&&h.textContent.trim()===''&&cells.length===0)blanks++;
       return {cells,text:h.textContent,expect:pattern[value],w:r.width,h:r.height};
      });
      if(observed.every(x=>x.text===''&&JSON.stringify(x.cells)===JSON.stringify(x.expect)))correct++;
      details.push({a,b,halves:observed});const r=t.getBoundingClientRect();dimensions.push([r.width,r.height]);
    }
    g.remove();return {correct,blanks,dimensions,details};
   },canonical);
   // All 49 oriented values; fourteen blank halves including both sides of 0-0.
   assert.equal(gallery.details.length,49);
   if(version==='after'){assert.equal(gallery.correct,49);assert.equal(gallery.blanks,14);assert.ok(gallery.dimensions.every(([w,h])=>w>=44&&h>=44));}
   const states={classicStart:await snapshot()};
   await page.locator('#domHand').scrollIntoViewIfNeeded();
   await page.locator('section.dominoes').screenshot({path:resolve(out,version+'-'+profile+'-classic.jpg'),type:'jpeg',quality:88});
   await click(page.locator('#domHand button').first());
   await page.waitForFunction(()=>document.querySelectorAll('#domHand button').length===6);
   await page.waitForFunction(()=>!document.getElementById('domStatus').textContent.includes('thinking'));
   states.classicPlayed=await snapshot();
   assert.ok(states.classicPlayed.board.length>=1);
   if(version==='after'){assert.ok(states.classicPlayed.board.every(x=>x.tag==='SPAN'&&x.role==='img'&&x.tab===-1));assert.ok(await page.getByRole('img',{name:/^domino \d \d$/}).count()>=1);}
   await click(page.locator('#domPause'));assert.equal(await page.locator('#domHand button:enabled').count(),0);
   await click(page.locator('#domPause'));assert.equal(await page.locator('#domPause').getAttribute('aria-pressed'),'false');
   await click(page.locator('#domModeFives'));
   await page.waitForFunction(()=>document.getElementById('domModeFives').getAttribute('aria-pressed')==='true'&&!/thinking|Ezmerelda leads/.test(document.getElementById('domStatus').textContent));
   states.fivesStart=await snapshot();
   await page.locator('section.dominoes').screenshot({path:resolve(out,version+'-'+profile+'-fives.jpg'),type:'jpeg',quality:88});
   const playable=page.locator('#domHand button:enabled');assert.ok(await playable.count()>0);
   await click(playable.first());
   const arm=page.locator('#domArmPick:not([hidden]) button').first();if(await arm.isVisible())await click(arm);
   await page.waitForFunction(n=>document.querySelectorAll('#domHand button').length===n-1,states.fivesStart.hand.length);
   await page.waitForFunction(()=>!/thinking|Ezmerelda leads/.test(document.getElementById('domStatus').textContent));
   states.fivesPlayed=await snapshot();
   assert.ok(states.fivesPlayed.board.length>=1);
   if(version==='after')assert.ok(states.fivesPlayed.board.every(x=>x.role==='img'&&x.tab===-1));
   await click(page.locator('#domPause'));assert.equal(await page.locator('#domHand button:enabled').count(),0);
   await click(page.locator('#domPause'));assert.equal(await page.locator('#domPause').getAttribute('aria-pressed'),'false');
   await page.locator('section.dominoes').screenshot({path:resolve(out,version+'-'+profile+'-played.jpg'),type:'jpeg',quality:88});
   assert.ok(Object.values(states).every(s=>s.docWidth<=s.viewport));assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
   const result={profile,version,width,height,readyMs,chromium:browser.version(),gallery,states,errors,failed};
   results.push(result);console.log(JSON.stringify({profile,version,readyMs,canonical:gallery.correct,blanks:gallery.blanks,classic:states.classicPlayed.counts,fives:states.fivesPlayed.score,errors,failed}));
  }finally{await ctx.close();}
 }
 const [a,b]=results.slice(-2);
 const invariant=s=>Object.fromEntries(Object.entries(s).map(([k,v])=>[k,{hand:v.hand.map(x=>[x.label,x.disabled]),board:v.board.map(x=>x.label),counts:v.counts,ends:v.ends,score:v.score,status:v.status}]));
 assert.deepEqual(invariant(a.states),invariant(b.states),profile+' gameplay parity');
}
}finally{await writeFile(resolve(out,'results.json'),JSON.stringify(results,null,2));await browser.close();}
