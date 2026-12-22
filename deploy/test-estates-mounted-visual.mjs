// Offline production build, no live accounts, transactions or external API.
// Baseline uses exact pre-change built modules; the small model stage is a diagnostic
// render using the same production modules, not a screenshot of the estate landscape.
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const before=process.env.BASELINE_ASSET_DIR;
if(!before) throw Error('BASELINE_ASSET_DIR required');
const evidence=resolve(process.env.EVIDENCE_DIR||'estates-rig-evidence');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const paired=['estate-horses.js','estate-world.js','estates.js'];
const stage=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#b9c7d1}canvas{display:block}</style><script type="module">
import * as T from '/casino-floor/three.module.js';
import * as H from '/casino-floor/estate-horses.js';
import {buildRunner,animateHuman} from '/casino-floor/truth-ave-humans.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xb9c7d1);
scene.add(new T.HemisphereLight(0xdfeeff,0x4a5a3a,1.1));const sun=new T.DirectionalLight(0xfff1d6,2.4);sun.position.set(4,7,3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const ground=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({color:0x73775f,roughness:0.95}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const horse=H.buildHorseBreed('quarter'),rider=buildRunner('marcus');scene.add(horse,rider);
const camera=new T.PerspectiveCamera(39,innerWidth/innerHeight,.1,150);camera.position.set(6,2.6,4.5);camera.lookAt(0,1.7,0.12);
function pose(t,v){H.gait(horse,t,v);if(H.seatMountedRider)H.seatMountedRider(rider,horse,v);else{rider.position.y=1.35*.98;animateHuman(rider,1/60,0,0)}renderer.render(scene,camera);}
window.probe={renderer,horse,rider,pose};pose(0,0);
</script>`;
async function setUp(version,mobile=false,stageOnly=false){
 const w=mobile?390:960,h=mobile?844:540;
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.addInitScript(()=>{let seed=731992;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
 const p=await ctx.newPage(),errors=[],missing=[],shader=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,400))});
 p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
 await p.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   if(u.pathname==='/rig-stage')return r.fulfill({contentType:'text/html',body:stage});
   const f=u.pathname.split('/').pop();
   if(version==='before'&&paired.includes(f))return r.fulfill({contentType:'text/javascript',body:await readFile(resolve(before,f))});
   return r.continue();
 });
 return {ctx,p,errors,shader,missing,w,h};
}
const records=[];
async function model(version,mobile){
 const {ctx,p,errors,shader,missing,w,h}=await setUp(version,mobile,true);
 try {
   await p.goto(origin+'/rig-stage');await p.waitForFunction(()=>window.probe);
   const sample=()=>p.evaluate(()=>{const s=probe,r=s.renderer,ext=r.getContext().getExtension('WEBGL_debug_renderer_info');return {render:{...r.info.render},memory:{...r.info.memory},gpu:ext?r.getContext().getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',canvas:[r.domElement.width,r.domElement.height],reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,hip:s.rider.userData.rig.legs.map(l=>l.hip.rotation.toArray().slice(0,3)),riderY:s.rider.position.y,rig:s.horse.userData.legRig?.length||0}});
   const idle=await sample();const tag=version+'-'+(mobile?'mobile':'desktop');
   await p.screenshot({path:evidence+'/'+tag+'-idle.jpg',type:'jpeg',quality:91});
   await p.evaluate(()=>{for(let i=1;i<=30;i++)probe.pose(i/60,5)});
   await p.screenshot({path:evidence+'/'+tag+'-trot.jpg',type:'jpeg',quality:91});
   const gait=await sample();
   const cad=await p.evaluate(()=>new Promise(r=>{const a=[];let prev;let i=31;function f(n){if(prev!==undefined)a.push(n-prev);prev=n;probe.pose(i++/60,5);if(a.length===40)r(a);else requestAnimationFrame(f)}requestAnimationFrame(f)}));
   cad.sort((a,b)=>a-b);
   assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(missing,[]);
   if(version==='after'){assert.equal(idle.rig,4);assert.ok(Math.abs(idle.hip[0][2])>0.1);assert.ok(idle.riderY<1.28);}
   const result={version,profile:mobile?'mobile':'desktop',stage:'isolated model',idle,gait,frameMs:{p50:cad[20],p95:cad[37],max:cad[39],samples:40}};
   records.push(result);console.log(JSON.stringify(result));
 }finally{await ctx.close()}
}
async function game(mobile){
 const {ctx,p,errors,shader,missing,w,h}=await setUp('after',mobile);
 try{
  await p.goto(origin+'/casino-floor/estates.html?flat&noimagery&quality=low'+(mobile?'&touch':''),{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.Estates,{},{timeout:90000});
  // Enter in disposable local context, no deed purchase, story or rewards. Stable
  // selection, movement and dismount below are through real game inputs.
  await p.evaluate(()=>{Estates.enterEstate('kc',false);Estates.openStable()});
  const horse=p.locator('#es-horses button').first();
  if(mobile)await horse.tap({timeout:60000});else await horse.click({timeout:60000});
  await p.waitForFunction(()=>Estates.me.horse?.userData.saddle?.visible,{},{timeout:60000});
  const state=()=>p.evaluate(()=>{const {me,st,renderer:r}=Estates;return {x:me.x,z:me.z,speed:me.speed,mode:st.mode,horse:me.horse?.userData.breed,saddle:me.horse?.userData.saddle?.visible,leg:me.mesh.userData.rig.legs[0].hip.rotation.toArray().slice(0,3),render:{...r.info.render},memory:{...r.info.memory},canvas:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],docWidth:document.documentElement.scrollWidth}});
  const start=await state();
  if(mobile){
    const cdp=await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:60,y:h*.58}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:60,y:h*.58-58}]});
    try{await p.waitForFunction(s=>Math.hypot(Estates.me.x-s.x,Estates.me.z-s.z)>.1,start,{timeout:50000})}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
  }else{
    await p.keyboard.down('KeyW');
    try{await p.waitForFunction(s=>Math.hypot(Estates.me.x-s.x,Estates.me.z-s.z)>.1,start,{timeout:50000})}finally{await p.keyboard.up('KeyW')}
  }
  const moved=await state();assert.ok(Math.hypot(moved.x-start.x,moved.z-start.z)>.1);
  await p.screenshot({path:evidence+'/game-'+(mobile?'mobile':'desktop')+'-mounted.jpg',type:'jpeg',quality:88,timeout:60000});
  if(mobile)await p.locator('#es-prompt').tap({timeout:30000});else await p.keyboard.press('KeyE');
  await p.waitForFunction(()=>!Estates.me.horse,{},{timeout:30000});
  const dismounted=await state();assert.ok(Math.abs(dismounted.leg[2])<1e-7);
  assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(missing,[]);
  const result={profile:mobile?'mobile':'desktop',stage:'actual game, offline flat low quality',start,moved,dismounted};
  console.log(JSON.stringify(result));records.push(result);
 }finally{await ctx.close()}
}
try{
 for(const mobile of [false,true])for(const version of ['before','after'])await model(version,mobile);
 for(const mobile of [false,true])await game(mobile);
}finally{
 await writeFile(evidence+'/results.json',JSON.stringify(records,null,2));await browser.close();server.close();
}
