// Paired isolated actual game pages; no account, camera, or external network.
// npm run build:casino; BASELINE_ASSET_DIR=... PLAYWRIGHT_MODULE=playwright CHROMIUM_EXECUTABLE_PATH=... node deploy/test-badly-chase-visual.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {cpus} from 'node:os';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'),out=resolve(process.env.EVIDENCE_DIR||'badly-chase-evidence'),base=resolve(process.env.BASELINE_ASSET_DIR||'../badly-baseline');
await mkdir(out,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{try{const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profiles={desktop:[960,640,false,1,false],mobile:[390,844,true,2,true],compact:[320,568,true,1,true],landscape:[568,320,true,1,true],low:[960,640,false,1,true]};
const results=[];
try{
for(const profile of (process.env.PROFILES||'desktop,mobile,compact,landscape,low').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const [width,height,mobile,dpr,still]=profiles[profile];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,reducedMotion:still?'reduce':'no-preference',serviceWorkers:'block'});
 await ctx.addInitScript(()=>{let seed=31337;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{throw Error('Camera disallowed in fixture');};});
 const p=await ctx.newPage();p.setDefaultTimeout(60000);const errors=[],shader=[],failed=[],external=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shader.push(m.text().slice(0,600));});p.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url()+' '+r.failure()?.errorText);});
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);if(u.origin!==origin){external.push(u.href);return r.abort();}if(version==='before'&&['noir-models.js','badly-broken.js','badly-broken.css'].includes(file))return r.fulfill({contentType:file.endsWith('.css')?'text/css':'text/javascript',body:await readFile(resolve(base,file),'utf8')});return r.continue();});
 const q=profile==='low'?'?quality=low':'';
 const capture=async(name,n=8)=>{const sample=await p.evaluate(n=>{const {W,g}=Badly,{renderer:r,scene,camera}=W;const gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),px=new Uint8Array(4),ts=[];for(let i=0;i<n+4;i++){let t=performance.now();r.render(scene,camera);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=4)ts.push(performance.now()-t);}let totalCells=0,visibleCells=0,cellInstances=0;scene.traverse(o=>{if(o.userData.noirCell!==undefined){totalCells++;cellInstances+=o.count;if(o.visible)visibleCells++;}});return {totalCells,visibleCells,cellInstances,samples:ts,buffer:[r.domElement.width,r.domElement.height],gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometries:r.info.memory.geometries,position:camera.position.toArray(),quat:camera.quaternion.toArray(),t:g.t};},n);
 await p.evaluate(()=>Badly.W.hold=false);await p.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:90,timeout:90000});await p.evaluate(()=>Badly.W.hold=true);return sample;};
 const t0=Date.now();await p.goto(origin+'/casino-floor/badly-broken.html'+q,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.Badly?.W?.renderer);await p.evaluate(()=>Badly.W.hold=true);const readyMs=Date.now()-t0;
 await p.waitForFunction(()=>Badly.W.renderer.domElement.width>300);const preview=await capture('preview',5);console.log(profile,version,'preview',preview.samples);
 // A deterministic 200 ms callback interval models a slow renderer; do not slow the simulation itself or claim physical-device timing.
 await p.evaluate(()=>{const native=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>setTimeout(()=>native(cb),200);});
 const openingStart=Date.now();await p.locator('#enter').click();await p.waitForSelector('#talk:not([hidden])');const openingMs=Date.now()-openingStart;
 const opening=await p.evaluate(()=>({veil:document.querySelector('#veil').classList.contains('on'),line:document.querySelector('#line').textContent,simTime:Badly.g.t}));
 assert(!opening.veil&&opening.line);await capture('opening',3);await p.locator('#picks button').first().click();console.log(profile,version,'opening',openingMs);
 // Resume the second chapter in an isolated context, as a saved-game fixture. Actual crank and drive inputs.
 await p.addInitScript(()=>localStorage.setItem('badly.chapter','1'));
 await p.goto(origin+'/casino-floor/badly-broken.html'+q,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.Badly?.W?.renderer);await p.evaluate(()=>Badly.W.hold=true);
 await p.locator('#resume').click();await p.waitForSelector('#extra button');await p.evaluate(()=>{Badly.g.fast=6;});
 for(let i=0;i<3;i++){await p.locator('#extra button').first().click();await p.waitForSelector('#talk:not([hidden])');for(let j=0;j<2;j++)await p.locator('#picks button').first().click();if(i!==2)await p.waitForSelector('#extra button');}
 await p.waitForFunction(()=>!Badly.W.held&&document.querySelector('#talk').hidden&&Badly.g.w);
 await p.evaluate(()=>{Badly.g.fast=1;Badly.g.w.x=1.6;Badly.g.w.z=-15;Badly.g.w.yaw=0;Badly.g.w.v=0;Badly.g.fresh=true;Badly.g.mode.update(0);Badly.g.savedUpdate=Badly.g.mode.update;Badly.g.mode.update=()=>{};});
 await p.waitForTimeout(150);const chase=await capture('chase',8);if(version==='after'){assert(chase.totalCells>chase.visibleCells);assert.equal(chase.cellInstances,mobile||profile==='low'?840:2340);}
 const bundle=await p.evaluate(async()=>{const N=await import('./noir-models.js');const f=typeof N.chaseRV==='function'?N.chaseRV:N.rv;const v=f({lit:false});const wheels=v.children.filter(o=>o.isGroup&&Math.abs(o.position.y-0.42)<0.001);v.userData.roll(0.42);return {lamp:v.userData.lamp.intensity,axles:wheels.map(w=>w.position.toArray()),angles:wheels.map(w=>w.rotation.x)};});assert.equal(bundle.lamp,0);assert.equal(bundle.axles.length,4);assert(bundle.angles.every(a=>Math.abs(a+1)<1e-8));
 await p.evaluate(()=>Badly.g.mode.update=Badly.g.savedUpdate);
 const z=await p.evaluate(()=>Badly.g.w.z);
 if(mobile){const f=await p.locator('[data-k=KeyW]').boundingBox();assert(f&&f.width>=44&&f.height>=44);const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:f.x+f.width/2,y:f.y+f.height/2,id:1}]});await p.waitForFunction(z=>Badly.g.w.z<z-1,z);await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForFunction(()=>!Badly.keys.has('KeyW'));}
 else{await p.keyboard.down('KeyW');await p.waitForFunction(z=>Badly.g.w.z<z-1,z);await p.keyboard.up('KeyW');await p.waitForFunction(()=>!Badly.keys.has('KeyW'));}
 const drive=z-await p.evaluate(()=>Badly.g.w.z);assert(drive>1);
 await p.locator('#sound').click();assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
 assert(!errors.length,JSON.stringify(errors));assert(!shader.length,JSON.stringify(shader));assert(!failed.length,JSON.stringify(failed));assert(!external.length,JSON.stringify(external));
 results.push({profile,version,readyMs,openingMs,opening,preview,chase,drive,bundle,errors,shader,failed,external});
 console.log(JSON.stringify(results.at(-1)));await ctx.close();
 }finally{await browser.close();}
}
}finally{await writeFile(out+'/measurements.json',JSON.stringify({cpu:cpus()[0]?.model,method:'actual isolated local build, four warmups, 5 preview/8 chase synchronized render+finish+1pixel samples. Saved chapter and fixed pose are fixtures; actual keyboard/touch controls; throttled opening test separate',results},null,2));server.close();}
