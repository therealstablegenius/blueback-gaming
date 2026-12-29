import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {sitePagePolicy, siteAssetPath} from '../../src/site-assets.ts';
const {chromium}=createRequire(resolve('engine/axiom/package.json'))('playwright');
const dir='what-the-mind-cannot', root=resolve('dist-casino',dir), out=resolve('artifacts/mind-ground-travel');
const before=execFileSync('git',['show','958da5fbdb6e71c58cf9a2c241d584d047e04043:public/'+dir+'/game.js'],{encoding:'utf8'});
const after=readFileSync('public/'+dir+'/game.js','utf8');
assert.equal(readFileSync(resolve(root,'game.js'),'utf8'),after);
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const path=siteAssetPath(url.pathname);
  if(!['/'+dir+'/index.html','/'+dir+'/game.css','/'+dir+'/game.js'].includes(path)){res.writeHead(404);return res.end();}
  const name=path.split('/').pop();
  const headers={'content-type':name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.css')?'text/css':'application/javascript','cache-control':'no-store'};
  const policy=sitePagePolicy(path); if(policy)headers['content-security-policy']=policy;
  res.writeHead(200,headers);res.end(readFileSync(resolve(root,name)));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port, rows=[];
let browser;
try {
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--force-color-profile=srgb']});
  for(const device of ['desktop','touch']) for(const variant of ['before','after']){
    const mobile=device==='touch';
    const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
    try{
      if(variant==='before')await ctx.route('**/'+dir+'/game.js',route=>route.fulfill({status:200,contentType:'application/javascript',body:before}));
      // Only the animation clock is controlled; input events, layout, Canvas2D
      // drawing, routing and CSP are the real browser implementation.
      await ctx.addInitScript(()=>{let t=1000,cb;window.requestAnimationFrame=f=>{cb=f;return 1;};window.bbAdvance=n=>{for(let i=0;i<n;i++){t+=10;const f=cb;cb=undefined;if(f)f(t);}};});
      const page=await ctx.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&/content security policy|violates.*directive|refused to execute/i.test(m.text()))errors.push(m.text());});
      await page.goto(origin+'/'+dir+'/index.html',{waitUntil:'load'});
      await page.locator('#enter').click({force:true});
      assert.equal(await page.locator('#overlay').isHidden(),true);
      await page.evaluate(()=>{const original=sfx;window.bbStepCount=0;sfx=(kind,...args)=>{if(kind==='step')window.bbStepCount++;return original(kind,...args);};window.bbAdvance(1);});
      const snapshot=()=>page.evaluate(()=>({x:player.x,y:player.y,cx:cam.x,cy:cam.y,clock,steps:window.bbStepCount,chapter,progress,running}));
      async function holdRight(n){
        if(!mobile){await page.keyboard.down('d');await page.evaluate(n=>window.bbAdvance(n),n);await page.keyboard.up('d');}
        else {
          const button=page.locator('[data-key="d"]');await button.scrollIntoViewIfNeeded();
          const b=await button.boundingBox();assert.ok(b);
          const cdp=await ctx.newCDPSession(page);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
          await page.evaluate(n=>window.bbAdvance(n),n);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          await cdp.detach();
        }
      }
      await holdRight(100);const walk=await snapshot();assert.ok(Math.abs(walk.x-1045)<1e-6);assert.equal(walk.y,900);
      await page.locator('#game').screenshot({path:resolve(out,device+'-'+variant+'-walk.png')});
      // Shared deterministic contact fixture from the existing building layout.
      await page.evaluate(()=>{startMission(0);player.x=934;player.y=1000;cam.x=934;cam.y=1000;window.bbStepCount=0;});
      await holdRight(100);const wall=await snapshot();assert.equal(wall.x,934);assert.equal(wall.y,1000);
      if(variant==='before')assert.ok(wall.steps>0);else assert.equal(wall.steps,0);
      await page.locator('#game').screenshot({path:resolve(out,device+'-'+variant+'-wall.png')});
      await page.locator('#pause').click({force:true});assert.equal(await page.locator('#overlay').isVisible(),true);
      const paused=await snapshot();await page.evaluate(()=>window.bbAdvance(50));assert.deepEqual(await snapshot(),paused);
      await page.locator('#enter').click({force:true});assert.equal(await page.locator('#overlay').isHidden(),true);
      await page.locator('#reset').click({force:true});assert.equal(await page.locator('#overlay').isVisible(),true);
      assert.equal(await page.locator('#missionTitle').textContent(),'The Sweeper');assert.deepEqual(errors,[]);
      rows.push({device,variant,walk,wall,pausedAndReset:true,errors});
    }finally{await ctx.close();}
  }
  for(const device of ['desktop','touch']){
    const [a,b]=rows.filter(r=>r.device===device);
    for(const field of ['x','y','cx','cy','clock'])for(const phase of ['walk','wall'])assert.equal(a[phase][field],b[phase][field],device+' identical camera/state '+field);
  }
  writeFileSync(resolve(out,'report.json'),JSON.stringify(rows,null,2));
  console.log(JSON.stringify(rows,null,2));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
