// Isolated deterministic local crossing visual and interaction regression.
// Set BASELINE_ASSET_DIR to the frozen matching production assets, and use a local Chromium.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'crossing-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
const stats=a=>({median:median(a),p95:p95(a),samples:a});
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles))for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
const [width,height,mobile,dpr]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
try{
const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(35000);
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,700));});
page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
await page.addInitScript(()=>{let s=95031;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;});
await page.routeWebSocket('**/*',w=>w.close());
await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();const f=u.pathname.split('/').at(-1);
if(f==='crossing.js'){let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');assert.ok(s.includes('requestAnimationFrame(frame);'));s=s.replace('requestAnimationFrame(frame);','if(!window.__freezeCross)requestAnimationFrame(frame);');
if(version==='before'){assert.ok(s.includes('const dt = Math.min(clock.getDelta(), 0.05); tt += dt;'));s=s.replace('const dt = Math.min(clock.getDelta(), 0.05); tt += dt;','simulateFrame(Math.min(clock.getDelta(),0.05)); }\nfunction simulateFrame(dt){tt += dt;');}
s+='\nwindow.__cross={THREE,renderer,scene,camera,swimmer,pilot,ship,keys,get swim(){return swim},get mode(){return mode},simulateFrame,showFact,C};';
if(version==='after')s+='\nwindow.__cross.rig=swimRig;window.__cross.ocean=oceanMat;window.__cross.motion=motion;';
return route.fulfill({contentType:'text/javascript',body:s});}
if(version==='before'&&['crossing.html','crossing.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(base,f),'utf8')});return route.continue();});
const t=Date.now();await page.goto(origin+'/casino-floor/crossing.html'+(process.env.QUALITY?'?quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__cross);const readyMs=Date.now()-t;
await page.waitForTimeout(500);await page.screenshot({path:out+'/'+version+'-'+profile+'-menu.jpg',type:'jpeg',quality:85});
await page.getByRole('button',{name:'START SWIMMING'}).click();await page.waitForTimeout(1400);
const layout=await page.evaluate(()=>{const r=__cross.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',drawingBuffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],aa:g.getContextAttributes().antialias,overflow:[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight],controls:[...document.querySelectorAll('button,summary')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{name:e.getAttribute('aria-label')||e.textContent.trim(),w:b.width,h:b.height,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};})};});
await page.screenshot({path:out+'/'+version+'-'+profile+'-surface.jpg',type:'jpeg',quality:85});
const cadence=await page.evaluate(()=>new Promise(r=>{let prev,n=0;const a=[];function f(t){if(prev&&n>4)a.push(t-prev);prev=t;if(++n>=35)r(a);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
const start=await page.evaluate(()=>__cross.swim.d);await page.keyboard.down('w');await page.waitForFunction(d=>__cross.swim.d>d+.4,start);await page.keyboard.up('w');
if(version==='after'){
 assert.deepEqual(layout.viewport,[width,height]);assert.ok(!layout.overflow.some(Boolean));
 assert.ok(layout.controls.every(c=>c.hit&&c.h>=44),'visible controls hit-targets: '+JSON.stringify(layout.controls));
 await page.keyboard.down('w');await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>!!__cross.keys.KeyW),false);await page.keyboard.up('w');
 if(mobile){const b=await page.getByRole('button',{name:'Stroke forward'}).boundingBox(),s=await ctx.newCDPSession(page),d=await page.evaluate(()=>__cross.swim.d);
 await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
 await page.waitForFunction(d=>__cross.swim.d>d+.15,d);await s.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>!!__cross.keys.KeyW),false);}
}
await page.evaluate(()=>{window.__freezeCross=true;});await page.waitForTimeout(250);
const tick=async(n,dt=.05)=>page.evaluate(({n,dt})=>{const k=__cross,r=k.renderer,draw=r.render;try{r.render=()=>{};for(let i=0;i<n;i++)k.simulateFrame(dt);}finally{r.render=draw;}r.render(k.scene,k.camera);},{n,dt});
const fixture=async(x,d)=>page.evaluate(({x,d})=>{const k=__cross,s=k.swim;Object.assign(s,{x,d,stamina:100,warmth:100,health:100,air:100,t:0,feedCd:0,feeds:6,diving:false,invT:0,slowT:0,state:'swimming'});for(const h of s.hazards){h.x=500;h.d=200;}for(const key in k.keys)k.keys[key]=false;document.querySelector('#fact').classList.add('hidden');},{x,d});
await fixture(0,100);
if(version==='after'){
 const phase=await page.evaluate(()=>__cross.rig.phase),angle=await page.evaluate(()=>__cross.rig.arms[0].shoulder.rotation.x);
 await page.keyboard.down('w');await tick(5);await page.keyboard.up('w');
 const moved=await page.evaluate(()=>({phase:__cross.rig.phase,angle:__cross.rig.arms[0].shoulder.rotation.x,time:__cross.ocean.uniforms.time.value,reduce:__cross.motion.matches}));
 assert.ok(moved.phase>phase&&Math.abs(moved.angle-angle)>.05);assert.equal(moved.reduce,process.env.MOTION!=='normal');assert.ok(moved.reduce?moved.time===0:moved.time>0);
 if(mobile){
  const session=await ctx.newCDPSession(page);
  for(const [name,key] of [['Steer left','KeyA'],['Sprint','ShiftLeft'],['Dive underwater','Space']]){
   const b=await page.getByRole('button',{name,exact:true}).boundingBox();
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
   assert.equal(await page.evaluate(k=>!!__cross.keys[k],key),true);
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.equal(await page.evaluate(k=>!!__cross.keys[k],key),false);
  }
 }
}
await fixture(0,100);await page.keyboard.down('w');await page.keyboard.down('d');await tick(10);await page.keyboard.up('d');await page.keyboard.up('w');assert.ok(await page.evaluate(()=>__cross.swim.d>101&&__cross.swim.x>1));
await fixture(0,100);await page.keyboard.down('w');await page.keyboard.down('Shift');await tick(10);await page.keyboard.up('Shift');await page.keyboard.up('w');assert.ok(await page.evaluate(()=>__cross.swim.d>102&&__cross.swim.stamina<97));
await fixture(0,100);await page.keyboard.down('Space');await tick(15);assert.ok(await page.evaluate(()=>__cross.swim.diving&&__cross.swim.air<90));await page.screenshot({path:out+'/'+version+'-'+profile+'-dive.jpg',type:'jpeg',quality:85});await page.keyboard.up('Space');await tick(5);assert.equal(await page.evaluate(()=>__cross.swim.diving),false);
// Identical collision bypass and damage at the surface, using a test-only fixture.
await fixture(0,100);
const boat=()=>page.evaluate(()=>{const h=__cross.swim.hazards.find(h=>h.kind==='boat');Object.assign(h,{x:0,d:100,vx:0,vd:0});return h.dmg;});
const dmg=await boat();await page.keyboard.down('Space');await tick(1);await page.keyboard.up('Space');assert.equal(await page.evaluate(()=>__cross.swim.health),100);
await tick(1);assert.equal(await page.evaluate(()=>__cross.swim.health),100-dmg);
await fixture(0,100);
if(version==='after'&&mobile)await page.getByRole('button',{name:/beat/i}).tap();else await page.keyboard.press('b');
assert.match(await page.locator('#beat-state').innerText(),/on/);
if(version==='after'&&mobile)await page.getByRole('button',{name:/beat/i}).tap();else await page.keyboard.press('b');
assert.match(await page.locator('#beat-state').innerText(),/off/);
await page.evaluate(()=>__cross.swim.stamina=40);if(version==='after'&&mobile)await page.getByRole('button',{name:'Feed from pilot boat'}).tap();else await page.keyboard.press('f');await tick(1);assert.ok(await page.evaluate(()=>__cross.swim.feeds===5&&__cross.swim.stamina>70));
const studies=[
 {name:'open',x:0,d:100,camera:[3,3.6,-91],look:[0,.6,-114]},
 {name:'ship',x:-15,d:360,camera:[3,7,-340],look:[-42,13,-400]},
 {name:'coast',x:0,d:1660,camera:[3,4,-1650],look:[0,5,-1690]}
];
const probes={};
for(const v of studies){await fixture(v.x,v.d);await tick(12);
 if(profile==='desktop'||v.name==='ship')await page.screenshot({path:out+'/'+version+'-'+profile+'-'+v.name+'.jpg',type:'jpeg',quality:85});
 const old=await page.evaluate(()=>({size:__cross.renderer.getSize(new __cross.THREE.Vector2()).toArray(),dpr:__cross.renderer.getPixelRatio(),aspect:__cross.camera.aspect}));
 const samples=await page.evaluate(({v,width,height})=>{const k=__cross,r=k.renderer,c=k.camera;r.setPixelRatio(1);r.setSize(width,height,false);c.aspect=width/height;c.updateProjectionMatrix();c.position.set(...v.camera);c.lookAt(...v.look);c.updateMatrixWorld();const gl=r.getContext(),samples=[],px=new Uint8Array(4);for(let i=0;i<9;i++){const t=performance.now();r.render(k.scene,c);gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=2)samples.push(performance.now()-t);}return{samples,calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometry:r.info.memory.geometries};},{v,width,height});
 probes[v.name]={...samples,median:median(samples.samples)};
 if(profile==='desktop')await page.screenshot({path:out+'/'+version+'-'+profile+'-'+v.name+'-fixed.jpg',type:'jpeg',quality:85});
 await page.evaluate(old=>{const k=__cross;k.renderer.setPixelRatio(old.dpr);k.renderer.setSize(...old.size,false);k.camera.aspect=old.aspect;k.camera.updateProjectionMatrix();},old);
}
await fixture(-30,400);await tick(1);assert.ok(await page.locator('#prompt').isVisible());
if(version==='after'&&mobile)await page.getByRole('button',{name:'Board SS Blueback'}).tap();else await page.keyboard.press('e');
assert.equal(await page.evaluate(()=>__cross.mode),'ship');await page.getByRole('button',{name:'SLEEP 2 H (NAP)'}).click();assert.equal(await page.evaluate(()=>__cross.swim.stamina),100);
await page.getByRole('button',{name:'Gym',exact:true}).click();assert.ok(await page.getByRole('button',{name:'LIFT (SPACE)'}).isVisible());
await page.getByRole('button',{name:'Buffet',exact:true}).click();await page.evaluate(()=>__cross.swim.stamina=40);await page.getByRole('button',{name:'EAT (+28 stamina)'}).click();assert.equal(await page.evaluate(()=>__cross.swim.stamina),68);
await page.getByRole('button',{name:'Passengers',exact:true}).click();await page.getByPlaceholder('Search a name or cabin number').fill('15');assert.ok(await page.locator('#room .card').count()>0);
await page.getByRole('button',{name:'DIVE OFF THE STERN & KEEP SWIMMING'}).click();assert.equal(await page.evaluate(()=>__cross.mode),'swim');assert.equal(await page.evaluate(()=>__cross.swim.d),434);
await fixture(0,1689.95);await page.keyboard.down('w');await tick(3);await page.keyboard.up('w');assert.equal(await page.evaluate(()=>__cross.mode),'end');assert.match(await page.locator('#end-t').innerText(),/FRANCE/);await page.getByRole('button',{name:'SWIM AGAIN'}).click();assert.equal(await page.evaluate(()=>__cross.swim.d),0);
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
console.log(JSON.stringify({profile,version,readyMs,layout,cadence:stats(cadence),probes,probeMedian:median(Object.values(probes).flatMap(p=>p.samples)),errors,warnings,missing}));
}finally{await ctx.close();}
}}finally{await browser.close();await new Promise(r=>server.close(r));}
