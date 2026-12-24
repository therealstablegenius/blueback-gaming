// Actual Ales Circle local build, optionally compare unchanged parent assets from a directory.
// PLAYWRIGHT_MODULE=playwright CHROMIUM_EXECUTABLE_PATH=... BASELINE_ASSET_DIR=... node deploy/test-ales-arrival-visual.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {cpus} from 'node:os';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'), out=resolve(process.env.EVIDENCE_DIR||'ales-evidence'), base=resolve(process.env.BASELINE_ASSET_DIR||'../ales-baseline');
await mkdir(out,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg','.json':'application/json'};
const server=createServer(async(req,res)=>{try{let name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles={desktop:[960,640,false,1,false],mobile:[390,844,true,2,true],compact:[320,568,true,1,true],landscape:[568,320,true,1,true],low:[960,640,false,1,true],high:[960,640,false,1,false]};
const results=[];
try{
for(const profile of (process.env.PROFILES||'desktop,mobile').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const [width,height,mobile,dpr,still]=profiles[profile];
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,reducedMotion:still?'reduce':'no-preference',serviceWorkers:'block'});
 const p=await ctx.newPage(),errors=[],warnings=[],failed=[],external=[];p.setDefaultTimeout(45000);
 p.on('pageerror',e=>errors.push(e.message)); p.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))warnings.push(m.text().slice(0,600));});
 p.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url()+' '+r.failure()?.errorText);});
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);if(u.origin!==origin){external.push(u.href);return r.abort();}
 if(version==='before'&&['ales-models.js','ales-circle.js','story-kit.js','ales-circle.css'].includes(file))return r.fulfill({contentType:file.endsWith('.css')?'text/css':'text/javascript',body:await readFile(resolve(base,file),'utf8')});return r.continue();});
 const t0=Date.now();await p.goto(origin+'/casino-floor/ales-circle.html'+(profile==='low'?'?quality=low':profile==='high'?'?quality=high':''),{waitUntil:'domcontentloaded'});
 try{await p.waitForFunction(()=>window.Ales?.W?.renderer);}catch(err){console.error(JSON.stringify({profile,version,errors,warnings,failed,external,document:await p.locator('body').innerText().catch(()=>null)}));throw err;}const readyMs=Date.now()-t0;
 await p.evaluate(()=>Ales.W.hold=true); // fast independent gameplay simulation, no rendering while waiting for transition
 await p.locator('#enter').click();await p.waitForFunction(()=>Ales.g.on&&Ales.g.w&&!document.querySelector('#veil').classList.contains('on'));
 // Stop at identical deterministic stage pose for a paired visual comparison; restore the original update after capture.
 const capture=async(name)=>{const sample=await p.evaluate(()=>{const {W,g}=Ales;const {renderer:r,scene,camera}=W;const gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),px=new Uint8Array(4),ts=[];for(let i=0;i<4;i++){let t=performance.now();r.render(scene,camera);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i)ts.push(performance.now()-t);}let instanceCells=0,visibleCells=0,sceneryInstances=0;scene.traverse(o=>{if(Number.isInteger(o.userData.arrivalCell)){instanceCells++;sceneryInstances+=o.count;if(o.visible)visibleCells++;}});return {instanceCells,visibleCells,sceneryInstances,samples:ts,buffer:[r.domElement.width,r.domElement.height],gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometries:r.info.memory.geometries,aa:gl.getContextAttributes().antialias,position:camera.position.toArray(),quat:camera.quaternion.toArray(),time:g.t};});await p.evaluate(()=>Ales.W.hold=false);await p.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:90,timeout:90000});if(process.env.PACING){sample.raf=await p.evaluate(()=>new Promise(resolve=>{let last,t=[],warm=0;const frame=now=>{if(last!==undefined&&warm++>=5)t.push(now-last);last=now;if(t.length===12)resolve(t);else requestAnimationFrame(frame);};requestAnimationFrame(frame);}));}await p.evaluate(()=>Ales.W.hold=true);return sample;};
 await p.evaluate(()=>{const {g,W,eye}=Ales;g.w.x=0;g.w.z=-5;g.w.yaw=0;g.w.v=0;g.fresh=true;g.mode.update(0);window.__oldUpdate=g.mode.update;g.mode.update=()=>{};});
 await p.waitForTimeout(800);const arrival=await capture('arrival');
 const surface=await p.evaluate(()=>{const {scene}=Ales.W;let road;scene.traverse(o=>{if(o.geometry?.parameters?.height===1560)road=o;});const m=road?.material;return {found:!!m,metalness:m?.metalness,albedo:m?.map?.image?.width,bump:!!m?.bumpMap,rough:!!m?.roughnessMap,probe:!!m?.envMap,colorspace:m?.map?.colorSpace,roughSpace:m?.roughnessMap?.colorSpace,repeat:m?.map?.repeat?.toArray()};});
 assert(surface.found);if(version==='after'){assert(arrival.instanceCells>arrival.visibleCells&&arrival.visibleCells>0);assert.equal(arrival.sceneryInstances,mobile||profile==='low'?845:2350);assert.equal(surface.metalness,0);assert.equal(surface.albedo,mobile||profile==='low'?256:512);assert(surface.rough);const expectedDetail=!mobile&&profile!=='low'&&(profile==='high'||!/swiftshader|llvmpipe|softpipe|software|microsoft basic render|unknown/i.test(arrival.gpu));assert.equal(surface.bump,expectedDetail);assert.equal(surface.probe,expectedDetail);assert.equal(surface.colorspace,'srgb');assert.equal(surface.roughSpace,'');}
 await p.evaluate(()=>Ales.g.mode.update=window.__oldUpdate);
 const start=await p.evaluate(()=>Ales.g.w.z);
 const checks={reducedMotion:still};if(mobile){
   const f=await p.locator('[data-k=KeyW]').boundingBox();assert(f&&f.width>=44&&f.height>=44);const cd=await ctx.newCDPSession(p);
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:f.x+f.width/2,y:f.y+f.height/2,id:1}]});
   await p.waitForFunction(()=>Ales.keys.has('KeyW'));await p.waitForFunction(z=>Ales.g.w.z<z-1,start);
   await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForFunction(()=>!Ales.keys.has('KeyW'));checks.touchCancel=true;
 }else{
   await p.keyboard.down('KeyW');await p.waitForFunction(()=>Ales.keys.has('KeyW'));await p.waitForFunction(z=>Ales.g.w.z<z-1,start);await p.keyboard.up('KeyW');await p.waitForFunction(()=>!Ales.keys.has('KeyW'));checks.keyboardRelease=true;
 }
 checks.driveMetres=start-await p.evaluate(()=>Ales.g.w.z);assert(checks.driveMetres>=1);
 await p.evaluate(()=>{Ales.keys.add('KeyW');Ales.g.fast=4;});await p.waitForSelector('#talk:not([hidden])');await p.evaluate(()=>{Ales.keys.delete('KeyW');Ales.g.fast=1;});
 checks.memo=await p.locator('#line').innerText();assert(checks.memo.length>3);
 checks.layout=await p.evaluate(()=>{const inside=e=>{const r=e.getBoundingClientRect();return r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;};const ids=['hud','tools','talk'];return Object.fromEntries(ids.map(id=>[id,inside(document.getElementById(id))]));});if(version==='after')assert(Object.values(checks.layout).every(Boolean),JSON.stringify(checks.layout));
 await p.evaluate(()=>Ales.W.hold=false);await p.screenshot({path:out+'/'+version+'-'+profile+'-memo.jpg',type:'jpeg',quality:86,timeout:90000});await p.evaluate(()=>Ales.W.hold=true);
 if(profile==='landscape'&&version==='before'&&!checks.layout.talk){checks.dialogueAdvance=false;}else{await p.locator('#picks button').first().click();await p.waitForFunction(prior=>document.querySelector('#talk').hidden||document.querySelector('#line').textContent!==prior,checks.memo);checks.dialogueAdvance=true;}
 if(version==='before'&&profile==='landscape'&&!checks.layout.talk){checks.audioToggle='blocked by clipped card';}else{await p.locator('#sound').click();checks.audioToggle=await p.locator('#sound').getAttribute('aria-pressed');assert.equal(checks.audioToggle,'false');}
 if(process.env.EXTENDED){
   // Complete Act I with normal talk/choice buttons and held movement in accelerated
   // local simulation. No mutation of progress, game rules, or production state.
   await p.evaluate(()=>{Ales.g.fast=8;});
   const until=Date.now()+45000;let lastLog=0;
   while(Date.now()<until){
     if(await p.evaluate(()=>Ales.g.chapter===1))break;
     if(Date.now()-lastLog>5000){lastLog=Date.now();console.log('extended',version,await p.evaluate(()=>({chapter:Ales.g.chapter,z:Ales.g.w?.z,v:Ales.g.w?.v,held:Ales.W.held,hold:Ales.W.hold,fast:Ales.g.fast,t:Ales.g.t,talk:!document.querySelector('#talk').hidden,line:document.querySelector('#line').textContent,goal:document.querySelector('#goal').textContent,keys:[...Ales.keys]})));}
     if(await p.locator('#talk').isVisible()){
       const buttons=p.locator('#picks button'), choice=buttons.filter({hasText:'Take the bicycle'});
       await p.evaluate(()=>Ales.keys.delete('KeyW'));
       if(await choice.count())await choice.click();else if(await buttons.count())await buttons.first().click();
     }else await p.evaluate(()=>Ales.keys.add('KeyW'));
     await p.waitForTimeout(120);
   }
   await p.evaluate(()=>{Ales.keys.clear();Ales.g.fast=1;});checks.actTwo=await p.evaluate(()=>Ales.g.chapter===1&&document.querySelector('#goal').textContent==='Follow the river path to the stones');checks.extendedStop=await p.evaluate(()=>({chapter:Ales.g.chapter,z:Ales.g.w?.z,v:Ales.g.w?.v,held:Ales.W.held,talk:!document.querySelector('#talk').hidden,line:document.querySelector('#line').textContent,goal:document.querySelector('#goal').textContent}));assert(checks.actTwo,JSON.stringify(checks.extendedStop));
   // A separate, local resumed finale: check all five original modes and the changed
   // truck in its different lighting without rewriting the puzzle/ending.
   await p.evaluate(()=>localStorage.setItem('ales.chapter','7'));await p.reload({waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.Ales);await p.evaluate(()=>Ales.W.hold=true);
   await p.locator('#resume').click();await p.waitForFunction(()=>Ales.g.co&&!document.querySelector('#veil').classList.contains('on'));
   const rows=p.locator('#rows button');assert.equal(await rows.count(),5);
   for(let i=0;i<5;i++){await rows.nth(i).click();await p.waitForFunction(i=>Ales.g.co.sel===i,i);}
   await rows.nth(2).click();await p.waitForFunction(()=>Ales.g.co.sel===2);await p.waitForTimeout(900);
   checks.convoySelected=await p.evaluate(()=>Ales.g.co.sel);checks.convoy=await capture('convoy-truck');
   await p.locator('#sound').click();assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
 }
 assert(!errors.length,JSON.stringify(errors));assert(!warnings.length,JSON.stringify(warnings));assert(!external.length,JSON.stringify(external));assert(!failed.length,JSON.stringify(failed));
 results.push({profile,version,readyMs,arrival,surface,checks,errors,warnings,failed,external});console.log(JSON.stringify(results.at(-1)));
 await ctx.close();
}
}finally{await writeFile(out+'/measurements.json',JSON.stringify({cpu:cpus()[0]?.model,browser:browser.version(),method:'three synchronized render + gl.finish + 1 pixel readback samples; not FPS; controlled stage pose; actual buffer; separate real pointer/keyboard input test with rendering paused',results},null,2));await browser.close();server.close();}
