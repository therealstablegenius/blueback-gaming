// Source-page smoke and a paired actual Three.js fish diagnostic.
// Run from repo root: npm install; BASELINE_DIVE_LIFE=/path/to/prior/dive-life.js
// CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-ozark-caudal-browser.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const pw = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const chromium = pw.chromium || pw.default.chromium;
const floor=resolve('axiom0-casino/floor'),before=process.env.BASELINE_DIVE_LIFE;
assert.ok(before,'provide pinned parent dive-life.js');
const out=resolve(process.env.EVIDENCE_DIR||'docs/realism-evidence/2026-12-26-ozark-caudal');
await mkdir(out,{recursive:true});
let version='before';
const MIME={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
const fixture=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#103a41}canvas{display:block}</style><script type="module">
import * as T from '/casino-floor/three.module.js';
import {buildFish,SPECIES} from '/casino-floor/dive-life.js';
const scene=new T.Scene();scene.background=new T.Color(0x103a41);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);document.body.append(r.domElement);
r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
const a=new T.HemisphereLight(0xb9dfde,0x496564,2.7);scene.add(a);
const key=new T.DirectionalLight(0xdcefe5,2.4);key.position.set(4,6,-3);scene.add(key);
const rim=new T.DirectionalLight(0x81d4ff,1.7);rim.position.set(-3,2,3);scene.add(rim);
const ids=['channelcat','flathead','paddlefish','cavefish'];
const specs=ids.map(id=>id==='cavefish'?['cavefish','Ozark cavefish',.09,0xf3d6d0,0xfff0ea,[0,0],0,.22]:SPECIES.find(s=>s[0]===id));
const landscape=innerWidth>innerHeight;
const fishes=specs.map((sp,i)=>{const f=buildFish(sp);f.scale.setScalar(1/sp[2]);f.rotation.y=Math.PI/2;f.position.set(landscape?(i%2-.5)*2.05:0,landscape?(.5-Math.floor(i/2))*.95:(1.5-i)*.92,0);scene.add(f);return f;});
const h=landscape?2.05:4.2,w=h*innerWidth/innerHeight;const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,25);cam.position.set(0,1.4,7);cam.lookAt(0,0,0);
window.pose=angle=>{for(const f of fishes)f.userData.tail.rotation.y=angle;r.render(scene,cam);const gl=r.getContext();gl.finish();return {calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,camera:cam.position.toArray()};};window.pose(.35);
</script>`;
const server=createServer(async (req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/fish-diagnostic'){res.setHeader('Content-Type','text/html');return res.end(fixture);}
 // No account, record, API or network interaction. Only exact local game files.
 if(/^\/truth-ave-episodes\/episode-[a-z0-9-]+\.js$/.test(url.pathname)){try{res.setHeader('Content-Type','text/javascript');return res.end(await readFile(resolve('.'+url.pathname)));}catch{res.statusCode=404;return res.end();}}
 if(!url.pathname.startsWith('/casino-floor/')){res.statusCode=404;return res.end();}
 const sub=decodeURIComponent(url.pathname.slice('/casino-floor/'.length));
 const file=sub==='three.module.js'?resolve('node_modules/three/build/three.module.js'):sub==='dive-life.js'&&version==='before'?resolve(before):resolve(floor,sub);
 if(!file.startsWith(floor+'/')&&file!==resolve(before)&&file!==resolve('node_modules/three/build/three.module.js')){res.statusCode=403;return res.end();}
 try{let data=await readFile(file);
 if(sub==='ozark-dive.js'){const source=data.toString('utf8');assert.ok(source.includes('requestAnimationFrame(loop);'));data=source.replace('requestAnimationFrame(loop);','if(!window.__ozHold)requestAnimationFrame(loop);')+'\nwindow.__frame=(n=1)=>{for(let i=0;i<n;i++)loop(last+1000/60);};';}
 res.setHeader('Content-Type',MIME[extname(file)]||'application/octet-stream');res.end(data);}
 catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-features=Vulkan']});
const results=[];
try{
 for(const v of ['before','after'])for(const profile of ['desktop','touch']){
  console.log('START',v,profile);version=v;const mobile=profile==='touch';const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:960,height:540},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[],missing=[],shader=[];
  const page=await ctx.newPage();page.setDefaultTimeout(25000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/shader error|GL_INVALID|WebGLProgram|WebGL.*(error|invalid)/i.test(m.text()))shader.push(m.text().slice(0,500));});
  page.on('response',r=>{if(r.status()>=400&&/\.(js|css|webp|png|jpg)$/.test(new URL(r.url()).pathname))missing.push(r.url());});
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.addInitScript(()=>{
   let s=9870;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
   // Hold actual RAF callbacks for deterministic input/scene stepping; no game source edits.
   window.__ozHold=true;
   Object.defineProperty(HTMLCanvasElement.prototype,'requestPointerLock',{value(){return Promise.resolve();},configurable:true});
  });
  try{
   await page.goto(origin+'/casino-floor/ozark-dive.html?quality=low',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>!!window.OzarkDive,{},{polling:100});
   console.log('READY',v,profile);await page.evaluate(()=>window.__frame());
   await page.locator('#dv-start').click();
   await page.waitForFunction(()=>OzarkDive.st.phase==='dive',{},{polling:100});
   console.log('PLAY',v,profile);const start=await page.evaluate(()=>OzarkDive.pos.toArray());
   // Render only first/last frames of input smoke; intermediates execute real simulation.
   if(mobile){
    const box=await page.locator('.dv-touch [data-k=KeyC]').boundingBox();assert.ok(box);
    const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
    assert.ok(await page.evaluate(()=>OzarkDive.keys.has('KeyC')));
    await page.evaluate(()=>{const z=OzarkDive,render=z.renderer.render;z.renderer.render=()=>{};window.__frame(48);z.renderer.render=render;});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    assert.equal(await page.evaluate(()=>OzarkDive.keys.has('KeyC')),false);
    await page.getByRole('button',{name:'Dive light'}).tap();
   }else{
    await page.keyboard.down('c');assert.ok(await page.evaluate(()=>OzarkDive.keys.has('KeyC')));
    await page.evaluate(()=>{const z=OzarkDive,render=z.renderer.render;z.renderer.render=()=>{};window.__frame(48);z.renderer.render=render;});
    await page.keyboard.up('c');assert.equal(await page.evaluate(()=>OzarkDive.keys.has('KeyC')),false);
    await page.keyboard.press('f');
   }
   const end=await page.evaluate(()=>{window.__frame();const z=OzarkDive,g=z.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return {phase:z.st.phase,p:z.pos.toArray(),light:z.st.light,depth:document.getElementById('dv-depth').textContent,fish:z.life.fish.length,gpu:e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL),calls:z.renderer.info.render.calls,triangles:z.renderer.info.render.triangles,buffer:[g.drawingBufferWidth,g.drawingBufferHeight]};});
   assert.equal(end.phase,'dive');assert.ok(end.p[1]<start[1]-.15);assert.equal(end.light,true);
   await page.screenshot({path:out+'/'+v+'-'+profile+'-play.jpg',type:'jpeg',quality:80,animations:'disabled'});
   // Separate matched-camera visual diagnostic using the actual buildFish meshes.
   await page.goto(origin+'/fish-diagnostic',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof window.pose==='function',{},{polling:100});
   const diag=await page.evaluate(()=>window.pose(.35));
   await page.screenshot({path:out+'/'+v+'-'+profile+'-fish.jpg',type:'jpeg',quality:90,animations:'disabled'});
   assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(missing,[]);
   results.push({version:v,profile,start,end,diag,errors,shader,missing});console.log(JSON.stringify(results.at(-1)));
  }catch(e){results.push({version:v,profile,error:String(e),errors,shader,missing});console.error(JSON.stringify(results.at(-1)));}
  finally{await ctx.close();}
 }
}finally{await browser.close();await new Promise(r=>server.close(r));await writeFile(out+'/browser-results.json',JSON.stringify(results,null,2));}
assert.equal(results.filter(r=>!r.error).length,4);
