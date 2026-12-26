// Compare the actual built Show Me the Dark game, serving the exact parent kit
// as the sole baseline substitution. One browser context active at a time.
// Measurements are headless forced-readback elapsed times, never physical FPS.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET, root=resolve('dist-casino'), out=resolve(process.env.EVIDENCE_DIR||'../stl-street-results');
assert.ok(base,'Set BASELINE_ASSET to parent stl-kit.js');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const app=createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://local'),path=resolve(root,'.'+u.pathname.replace(/^\/(before|after)\//,'/'));
    if(!path.startsWith(root+'/'))throw Error('blocked');
    let body=await readFile(u.pathname.startsWith('/before/')&&path.endsWith('/stl-kit.js')?base:path);
    if(path.endsWith('/heavell.js')){body=body.toString().replace(/requestAnimationFrame\(tick\);/g,'/* test-only manual frames */');if(process.env.SKIP_MENU)body=body.replace('list(); set(); menuScene(); if (location.hash','list(); set(); /* test-only omit menu scene allocation */ if (location.hash');}
    res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'});res.end(body);
  }catch(e){res.writeHead(404);res.end();}
});
await new Promise(r=>app.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+app.address().port;
let browser;
const results=[],errors=[];
const profiles={
 desktop:{viewport:{width:640,height:480},deviceScaleFactor:1,reducedMotion:'reduce'},
 mobile:{viewport:{width:390,height:520},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:true,isMobile:true},
 landscape:{viewport:{width:640,height:360},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:true,isMobile:true},
 low:{viewport:{width:640,height:480},deviceScaleFactor:1,reducedMotion:'reduce'}
};
async function render(page){return page.evaluate(()=>{
 const H=Heavell,r=H.renderer,gl=r.getContext(),pixel=new Uint8Array(4);
 const t=performance.now();H.frame(0);gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 if(gl.isContextLost())throw Error('context lost');
 return {ms:performance.now()-t,error:gl.getError(),pixel:[...pixel]};
});}
async function capture(page,variant,profile,pose){
 await page.evaluate(([x,z,yaw,pitch])=>{const H=Heavell;Object.assign(H.game.play.p,{x,y:0,z});Object.assign(H.cam,{yaw,pitch,shake:0,bob:0,kick:0,roll:0});H.talk.clear();H.frame(0);},pose);
 const info=await page.evaluate(()=>{const H=Heavell,r=H.renderer,gl=r.getContext();r.render(H.scene,H.camera);gl.finish();return {calls:r.info.render.calls,triangles:r.info.render.triangles};});
 for(let i=0;i<2;i++)await render(page);
 const samples=[];for(let i=0;i<Number(process.env.SAMPLES||6);i++){const s=await render(page);assert.equal(s.error,0);samples.push(s);}
 await page.screenshot({path:out+'/'+profile+'-'+variant+'-'+pose[4]+'.jpg',type:'jpeg',quality:94,timeout:90000});
 return {info,samples};
}
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio',...(process.env.SINGLE_PROCESS?['--single-process','--no-zygote']:[])]});
 for(const profile of (process.env.PROFILES||'desktop,mobile,landscape,low').split(',')){
   for(const variant of (process.env.VARIANTS||'before,after').split(',')){
     const context=await browser.newContext(profiles[profile]);const page=await context.newPage();
     page.setDefaultTimeout(120000);
     const label=profile+'-'+variant;
     page.on('pageerror',e=>errors.push([label,e.message]));
     page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|context lost/i.test(m.text()))errors.push([label,m.text()]);});
     page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&!/favicon/.test(r.url()))errors.push([label,r.status(),r.url()]);});
     await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
     await page.addInitScript(()=>{let s=12345;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);});
     const t0=Date.now();
     if(process.env.SMALL)await page.setViewportSize(profile==='mobile'?{width:390,height:420}:{width:480,height:320});
     await page.goto(origin+'/'+variant+'/casino-floor/stl-nights.html'+(profile==='low'?'?quality=low':''),{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>window.Heavell&&(Heavell.fx||matchMedia('(pointer:coarse)').matches||location.search.includes('quality=low')));
     await page.evaluate(()=>{const H=Heavell;H.auto=false;H.save.sound=false;H.begin(1);H.talk.clear();H.frame(0);});
     await page.waitForTimeout(650);
     const meta=await page.evaluate(()=>{const H=Heavell,gl=H.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),w=H.game.play;return {gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null,fx:H.fx,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],low:H.zone.low,still:matchMedia('(prefers-reduced-motion: reduce)').matches,solids:w.stage.solids,street:H.game.level?.place,goal:w.stage.goalText};});
     const rec={profile,variant,readyMs:Date.now()-t0,meta,views:{},interaction:null};results.push(rec);
     // Poses remain inside the road/sidewalk; no game advancement for matched frames.
     for(const pose of [[0,9,0,0,'spawn'],[4,-18,-Math.PI*.45,0,'facade'],[-1,-122,-Math.PI*.36,.10,'store']]){
       rec.views[pose[4]]=await capture(page,variant,profile,pose);
       console.log(label,pose[4],JSON.stringify(rec.views[pose[4]].info));
     }
     if(process.env.INTERACTION){
       const p0=await page.evaluate(()=>{const H=Heavell;Object.assign(H.game.play.p,{x:0,y:0,z:9});Object.assign(H.cam,{yaw:0,pitch:0});H.talk.clear();H.frame(0);return H.game.play.p.z;});
       if(profiles[profile].hasTouch){const b=await page.locator('#stick').boundingBox();assert.ok(b);const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+10}]});await page.evaluate(()=>{for(let i=0;i<6;i++)Heavell.frame(.04);});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
       else {await page.keyboard.down('w');await page.evaluate(()=>{for(let i=0;i<6;i++)Heavell.frame(.04);});await page.keyboard.up('w');}
       const dz=await page.evaluate(z=>z-Heavell.game.play.p.z,p0);assert.ok(dz>.15,'movement not registered '+dz);
       if(profiles[profile].hasTouch)await page.locator('#pause').tap();else await page.keyboard.press('Escape');assert.ok(await page.locator('#stop').isVisible());
       if(profiles[profile].hasTouch)await page.locator('#resume').tap();else await page.keyboard.press('Escape');assert.ok(!(await page.locator('#stop').isVisible()));
       if(profiles[profile].hasTouch)await page.locator('#book').tap();else await page.keyboard.press('l');assert.ok(await page.locator('#page').isVisible());
       if(profiles[profile].hasTouch)await page.locator('#shut').tap();else await page.keyboard.press('l');assert.ok(!(await page.locator('#page').isVisible()));
       rec.interaction={dz,pause:true,ledger:true,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)};
       assert.equal(rec.interaction.overflow,false);
     }
     await writeFile(out+'/measurements.json',JSON.stringify({results,errors},null,2));
     await context.close();
   }
   const a=results.find(r=>r.profile===profile&&r.variant==='before'),b=results.find(r=>r.profile===profile&&r.variant==='after');
   if(a&&b){for(const k of ['solids','buffer','low','still','street','goal','fx'])assert.deepEqual(a.meta[k],b.meta[k],k);if(a.interaction&&b.interaction)assert.equal(a.interaction.dz,b.interaction.dz);}
 }
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/measurements.json',JSON.stringify({results,errors},null,2));await browser?.close();app.close();}
