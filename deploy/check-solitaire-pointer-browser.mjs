// Paired real Chromium DOM/pointer test. No live session, real wagers, SDK or backend requests.
// BASELINE_ASSET_DIR: built live solo assets OR current built directory with pinned game.js/style.css.
// CANDIDATE_ASSET_DIR defaults to dist-casino/casino-floor/solitaire.
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import assert from 'node:assert/strict';
const pw=await import(process.env.PLAYWRIGHT_MODULE||'playwright'); const {chromium}=pw.default||pw;
const dirs={before:resolve(process.env.BASELINE_ASSET_DIR||'/tmp/solitaire-before'),after:resolve(process.env.CANDIDATE_ASSET_DIR||'dist-casino/casino-floor/solitaire')};
const out=resolve(process.env.EVIDENCE_DIR||'/tmp/solitaire-pointer'); await mkdir(out,{recursive:true});
const files=['index.html','game.js','rules.js','platform.js','style.css'];
const mime={html:'text/html',js:'text/javascript',css:'text/css'};
const server=createServer(async(req,res)=>{
 try {const [side,name]=req.url.split('?')[0].split('/').slice(1);
  if(!dirs[side]||!files.includes(name)){res.writeHead(404);res.end();return}
  res.writeHead(200,{'content-type':mime[name.split('.').at(-1)],'cache-control':'no-store'});res.end(await readFile(join(dirs[side],name)));
 }catch(e){res.writeHead(500);res.end(String(e))}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const profiles=[{name:'desktop',width:1280,height:720,mobile:false,reduce:false},{name:'portrait',width:390,height:844,mobile:true,reduce:true},{name:'compact',width:320,height:568,mobile:true,reduce:true},{name:'landscape',width:568,height:320,mobile:true,reduce:true}];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rows=[];
const snapshot=p=>p.evaluate(()=>{const {time,...s}=window.__solitaire.state;return JSON.stringify(s)});
const visual=p=>p.evaluate(()=>[...document.querySelectorAll('.card')].map(e=>({id:e.dataset.id,transform:e.style.transform,z:e.style.zIndex,drag:e.classList.contains('dragging')})));
const center=async p=>{const b=await p.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
try{
 for(const side of Object.keys(dirs))for(const profile of profiles){
  const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},isMobile:profile.mobile,hasTouch:profile.mobile,deviceScaleFactor:1,reducedMotion:profile.reduce?'reduce':'no-preference',serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage();page.setDefaultTimeout(7000);const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const CDP=await ctx.newCDPSession(page);
  const touch=(type,points)=>CDP.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(({x,y,id=0})=>({x,y,id,radiusX:2,radiusY:2}))});
  const wait=()=>page.waitForTimeout(220);
  const reset=async()=>{
    await page.goto(origin+'/'+side+'/index.html');
    await page.waitForFunction(()=>window.__solitaire&&document.querySelector('#splash.gone'));
    await page.evaluate(async()=>{
      const R=await import('./rules.js'); const deck=Array.from({length:52},(_,i)=>({s:Math.floor(i/13),r:i%13+1,up:false}));
      window.__solitaire.state=R.deal(1,deck);
      localStorage.setItem('silver-solitaire:muted','true');
    });await wait();
  };
  const ace=()=>page.locator('.card[data-id="0"]');
  const stock=()=>page.locator('.card[data-id="51"]');
  const foundation=()=>page.locator('.slot[data-slot="f0"]');
  const down=async pt=>profile.mobile?touch('touchStart',[pt]):(await page.mouse.move(pt.x,pt.y),await page.mouse.down());
  const move=async pt=>profile.mobile?touch('touchMove',[pt]):page.mouse.move(pt.x,pt.y);
  const up=async()=>profile.mobile?touch('touchEnd',[]):page.mouse.up();
  const tap=async pt=>profile.mobile?(await down(pt),await up()):page.mouse.click(pt.x,pt.y);
  const moves=()=>page.evaluate(()=>window.__solitaire.state.moves);
  const dragging=()=>page.locator('.card.dragging').count();
  const screenshot=async name=>{const image=await CDP.send('Page.captureScreenshot',{format:'jpeg',quality:84,captureBeyondViewport:false});await writeFile(join(out,side+'-'+profile.name+'-'+name+'.jpg'),Buffer.from(image.data,'base64'))};
  const scenario=async(name,fn)=>{try{await reset();const details=await fn();rows.push({side,profile:profile.name,name,pass:true,details})}catch(e){rows.push({side,profile:profile.name,name,pass:false,error:String(e)});try{await up()}catch{}}};
  await scenario('normal tap and undo',async()=>{await tap(await center(ace()));assert.equal(await moves(),1);await page.locator('#btn-undo').click();assert.equal(await moves(),0);assert.equal(await dragging(),0)});
  await scenario('normal legal drag',async()=>{const a=await center(ace()),b=await center(foundation());await down(a);await move(b);assert.equal(await dragging(),1);await up();await wait();assert.equal(await moves(),1);assert.equal(await dragging(),0);assert.equal(await page.evaluate(()=>window.__solitaire.state.found[0].length),1)});
  await scenario('cancelled drag restores classes and layout',async()=>{
    const before=await visual(page),s=await snapshot(page);const a=await center(ace()),b=await center(foundation());await down(a);await move(b);assert.equal(await dragging(),1);
    if(profile.mobile)await touch('touchCancel',[]);else {await page.evaluate(()=>document.querySelector('#board').dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true})));await page.mouse.up()}
    await wait();await screenshot('cancelled');assert.equal(await dragging(),0);assert.deepEqual(await visual(page),before);assert.equal(await snapshot(page),s);
  });
  await scenario('native capture loss restores without move',async()=>{
    const before=await visual(page),s=await snapshot(page),a=await center(ace()),b=await center(foundation());
    await page.evaluate(()=>{document.querySelector('#board').addEventListener('gotpointercapture',e=>{window.captured=e.pointerId},{once:true})});
    await down(a);await move(b);assert.equal(await dragging(),1);
    await page.evaluate(()=>{const board=document.querySelector('#board');if(!board.hasPointerCapture(window.captured))throw Error('no board capture');board.releasePointerCapture(window.captured)});
    await move({x:b.x+2,y:b.y+2}); await wait();await up();await wait();
    assert.equal(await dragging(),0);assert.deepEqual(await visual(page),before);assert.equal(await snapshot(page),s);
  });
  if(profile.mobile) await scenario('secondary touch cannot replace first drag',async()=>{
    const a=await center(ace()),b=await center(foundation()),c=await center(stock());
    await down(a); await move(b);assert.equal(await dragging(),1);
    await touch('touchStart',[b,{...c,id:1}]);await touch('touchMove',[b,{x:c.x+4,y:c.y+8,id:1}]);
    // Chromium CDP partial touchEnd names the touch that ends, not the one retained.
    await touch('touchEnd',[{x:c.x+4,y:c.y+8,id:1}]);assert.equal(await moves(),0,'secondary release must not commit');assert.equal(await dragging(),1,'owner remains dragging');
    await up();await wait();assert.equal(await moves(),1);assert.equal(await dragging(),0);assert.equal(await page.evaluate(()=>window.__solitaire.state.found[0].length),1);
  });
  await scenario('stock tap and local reload recovery',async()=>{
    await tap(await center(stock()));assert.equal(await moves(),1);assert.equal(await page.evaluate(()=>window.__solitaire.state.waste.length),1);
    const s=await snapshot(page);await page.reload();await page.waitForFunction(()=>window.__solitaire&&document.querySelector('#splash.gone'));assert.equal(await snapshot(page),s);
  });
  await scenario('stock release off board does not draw',async()=>{
    const a=await center(stock());await down(a);await move({x:a.x,y:2});await up();await wait();assert.equal(await moves(),0);
    // A later release on the board following a press on the non-board header must not commit the old stock press.
    await down({x:profile.width-2,y:2});await move({x:a.x,y:a.y});await up();await wait();assert.equal(await moves(),0);
  });
  await scenario('focused button Space activates Hint without drawing',async()=>{
    await page.locator('#btn-hint').focus();await page.keyboard.press('Space');await page.waitForTimeout(80);const n=await page.locator('.hint').count(),m=await moves();await screenshot('keyboard-hint');
    assert.equal(m,0);assert.ok(n>0);
  });
  if(profile.reduce)await scenario('reduced-motion hint remains visible',async()=>{
    await page.locator('#btn-hint').click();await page.waitForTimeout(80);
    const info=await page.locator('.card.hint').first().evaluate(e=>{const c=getComputedStyle(e);return {animation:c.animationName,outline:c.outlineStyle,width:parseFloat(c.outlineWidth),motion:matchMedia('(prefers-reduced-motion: reduce)').matches}});
    await screenshot('reduced-hint');assert.ok(info.motion&&info.animation==='none'&&info.outline==='solid'&&info.width>=2,JSON.stringify(info));return info;
  });
  await scenario('screen bounds and default board controls',async()=>{
    const v=await page.evaluate(()=>({width:document.documentElement.scrollWidth,inner:innerWidth,board:document.querySelector('#board').clientHeight,cards:document.querySelectorAll('.card').length,controls:[...document.querySelectorAll('#hud button')].map(b=>({name:b.textContent,width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height})),motion:getComputedStyle(document.querySelector('.card')).transitionDuration}));
    assert.equal(v.width,v.inner);assert.equal(v.cards,52);assert.ok(v.board>0);assert.deepEqual(errors,[]);return v;
  });
  console.log(side,profile.name,rows.filter(r=>r.side===side&&r.profile===profile.name&&r.pass).length+'/'+rows.filter(r=>r.side===side&&r.profile===profile.name).length);
  await ctx.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));await writeFile(join(out,'results.json'),JSON.stringify({profiles,rows},null,2)+'\n')}
if(rows.some(r=>r.side==='after'&&!r.pass))process.exitCode=1;
