// Local-only paired rendering test. Baseline files are from the exact original build.
// Fixed-camera diagnostics freeze the simulation; never invoke them on live accounts.
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import os from 'node:os';
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const before=process.env.BASELINE_ASSET_DIR;
assert.ok(before,'BASELINE_ASSET_DIR must contain the original built ozark-dive.js and kc-kit.js');
const evidence=resolve(process.env.EVIDENCE_DIR||'ozark-visual-evidence');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[['desktop-low',960,540,false,true],['phone-low',390,844,true,true],['desktop-full',960,540,false,false]];
const paired=['ozark-dive.js','kc-kit.js'];
const results=[];
const digest=(a)=>createHash('sha256').update(a).digest('hex');
async function run([profile,w,h,mobile,low],version) {
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const p=await ctx.newPage(), errors=[], shader=[], missing=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,2500))});
  p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=731992;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   const f=u.pathname.split('/').pop();
   if(version==='before'&&paired.includes(f))return r.fulfill({contentType:'text/javascript',body:await readFile(resolve(before,f),'utf8')});
   return r.continue();
  });
  const t=Date.now();
  await p.goto(origin+'/casino-floor/ozark-dive.html'+(low?'?quality=low':''),{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.OzarkDive,null,{timeout:40000});
  const bootMs=Date.now()-t; console.error(profile,version,'boot',bootMs);
  const start=p.locator('#dv-start'); if(mobile)await start.tap();else await start.click();
  await p.waitForFunction(()=>OzarkDive.st.phase==='dive',null,{timeout:40000});
  console.error(profile,version,'entered',Date.now()-t); const y0=await p.evaluate(()=>OzarkDive.pos.y);
  const lightBefore=await p.evaluate(()=>OzarkDive.st.light);
  let touchHit=null, lightHit=null, descendedY=null;
  if(mobile){
    const button=p.locator('[data-k="KeyC"]'); const b=await button.boundingBox();
    assert.ok(b,'mobile descent control visible');
    const x=Math.floor(b.x+b.width/2),y=Math.floor(b.y+b.height/2);
    touchHit=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-k]')?.dataset.k,[x,y]);
    assert.equal(touchHit,'KeyC');
    const cdp=await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await p.waitForFunction(y=>OzarkDive.pos.y<y-.03,y0,{timeout:30000});
    descendedY=await p.evaluate(()=>OzarkDive.pos.y);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const light=await p.locator('[data-k="KeyF"]').boundingBox();
    const lx=Math.floor(light.x+light.width/2),ly=Math.floor(light.y+light.height/2);
    lightHit=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-k]')?.dataset.k ?? null,[lx,ly]);
    console.error(profile,version,'light hit test',lightHit);
    assert.equal(lightHit,'KeyF','light touch center should not be occluded');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:lx,y:ly}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.waitForFunction(old=>OzarkDive.st.light!==old,lightBefore,{timeout:15000});
  }else{
    await p.keyboard.down('c');
    await p.waitForFunction(y=>OzarkDive.pos.y<y-.03,y0,{timeout:30000});
    descendedY=await p.evaluate(()=>OzarkDive.pos.y);
    await p.keyboard.up('c');
    await p.keyboard.press('f');
  }
  console.error(profile,version,'input',descendedY,y0); const motion=await p.evaluate(()=>({y:OzarkDive.pos.y,light:OzarkDive.st.light,phase:OzarkDive.st.phase}));
  assert.ok(descendedY<y0-.03); assert.notEqual(motion.light,lightBefore);
  // Capture actual gameplay UI before moving to a diagnostic vantage inside a valid tunnel.
  await p.screenshot({path:evidence+'/'+version+'-'+profile+'-surface.jpg',type:'jpeg',quality:82,timeout:60000});
  const probe=await p.evaluate(()=>{
    const d=OzarkDive;
    const c=d.scene.children.filter(o=>o.isMesh&&o.geometry?.attributes?.position?.count>10000&&o.material?.side===2).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)
      .find(o=>o.geometry.boundingSphere?.center.z < -400);
    if(!c)throw Error('cave shell not found');
    d.st.phase='audit';d.st.light=true;d.st.yaw=-Math.PI/2;d.st.pitch=-.1;d.pos.set(0,-118,-445);d.vel.set(0,0,0);
    document.getElementById('dv-hud').hidden=true;document.getElementById('dv-toast').hidden=true;document.getElementById('dv-card').hidden=true;
    const geo=c.geometry;
    window.__karstAuditMesh=c;
    const gl=d.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {positions:Array.from(geo.attributes.position.array), normals:Array.from(geo.attributes.normal.array), indices:Array.from(geo.index.array), vertices:geo.attributes.position.count, triangles:geo.index.count/3,
      renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER), canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
  });
  console.error(profile,version,'probe',probe.vertices); const geoHash=digest(JSON.stringify([probe.positions,probe.normals,probe.indices]));delete probe.positions;delete probe.normals;delete probe.indices;
  await p.waitForFunction(()=>__karstAuditMesh.material.map?.image?.complete&&__karstAuditMesh.material.normalMap?.image?.complete&&__karstAuditMesh.material.roughnessMap?.image?.complete,null,{timeout:30000});
  // Actual postprocessed image for full tier; direct Renderer timings exclude composer.
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.screenshot({path:evidence+'/'+version+'-'+profile+'-wall.jpg',type:'jpeg',quality:88,timeout:60000});
  const exec=await p.evaluate(async()=>{
    const d=OzarkDive,gl=d.renderer.getContext(),m=__karstAuditMesh.material, samples=[];
    // Synchronous software-render submissions + GPU finish. Not physical hardware FPS.
    for(let i=0;i<7;i++){let begin=performance.now();d.renderer.render(d.scene,d.camera);gl.finish();const ms=performance.now()-begin;if(i>1)samples.push(ms)}
    return {samples, calls:d.renderer.info.render.calls,triangles:d.renderer.info.render.triangles,textures:d.renderer.info.memory.textures, glError:gl.getError(),
       texturesSrc:[m.map.image.src,m.normalMap.image.src,m.roughnessMap.image.src].map(v=>v.split('/').pop()),programs:d.renderer.info.programs.length,
       reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches, clipY: d.camera.position.y};
  });
  await p.evaluate(()=>{OzarkDive.st.yaw=0;OzarkDive.st.pitch=.9;OzarkDive.pos.set(0,-118,-445)});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.screenshot({path:evidence+'/'+version+'-'+profile+'-ceiling.jpg',type:'jpeg',quality:88,timeout:60000});
  assert.equal(exec.glError,0);assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(missing,[]);
  if(version==='after')assert.ok(exec.texturesSrc.every(s=>s.startsWith('ozark_karst_')));
  return{version,profile,w,h,mobile,low,bootMs,descendBy:y0-descendedY,touchHit,lightHit,lightToggled:motion.light!==lightBefore,geoHash,...probe,...exec,errors,shader,missing};
 }finally{await ctx.close()}
}
try{
 for(const c of cases.filter(c=>!process.env.PROFILE||process.env.PROFILE.split(',').includes(c[0]))){
  const b=await run(c,'before');console.log(JSON.stringify(b));
  const a=await run(c,'after');console.log(JSON.stringify(a));assert.equal(a.geoHash,b.geoHash,'cave visual geometry unchanged');
  results.push(b,a);await writeFile(evidence+'/report.json',JSON.stringify({cpu:os.cpus()[0]?.model,chromium:browser.version(),results},null,2)+'\n');
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
