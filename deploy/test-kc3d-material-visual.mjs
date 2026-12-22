// Deterministic browser lab: actual federal-record fixture around 27th & Prospect;
// fabricated surrounding test blocks, synthetic elevations and aerial tile, no external services.
// npm run build:casino; PLAYWRIGHT_MODULE=... CHROMIUM_EXECUTABLE_PATH=... node deploy/test-kc3d-material-visual.mjs
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { deflateSync, crc32 } from 'node:zlib';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
import { fakeSources } from './kc-fixture.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = resolve(process.env.EVIDENCE_DIR || 'kc3d-evidence'), base = resolve(process.env.BASELINE_ASSET_DIR || '../kc3d-baseline');
await mkdir(out, { recursive:true });
const png = (rgb) => { const raw=Buffer.alloc(256*769); for(let y=0;y<256;y++)for(let x=0;x<256;x++)rgb(x,y).forEach((v,i)=>raw[y*769+1+x*3+i]=v);const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c]);},h=Buffer.alloc(13);h.writeUInt32BE(256,0);h.writeUInt32BE(256,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',h),ch('IDAT',deflateSync(raw)),ch('IEND',Buffer.alloc(0))]);};
const dem=png(()=>[129,12,0]), photo=png((x,y)=>[86+((x+y)%9),99+((x+y)%9),74+((x+y)%9)]);
const cache=new Map(), server=localServer(new MachineCore(openStore(),'k'.repeat(32)),{assetsDir:resolve('dist-casino'),kcFetch:fakeSources(),kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>{cache.set(k,v);}}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,640,false,1],mobile:[390,844,true,2],compact:[320,568,true,1],landscape:[568,320,true,1],high:[960,640,false,1],auto:[960,640,false,1]};
const files=['kc-3d.js','kc-3d.css','kc-3d.html','kc-live.js','kc-grid.js'];
let results=[];
try {
for(const profile of (process.env.PROFILES||'desktop,mobile').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const [width,height,mobile,dpr]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try {
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(120000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))warnings.push(m.text().slice(0,300));}); page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{let n=7529;Math.random=()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;});
 await page.routeWebSocket('**/*',w=>w.close());
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);if(u.origin!==origin){if(/terrarium\/14\//.test(u.pathname))return r.fulfill({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:dem});if(/\/tile\/16\//.test(u.pathname))return r.fulfill({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:photo});return r.abort();}
 if(file==='kc-3d.js'){let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',file),'utf8');s=s.replace('hold: false','hold: true'); s+='\nwindow.__kcKeys=keys;'+(version==='after'?'window.__kcTouch=touchKeys;':'');return r.fulfill({contentType:'text/javascript',body:s});}
 if(version==='before'&&files.includes(file))return r.fulfill({contentType:file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript',body:await readFile(resolve(base,file),'utf8')});return r.continue();});
 const start=Date.now();
 await page.goto(origin+'/casino-floor/kc-3d.html?at=39.07700,-94.55220'+(profile==='high'?'&quality=high':profile==='auto'?'':'&quality=low'),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.KC3D?.city.live.size >= (KC3D.city.ring*2+1)**2 && /Your spot/.test(document.querySelector('#say').textContent),null,{timeout:120000});
 await page.waitForFunction(()=>[...KC3D.city.live.values()].every(e=>e.tile.ground?.userData.photo),null,{timeout:120000});
 const ready=Date.now()-start, probes={}, checks={};
 const metrics=await page.evaluate(()=>{const r=KC3D.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return {gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,aa:g.getContextAttributes().antialias,shadow:r.shadowMap.enabled,tiles:KC3D.city.live.size,count:KC3D.city.count};});
 async function capture(name){const probe=await page.evaluate(()=>{const {renderer:r,scene,camera}=KC3D,g=r.getContext(),pix=new Uint8Array(4),t=[];for(let i=0;i<4;i++){const a=performance.now();r.render(scene,camera);g.finish();g.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,pix);if(i)t.push(performance.now()-a);}return {samples:t,calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometries:r.info.memory.geometries,camera:camera.position.toArray(),quaternion:camera.quaternion.toArray()};});probes[name]=probe;await page.evaluate(()=>{KC3D.hold=false;});await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:88,timeout:120000});await page.evaluate(()=>{KC3D.hold=true;});}
 await capture('map');
 if(version==='after'){checks.mapDetailTiles=await page.evaluate(()=>[...KC3D.city.live.values()].filter(e=>e.group.userData.surfaceDetail).length);assert.equal(checks.mapDetailTiles,0);}
 await page.locator('[data-mode=walk]').click();await page.waitForFunction(()=>Math.abs(KC3D.camera.position.y-KC3D.cam.py)<.1 && Math.hypot(KC3D.camera.position.x-KC3D.cam.px,KC3D.camera.position.z-KC3D.cam.pz)<.1);await capture('walk');
 if(version==='after'){checks.walkDetailTiles=await page.evaluate(()=>[...KC3D.city.live.values()].filter(e=>e.group.userData.surfaceDetail).length);assert(checks.walkDetailTiles>0&&checks.walkDetailTiles<metrics.tiles);}
 checks.canvasFocus=await page.evaluate(()=>document.activeElement.id==='view'); if(version==='after')assert(checks.canvasFocus);
 checks.feet=await page.evaluate(()=>Math.abs(KC3D.cam.py-KC3D.ground(KC3D.cam.px,KC3D.cam.pz)-1.75)<.4);
 const xy=()=>page.evaluate(()=>[KC3D.cam.px,KC3D.cam.pz]);const a=await xy();await page.keyboard.down('KeyW');checks.keyHeld=await page.evaluate(()=>__kcKeys.has('KeyW'));await page.waitForFunction(([x,z])=>Math.hypot(KC3D.cam.px-x,KC3D.cam.pz-z)>.45,a,{timeout:8000}).catch(()=>{});await page.keyboard.up('KeyW');const b=await xy();checks.walkMetres=Math.hypot(b[0]-a[0],b[1]-a[1]);console.log('walk',profile,version,JSON.stringify({a,b,keyHeld:checks.keyHeld,errors,warnings}));
 await page.evaluate(([x,z])=>{KC3D.cam.px=x;KC3D.cam.pz=z;KC3D.setTime(3);},a);await page.waitForTimeout(300);await capture('night');await page.evaluate(()=>KC3D.setTime(0));
 checks.layout=await page.evaluate(()=>{const r=id=>document.querySelector(id).getBoundingClientRect(),inside=e=>e.left>=-1&&e.right<=innerWidth+1&&e.top>=-1&&e.bottom<=innerHeight+1;const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;return {tools:inside(r('#tools')),pad:inside(r('#pad')),toolsPadOverlap:overlaps(r('#tools'),r('#pad')),headerPadOverlap:overlaps(r('header'),r('#pad')),wherePadOverlap:overlaps(r('#where'),r('#pad')),width:document.documentElement.scrollWidth,viewport:innerWidth,modeButtons:[...document.querySelectorAll('[data-mode]')].every(b=>inside(b.getBoundingClientRect())),lastButton:inside(r('#photo')),radarHidden:getComputedStyle(document.querySelector('#radar')).display==='none'};});
 if(version==='after'){
 checks.urlQuality=await page.evaluate(()=>new URLSearchParams(location.search).get('quality'));assert.equal(checks.urlQuality,profile==='high'?'high':profile==='auto'?null:'low'); if(profile==='auto'){assert.equal(metrics.aa,false);assert.equal(metrics.shadow,false);assert.equal(metrics.tiles,25);}
 await page.locator('#view').focus(); await page.keyboard.down('Space');
 await page.waitForFunction(()=>KC3D.cam.py-KC3D.ground(KC3D.cam.px,KC3D.cam.pz)>2.02,null,{timeout:8000});await page.keyboard.up('Space');checks.jump=true;
 await page.waitForFunction(()=>Math.abs(KC3D.cam.py-KC3D.ground(KC3D.cam.px,KC3D.cam.pz)-1.75)<.02,null,{timeout:8000});
 assert(checks.feet);assert(checks.keyHeld);assert(checks.walkMetres>.2,JSON.stringify(checks));assert(checks.layout.tools);assert(checks.layout.pad);assert(!checks.layout.toolsPadOverlap);assert(!checks.layout.wherePadOverlap);assert(!checks.layout.headerPadOverlap);assert(checks.layout.modeButtons);assert(checks.layout.lastButton);assert(checks.layout.width<=width);
 checks.surface=await page.evaluate(()=>{const mats=KC3D.city.materials,road=mats.road.map,uv=[...KC3D.city.live.values()].flatMap(e=>e.group.children).find(o=>o.material===mats.road).geometry.getAttribute('uv').array;return {mapCount:Object.values(mats).filter(m=>m.userData.mapSurface).length,roadSize:road.image.width,bump:!!mats.road.bumpMap,backgroundTexture:!!KC3D.scene.background.isTexture,uvVaries:uv.some(v=>Math.abs(v-uv[0])>.001),finite:uv.every(Number.isFinite)};});assert(checks.surface.uvVaries&&checks.surface.finite);assert.equal(checks.surface.mapCount,profile==='high'?8:5);assert.equal(checks.surface.roadSize,profile==='high'?256:128);assert.equal(checks.surface.bump,profile==='high');assert.equal(checks.surface.backgroundTexture,profile==='high');
 await page.locator('#souls-btn').focus(); await page.waitForTimeout(100); checks.secondaryReach=await page.locator('#souls-btn').evaluate(b=>{const r=b.getBoundingClientRect(),a=b.parentElement.getBoundingClientRect();return r.left>=a.left-4&&r.right<=a.right+4;});assert(checks.secondaryReach);
 await page.locator('#photo').scrollIntoViewIfNeeded();await page.locator('#photo').click();checks.photoOff=await page.evaluate(()=>[...KC3D.city.live.values()].every(e=>!e.tile.ground.material.map));assert(checks.photoOff);
 // A tile leaving the scene while in plain-ground mode must release even its detached photo texture.
 checks.photoDispose=await page.evaluate(()=>{const [key,e]=[...KC3D.city.live].at(-1), p=e.tile.ground.userData.photo;let n=0;p.addEventListener('dispose',()=>n++);KC3D.city.drop(key,e);return n;});assert.equal(checks.photoDispose,1);
 await page.locator('#photo').click();
 if(mobile) {
   const before=await xy(), forward=await page.locator('[data-k=KeyW]').boundingBox(), right=await page.locator('[data-k=KeyD]').boundingBox(), client=await ctx.newCDPSession(page);
   const point=(b,id)=>({x:b.x+b.width/2,y:b.y+b.height/2,id});
   const f=point(forward,1),r=point(right,2);
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[f]});
   await page.waitForFunction(()=>__kcTouch.size===1);
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[f,r]});
   await page.waitForFunction(()=>__kcTouch.size===2);
   await page.waitForFunction(([x,z])=>Math.hypot(KC3D.cam.px-x,KC3D.cam.pz-z)>.25,before,{timeout:8000});
   const after=await xy();checks.touchMove=Math.hypot(after[0]-before[0],after[1]-before[1]);assert(checks.touchMove>.15);
   await client.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   await page.waitForFunction(()=>__kcTouch.size===0); checks.touchCancelCleared=true;
   await client.detach();
 }
 await page.locator('[data-mode=drive]').click();checks.drive=await page.evaluate(()=>KC3D.cam.mode==='drive');assert(checks.drive);
 await page.locator('[data-mode=fly]').click();checks.fly=await page.evaluate(()=>KC3D.cam.mode==='fly');assert(checks.fly);checks.reducedFov=await page.evaluate(()=>KC3D.camera.fov);assert.equal(checks.reducedFov,55);
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 }
 const row={profile,version,ready,metrics,probes,checks,errors,warnings,missing};results.push(row);await writeFile(out+'/measurements.json',JSON.stringify(results,null,2));console.log(JSON.stringify(row));
 }finally{await ctx.close();}
}
} finally {await browser.close();server.close();}
