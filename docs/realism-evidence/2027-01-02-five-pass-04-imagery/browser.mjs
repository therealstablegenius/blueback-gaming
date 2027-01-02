import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=resolve(process.argv[2]),out=resolve(process.argv[3]);await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
let active='before';
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'),p=decodeURIComponent(u.pathname);
  if(req.method!=='GET'||!/^(\/casino-floor\/|\/casino\/me$)/.test(p)||/\/api\/|the[-_]don/i.test(p)){res.writeHead(403).end();return;}
  if(p==='/casino/me'){res.writeHead(404).end();return;}
  const dir=resolve(root,active,'axiom0-casino/floor'),file=resolve(dir,p.slice(14));
  if(!file.startsWith(dir+'/')){res.writeHead(403).end();return;}
  let data=await readFile(file);if(p.endsWith('/estates.js')){let s=data.toString(),marker='  requestAnimationFrame(loop);';assert.ok(s.includes(marker));data=s.replace(marker,'  if(!window.__mapFreeze)requestAnimationFrame(loop);');}
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);
 }catch(e){res.writeHead(e.code==='ENOENT'?404:500).end(String(e))}
});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rows=[];
try{
 for(const [profile,width,height,touch] of [['desktop',960,540,false],['touch',390,844,true]])for(const variant of ['before','after']){
  active=variant;const errors=[],http=[],blocked=[];
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  try{
   await ctx.addInitScript(()=>{let n=0x118aab;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);});
   const page=await ctx.newPage();page.setDefaultTimeout(180000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|GL_INVALID|WebGLProgram/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))http.push([r.status(),new URL(r.url()).pathname])});
   await page.routeWebSocket('**/*',ws=>ws.close());
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||/\.(mp3|ogg|mp4|wav)$/i.test(u.pathname)){blocked.push(u.pathname);return r.abort();}return r.continue();});
   console.log('BOOT',profile,variant);
   await page.goto(origin+'/casino-floor/estates.html?at=kc&flat&noimagery&quality=low&sky=day&wx=clear'+(touch?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:180000});
   await page.waitForFunction(()=>window.Estates,null,{timeout:180000});await page.locator('button',{hasText:'Claim the deed'}).first().click();await page.waitForFunction(()=>Estates.st.mode==='estate');
   const story=page.locator('#es-story-go');if(await story.isVisible())await story.click();
   await page.evaluate(()=>{window.__mapFreeze=true;return new Promise(r=>requestAnimationFrame(r))});
   await page.evaluate(()=>{const E=Estates,b=E.estates.kc;E.enterEstate('kc',false,{x:b.e.x-260,z:b.e.z+25,yaw:-Math.PI/2});E.me.camYaw=-Math.PI/2;E.simulateGround(1/30);});
   const snap=()=>page.evaluate(()=>{const E=Estates;E.renderer.render(E.scene,E.camera);return {x:E.me.x,z:E.me.z,mode:E.st.mode,ground:E.ground(E.me.x,E.me.z),calls:E.renderer.info.render.calls,tris:E.renderer.info.render.triangles,ctxLost:E.renderer.getContext().isContextLost()};});
   const initial=await snap();
   if(touch){
    const cdp=await ctx.newCDPSession(page),p=await page.evaluate(()=>{const c=Estates.renderer.domElement;for(const fy of [.45,.55,.65,.75,.85])for(const fx of [.1,.18,.28,.38]){const x=Math.round(innerWidth*fx),y=Math.round(innerHeight*fy);if(document.elementFromPoint(x,y)===c&&document.elementFromPoint(x,y-64)===c)return{x,y};}return null;});assert.ok(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x,y:p.y-64,id:1}]});await page.evaluate(()=>Estates.simulateGround(1));await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   }else{await page.keyboard.down('KeyW');await page.evaluate(()=>Estates.simulateGround(1));await page.keyboard.up('KeyW');}
   const moved=await snap();assert.ok(Math.hypot(moved.x-initial.x,moved.z-initial.z)>.5);assert.equal(moved.mode,'estate');assert.equal(moved.ctxLost,false);
   await page.screenshot({path:out+'/'+profile+'-'+variant+'-walk.jpg',type:'jpeg',quality:88});
   // Actual title-owned ImageryGround and scene. Synthetic fixture texture and callback schedule;
   // no requests to imagery or terrain providers, no real-world data fabricated.
   const life=await page.evaluate(async()=>{
    const E=Estates,T=await import('/casino-floor/three.module.js'),D=await import('/casino-floor/estates-data.js'),G=await import('/casino-floor/geo-tiles.js');
    const g=E.imagery; if(g.scene!==E.scene||g.tiles.size!==0)throw Error('expected original empty offline map instance');
    g.enabled=true;g.fallback=new T.DataTexture(new Uint8Array([45,86,45,255]),1,1);g.fallback.needsUpdate=true;let fallbackDisposals=0;g.fallback.addEventListener('dispose',()=>fallbackDisposals++);
    const requests=[];g.loader={load(url,ok,_,err){requests.push({url,ok,err});}};
    const lv={z:15,r:2,y:-.1,below:1500},make=(x,y)=>{const t=g.make(x,y,15,lv);g.tiles.set(g.key(x,y,15),t);return t;};
    const a=make(7800,12000),b=make(7801,12000),owned=make(7802,12000),survivor=make(7803,12000);survivor.used=8;
    const track=()=>{let n=0;const t=new T.DataTexture(new Uint8Array([80,116,82,255]),1,1);t.needsUpdate=true;t.addEventListener('dispose',()=>n++);return{t,get n(){return n}}};
    const own=track(),late=track(),good=track();requests[2].ok(own.t);g.frame=7;g.t=0;const center=D.geo(-94.58,39.1);g.update(.6,center.x,center.z,100000);
    const before={requests:requests.length,loaded:g.loaded,fail:g.failures};requests[0].ok(late.t);requests[1].err();
    const stale={fallbackDisposals,ownDisposals:own.n,lateDisposals:late.n,loadedDelta:g.loaded-before.loaded,failuresDelta:g.failures-before.fail,requestDelta:requests.length-before.requests,orphanMap:a.mesh.material.map===late.t,removed:[a,b,owned].every(t=>!t.mesh.parent),survivorUsesFallback:survivor.mesh.material.map===g.fallback};
    requests[3].err();requests.at(-1).ok(good.t);const crop=G.tileCrop(7803,12000,15,14);
    const active={tiles:[...g.tiles.keys()].sort(),positions:Array.from(survivor.mesh.geometry.attributes.position.array),indices:survivor.mesh.geometry.index.count,repeat:good.t.repeat.toArray(),offset:good.t.offset.toArray(),expectedCrop:[crop.repeat,crop.u,crop.v],visible:survivor.mesh.visible,ctxLost:E.renderer.getContext().isContextLost()};
    return {stale,active};
   });
   const exp=variant==='before'?{fallbackDisposals:2,ownDisposals:1,lateDisposals:0,loadedDelta:1,failuresDelta:1,requestDelta:1,orphanMap:true}:{fallbackDisposals:0,ownDisposals:1,lateDisposals:1,loadedDelta:0,failuresDelta:0,requestDelta:0,orphanMap:false};
   assert.deepEqual(life.stale,{...exp,removed:true,survivorUsesFallback:true});
   assert.equal(life.active.ctxLost,false);assert.deepEqual(errors,[]);assert.ok(http.every(([s,p])=>s===404&&p==='/casino/me'));
   rows.push({profile,variant,initial,moved,life,errors,http,blockedCount:blocked.length});await writeFile(out+'/results.json',JSON.stringify(rows,null,2));
   console.log('PASS',profile,variant,JSON.stringify({moved,stale:life.stale,tileCount:life.active.tiles.length}));
  }finally{await ctx.close()}
 }
 for(const profile of ['desktop','touch']){const a=rows.find(r=>r.profile===profile&&r.variant==='before'),b=rows.find(r=>r.profile===profile&&r.variant==='after');assert.deepEqual(a.initial,b.initial);assert.deepEqual(a.moved,b.moved);assert.deepEqual(a.life.active,b.life.active)}
}finally{await browser.close();server.close()}
