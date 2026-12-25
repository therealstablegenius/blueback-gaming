const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || '../engine/axiom/node_modules/playwright/index.mjs');
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
const root=resolve('dist-casino');
const here=resolve(process.env.EVIDENCE_DIR || 'engine/axiom/visual-output/i70-focus');
const baseline=process.env.I70_BASELINE_FILE;assert.ok(baseline,'I70_BASELINE_FILE required');await mkdir(here,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.mp4':'video/mp4','.glb':'model/gltf-binary'};
let variant='main';
const server=createServer(async(req,res)=>{
 try {
 const path=new URL(req.url,'http://localhost').pathname;
 if(path.startsWith('/api/')){res.writeHead(503);return res.end('{}')}
 let f=resolve(root,'.'+path);
 if(!f.startsWith(root+'/')){res.writeHead(403);return res.end()}
 if(path==='/casino-floor/i70.js' && variant==='main')f=resolve(baseline);
 const b=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]|| (extname(f)==='.mjs'?'text/javascript':'application/octet-stream')});res.end(b);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disk-cache-size=1048576']});
const results=[];
try{
 for(const [name,w,h,mobile] of [['desktop',1280,720,false],['phone',390,844,true]]) for(variant of ['main','candidate']){
 const c=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(()=>{let seed=1970;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);});
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('data:')?r.continue():r.abort());
 let first=performance.now();
 await p.goto(origin+'/casino-floor/i70.html?quality=low'+(mobile?'&touch':''),{waitUntil:'domcontentloaded',timeout:45000});
 await p.waitForFunction(()=>window.I70?.start,{},{timeout:60000});
 let readyMs=Math.round(performance.now()-first);
 const result=await p.evaluate(({mobile})=>{
  const g=I70;g.start('open','car');g.st.phase='paused';
  g.traffic.forEach(c=>{c.s=g.st.s+500;c.r=4;c.on=true});
  const key=(type,code,repeat=false)=>dispatchEvent(new KeyboardEvent(type,{code,repeat}));
  const set=()=>{g.st.v=0;g.st.lv=0;g.st.r=14.9;g.st.pulled=0;g.st.fuel=100;};
  const step=()=>{set();g.step(0.05);return g.st.v};
  key('keydown','KeyW');const pressed=step();dispatchEvent(new Event('blur'));const afterBlur=step();key('keyup','KeyW');
  key('keydown','KeyW',true);const repeat=step();key('keyup','KeyW');
  g.st.phase='drive';key('keydown','KeyP');const firstPause=g.st.phase;key('keydown','KeyP',true);const heldPause=g.st.phase;key('keyup','KeyP');g.st.phase='paused';
  let touch=null;
  if(mobile){const btn=document.getElementById('t-gas');btn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));const on=step();dispatchEvent(new Event('blur'));const off=step();btn.dispatchEvent(new PointerEvent('pointerup'));touch={on,off};}
  set();g.st.v=20;g.st.phase='paused';
  const gl=document.createElement('canvas').getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable';
  return {pressed,afterBlur,repeat,firstPause,heldPause,touch,gpu,canvas:[document.querySelector('canvas')?.width,document.querySelector('canvas')?.height],motion:matchMedia('(prefers-reduced-motion: reduce)').matches};
 },{mobile});
 await p.screenshot({path:here+'/'+name+'-'+variant+'.jpg',type:'jpeg',quality:70,timeout:60000});
 const frames=await p.evaluate(()=>new Promise(resolve=>{let d=[],last=performance.now();function f(t){d.push(t-last);last=t;if(d.length<31)requestAnimationFrame(f);else{d=d.slice(1).sort((a,b)=>a-b);resolve({n:d.length,medianMs:d[Math.floor(d.length/2)],p95Ms:d[Math.ceil(d.length*.95)-1]});}}requestAnimationFrame(f);}));
 results.push({name,variant,readyMs,...result,frames,errors});
 console.log(JSON.stringify(results.at(-1)));
 assert.ok(result.pressed>0);assert.equal(result.firstPause,'paused');
 if(variant==='candidate'){assert.equal(result.afterBlur,0);assert.equal(result.repeat,0);assert.equal(result.heldPause,'paused');if(mobile){assert.ok(result.touch.on>0);assert.equal(result.touch.off,0)}}
 else{assert.ok(result.afterBlur>0);assert.ok(result.repeat>0);assert.equal(result.heldPause,'drive');if(mobile)assert.ok(result.touch.off>0)}
 assert.deepEqual(errors,[]);await c.close();
 }
}finally{await writeFile(here+'/report.json',JSON.stringify(results,null,2));await browser.close();await new Promise(r=>server.close(r));}
