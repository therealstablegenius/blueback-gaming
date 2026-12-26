// Local deterministic fictional dialogue only; external API, media, WS blocked.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=createRequire(new URL('../engine/axiom/package.json',import.meta.url))('playwright');
const base=process.env.COURT_BASELINE_FILE;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'engine/axiom/visual-output/courtroom-plaque');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,640,false,'low'],mobile:[390,844,true,'low'],desktopHigh:[960,640,false,'high']};
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const results=[];
try{for(const [profile,[width,height,mobile,quality]] of Object.entries(profiles)){
 for(const version of ['before','after']){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],missing=[],shaderErrors=[];page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shaderErrors.push(m.text().slice(0,600));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false,vol:0}));localStorage.setItem('bb-narrator-off','1');let seed=7529;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;});
 await page.routeWebSocket('**/*',ws=>ws.close());
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||r.request().resourceType()==='media')return r.abort();
  if(u.pathname.endsWith('/courtroom.js')){
   let s=await readFile(version==='before'?base:resolve('dist-casino/casino-floor/courtroom.js'),'utf8');
   assert.ok(s.includes('requestAnimationFrame(animate);'));s=s.replace('requestAnimationFrame(animate);','if(!window.__courtFreeze)requestAnimationFrame(animate);');
   s+='\nwindow.__qa={THREE,renderer,scene,camera,presets,actors,lightField,quiet,animate};';
   return r.fulfill({contentType:'text/javascript',body:s});
  }return r.continue();
 });
 const start=Date.now();await page.goto(origin+'/casino-floor/courtroom.html?manual&quality='+quality,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.COURT&&window.__qa);const bootMs=Date.now()-start;
 const hit=async sel=>{const b=page.locator(sel);if(mobile)await b.tap();else await b.click();};
 await hit('[data-camera=wide]');await page.evaluate(()=>{window.__courtFreeze=true;__qa.animate();});
 const capture=await page.evaluate(()=>{
  const {THREE,renderer:r,scene,camera,quiet,lightField}=__qa,g=r.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info'),w=r.domElement.width,h=r.domElement.height;
  const full=new Uint8Array(w*h*4),samples=[];for(let i=0;i<6;i++){const t=performance.now();r.render(scene,camera);g.finish();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,full);if(i)samples.push(performance.now()-t);}
  // Same world-space patch on each variant; sample sign border inside plaque and clear of lettering.
  const lum=[];for(const y of [6.08,6.12,6.54,6.57])for(let x=-3.5;x<=3.5;x+=.25){
   const p=new THREE.Vector3(x,y,-15.36).project(camera),ix=Math.floor((p.x+1)*w/2),iy=Math.floor((p.y+1)*h/2);
   if(ix>=0&&ix<w&&iy>=0&&iy<h){const k=(iy*w+ix)*4;lum.push(.2126*full[k]+.7152*full[k+1]+.0722*full[k+2]);}
  }
  r.render(scene,camera);return {gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',width:w,height:h,aspect:camera.aspect,fov:camera.fov,samples,luma:lum.reduce((s,v)=>s+v,0)/lum.length,sampleCount:lum.length,draws:r.info.render.calls,triangles:r.info.render.triangles,memory:{...r.info.memory},quiet,centerLamp:lightField[2],png:r.domElement.toDataURL('image/png')};
 });
 assert.ok(capture.quiet);assert.ok(capture.sampleCount>=50);assert.equal(capture.centerLamp[1],version==='before'?6.2:7.6);
 const prefix=out+'/'+profile+'-'+version;
 await writeFile(prefix+'-canvas.png',Buffer.from(capture.png.split(',')[1],'base64'));delete capture.png;
 await page.evaluate(()=>__qa.animate());await page.screenshot({path:prefix+'-hud.png'});
 // Six actual camera controls and fictional classic dialogue. No docket or sentencing.
 for(const cam of Object.keys(await page.evaluate(()=>__qa.presets))){
  await hit('[data-camera='+cam+']');assert.equal(await page.locator('[data-camera='+cam+']').getAttribute('aria-pressed'),'true');
 }
 const states=[];const read=async()=>{states.push([await page.locator('#fsm-state').textContent(),await page.locator('#cred-n').textContent(),await page.locator('#speaker-name').textContent()]);};
 await read();
 if(mobile)await hit('#btn-next');else{await page.locator('#court-stage canvas').focus();await page.keyboard.press('Space');}await read();
 await hit('#btn-next');await read();assert.equal(states.at(-1)[0],'STATE: TESTIMONY');
 if(mobile)await hit('#btn-object');else{await page.locator('#court-stage canvas').focus();await page.keyboard.press('o');}await read();
 assert.deepEqual(states.at(-1).slice(0,2),['STATE: OBJECTION_INTERRUPT','-1']);
 await hit('#btn-next');await read();assert.equal(states.at(-1)[0],'STATE: RULING_OVERRULED');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(shaderErrors,[]);
 results.push({profile,version,quality,bootMs,medianMs:median(capture.samples),...capture,states});
 await writeFile(out+'/report.json',JSON.stringify(results,null,2));
 }finally{await ctx.close();}
 }
 const [a,b]=['before','after'].map(v=>results.find(x=>x.profile===profile&&x.version===v));
 assert.deepEqual(a.states,b.states);assert.deepEqual([a.width,a.height],[b.width,b.height]);
 console.log(JSON.stringify({profile,beforeLuma:a.luma,afterLuma:b.luma,medians:[a.medianMs,b.medianMs],buffer:[a.width,a.height],gpu:a.gpu,draws:[a.draws,b.draws],triangles:[a.triangles,b.triangles]}));
}}finally{await browser.close();await new Promise(r=>server.close(r));}
