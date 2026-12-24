// Verify both Solitaire modes on the built site using only disposable local demo stores.
// Run after npm run build:casino. Optional ambient Playwright/Chromium.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out=resolve(process.env.EVIDENCE_DIR||'/tmp/solitaire-modes');
await mkdir(out,{recursive:true});
const results=[];
try {
 for(const [name,viewport,mobile] of [['desktop',{width:1280,height:720},false],['mobile',{width:390,height:844},true],['compact',{width:320,height:568},true]]){
  const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>requests.push([r.method(),new URL(r.url()).pathname]));
  await page.route('**/*',r=>new URL(r.request().url()).origin!==origin||r.request().resourceType()==='media'?r.abort():r.fallback());
  const click=l=>mobile?l.tap():l.click();
  const waitState=()=>page.waitForFunction(()=>window.__solitaire&&document.querySelector('#splash.gone'));
  const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__solitaire.state)));
  const stock=()=>page.evaluate(()=>{const c=window.__solitaire.state.stock.at(-1);return c.s*13+c.r-1});
  const snapshot=()=>page.evaluate(()=>({width:document.documentElement.scrollWidth,screen:innerWidth,board:document.querySelector('#board').getBoundingClientRect().height,cards:document.querySelectorAll('.card').length,buttons:[...document.querySelectorAll('#hud button')].map(b=>[b.textContent,b.getBoundingClientRect().width,b.getBoundingClientRect().height]),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}));
  try{
   await page.goto(origin+'/room?game=solitaire',{waitUntil:'domcontentloaded'});
   await page.locator('#single-player').waitFor();
   assert.match(await page.locator('#solo-table').textContent(),/Play the system.*Ezmerelda/);
   assert.match(await page.locator('#create-table').textContent(),/Play a friend/);
   const buttons=await page.locator('#single-player,#solo-table,#create-table').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {label:e.textContent,top:r.y,bottom:r.bottom,height:r.height,clickable:hit===e||e.contains(hit)}}));
   assert.ok(buttons.every(b=>b.top>=0&&b.bottom<=viewport.height&&b.height>=44&&b.clickable),JSON.stringify(buttons));
   await page.screenshot({path:out+'/'+name+'-modes.jpg',type:'jpeg',quality:85});
   await click(page.locator('#single-player'));
   await waitState();
   assert.match(page.url(),/casino-floor\/solitaire\/index\.html$/);
   assert.match(await page.locator('.single-note').textContent(),/Single player/);
   const initial=await state();
   assert.equal(initial.stock.length,24);assert.equal(initial.tab.flat().length,28);
   await click(page.locator('.card[data-id="'+await stock()+'"]'));
   await page.waitForFunction(()=>window.__solitaire.state.moves===1);
   let drawn=await state();
   assert.equal(drawn.stock.length,23);assert.equal(drawn.waste.length,1);
   await click(page.locator('#btn-undo'));assert.equal((await state()).moves,0);
   await click(page.locator('#btn-draw'));assert.equal((await state()).draw,3);
   await click(page.locator('.card[data-id="'+await stock()+'"]'));
   await page.waitForFunction(()=>window.__solitaire.state.waste.length===3);
   drawn=await state();
   await page.reload({waitUntil:'domcontentloaded'});await waitState();
   const restored=await state();assert.deepEqual(restored.stock,drawn.stock);assert.deepEqual(restored.waste,drawn.waste);assert.equal(restored.moves,drawn.moves);
   const layout=await snapshot();assert.equal(layout.width,layout.screen);assert.equal(layout.cards,52);assert.ok(layout.board>0);
   await page.screenshot({path:out+'/'+name+'-solo.jpg',type:'jpeg',quality:85});
   // The solo game never creates a room or guest session, nor sends a game action.
   assert.equal(requests.filter(([method,path])=>method==='POST'&&path.startsWith('/casino/')).length,0);
   await click(page.locator('.mode-back'));await page.locator('#solo-table').waitFor();
   await click(page.locator('#solo-table'));
   await page.waitForFunction(()=>document.querySelector('#game-area .tableau')&&document.querySelector('#table-status').textContent==='YOU VS THE SYSTEM',{},{timeout:30000});
   assert.match(await page.locator('#seats').textContent(),/Ezmerelda/);
   assert.match(await page.locator('#game-area .scoreboard').textContent(),/52/);
   const stockBtn=page.getByRole('button',{name:/^Stock \d+/});await stockBtn.waitFor();
   const before=await stockBtn.textContent();
   await click(stockBtn);
   await page.waitForFunction(v=>!Array.from(document.querySelectorAll('#game-area button')).some(b=>b.textContent===v),before,{timeout:15000});
   await page.screenshot({path:out+'/'+name+'-system.jpg',type:'jpeg',quality:85});
   const posts=requests.filter(([method,path])=>method==='POST'&&/\/rooms/.test(path));
   assert.ok(posts.some(([,p])=>p==='/casino/rooms'));assert.ok(posts.some(([,p])=>p.endsWith('/action')));
   await page.goto(origin+'/room?game=blackjack',{waitUntil:'domcontentloaded'});
   await page.locator('#solo-table').waitFor();assert.equal(await page.locator('#single-player').isVisible(),false);
   assert.match(await page.locator('#solo-table').textContent(),/vs Ezmerelda/);
   assert.deepEqual(errors,[]);
   results.push({name,viewport,mobile,layout,soloMoves:restored.moves,soloStock:restored.stock.length,soloWaste:restored.waste.length,systemStockBefore:before,systemActionSent:true,otherGameUnaffected:true,errors});
   console.log(name,'PASS');
  }finally{await ctx.close();await new Promise(r=>server.close(r));}
 }
 await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n');
}finally{await browser.close();}
