// Local isolated actual game build. Optional paired parent source via BASELINE_ASSET_DIR.
// PLAYWRIGHT_MODULE=playwright CHROMIUM_EXECUTABLE_PATH=/path/to/chromium PROFILES=desktop,mobile node deploy/test-salt-field-visual.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {cpus} from 'node:os';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'),out=resolve(process.env.EVIDENCE_DIR||'noir-evidence'),base=resolve(process.env.BASELINE_ASSET_DIR||'../salt-field-baseline');
await mkdir(out,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{try{const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profiles={desktop:[960,640,false,1,false],mobile:[390,844,true,2,true],compact:[320,568,true,1,true],landscape:[568,320,true,1,true],low:[960,640,false,1,true]};
const results=[];
try{
for(const profile of (process.env.PROFILES||'desktop,mobile').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
  const [width,height,mobile,dpr,still]=profiles[profile];
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try{
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,reducedMotion:still?'reduce':'no-preference',serviceWorkers:'block'});
  await ctx.addInitScript(()=>{window.__cameraRequests=0;HTMLCanvasElement.prototype.requestPointerLock=function(){return Promise.resolve();};if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__cameraRequests++;return Promise.reject(new Error('No camera used by graphics fixture'));};});
  const p=await ctx.newPage();p.setDefaultTimeout(60000);const errors=[],shader=[],failed=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shader.push(m.text().slice(0,600));});p.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url()+' '+r.failure()?.errorText);});
  await p.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);if(u.origin!==origin){external.push(u.href);return r.abort();}if(version==='before'&&['black-salt.js','black-salt.css'].includes(file))return r.fulfill({contentType:file.endsWith('.css')?'text/css':'text/javascript',body:await readFile(resolve(base,file),'utf8')});return r.continue();});
  const capture=async(name,game)=>{const sample=await p.evaluate(game=>{const {W,g}=window[game],{renderer:r,scene,camera}=W;const gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),px=new Uint8Array(4),ts=[];for(let i=0;i<4;i++){let t=performance.now();r.render(scene,camera);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i)ts.push(performance.now()-t);}let totalCells=0,visibleCells=0,cellInstances=0,cropCount=0,cropTriangles=0;scene.traverse(o=>{if(o.userData.soybeanField){cropCount=o.count;cropTriangles=o.geometry.index.count/3;}if(o.userData.noirCell!==undefined){totalCells++;cellInstances+=o.count;if(o.visible)visibleCells++;}});return {cropCount,cropTriangles,totalCells,visibleCells,cellInstances,samples:ts,buffer:[r.domElement.width,r.domElement.height],gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometries:r.info.memory.geometries,aa:gl.getContextAttributes().antialias,position:camera.position.toArray(),quat:camera.quaternion.toArray(),time:g.t};},game);
  await p.evaluate(game=>window[game].W.hold=false,game);await p.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:90,timeout:90000});if(process.env.PACING)sample.raf=await p.evaluate(()=>new Promise(resolve=>{let last,t=[],warm=0;const frame=now=>{if(last!==undefined&&warm++>=5)t.push(now-last);last=now;if(t.length===12)resolve(t);else requestAnimationFrame(frame);};requestAnimationFrame(frame);}));await p.evaluate(game=>window[game].W.hold=true,game);return sample;};
  const q=profile==='low'?'?quality=low':'';
  const t0=Date.now();await p.goto(origin+'/casino-floor/black-salt.html'+q,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.Salt?.W?.renderer);const readyMs=Date.now()-t0;
  await p.evaluate(()=>{Salt.W.hold=true;});const openingStart=Date.now();await p.locator('#enter').click();await p.waitForSelector('#talk:not([hidden])');const openingMs=Date.now()-openingStart;await p.evaluate(()=>{Salt.W.hold=true;});
  const layout=await p.evaluate(()=>{const inside=e=>{const r=e.getBoundingClientRect();return r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;};const h=document.querySelector('#hud').getBoundingClientRect(),t=document.querySelector('#tools').getBoundingClientRect();const overlap=h.left<t.right&&h.right>t.left&&h.top<t.bottom&&h.bottom>t.top;return {hud:inside(document.querySelector('#hud')),tools:inside(document.querySelector('#tools')),talk:inside(document.querySelector('#talk')),hudToolsOverlap:overlap};});
  await p.evaluate(()=>{Salt.g.savedUpdate=Salt.g.mode.update;Salt.g.mode.update=()=>{};});
  const field=await capture('field','Salt');console.log(profile,version,'field',field.samples,layout);
  // Capture a second matched, close front-side camera within the actual field fixture.
  const spawn=await p.evaluate(()=>{const {eye}=Salt;return {x:eye.x,y:eye.y,z:eye.z,yaw:eye.yaw,pitch:eye.pitch};});

  await p.evaluate(()=>{Salt.g.mode.update=Salt.g.savedUpdate;});
  const dialogue=await p.locator('#line').innerText();assert(dialogue.includes('soybean field'));
  for(let i=0;i<3;i++)await p.locator('#picks button').first().click();
  await p.waitForFunction(()=>Salt.g.spots?.length===4&&!Salt.W.held);console.log(profile,version,'dialogue complete');
  if(profile==='desktop'||profile==='low'){await p.evaluate(()=>Object.assign(Salt.eye,{x:4.3,y:1.75,z:-6.4,yaw:Math.atan2(4.3,-6.4),pitch:0.045}));await p.waitForTimeout(130);await capture('front','Salt');await p.evaluate(()=>Object.assign(Salt.eye,{x:6.5,y:1.62,z:8.5,yaw:0.55,pitch:0}));await p.waitForTimeout(100);await capture('rear','Salt');await p.evaluate(spawn=>Object.assign(Salt.eye,spawn),spawn);}
  if(version==='after')assert(layout.hud&&layout.tools&&layout.talk&&!layout.hudToolsOverlap,JSON.stringify(layout));
  const start=await p.evaluate(()=>({x:Salt.eye.x,z:Salt.eye.z}));
  if(mobile){const f=await p.locator('[data-k=KeyW]').boundingBox();assert(f&&f.width>=44&&f.height>=44);const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:f.x+f.width/2,y:f.y+f.height/2,id:1}]});await p.waitForFunction(()=>Salt.keys.has('KeyW'));await p.waitForFunction(s=>Math.hypot(Salt.eye.x-s.x,Salt.eye.z-s.z)>0.75,start);await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForFunction(()=>!Salt.keys.has('KeyW'));}
  else{await p.keyboard.down('KeyW');await p.waitForFunction(()=>Salt.keys.has('KeyW'));await p.waitForFunction(s=>Math.hypot(Salt.eye.x-s.x,Salt.eye.z-s.z)>0.75,start);await p.keyboard.up('KeyW');await p.waitForFunction(()=>!Salt.keys.has('KeyW'));}
  console.log(profile,version,'movement');const moved=await p.evaluate(s=>Math.hypot(Salt.eye.x-s.x,Salt.eye.z-s.z),start);assert(moved>0.75);
  // Fixture only: position next to the known story pickup, then use the real interaction.
  await p.evaluate(()=>Object.assign(Salt.eye,{x:5.4,z:2.3}));await p.waitForFunction(()=>Salt.g.near?.label?.includes('shirt'));
  if(mobile)await p.locator('#use').tap();else await p.keyboard.press('KeyE');
  await p.waitForFunction(()=>document.querySelector('#goal').textContent==='1 of 4');assert.equal(await p.evaluate(()=>Salt.g.spots.length),3);
  console.log(profile,version,'pickup');await p.locator('#eye').click();await p.waitForSelector('#panel:not([hidden])');console.log(profile,version,'panel opened');assert.equal(await p.evaluate(()=>window.__cameraRequests),0);await p.locator('#panel-x').click();console.log(profile,version,'panel close clicked');await p.waitForFunction(()=>document.querySelector('#panel').hidden&&!Salt.W.held);
  console.log(profile,version,'panel closed');await p.locator('#sound').click();assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  console.log(profile,version,'sound toggled');const result={profile,version,readyMs,openingMs,field,layout,dialogue,moved,pickup:true,cameraRequests:await p.evaluate(()=>window.__cameraRequests),soundToggle:true};assert.equal(result.cameraRequests,0);
  // Prove all four original pickups remain reachable and the same story transitions.
  for(const [label,x,z,target] of [['wallet',-7.5,-9,2],['jar',1.7,-1.75,3],['cash',-1.8,4.4,4]]) {
    await p.evaluate(({x,z})=>Object.assign(Salt.eye,{x,z}),{x,z});await p.waitForFunction(label=>Salt.g.near?.label?.includes(label),label);
    if(mobile)await p.locator('#use').tap();else await p.keyboard.press('KeyE');
    await p.waitForFunction(target=>document.querySelector('#goal').textContent===target+' of 4',target);
  }
  assert.equal(await p.evaluate(()=>Salt.g.spots.length),0);
  result.allPickups=true;
  if(process.env.TRANSITION){
    await p.evaluate(()=>{Salt.g.fast=6});await p.waitForFunction(()=>document.querySelector('#goal').textContent==='Give them to her in the order she says');
    await p.waitForSelector('#talk:not([hidden])');result.boatTransition=await p.locator('#line').innerText();assert(result.boatTransition);
    const remaining=await p.evaluate(()=>{let count=0;Salt.W.scene.traverse(o=>{if(o.userData.soybeanField)count++});return count});assert.equal(remaining,0);
  }
  if(version==='after') {assert.equal(field.cropCount,mobile||profile==='low'?910:2600);assert.equal(field.cropTriangles,15);}
  if(profile==='desktop'||profile==='mobile') {
    await p.goto(origin+'/casino-floor/black-salt.html?part=2'+(q?'&quality=low':''),{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.Salt?.W?.renderer);
    await p.locator('#enter').click();await p.waitForSelector('#talk:not([hidden])');
    result.partTwo=await p.evaluate(()=>{let cropCount=0;Salt.W.scene.traverse(o=>{if(o.userData.soybeanField)cropCount=o.count});return {cropCount,line:document.querySelector('#line').textContent}});
    if(version==='after') assert.equal(result.partTwo.cropCount,mobile?840:2400);
  }
  assert(!errors.length,JSON.stringify(errors));assert(!shader.length,JSON.stringify(shader));assert(!failed.length,JSON.stringify(failed));assert(!external.length,JSON.stringify(external));
  results.push({...result,errors,shader,failed,external});console.log(JSON.stringify(results.at(-1)));await ctx.close();
  }finally{await browser.close();}
}
}finally{await writeFile(out+'/measurements.json',JSON.stringify({cpu:cpus()[0]?.model,browser:'Chromium '+(process.env.CHROMIUM_EXECUTABLE_PATH||'bundled'),method:'actual isolated local build; three synchronized renders after warmup, gl.finish and 1px readback; full scene not FPS; camera fixture and local pickup positioning identified; no camera permission or production state',results},null,2));server.close();}
