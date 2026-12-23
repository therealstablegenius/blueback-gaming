// Exact parent and candidate fixtures, localhost only. Test hooks never shipped.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;if(!base)throw Error('Set BASELINE_ASSET_DIR');
const out=resolve(process.env.EVIDENCE_DIR||'causeway-evidence');await mkdir(out,{recursive:true});
const folder=resolve('dist-casino/casino-floor');
const scripts={before:await readFile(resolve(base,'causeway.js'),'utf8'),after:await readFile(resolve(folder,'causeway.js'),'utf8')};
for(const v of Object.keys(scripts)){
 scripts[v]=scripts[v].replace('W.run((dt, t, mx, mz) => {','W.run((dt, t, mx, mz) => { if(window.__freeze)return;');
 scripts[v]+='\nwindow.__test={W,uT,STILL,LOW,bend,tilt,pick,doors,folk,crowd,THREE,slots:typeof slots==="undefined"?null:slots};';
}
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'),path=u.pathname;
  if(path==='/pair'){res.setHeader('Content-Type','text/html');return res.end(`<!doctype html><style>html,body{margin:0}iframe{display:block;border:0;width:${u.searchParams.get('w')}px;height:${u.searchParams.get('h')}px}</style><iframe id=a src="/before/causeway.html?${u.searchParams.get('quality')}"></iframe><iframe id=b src="/after/causeway.html?${u.searchParams.get('quality')}"></iframe>`)}
  const m=path.match(/^\/(before|after)\/([\w.-]+)$/);if(!m)throw Error('not fixture');
  const [,v,f]=m;res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');
  res.end(f==='causeway.js'?scripts[v]:await readFile(resolve(v==='before'&&['causeway.html','causeway.css'].includes(f)?base:folder,f)));
 }catch(e){res.statusCode=404;res.end(String(e))}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles=[['desktop',1363,936,false,'no-preference',''],['portrait',390,844,true,'reduce',''],['portrait-motion',390,844,true,'no-preference',''],['compact',320,568,true,'reduce',''],['landscape',844,390,true,'reduce',''],['high',1280,720,false,'no-preference','quality=high']];
const only=process.env.PROFILE,all=[],samples=Number(process.env.PAIR_SAMPLES||32);
async function context(w,h,mobile,motion){
 const c=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
 // A door traversal is intercepted only after the real location.assign route is invoked.
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname.startsWith('/casino-floor/')||u.pathname==='/truthave')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Expected local door destination</title>'});return r.continue()});
 await c.addInitScript(()=>{let seed=72493;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}});
 return c;
}
function monitor(p){const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/WebGLProgram|shader error|context lost/i.test(m.text()))errs.push(m.text())});return errs;}
async function ready(p){await p.waitForFunction(()=>window.__test?.W.renderer.info.render.calls>0,null,{timeout:60000})}
async function aim(p){await p.evaluate(()=>{const {doors,W,tilt}=__test,d=doors[0],a=tilt(d.s),e=W.eye;e.x=d.x-d.side*2.9*Math.cos(a);e.z=d.z-d.side*2.9*Math.sin(a);e.yaw=Math.atan2(-(d.x-e.x),-(d.z-e.z));e.pitch=0;});await p.waitForFunction(()=>Causeway.near()===Causeway.doors[0]);}
async function go(p,mobile,label,version,canvasTap=false){
 const click=l=>mobile?l.tap():l.click();
 await click(p.locator('#list'));assert.ok(await p.locator('#panel').isVisible());
 const links=await p.locator('#panel-b a').evaluateAll(a=>a.map(e=>[e.textContent,e.getAttribute('href')]));
 assert.ok(links.length>=40);
 await click(p.locator('#panel-x'));assert.ok(!await p.locator('#panel').isVisible());
 const initial=await p.evaluate(()=>Causeway.eye.z);
 if(mobile){
  const cdp=await p.context().newCDPSession(p),b=await p.locator('[data-k="KeyW"]').boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
  await p.waitForFunction(z=>Causeway.eye.z<z-.15,initial,{timeout:10000});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 }else{
  await p.keyboard.down('w');await p.waitForFunction(z=>Causeway.eye.z<z-.15,initial,{timeout:10000});await p.keyboard.up('w');
 }
 const moved=initial-await p.evaluate(()=>Causeway.eye.z);
 await click(p.locator('#all'));assert.ok(await p.locator('#panel').isVisible());await click(p.locator('#panel-x'));
 await aim(p);assert.match(await p.locator('#hint').innerText(),/TRUTH AVE/i);
 const cull=await p.evaluate(()=>{
  const {W,THREE,folk,crowd,slots,bend}=__test;
  const c=W.camera;c.updateMatrixWorld(true);const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  const visible=folk.filter(f=>fr.intersectsSphere(new THREE.Sphere(new THREE.Vector3(bend(f.q)+f.off,.9,-f.q),1.25)));
  return {simulated:folk.length,submitted:crowd.mesh.count,visible:visible.length,missed:slots?visible.filter(f=>!slots.slice(0,crowd.mesh.count).includes(f)).length:0};
 });assert.equal(cull.missed,0);
 await p.screenshot({path:out+'/'+version+'-'+label+'-door-use.jpg',type:'jpeg',quality:85});
 const destination=await p.evaluate(()=>new URL(Causeway.doors[0].href,location.href).pathname);
 // The real use button or E is exercised; no live game or payment is opened.
 const wait=p.waitForURL(u=>u.pathname===destination,{timeout:30000});
 if(canvasTap){const b=await p.locator('#view').boundingBox();if(mobile)await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);else await p.mouse.click(b.x+b.width/2,b.y+b.height/2)}else if(mobile)await p.locator('#use').tap();else await p.keyboard.press('e');
 await wait;
 return {links,moved,destination,cull};
}
try{
 for(const [label,w,h,mobile,motion,q] of profiles.filter(x=>!only||only.split(',').includes(x[0]))){
  const actual={};
  for(const v of ['before','after']){
   const c=await context(w,h,mobile,motion);try{
    const p=await c.newPage(),errors=monitor(p),start=Date.now();await p.goto(origin+'/'+v+'/causeway.html?'+q);await ready(p);const boot=Date.now()-start;
    await p.locator('#list').click();await p.locator('#panel-x').click();
    const stats=await p.evaluate(async()=>{
     const {W,uT,STILL,doors,pick,crowd,folk}=__test,R=W.renderer,gl=R.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),times=[];
     await new Promise(done=>{let prev;const tick=t=>{if(prev!==undefined)times.push(t-prev);prev=t;times.length<12?requestAnimationFrame(tick):done()};requestAnimationFrame(tick)});
     const rect=id=>{const e=document.querySelector(id),b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
     return {buffer:[R.domElement.width,R.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',times,still:STILL,shaderTime:uT.value,viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,controls:['#all','#tools a','#use','[data-k="KeyW"]'].map(rect),hud:rect('#hud'),far:W.camera.far,crowd:{simulated:folk.length,submitted:crowd.mesh.count},canvasLabel:document.querySelector('#view').getAttribute('aria-label'),doors:doors.map(({name,href,s,side,x,z})=>({name,href,s,side,x,z})),picks:pick.map(x=>[...(x.geometry.parameters?Object.values(x.geometry.parameters):[]),...x.position.toArray(),...x.parent.position.toArray(),...x.parent.rotation.toArray()])};
    });
    assert.equal(stats.scrollWidth,w);assert.ok(stats.canvasLabel);for(const r of stats.controls.filter(r=>r[2]&&r[3]))assert.ok(r[2]>=44&&r[3]>=44);if(motion==='reduce')assert.equal(stats.shaderTime,0);
    await p.screenshot({path:out+'/'+v+'-'+label+'-walk.jpg',type:'jpeg',quality:85});
    // Reopen introduction for independent actual list/keyboard/touch smoke.
    await p.reload();await ready(p);const input=await go(p,mobile,label,v);assert.deepEqual(errors,[]);actual[v]={boot,stats,input,errors};
   }finally{await c.close()}
  }
  assert.deepEqual(actual.before.stats.doors,actual.after.stats.doors);assert.deepEqual(actual.before.stats.picks,actual.after.stats.picks);assert.deepEqual(actual.before.input.links,actual.after.input.links);assert.equal(actual.before.input.destination,actual.after.input.destination);
  const c=await context(w,h,mobile,motion);try{
   const p=await c.newPage(),errors=monitor(p);await p.goto(origin+'/pair?w='+w+'&h='+h+'&quality='+q);
   await p.waitForFunction(()=>['a','b'].every(id=>document.getElementById(id)?.contentWindow?.__test?.W.renderer.info.render.calls>0),null,{timeout:60000});
   const result=await p.evaluate(async(samples)=>{
    const ws=['a','b'].map(id=>document.getElementById(id).contentWindow),v=ws.map(x=>x.__test),raw=[],shots=[],info=[];
    for(const [i,x] of v.entries()){ws[i].__freeze=true;const {W,uT}=x;W.hold=true;uT.value=x.STILL?0:2.75;W.camera.position.set(x.bend(2),1.7,-2);W.camera.rotation.set(0,0,0);W.renderer.render(W.scene,W.camera);
     shots.push([W.renderer.domElement.toDataURL('image/jpeg',.9)]);
     info.push({buffer:[W.renderer.domElement.width,W.renderer.domElement.height],calls:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles,geometry:W.renderer.info.memory.geometries,textures:W.renderer.info.memory.textures});
    }
    const measure=x=>{const {W}=x,R=W.renderer,gl=R.getContext(),pixel=new Uint8Array(4),t=performance.now();R.render(W.scene,W.camera);gl.readPixels(R.domElement.width>>1,R.domElement.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);gl.finish();return performance.now()-t;};
    for(let i=0;i<samples+4;i++){const row=[];for(const j of i%2?[1,0]:[0,1])row[j]=measure(v[j]);if(i>=4)raw.push(row);await new Promise(requestAnimationFrame)}
    for(const [i,x] of v.entries()){const {W,doors,tilt}=x,d=doors[0],a=tilt(d.s),ex=d.x-d.side*3.1*Math.cos(a),ez=d.z-d.side*3.1*Math.sin(a);W.camera.position.set(ex,1.7,ez);W.camera.rotation.set(.06,Math.atan2(-(d.x-ex),-(d.z-ez)),0);W.renderer.render(W.scene,W.camera);shots[i].push(W.renderer.domElement.toDataURL('image/jpeg',.9))}
    return {raw,shots,info};
   },samples);
   assert.deepEqual(errors,[]);const {raw,shots,info}=result;assert.deepEqual(info[0].buffer,[w,h]);assert.deepEqual(info[1].buffer,mobile?[Math.floor(w*.8),Math.floor(h*.8)]:[w,h]);
   for(const [i,v] of ['before','after'].entries())for(const [j,name] of ['spawn','portal'].entries())await writeFile(out+'/'+v+'-'+label+'-'+name+'.jpg',Buffer.from(shots[i][j].split(',')[1],'base64'));
   const quant=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1],med=a=>(quant(a,.5)+quant(a,.5+1/a.length))/2,p95=a=>quant(a,.95);
   const data={label,w,h,mobile,motion,actual,info,raw,median:[med(raw.map(x=>x[0])),med(raw.map(x=>x[1]))],p95:[p95(raw.map(x=>x[0])),p95(raw.map(x=>x[1]))],errors};
   all.push(data);await writeFile(out+'/results.json',JSON.stringify(all,null,2));console.log(JSON.stringify({label,info,median:data.median,p95:data.p95,movement:[actual.before.input.moved,actual.after.input.moved],doors:actual.after.input.links.length,destination:actual.after.input.destination}));
  }finally{await c.close()}
 }
 if(!only||only.includes('portrait')){const c=await context(390,844,true,'reduce');try{await c.addInitScript(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...p){return k==='webgl2'?null:old.call(this,k,...p)}});const p=await c.newPage(),errors=monitor(p);await p.goto(origin+'/after/causeway.html');assert.ok(await p.locator('#panel').isVisible());assert.equal(await p.locator('#panel-b a').count(),all[0].actual.after.input.links.length);assert.ok(!await p.locator('#panel-x').isVisible());assert.ok(errors.every(x=>/no WebGL2 here: showing the list/.test(x)));await writeFile(out+'/fallback.json',JSON.stringify({list:true,links:all[0].actual.after.input.links.length,errors}));console.log('No-WebGL fallback list passed');}finally{await c.close()}}
 if(!only||only==='crowd'){
  const summaries=[];
  for(const [w,h,mobile] of [[1363,936,false],[390,844,true]]){
   const c=await context(w,h,mobile,'reduce');try{const p=await c.newPage(),errors=monitor(p);await p.goto(origin+'/after/causeway.html');await ready(p);
    await p.locator('#list').click();await p.locator('#panel-x').click();
    const data=await p.evaluate(async()=>{
      const {W,folk,crowd,slots,bend,THREE}=__test;const ids=folk.map(f=>f.s),probes=[];
      for(const at of [2,Causeway.END*.48,Causeway.END-5])for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
       W.eye.x=bend(at);W.eye.z=-at;W.eye.yaw=yaw;W.eye.pitch=.25;
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       const cam=W.camera;cam.updateMatrixWorld(true);
       const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
       const visible=folk.filter(f=>fr.intersectsSphere(new THREE.Sphere(new THREE.Vector3(bend(f.q)+f.off,.9,-f.q),1.15)));
       const submitted=slots.slice(0,crowd.mesh.count);
       probes.push({at,yaw,simulated:folk.length,visible:visible.length,submitted:submitted.length,missed:visible.filter(f=>!submitted.includes(f)).length});
      }
      return {idsUnchanged:ids.every((s,i)=>s===folk[i].s),probes};
    });
    assert.ok(data.idsUnchanged);assert.ok(data.probes.some(x=>x.submitted<x.simulated));assert.ok(data.probes.some(x=>x.visible>0));assert.ok(data.probes.every(x=>x.missed===0));assert.deepEqual(errors,[]);summaries.push({viewport:[w,h],...data});
   }finally{await c.close()}
  }
  await writeFile(out+'/crowd-sweep.json',JSON.stringify(summaries,null,2));console.log('24 crowd culling camera probes passed');
 }
 if(!only||only.includes('portrait')){const c=await context(390,844,true,'reduce');try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(/WebGLProgram|shader error/i.test(m.text()))errors.push(m.text())});
   await p.goto(origin+'/after/causeway.html');await ready(p);
   const restore=await p.evaluate(async()=>{
    const R=__test.W.renderer,gl=R.getContext(),ext=gl.getExtension('WEBGL_lose_context');if(!ext)return {supported:false};
    const canvas=R.domElement,lost=new Promise(r=>canvas.addEventListener('webglcontextlost',r,{once:true}));ext.loseContext();await lost;
    const done=new Promise(r=>canvas.addEventListener('webglcontextrestored',r,{once:true}));await new Promise(r=>setTimeout(r,350));ext.restoreContext();
    await Promise.race([done,new Promise((_,j)=>setTimeout(()=>j(Error('restore timed out')),8000))]);await new Promise(r=>setTimeout(r,200));
    return {supported:true,lost:gl.isContextLost(),draws:R.info.render.calls,triangles:R.info.render.triangles};
   });if(restore.supported){assert.equal(restore.lost,false);assert.ok(restore.draws>0&&restore.triangles>0)}
   const input=await go(p,true,'restore','after',true);assert.equal(input.destination,'/casino-floor/truthave.html');assert.deepEqual(errors,[]);
   await writeFile(out+'/context-restore.json',JSON.stringify({restore,controls:true,errors}));console.log('Context recovery',JSON.stringify(restore));
 }finally{await c.close()}}
}finally{await browser.close();server.close()}
