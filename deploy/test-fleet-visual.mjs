// Local exact-parent/candidate fixtures only. No live gameplay or external requests.
// The exposed test handles are injected into served copies, never shipped.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;if(!base)throw Error('Set BASELINE_ASSET_DIR to the parent casino-floor asset directory');
const out=resolve(process.env.EVIDENCE_DIR||'fleet-evidence');await mkdir(out,{recursive:true});
const folder=resolve('dist-casino/casino-floor');
const scripts={before:await readFile(resolve(base,'fleet.js'),'utf8'),after:await readFile(resolve(folder,'fleet.js'),'utf8')};
for(const k of Object.keys(scripts)){
 let s=scripts[k].replace('function frame(now) {','function frame(now) { if(window.__v?.frozen){requestAnimationFrame(frame);return;}');
 const at=s.lastIndexOf('requestAnimationFrame(frame);');assert.ok(at>0);
 scripts[k]=s.slice(0,at)+`window.__v={R,scene,cam,uT,liners,jet,STILL,LOW,frozen:false,quality:typeof compact==='undefined'?'parent':compact?'compact':'full',get jt(){return jt},set jt(v){jt=v}}; `+s.slice(at);
}
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/pair'){res.setHeader('Content-Type','text/html');const q=new URL(req.url,'http://localhost').searchParams;return res.end(`<!DOCTYPE html><style>html,body{margin:0}iframe{display:block;border:0;width:${q.get('w')}px;height:${q.get('h')}px}</style><iframe id=a src="/before/fleet.html${q.get('quality')?'?quality='+q.get('quality'):''}"></iframe><iframe id=b src="/after/fleet.html${q.get('quality')?'?quality='+q.get('quality'):''}"></iframe>`)}
  const m=path.match(/^\/(before|after)\/([\w.-]+)$/);if(!m)throw Error('not local asset');
  const [,version,file]=m;
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
  res.end(file==='fleet.js'?scripts[version]:await readFile(resolve(folder,file)));
 }catch(e){res.statusCode=404;res.end(String(e))}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles=[['desktop',1363,936,false,'no-preference',''],['portrait',390,844,true,'reduce',''],['portrait-motion',390,844,true,'no-preference',''],['compact',320,568,true,'reduce',''],['landscape',844,390,true,'reduce',''],['high',1280,720,false,'no-preference','high']];
const only=process.env.PROFILE;const all=[];
async function context(width,height,mobile,motion){
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await c.addInitScript(()=>{let seed=72493;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}});
 return c;
}
function monitor(page){const errs=[];page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(/WebGLProgram|shader error|context lost/i.test(m.text()))errs.push(m.text())});return errs}
async function ready(page){await page.waitForFunction(()=>window.__v?.R.info.render.calls>0&&window.Fleet?.phase==='setup',null,{timeout:60000})}
async function controls(page,mobile){
 const click=l=>mobile?l.tap():l.click();
 assert.equal(await page.locator('#me button.ship').count(),17);
 assert.equal(await page.locator('#foe button.ship').count(),0);
 await click(page.locator('#me button.ship').first());assert.equal(await page.locator('#me button.ship').count(),17);
 await click(page.locator('#shuffle'));assert.equal(await page.locator('#me button.ship').count(),17);
 await click(page.locator('#sail'));assert.equal(await page.evaluate(()=>Fleet.phase),'play');
 const shot=page.locator('#foe button').first();if(mobile)await shot.tap();else{await shot.focus();await shot.press('Enter')}
 await page.waitForFunction(()=>Fleet.phase==='play'&&Fleet.boards.every(b=>b.shots.size===1),null,{timeout:30000});
 assert.ok(await shot.isDisabled());assert.match(await shot.getAttribute('aria-label'),/^A1, (hit|miss)$/);
 await click(page.locator('#two'));await click(page.locator('#sail'));assert.ok(await page.locator('#pass').isVisible());
 assert.equal(await page.locator('#ready').evaluate(e=>e===document.activeElement),true);
 assert.equal(await page.locator('#game').evaluate(e=>e.inert),true);
 await click(page.locator('#ready'));assert.match(await page.locator('#t-me').innerText(),/Player 2/);
 await click(page.locator('#sail'));await click(page.locator('#ready'));await click(page.locator('#foe button').first());
 await page.locator('#pass').waitFor({state:'visible',timeout:30000});await click(page.locator('#ready'));assert.match(await page.locator('#t-me').innerText(),/Player 2/);
 await click(page.locator('#new'));assert.equal(await page.evaluate(()=>Fleet.phase),'setup');
 return true;
}
try{
 for(const [label,w,h,mobile,motion,quality] of profiles.filter(p=>!only||only===p[0])){
  console.log('profile',label);
  const screenshots={};const actual={};
  for(const version of ['before','after']){
   const c=await context(w,h,mobile,motion);try{
    const page=await c.newPage(),errors=monitor(page);
    const start=Date.now();await page.goto(origin+'/'+version+'/fleet.html'+(quality?'?quality='+quality:''));
    await ready(page);const boot=Date.now()-start;
    const stats=await page.evaluate(async()=>{
     const v=window.__v,gl=v.R.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
     const frameStart=v.R.info.render.frame,times=[];await new Promise(done=>{let prev;const tick=t=>{if(prev!==undefined)times.push(t-prev);prev=t;times.length<20?requestAnimationFrame(tick):done()};requestAnimationFrame(tick)});
     const b=document.querySelector('#foe button').getBoundingClientRect();
     return {buffer:[v.R.domElement.width,v.R.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',quality:v.quality,viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,cell:[b.width,b.height],aria:document.querySelector('#view').getAttribute('aria-hidden'),statusRole:document.querySelector('#msg').getAttribute('role'),times,idleRenders:v.R.info.render.frame-frameStart,time:v.uT.value,draws:v.R.info.render.calls,tris:v.R.info.render.triangles,geometry:v.R.info.memory.geometries,textures:v.R.info.memory.textures};
    });
    assert.equal(stats.aria,'true');assert.equal(stats.statusRole,'status');assert.ok(stats.scrollWidth<=w);assert.ok(stats.cell[0]>=24&&stats.cell[1]>=24);
    if(motion==='reduce'){assert.equal(stats.time,0);if(version==='after')assert.equal(stats.idleRenders,0);}
    await page.screenshot({path:out+'/'+version+'-'+label+'-board.jpg',type:'jpeg',quality:87});
    await controls(page,mobile);
    // Inspect reduced-motion splash during an actual shot with actual event loop.
    if(version==='after'&&motion==='reduce'){
     await page.locator('#sail').tap();await page.locator('#foe button').first().tap();
     const fx=await page.evaluate(()=>({time:__v.uT.value,scale:__v.jet.scale.toArray(),jt:__v.jt}));
     assert.equal(fx.time,0);if(fx.jt<1.4)assert.equal(fx.scale[1],3);
    }
    assert.deepEqual(errors,[]);actual[version]={boot,stats,controls:true,errors};
   }finally{await c.close()}
  }
  const c=await context(w,h,mobile,motion);try{
   const page=await c.newPage(),errors=monitor(page);
   await page.goto(origin+'/pair?w='+w+'&h='+h+'&quality='+quality);
   await page.waitForFunction(()=>['a','b'].every(id=>document.getElementById(id)?.contentWindow?.__v?.R.info.render.calls>0),null,{timeout:60000});
   const result=await page.evaluate(async()=>{
    const v=['a','b'].map(id=>document.getElementById(id).contentWindow.__v);
    const raw=[];const shots=[];const info=[];
    for(const x of v){
     x.frozen=true;x.uT.value=2.75;x.jet.visible=false;
     x.liners.forEach((l,i)=>{l.position.y=-.6+Math.sin(2.75*.7+i)*.25;l.rotation.z=Math.sin(2.75*.5+i)*.012;});
     x.R.render(x.scene,x.cam);shots.push(x.R.domElement.toDataURL('image/jpeg',.90));
     info.push({buffer:[x.R.domElement.width,x.R.domElement.height],calls:x.R.info.render.calls,triangles:x.R.info.render.triangles,geometries:x.R.info.memory.geometries,textures:x.R.info.memory.textures,quality:x.quality});
    }
    const sample=x=>{const gl=x.R.getContext(),pixel=new Uint8Array(4),t=performance.now();x.R.render(x.scene,x.cam);gl.readPixels(x.R.domElement.width>>1,x.R.domElement.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);gl.finish();return performance.now()-t};
    for(let i=0;i<28;i++){const order=i%2?[1,0]:[0,1],ms=[];for(const j of order)ms[j]=sample(v[j]);if(i>=4)raw.push(ms);await new Promise(requestAnimationFrame)}
    // Compare default buffers above, then repeat at exactly the parent's buffer
    // for mobile profiles to expose any quality-for-compute tradeoff.
    const equal=[];
    if(info[0].buffer.some((x,i)=>x!==info[1].buffer[i])){
     v[1].R.setPixelRatio(v[0].R.getPixelRatio());
     v[1].R.setSize(v[0].R.domElement.width/v[0].R.getPixelRatio(),v[0].R.domElement.height/v[0].R.getPixelRatio(),false);
     for(let i=0;i<28;i++){const order=i%2?[1,0]:[0,1],ms=[];for(const j of order)ms[j]=sample(v[j]);if(i>=4)equal.push(ms);await new Promise(requestAnimationFrame)}
    }
    return {raw,shots,info,equal,equalBuffer:[v[1].R.domElement.width,v[1].R.domElement.height]};
   });
   const {raw,shots,info,equal,equalBuffer}=result;assert.deepEqual(info[0].buffer,[w,h]);assert.deepEqual(info[1].buffer,mobile?[Math.floor(w*.8),Math.floor(h*.8)]:[w,h]);assert.deepEqual(equalBuffer,[w,h]);assert.deepEqual(errors,[]);
   for(const [i,k] of ['before','after'].entries()){await writeFile(out+'/'+k+'-'+label+'-scene.jpg',Buffer.from(shots[i].split(',')[1],'base64'))}
   const quant=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];const med=a=>(quant(a,.5)+quant(a,.5+1/a.length))/2;const p95=a=>quant(a,.95);
   const by=i=>raw.map(x=>x[i]);
   const data={label,w,h,mobile,motion,quality,actual,info,raw,median:[med(by(0)),med(by(1))],p95:[p95(by(0)),p95(by(1))],pairedMedianDifference:med(raw.map(x=>x[1]-x[0])),equal,equalBuffer,equalMedian:equal.length?[med(equal.map(x=>x[0])),med(equal.map(x=>x[1]))]:null,equalP95:equal.length?[p95(equal.map(x=>x[0])),p95(equal.map(x=>x[1]))]:null,errors};
   all.push(data);await writeFile(out+'/results.json',JSON.stringify(all,null,2));console.log(JSON.stringify({label,info,median:data.median,p95:data.p95,pairedMedianDifference:data.pairedMedianDifference,equalMedian:data.equalMedian,equalP95:data.equalP95,errors}));
  }finally{await c.close()}
 }
 if(!only){
  const c=await context(390,844,true,'reduce');try{
   await c.addInitScript(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...p){return k==='webgl2'?null:old.call(this,k,...p)}});
   const page=await c.newPage();const errs=monitor(page);await page.goto(origin+'/after/fleet.html');await page.waitForFunction(()=>window.Fleet?.phase==='setup');assert.equal(await page.evaluate(()=>!!window.__v),false);await controls(page,true);assert.deepEqual(errs,[]);await writeFile(out+'/fallback.json',JSON.stringify({noWebGL2:true,controls:true,errors:errs}));console.log('No-WebGL2 fallback passed');
  }finally{await c.close()}
 }
 if(!only||only==='restore'){
  const c=await context(390,844,true,'reduce');try{
   const page=await c.newPage(),errs=[];page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(/WebGLProgram|shader error/i.test(m.text()))errs.push(m.text())});
   await page.goto(origin+'/after/fleet.html');await ready(page);
   const restored=await page.evaluate(async()=>{
    const v=__v,gl=v.R.getContext(),ext=gl.getExtension('WEBGL_lose_context');
    if(!ext)return {supported:false};
    const canvas=v.R.domElement;
    const lost=new Promise(r=>canvas.addEventListener('webglcontextlost',r,{once:true}));
    ext.loseContext();await lost;
    const done=new Promise(r=>canvas.addEventListener('webglcontextrestored',r,{once:true}));
    await new Promise(r=>setTimeout(r,350));ext.restoreContext();await Promise.race([done,new Promise((_,j)=>setTimeout(()=>j(Error('restore timed out')),8000))]);
    await new Promise(r=>setTimeout(r,150));return {supported:true,contextLost:gl.isContextLost(),draws:v.R.info.render.calls,triangles:v.R.info.render.triangles};
   });
   if(restored.supported){assert.equal(restored.contextLost,false);assert.ok(restored.draws>0);assert.ok(restored.triangles>0)}
   await controls(page,true);assert.deepEqual(errs,[]);await writeFile(out+'/context-restore.json',JSON.stringify({...restored,controls:true,errors:errs}));console.log('Context restoration',JSON.stringify(restored));
  }finally{await c.close()}
 }

}finally{await browser.close();server.close()}
