const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs/promises'), path = require('node:path'), assert = require('node:assert/strict');
const MODE=process.env.MODE||'before', ROOT=process.env.ASSET_ROOT||'live', TARGET=process.env.CANDIDATE_ASSET_DIR||'after-built', out=process.env.EVIDENCE||'evidence';
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost'), f=path.basename(u.pathname);
   if(req.method!=='GET'||!u.pathname.startsWith('/casino-floor/')||!/^[a-z0-9.-]+$/.test(f))return res.writeHead(404).end();
   const folder=MODE==='after'&&['ekg.js','ekg.css','ekg.html'].includes(f)?TARGET:ROOT;
   const data=await fs.readFile(path.join(folder,f));
   res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(data);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--mute-audio']});
 const results=[];
 try {
  for(const [name,w,h,touch,reduce] of [['desktop',1280,720,false,false],['portrait',390,844,true,true],['compact',320,568,true,true],['landscape',568,320,true,true]]){
   if(process.env.PROFILE&&name!==process.env.PROFILE)continue;
   const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:reduce?'reduce':'no-preference'});
   await ctx.addInitScript(()=>{if(window.top!==window)return;localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false}));localStorage.setItem('bb-narrator-off','1');});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/casino-floor/')&&r.request().method()==='GET'?r.continue():r.abort());
   await ctx.routeWebSocket(/.*/,ws=>ws.close());
   const page=await ctx.newPage(); page.setDefaultTimeout(5000);
   const cdp=touch?await ctx.newCDPSession(page):null;
   const row={name,w,h,touch,reduce,checks:{},errors:[]};results.push(row); page.on('pageerror',e=>row.errors.push(e.message));
   const check=async(id,fn)=>{try{await fn();row.checks[id]=true;}catch(e){row.checks[id]=false;console.log(name,id,String(e.message).slice(0,270));}};
   const activate=async l=>touch?l.tap():l.click();
   let visits=0;const visit=async(hash='leads')=>{await page.goto(origin+'/casino-floor/ekg.html?visit='+(++visits)+'#'+hash,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.ekgLab);await page.locator('#'+hash).waitFor({state:'visible'});};
   const shot=async(n)=>page.screenshot({path:out+'/'+MODE+'-'+name+'-'+n+'.png',fullPage:true});
   const target=async()=>page.evaluate(async()=>{
    const {ELECTRODES}=await import('./ekg-core.js'), svg=document.querySelector('#torso');
    // Select an authored upper target to keep the tray and target simultaneously visible in landscape.
    const e=ELECTRODES[0], ch=document.querySelector('.chip[data-id="'+e.id+'"]');
    const s=ch.getBoundingClientRect(), p=new DOMPoint(e.x,e.y).matrixTransform(svg.getScreenCTM());
    window.scrollBy(0,Math.max(0,Math.min(s.top-14,p.y-innerHeight+35)));
    const r=ch.getBoundingClientRect(), q=new DOMPoint(e.x,e.y).matrixTransform(svg.getScreenCTM()), v=svg.getBoundingClientRect();
    return {id:e.id,x:e.x,y:e.y,chip:{x:r.x+r.width/2,y:r.y+r.height/2},target:{x:q.x,y:q.y},rect:{x:v.x,y:v.y,w:v.width,h:v.height},scale:svg.getScreenCTM().a};
   });
   const point=async p=>touch?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y);
   const move=async (a,b,cancel=false)=>{
    if(touch){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/5,y:a.y+(b.y-a.y)*i/5}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});}
    else {await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:5});if(cancel){await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,isPrimary:true})));const ghosts=await page.locator('body > .chip').count();await page.mouse.up();assert.equal(ghosts,0,'ghost after synthetic cancel before mouseup');return;}await page.mouse.up();}
   };
   const readMarker=async t=>{await page.waitForFunction(()=>document.querySelector('#placed circle'));const marker=await page.locator('#placed circle').first().evaluate(e=>({x:+e.getAttribute('cx'),y:+e.getAttribute('cy'),fill:e.getAttribute('fill')}));row.lastMarker=marker;return marker;};
   const verify=async t=>{const marker=await readMarker(t);assert.ok(Math.hypot(marker.x-t.x,marker.y-t.y)<1.5,'marker mapping delta '+Math.hypot(marker.x-t.x,marker.y-t.y).toFixed(2));assert.equal(marker.fill,'#22c55e');};
   await visit('learn');
   await check('rhythm-library',async()=>assert.equal(await page.locator('#lsel option').count(),14));
   await check('canvas-calipers',async()=>{await activate(page.locator('#lcal'));const b=await page.locator('#lstrip').boundingBox();await point({x:b.x+b.width*.3,y:b.y+b.height*.35});await point({x:b.x+b.width*.5,y:b.y+b.height*.35});await page.waitForFunction(()=>document.querySelector('#lmeas').textContent.includes(' ms'));});
   await check('quiz-counts-once',async()=>{await activate(page.locator('[data-tab=read]'));await activate(page.locator('#qchoices button').first());await activate(page.locator('#qchoices button').nth(1));assert.equal(await page.locator('#qtotal').textContent(),'1');await activate(page.locator('#qnext'));assert.equal(await page.locator('#qnum').textContent(),'Strip 2');});
   await check('monitor-start-muted',async()=>{await activate(page.locator('[data-tab=monitor]'));await activate(page.locator('#mstart'));await page.waitForFunction(()=>ekgLab.mon.running&&ekgLab.mon.t>0);assert.equal(await page.locator('#msound').getAttribute('aria-pressed'),'false');});
   await check('radio-visible-off',async()=>{assert.ok(await page.locator('.sx8').isVisible());assert.equal(await page.locator('.sx8-sw').getAttribute('aria-checked'),'false');});
   await visit();
   await check('no-horizontal-overflow',async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)));
   await shot('initial');
   const t=await target();row.geometry={rect:t.rect,scale:t.scale,letterbox:t.rect.w-t.scale*100};
   await check('drag-correct-transform',async()=>{const reachable=await page.evaluate(t=>document.elementFromPoint(t.chip.x,t.chip.y)?.matches('.chip')&&document.querySelector('#torso').contains(document.elementFromPoint(t.target.x,t.target.y)),t);assert.ok(reachable,'drag endpoints unreachable');await move(t.chip,t.target);const marker=await readMarker(t);row.dragDelta=Math.hypot(marker.x-t.x,marker.y-t.y);await verify(t);});
   await shot('drag');
   await visit();
   await check('select-and-tap',async()=>{const t=await target();await point(t.chip);await point(t.target);await verify(t);});
   await visit();
   await check('keyboard-select-place',async()=>{const t=await target();await page.locator('.chip[data-id="'+t.id+'"]').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'torso');for(const [axis,n] of [['x',t.x],['y',t.y]]){const d=Math.round(n-50);for(let i=0;i<Math.abs(d);i++)await page.keyboard.press(axis==='x'?(d<0?'ArrowLeft':'ArrowRight'):(d<0?'ArrowUp':'ArrowDown'));}await page.keyboard.press('Enter');await verify(t);});
   await visit();
   await check('cancel-removes-ghost',async()=>{const t=await target();await move(t.chip,{x:t.chip.x+18,y:t.chip.y+12},true);assert.equal(await page.locator('body > .chip').count(),0);assert.equal(await page.locator('#placed circle').count(),0);});
   await visit();
   if(t.rect.w-t.scale*100>8)await check('letterbox-rejects-drop',async()=>{const t=await target(), q={x:t.rect.x+3,y:t.target.y};assert.ok(await page.evaluate(q=>document.querySelector('#torso').contains(document.elementFromPoint(q.x,q.y)),q));await move(t.chip,q);assert.equal(await page.locator('#placed circle').count(),0);});
   await visit();
   await check('reset-restores-chips',async()=>{const t=await target();await move(t.chip,t.target);await page.waitForFunction(()=>!!document.querySelector('#placed circle'));if(touch){
     const reset=page.locator('#lreset');await reset.scrollIntoViewIfNeeded();await page.waitForTimeout(600);
     const box=await reset.boundingBox(), q={x:box.x+box.width/2,y:box.y+box.height/2};
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[q]});
     await page.waitForTimeout(80);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else await activate(page.locator('#lreset'));await page.waitForFunction(()=>!document.querySelector('#placed circle')&&!document.querySelector('.chip.placed'));assert.equal(await page.locator('#placed circle').count(),0);assert.equal(await page.locator('.chip.placed').count(),0);});
   await visit();
   await check('reset-with-keyboard',async()=>{const t=await target();await move(t.chip,t.target);await page.waitForFunction(()=>!!document.querySelector('#placed circle'));await page.locator('#lreset').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>!document.querySelector('#placed circle')&&!document.querySelector('.chip.placed'));});
   await check('no-page-errors',async()=>assert.deepEqual(row.errors,[]));
   console.log(name,Object.values(row.checks).filter(Boolean).length+'/'+Object.keys(row.checks).length,JSON.stringify(row.geometry));
   await ctx.close();
  }
 }finally{await browser.close();server.close();await fs.writeFile(path.join(out,MODE+'-results.json'),JSON.stringify(results,null,2));}
 if(MODE==='after'&&results.some(r=>Object.values(r.checks).includes(false)))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
