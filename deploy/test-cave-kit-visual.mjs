// Local-only paired visuals and traversal regression. No production/API actions.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'cave-kit-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
const studies={
  ledge:{p:[0,12,3],camera:[3,15.1,6.7],look:[0,12.7,-1]},
  rappel:{p:[0,5,-.65],rappel:true,camera:[3,6.3,-4],look:[0,5.8,-.6]},
  crawl:{p:[.5,0,-20],camera:[.8,.9,-18.3],look:[.5,.6,-22]},
  water:{p:[.3,-2.4,-51],camera:[.7,-1.1,-48.5],look:[.3,-1.9,-54]},
  exit:{p:[0,0,-75],camera:[2.6,2.3,-75.1],look:[0,.9,-80]}
};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){const [width,height,mobile,dpr]=profiles[profile];
for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
try{
const page=await ctx.newPage(),errors=[],missing=[],warnings=[];page.setDefaultTimeout(60000);
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,700));});
page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
await page.addInitScript(()=>{let s=95031;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;});
await page.routeWebSocket('**/*',w=>w.close());
await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();const f=u.pathname.split('/').at(-1);
if(f==='cave-kit.js'){let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');assert.ok(s.includes('requestAnimationFrame(animate);'));
if(version==='before'){assert.ok(s.includes('const dt = Math.min(clock.getDelta(), 0.05);'));s=s.replace('function animate() {\nrequestAnimationFrame(animate);\nconst dt = Math.min(clock.getDelta(), 0.05);','function animate(){ if(!window.__freezeKit)requestAnimationFrame(animate); step(Math.min(clock.getDelta(),.05)); }\nfunction step(dt){');}
else s=s.replace('requestAnimationFrame(animate);','if(!window.__freezeKit)requestAnimationFrame(animate);');
s+='\nwindow.__kit={THREE,renderer,scene,camera,playerGroup,ropeMesh,rappel,anchorPos,keys,state,step,goalCrystal,eelGroup,waterPlane,waterLevelY,dipCurve,crawlCurve};';
if(version==='after')s+='\nwindow.__kit.rig=rig;window.__kit.quality=quality;window.__kit.waterMat=waterMat;';
return route.fulfill({contentType:'text/javascript',body:s});}
if(version==='before'&&['cave-kit.html','cave-kit.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(base,f),'utf8')});
return route.continue();});
const t=Date.now();await page.goto(origin+'/casino-floor/cave-kit.html'+(process.env.QUALITY?'?quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__kit);const readyMs=Date.now()-t;
await page.waitForTimeout(1400);
const layout=await page.evaluate(()=>{const r=__kit.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',drawingBuffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],aa:g.getContextAttributes().antialias,overflow:[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight],controls:[...document.querySelectorAll('button,summary')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{name:e.getAttribute('aria-label')||e.textContent.trim(),w:b.width,h:b.height,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};})};});
await page.screenshot({path:out+'/'+version+'-'+profile+'-initial.jpg',type:'jpeg',quality:85});
const cadence=await page.evaluate(()=>new Promise(r=>{let prev,n=0;const a=[];function f(t){if(prev&&n>4)a.push(t-prev);prev=t;if(++n>=35)r(a);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
const cadenceBuffer=await page.evaluate(()=>[__kit.renderer.domElement.width,__kit.renderer.domElement.height]);
const z=await page.evaluate(()=>__kit.playerGroup.position.z);
await page.keyboard.down('w');await page.waitForFunction(z=>__kit.playerGroup.position.z<z-.7,z);await page.keyboard.up('w');
if(version==='after'){
 assert.deepEqual(layout.viewport,[width,height]);assert.ok(layout.controls.every(c=>c.hit));assert.ok(!layout.overflow.some(Boolean));
 await page.keyboard.down('w');await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>!!__kit.keys.KeyW),false);await page.keyboard.up('w');
 if(mobile){const button=page.getByRole('button',{name:'Move forward'}),b=await button.boundingBox(),s=await ctx.newCDPSession(page),start=await page.evaluate(()=>__kit.playerGroup.position.z);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await page.waitForFunction(z=>__kit.playerGroup.position.z<z-.25,start);await s.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>!!__kit.keys.KeyW),false);}
}
await page.evaluate(()=>{window.__freezeKit=true;});await page.waitForTimeout(250);
// Position fixtures isolate modes without changing production simulation. Only input dispatch uses actual keys/taps.
const fixture=async(p)=>page.evaluate(p=>{const k=__kit;k.playerGroup.position.set(...p);k.state.velY=0;k.state.grounded=true;k.state.stunTimer=0;k.state.oxygen=100;k.rappel.active=false;k.rappel.length=1.5;k.rappel.descentVel=0;k.rappel.swingAngle=0;k.rappel.swingVel=0;k.rappel.wallOffset=.65;k.playerGroup.scale.set(1,1,1);for(const a in k.keys)k.keys[a]=false;document.getElementById('done').style.display='none';},p);
const step=async(n,dt=.05)=>page.evaluate(({n,dt})=>{const k=__kit,r=k.renderer,draw=r.render;try{r.render=()=>{};for(let i=0;i<n;i++)k.step(dt);}finally{r.render=draw;}r.render(k.scene,k.camera);},{n,dt});
await fixture([0,12,1]);if(version==='after'&&mobile)await page.getByRole('button',{name:'Attach or detach rope'}).tap();else await page.keyboard.press('e');
assert.equal(await page.evaluate(()=>__kit.rappel.active),true);
if(version==='after'&&mobile)await page.evaluate(()=>document.activeElement.blur());
await page.keyboard.down('s');await step(12);await page.keyboard.up('s');assert.ok(await page.evaluate(()=>__kit.rappel.length>2.5));
await page.keyboard.down('Space');await step(8);await page.keyboard.up('Space');assert.ok(await page.evaluate(()=>__kit.rappel.wallOffset>1.4));
await page.keyboard.press('e');assert.equal(await page.evaluate(()=>__kit.rappel.active),false);
await fixture([0,0,-16]);await page.keyboard.down('w');await step(10);await page.keyboard.up('w');assert.ok(Math.abs(await page.evaluate(()=>__kit.playerGroup.position.z)-(-17.4))<.001);
assert.match(await page.locator('#mode-badge').innerText(),/CRAWLING/);
await fixture([0,-2,-49]);await step(1);assert.ok(await page.evaluate(()=>__kit.state.oxygen<100));assert.match(await page.locator('#mode-badge').innerText(),/SUBMERGED/);
await page.keyboard.down('w');await step(8);await page.keyboard.up('w');const drift=await page.evaluate(()=>__kit.playerGroup.position.z);assert.ok(drift<-49);
await fixture([0,-2,-49]);await page.keyboard.down('w');await page.keyboard.down('f');await step(8);await page.keyboard.up('f');await page.keyboard.up('w');assert.ok(await page.evaluate(()=>__kit.playerGroup.position.z)<drift-.5);
await fixture([0,-2,-43]);await page.keyboard.down('Shift');await step(4);await page.keyboard.up('Shift');assert.ok(await page.evaluate(()=>__kit.playerGroup.position.y)<-2.5);
await page.keyboard.down('Space');const by=await page.evaluate(()=>__kit.playerGroup.position.y);await step(4);await page.keyboard.up('Space');assert.ok(await page.evaluate(()=>__kit.playerGroup.position.y)>by+.5);
await fixture([0,-2,-44]);await page.evaluate(()=>{__kit.state.oxygen=.1;});await step(1);assert.deepEqual(await page.evaluate(()=>__kit.playerGroup.position.toArray()),[0,1.5,-35]);
await fixture([0,-2.5,-52]);await page.evaluate(()=>{__kit.state.time=0;});await step(1);assert.ok(await page.evaluate(()=>__kit.state.stunTimer)>0);
if(version==='after'){
 assert.equal(await page.evaluate(()=>__kit.waterMat.uniforms.time.value===0),process.env.MOTION!=='normal');
 await fixture([0,12,3]);const joint=await page.evaluate(()=>__kit.rig.legs[0].thigh.rotation.x);await page.keyboard.down('w');await step(8);await page.keyboard.up('w');assert.notEqual(await page.evaluate(()=>__kit.rig.legs[0].thigh.rotation.x),joint);
 if(profile==='desktop'){
   // Full original traversal from the spawn, no further position staging. The
   // fixed-time local fixture only avoids dependence on software GPU frame rate.
   await page.keyboard.press('e');assert.equal(await page.evaluate(()=>__kit.rappel.active),true);
   await page.keyboard.down('s');await step(65);await page.keyboard.up('s');assert.equal(await page.evaluate(()=>__kit.rappel.active),false);
   await page.keyboard.down('w');await step(250);await page.keyboard.up('w');
   const cave=await page.evaluate(()=>({pos:__kit.playerGroup.position.toArray(),oxygen:__kit.state.oxygen}));
   assert.ok(cave.pos[2]<-34,'actual continuous route reaches flooded pocket: '+JSON.stringify(cave));
   await page.keyboard.down('w');await page.keyboard.down('f');await page.keyboard.down('Shift');await step(10);await page.keyboard.up('Shift');
   await step(135);await page.keyboard.up('f');await page.keyboard.up('w');
   const end=await page.evaluate(()=>({pos:__kit.playerGroup.position.toArray(),oxygen:__kit.state.oxygen,done:document.getElementById('done').style.display}));
   assert.equal(end.done,'flex','continuous route exits: '+JSON.stringify(end));
 }
}
const probes={};
for(const [name,s] of Object.entries(studies)){
 await fixture(s.p);await page.evaluate(s=>{const k=__kit;k.state.time=3;k.camera.position.set(...s.camera);if(s.rappel){k.rappel.active=true;k.rappel.length=k.anchorPos.y-s.p[1];}},s);
 await step(10); // actual follow camera, screenshot before forcing equal buffer.
 if(profile==='desktop'||name==='water'||name==='crawl')await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:85});
 const old=await page.evaluate(()=>({size:__kit.renderer.getSize(new __kit.THREE.Vector2()).toArray(),dpr:__kit.renderer.getPixelRatio(),aspect:__kit.camera.aspect,fov:__kit.camera.fov}));
 const result=await page.evaluate(({s,width,height})=>{const k=__kit,r=k.renderer,c=k.camera;r.setPixelRatio(1);r.setSize(width,height,false);c.aspect=width/height;c.fov=65;c.updateProjectionMatrix();c.position.set(...s.camera);c.lookAt(...s.look);c.updateMatrixWorld();const gl=r.getContext(),samples=[],px=new Uint8Array(4);for(let i=0;i<9;i++){const t=performance.now();r.render(k.scene,c);gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=2)samples.push(performance.now()-t);}return{samples,calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometry:r.info.memory.geometries};},{s,width,height});
 probes[name]={...result,median:median(result.samples)};
 if(profile==='desktop')await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'-fixed.jpg',type:'jpeg',quality:85});
 await page.evaluate(old=>{const k=__kit;k.renderer.setPixelRatio(old.dpr);k.renderer.setSize(...old.size,false);k.camera.aspect=old.aspect;k.camera.fov=old.fov;k.camera.updateProjectionMatrix();},old);
}
await fixture([0,0,-75]);await page.keyboard.down('w');await step(8);await page.keyboard.up('w');assert.equal(await page.locator('#done').evaluate(e=>getComputedStyle(e).display),'flex');assert.equal(await page.getByRole('link',{name:'Back to the Underground'}).getAttribute('href'),'/underground');
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
console.log(JSON.stringify({profile,version,readyMs,layout,cadenceBuffer,cadence:{samples:cadence,median:median(cadence),p95:p95(cadence)},probes,probeMedian:median(Object.values(probes).flatMap(p=>p.samples)),errors,warnings,missing}));
}finally{await ctx.close();}
}}}finally{await browser.close();await new Promise(r=>server.close(r));}
