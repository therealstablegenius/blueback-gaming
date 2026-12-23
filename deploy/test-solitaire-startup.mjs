// Real, local, cold-context three-way comparison. No live gameplay or real wagers.
// Each cycle rotates baseline, held v1 and candidate. Chromium software GPU
// timing is a diagnostic proxy only, not a physical FPS or latency benchmark.
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const paths={baseline:resolve(process.env.BASELINE_ASSET_DIR||'../solitaire-startup-base'),held:resolve(process.env.HELD_ASSET_DIR||'../benchmark-1347/dist-casino'),candidate:resolve('dist-casino')};
const out=resolve(process.env.EVIDENCE_DIR||'../solitaire-startup-cold');
await mkdir(out,{recursive:true});
const profiles={high:[960,540,false,'high'],desktop:[1363,936,false,''],mobile:[390,844,true,''],large:[1920,1080,false,'high']};
const selected=(process.env.PROFILES||'high,desktop,mobile').split(',');
const repeats=Number(process.env.REPEATS||3);
const permutations=[['baseline','held','candidate'],['held','candidate','baseline'],['candidate','baseline','held']];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const rows=[];
try {
 for(const profile of selected)for(let repeat=0;repeat<repeats;repeat++)for(const version of permutations[repeat%3]){
  const [width,height,mobile,quality]=profiles[profile];
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  try {
   const page=await ctx.newPage(),errors=[],missing=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(/3D unavailable|WebGLProgram|shader error/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+':'+new URL(r.url()).pathname)});
   await page.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():['blueback3d.js','room.css'].includes(new URL(r.request().url()).pathname.slice(1))?r.fulfill({path:resolve(paths[version],new URL(r.request().url()).pathname.slice(1)),contentType:r.request().url().endsWith('.css')?'text/css':'text/javascript'}):r.continue());
   await page.addInitScript(()=>{
    const metrics=window.__startup={calls:{},linkMs:0,shaderMs:0,uploads:[]};
    const p=WebGL2RenderingContext.prototype;
    for(const name of ['compileShader','linkProgram','getProgramParameter','texImage2D','texStorage2D','texSubImage2D','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
     const original=p[name];
     p[name]=function(...args){
      metrics.calls[name]=(metrics.calls[name]||0)+1;
      const t=performance.now(),r=original.apply(this,args),elapsed=performance.now()-t;
      if(name==='linkProgram')metrics.linkMs+=elapsed;
      if(name==='compileShader'||name==='getProgramParameter')metrics.shaderMs+=elapsed;
      if(name.startsWith('tex')){const src=args.at(-1),w=src?.width,h=src?.height;
       if(Number.isFinite(w)&&Number.isFinite(h))metrics.uploads.push({name,w,h});}
      return r;
     };
    }
   });
   const start=performance.now();await page.goto(origin+'/room?game=solitaire'+(quality?'&quality='+quality:''),{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:45000});
   const wall=performance.now()-start;
   const measure=await page.evaluate(()=>{
    const c=document.querySelector('.stage canvas'),g=c.getContext('webgl2'),px=new Uint8Array(4);
    const t=performance.now();g.readPixels(c.width>>1,c.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,px);g.finish();
    const ext=g.getExtension('WEBGL_debug_renderer_info');
    return {firstSynchronizedMs:performance.now(),waitAfterReadyMs:performance.now()-t,buffer:[c.width,c.height],gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',pixel:Array.from(px),...window.__startup};
   });
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.ok(measure.buffer.every(x=>x>0));
   rows.push({profile,repeat,version,readyWallMs:wall,...measure,errors,missing});await writeFile(out+'/cold.json',JSON.stringify(rows,null,2));
   console.log(JSON.stringify({profile,repeat,version,wall:Math.round(wall),first:Math.round(measure.firstSynchronizedMs),links:measure.calls.linkProgram,uploads:measure.uploads}));
  }finally{await ctx.close()}
 }
}finally{await browser.close();server.close();}
