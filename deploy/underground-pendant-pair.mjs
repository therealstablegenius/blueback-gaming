// Actual built venue before/after. Local-only, no remote API, media, accounts or wagers.
// Run after build:casino; UG_BASELINE_FILE points to exact previous underground.js.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const req=createRequire(new URL('../engine/axiom/package.json',import.meta.url));
const {chromium}=req('playwright'),{PNG}=req('pngjs'),pixelmatch=req('pixelmatch').default;
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const output=resolve('engine/axiom/visual-output/underground-pendant');
await mkdir(output,{recursive:true});
const old=await readFile(process.env.UG_BASELINE_FILE,'utf8');
const fresh=await readFile('dist-casino/casino-floor/underground.js','utf8');
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const profiles=[
 {id:'desktop-default',viewport:{width:1280,height:720},quality:'auto',reducedMotion:'no-preference',mobile:false},
 {id:'desktop-high',viewport:{width:1280,height:720},quality:'high',reducedMotion:'no-preference',mobile:false},
 {id:'mobile-low',viewport:{width:390,height:844},quality:'low',reducedMotion:'reduce',mobile:true}
];
function controlled(){
 localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false,vol:0}));
 localStorage.setItem('bb-narrator-off','1');
 let now=1000,id=0,queue=[];
 window.__realNow=performance.now.bind(performance);
 performance.now=()=>now;
 window.requestAnimationFrame=fn=>{queue.push([++id,fn]);return id;};
 window.cancelAnimationFrame=x=>{queue=queue.filter(q=>q[0]!==x);};
 window.__step=frames=>{for(let i=0;i<frames;i++){now+=1000/30;for(const [,fn] of queue.splice(0))fn(now);}};
}
async function capture(browser,profile,variant){
 const ctx=await browser.newContext({viewport:profile.viewport,deviceScaleFactor:1,isMobile:profile.mobile,hasTouch:profile.mobile,reducedMotion:profile.reducedMotion,serviceWorkers:'block',locale:'en-US'});
 try{
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/shader|webgl|program/i.test(m.text()))errors.push(m.text());});
  await p.addInitScript(controlled);
  await p.routeWebSocket('**/*',ws=>ws.close());
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin&& !['blob:','data:'].includes(u.protocol))return r.abort();
   if(u.pathname.startsWith('/api/')||r.request().resourceType()==='media')return r.abort();
   if(u.pathname==='/casino-floor/underground.js')return r.fulfill({contentType:'text/javascript',body:(variant==='before'?old:fresh)+'\nwindow.__ug={THREE,scene,renderer,doorMeshes,get figs(){return figMap;},view:(x,y)=>{yaw=x;pitch=y;},touchCount:()=>touchKeys.size};'});
   return r.continue();
  });
  await p.goto(origin+'/casino-floor/underground.html?quality='+profile.quality,{waitUntil:'load',timeout:90000});
  for(let i=0;!(await p.evaluate(()=>!!window.__ug));i++){if(i>80)throw Error('venue did not initialize');await p.waitForTimeout(250);}
  const shots={};
  async function shot(name){
   await p.evaluate(()=>window.__step(3));
   const png=await p.screenshot({timeout:90000,caret:'hide'}),decoded=PNG.sync.read(png),colors=new Set();
   for(let i=0;i<decoded.data.length;i+=4*97)colors.add([decoded.data[i]>>3,decoded.data[i+1]>>3,decoded.data[i+2]>>3].join(','));
   assert.ok(colors.size>12);
   await writeFile(resolve(output,profile.id+'-'+name+'-'+variant+'.png'),png);
   shots[name]=decoded;
  }
  await shot('entry');
  const doors=await p.evaluate(()=>__ug.doorMeshes.map(o=>o.userData.door.url));
  assert.equal(doors.length,9);
  const panel=p.getByRole('button',{name:'Doors',exact:true});
  await panel.click({timeout:30000});
  assert.equal(await panel.getAttribute('aria-expanded'),'true');
  assert.deepEqual(await p.locator('#panel a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),doors);
  await panel.click({timeout:30000});assert.equal(await panel.getAttribute('aria-expanded'),'false');
  const initial=await p.evaluate(()=>UG.camera.position.toArray());
  if(profile.mobile)await p.locator('[data-move=w]').tap({timeout:30000});
  else await p.keyboard.press('KeyW');
  const movement=await p.evaluate(s=>({meters:UG.camera.position.distanceTo(new __ug.THREE.Vector3(...s)),touches:__ug.touchCount()}),initial);
  assert.ok(movement.meters>=.49&&movement.meters<=.51);assert.equal(movement.touches,0);
  const rayTargets=await p.evaluate(()=>{
    const {THREE,doorMeshes}=__ug,ray=new THREE.Raycaster();
    return doorMeshes.map(d=>{const q=d.position.clone(),from=q.clone();if(Math.abs(q.x)>5)from.x*=.7;else from.z-=3;ray.set(from,q.clone().sub(from).normalize());return [d.userData.door.url,ray.intersectObjects(doorMeshes,false)[0]?.object?.userData?.door?.url];});
  });
  for(const [want,actual] of rayTargets)assert.equal(actual,want);
  // Fixed camera aimed toward the nearest fixture, not a replacement renderer.
  await p.evaluate(()=>{UG.camera.position.set(0,1.9,4.0);__ug.view(0,.53);});
  await shot('fixture');
  const metrics=await p.evaluate(()=>{
   const {renderer:r,scene}=__ug,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),pix=new Uint8Array(r.domElement.width*r.domElement.height*4);
   const samples=[];
   for(let i=0;i<7;i++){
    const t=__realNow();r.render(scene,UG.camera);gl.finish();gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pix);if(i>=2)samples.push(__realNow()-t);
   }
   return {canvas:[r.domElement.width,r.domElement.height],dpr:devicePixelRatio,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,render:{...r.info.render},memory:{...r.info.memory},softwareReadbackMs:samples,medianMs:[...samples].sort((a,b)=>a-b)[2],figures:__ug.figs.length};
  });
  assert.deepEqual(errors,[]);
  return {shots,metrics,movement,rayTargets};
 }finally{await ctx.close();}
}
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-color-profile=srgb']});
 const results=[];
 for(const profile of profiles){
  const a=await capture(browser,profile,'before'),b=await capture(browser,profile,'after'),changes={};
  for(const name of Object.keys(a.shots)){
   const x=a.shots[name],y=b.shots[name];assert.deepEqual([x.width,x.height],[y.width,y.height]);
   const diff=new PNG({width:x.width,height:x.height}),n=pixelmatch(x.data,y.data,diff.data,x.width,x.height,{threshold:.1});
   changes[name]={pixels:n,ratio:n/(x.width*x.height)};
   await writeFile(resolve(output,profile.id+'-'+name+'-diff.png'),PNG.sync.write(diff));
  }
  assert.deepEqual(a.movement,b.movement);assert.deepEqual(a.rayTargets,b.rayTargets);
  assert.equal(a.metrics.figures,b.metrics.figures);
  const result={profile,baseline:a.metrics,candidate:b.metrics,changes,doors:9,movement:b.movement,doorDirectory:true};results.push(result);console.log(JSON.stringify(result));
 }
 await writeFile(resolve(output,'metrics.json'),JSON.stringify({method:'SwiftShader synchronous render+GPU-finish+readback, five software samples at fixed view; not FPS, physical hardware or input latency',results},null,2));
}finally{await browser?.close();server.closeAllConnections?.();server.close();}
