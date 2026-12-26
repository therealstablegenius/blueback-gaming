const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const MODE = process.env.MODE || 'before';
const ROOT = process.env.ASSET_ROOT || 'live';
const TARGET = process.env.CANDIDATE_ASSET_DIR || 'candidate-built';
const out = process.env.EVIDENCE || 'evidence';
(async () => {
  await fs.mkdir(out,{recursive:true});
  const results=[];
  const server=http.createServer(async(req,res)=>{
    try {
      const u=new URL(req.url,'http://localhost');
      if (!u.pathname.startsWith('/casino-floor/') || !/^[a-z0-9.-]+$/i.test(path.basename(u.pathname))) {res.writeHead(404).end();return;}
      const p=path.basename(u.pathname);
      const folder=MODE==='after'&&['operating-room.html','operating-room.js','operating-room.css'].includes(p)?TARGET:ROOT;
      const data=await fs.readFile(path.join(folder,p));
      res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':'application/json');
      res.end(data);
    } catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try {
    for (const [name,w,h,touch,reduce] of [['desktop',1280,720,false,false],['portrait',390,844,true,true],['compact',320,568,true,true],['landscape',568,320,true,true]]) {
      if(process.env.PROFILE && name!==process.env.PROFILE)continue;
      const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:reduce?'reduce':'no-preference',acceptDownloads:true});
      await ctx.addInitScript(()=>{localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false}));localStorage.setItem('bb-narrator-off','1');});
      await ctx.route('**/*',r=>{const q=r.request();return q.url().startsWith(origin+'/casino-floor/')&&q.method()==='GET'?r.continue():r.abort();});
      await ctx.routeWebSocket(/.*/,ws=>ws.close());
      const page=await ctx.newPage();
      page.setDefaultTimeout(45000);
      const errors=[]; page.on('pageerror',e=>errors.push(e.message));
      const row={name,w,h,touch,reduce,checks:{},errors};
      const check=async (id,fn)=>{try{await fn();row.checks[id]=true;}catch(e){row.checks[id]=false;console.log(name,id,String(e.message).slice(0,300));}};
      const activate=async l=>touch?l.tap({timeout:7000}):l.click({timeout:7000});
      const shot=async n=>{try{await page.screenshot({path:out+'/'+MODE+'-'+name+'-'+n+'.jpg',quality:78,timeout:15000});}catch(e){console.log(name,'screenshot',n,e.message.split('\n')[0]);}};
      const rect=async (s)=>page.locator(s).evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,r:r.right,visible:!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'};});
      const reachable=async s=>page.locator(s).evaluate(e=>{e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!top&&e.contains(top);});
      const started=Date.now();
      await page.goto(origin+'/casino-floor/operating-room.html',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.operatingRoom?.field&&document.querySelector('#loading').hidden);
      row.bootMs=Date.now()-started; row.toolbar=await rect('#tools');
      await page.waitForFunction(()=>+document.querySelector('#frames').textContent>0);
      row.render=await page.evaluate(()=>{const c=document.querySelector('#view');const gl=c.getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return {canvas:[c.width,c.height],renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};});
      row.raf=await page.evaluate(()=>new Promise(resolve=>{const v=[];let last;const tick=t=>{if(last!==undefined)v.push(t-last);last=t;if(v.length>=12)resolve(v);else requestAnimationFrame(tick);};requestAnimationFrame(tick);}));
      await shot('initial');
      await check('boot-7-procedures',async()=>assert.equal(await page.locator('.proc').count(),7));
      await check('all-tools-visible-closed',async()=>{for(const s of ['[data-tool="scalpel"]','[data-tool="retractor"]','[data-tool="suction"]','[data-tool="cautery"]','[data-tool="clip"]','#finish','#reset'])assert.ok(await reachable(s),s);});
      if(touch)await activate(page.locator('#panelToggle'));
      row.left=await rect('#left');row.right=await rect('#right');
      row.overlapPx=Math.max(0,Math.min(row.left.r,row.right.r)-Math.max(row.left.x,row.right.x))*Math.max(0,Math.min(row.left.b,row.right.b)-Math.max(row.left.y,row.right.y));
      await shot('menu');
      await check('panels-no-overlap',async()=>assert.equal(row.overlapPx,0));
      if(touch)await check('menu-aria',async()=>{assert.equal(await page.locator('#panelToggle').getAttribute('aria-expanded'),'true');assert.ok(await page.locator('#panelToggle').getAttribute('aria-controls'));});
      await check('all-procedures-reachable',async()=>{for(const l of await page.locator('.proc').all()){const ok=await l.evaluate(e=>{e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert.ok(ok,await l.getAttribute('data-id'));}});
      await check('monitor-controls-reachable',async()=>{for(const s of ['#wire','#wsUrl','#wsBtn','#jsonBtn','#ndBtn'])assert.ok(await reachable(s),s);});
      await shot('monitor');
      await check('no-horizontal-overflow',async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)));
      if(touch){
        await check('mobile-menu-close-return',async()=>{await activate(page.locator('#panelToggle'));assert.equal(await page.locator('#panelToggle').getAttribute('aria-expanded'),'false');assert.equal(await page.locator('#left').isVisible(),false);assert.ok(await reachable('#finish'));});
        if(await page.locator('#left').isVisible())await activate(page.locator('#panelToggle'));
        if(touch)await activate(page.locator('#panelToggle'));
      }
      await check('select-procedure',async()=>{await activate(page.locator('.proc[data-id="hemostasis"]'));assert.ok((await page.locator('#pname').textContent()).length>0);assert.ok(await page.locator('.proc[data-id="hemostasis"]').evaluate(e=>e.classList.contains('on')));if(touch)assert.equal(await page.locator('#left').isVisible(),false);});
      if(touch&&await page.locator('#left').isVisible())await activate(page.locator('#panelToggle'));
      await check('tool-selection',async()=>{await activate(page.locator('[data-tool="retractor"]'));assert.ok(await page.locator('[data-tool="retractor"]').evaluate(e=>e.classList.contains('on')));});
      await check('motion-contact',async()=>{
        const point=await page.evaluate(()=>{const canvas=document.querySelector('#view');for(const y of [innerHeight*.45,innerHeight*.4,innerHeight*.5]){const x=innerWidth*.48; if([x,x+18,x+36].every(a=>document.elementFromPoint(a,y)===canvas))return {x,y};}return null;});
        assert.ok(point,'unobstructed canvas');
        const initial=await page.evaluate(()=>operatingRoom.snapshot().path);
        if(touch){const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+18,y:point.y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+36,y:point.y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
        else{await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+36,point.y,{steps:4});await page.mouse.up();}
        assert.ok(await page.evaluate(i=>operatingRoom.snapshot().path>i,initial),'motion recorded');
        assert.equal(await page.evaluate(()=>operatingRoom.snapshot().force),0);
      });
      await check('finish-debrief',async()=>{await activate(page.locator('#finish'));assert.ok(await page.locator('#debrief').evaluate(d=>d.open));await activate(page.locator('#close'));assert.equal(await page.locator('#debrief').evaluate(d=>d.open),false);});
      await check('reset',async()=>{await activate(page.locator('#reset'));assert.equal(await page.evaluate(()=>window.operatingRoom.field.cuts),0);});
      await check('radio-restored',async()=>{assert.ok(await page.locator('.sx8').isVisible());assert.equal(await page.locator('.sx8-sw').getAttribute('aria-checked'),'false');});
      if(touch)await check('mobile-targets-44',async()=>{for(const s of ['#panelToggle','[data-tool="scalpel"]','#finish','#reset']){const r=await rect(s);assert.ok(r.w>=44&&r.h>=44,s+' '+JSON.stringify(r));}});
      if(reduce)await check('reduced-motion-toast',async()=>{assert.equal(await page.locator('#toast').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');});
      if(touch){
        await check('keyboard-escape-returns-focus',async()=>{
          await page.locator('#panelToggle').focus();await page.keyboard.press('Enter');
          await page.locator('.proc').first().focus();await page.keyboard.press('Escape');
          assert.equal(await page.locator('#left').isVisible(),false);
          assert.equal(await page.locator('#panelToggle').evaluate(e=>document.activeElement===e),true);
        });
        if(await page.locator('#left').isVisible())await activate(page.locator('#panelToggle'));
      }
      await check('local-export',async()=>{
        if(touch)await activate(page.locator('#panelToggle'));
        const [downloaded]=await Promise.all([page.waitForEvent('download',{timeout:7000}),activate(page.locator('#jsonBtn'))]); const content=JSON.parse(await fs.readFile(await downloaded.path(),'utf8'));
        assert.equal(content.schema,'blueback-or-v1');assert.ok(content.count>0);assert.equal(content.frames.length,content.count);
        await downloaded.delete();
        if(touch)await activate(page.locator('#panelToggle'));
      });
      if(touch&&await page.locator('#left').isVisible())await activate(page.locator('#panelToggle'));
      await check('resize-menu-sync',async()=>{
        await page.setViewportSize({width:1280,height:720});assert.ok(await page.locator('#left').isVisible());
        await page.setViewportSize({width:390,height:844});await page.waitForTimeout(250);
        assert.equal(await page.locator('#left').isVisible(),false);
        assert.equal(await page.locator('#panelToggle').getAttribute('aria-expanded'),'false');
        await page.setViewportSize({width:w,height:h});
      });
      await check('no-page-errors',async()=>assert.deepEqual(errors,[]));
      results.push(row);console.log(JSON.stringify(row));
      await fs.writeFile(out+'/'+MODE+'-results.json',JSON.stringify(results,null,2));
      await ctx.close();
    }
    if(MODE==='after' && results.some(r=>Object.values(r.checks).includes(false)))process.exitCode=1;
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
