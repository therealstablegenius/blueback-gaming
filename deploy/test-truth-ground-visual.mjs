// Offline local visual/interaction fixture. No production URLs, sessions, or economy actions.
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseline = process.env.BASELINE_ASSET_DIR;
if (!baseline) throw Error('Set BASELINE_ASSET_DIR to prior built truth-ave-atlas.js and truth-ave-realism.js');
const out = resolve(process.env.EVIDENCE_DIR || 'truth-visual-evidence');
await mkdir(out, { recursive: true });
const server = localServer(new MachineCore(openStore()), { assetsDir: resolve('dist-casino') });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-setuid-sandbox'] });
const variants = ['truth-ave-atlas.js','truth-ave-realism.js'];
const digest = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');
async function run(profile, version, viewport, mobile, low, city='kc') {
  const ctx=await browser.newContext({ viewport, deviceScaleFactor:1, isMobile:mobile, hasTouch:mobile, reducedMotion:'reduce',serviceWorkers:'block'});
  try {
    const page=await ctx.newPage(), errors=[], shaderErrors=[], failedAssets=[];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shaderErrors.push(m.text().slice(0,400))});
    page.on('response',r=>{if(new URL(r.url()).origin===origin&&r.status()>=400&&/\.(js|css|glb|webp)$/.test(new URL(r.url()).pathname))failedAssets.push(r.status()+' '+new URL(r.url()).pathname)});
    await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T14:48:00Z'});
    if(version==='before')for(const file of variants)await page.route('**/casino-floor/'+file,r=>r.fulfill({path:resolve(baseline,file),contentType:'text/javascript'}));
    await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();return r.fallback()});
    const path='/casino-floor/truth-ave.html?osm=0'+(low?'&quality=low':'')+(mobile?'&touch=1':'')+(city!=='kc'?'&city='+city:'');
    const t0=Date.now();
    await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>window.TruthAve&&!document.getElementById('btn-start').disabled,null,{timeout:120000});
    const readyMs=Date.now()-t0;
    // Storefront models resolve asynchronously and insert the existing collision
    // descriptors in load-completion order; compare the sorted multiset.
    await page.evaluate(()=>Promise.all((TruthAve.storefronts||[]).map(l=>l.ready)));
    if(mobile)await page.locator('#btn-start').tap();else await page.locator('#btn-start').click();
    await page.waitForFunction(()=>TruthAve.state.phase==='running'&&TruthAve.core.tick>0,null,{timeout:60000});
    const stats=()=>page.evaluate(()=>{
      const ta=TruthAve, a=ta.atlas, g=a.worldGroup.children.find(o=>o.material===a.mats.parkGrass);
      const gl=ta.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
      const tex=t=>t?{width:t.image.width,height:t.image.height,mips:t.generateMipmaps,repeat:t.repeat.toArray(),colorSpace:t.colorSpace}:null;
      return {city:ta.city,atlas:a.osmStatus,phase:ta.state.phase,paused:ta.state.paused,weather:a.weatherState.source,light:ta.state.lightPhase,task:ta.state.taskIndex,position:[ta.core.x,ta.core.y,ta.core.z],camera:ta.camera.position.toArray(),gps:document.getElementById('hud-gps').textContent,tick:ta.core.tick,viewport:[innerWidth,innerHeight],canvas:[ta.renderer.domElement.width,ta.renderer.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,colliders:a.colliders.map(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.maxY,c.tag]),roads:a.roadSegments,ground:{position:g.position.toArray(),vertices:g.geometry.attributes.position.count,triangles:g.geometry.index.count/3,map:tex(g.material.map),normalMap:tex(g.material.normalMap),vertexColors:g.material.vertexColors,roughness:g.material.roughness,metalness:g.material.metalness,walk:!!a.worldGroup.getObjectByName('home-concrete-walk')},textures:ta.renderer.info.memory.textures,geometries:ta.renderer.info.memory.geometries,overflow:document.documentElement.scrollWidth>innerWidth};
    });
    // Fixed visible camera composition at the original spawn, then a more
    // downward inspection of the terrain. No player teleport / rule changes.
    await page.evaluate(()=>TruthAve.look(0,-.05));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const initial=await stats();
    await page.screenshot({path:out+'/'+version+'-'+profile+'.jpg',type:'jpeg',quality:86,timeout:60000});
    await page.evaluate(()=>TruthAve.look(0,-.36));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await page.screenshot({path:out+'/'+version+'-'+profile+'-ground.jpg',type:'jpeg',quality:86,timeout:60000});
    // Repeat at the same downward angle after another frame, retaining the real HUD.
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    await page.screenshot({path:out+'/'+version+'-'+profile+'-detail.jpg',type:'jpeg',quality:86,timeout:60000});
    const cadence=await page.evaluate(()=>new Promise(r=>{let prev=performance.now(),d=[];function f(now){d.push(now-prev);prev=now;if(d.length>=12)r(d.slice(1));else requestAnimationFrame(f)}requestAnimationFrame(f)}));
    cadence.sort((a,b)=>a-b);
    await page.evaluate(()=>TruthAve.look(0,-.05));
    const pre=await stats();
    if(mobile){
      const stick=page.locator('#stick');await stick.waitFor();
      const q=await stick.boundingBox();
      const x=q.x+q.width/2,y=q.y+q.height*.18;
      const cdp=await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      try {await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.7,[pre.position[0],pre.position[2]],{timeout:30000})}
      finally {await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    }else {
      await page.keyboard.down('KeyW');
      try {await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.7,[pre.position[0],pre.position[2]],{timeout:30000})}
      finally {await page.keyboard.up('KeyW')}
    }
    const moved=await stats();
    assert.equal(moved.task,initial.task);
    if(mobile){await page.locator('#touch [data-t=more]').tap();await page.locator('#touch [data-t=pause]').tap();}else await page.keyboard.press('KeyP');
    await page.waitForFunction(()=>TruthAve.state.paused,null,{timeout:15000});
    await page.locator('#btn-resume').click();
    await page.waitForFunction(()=>!TruthAve.state.paused,null,{timeout:15000});
    await page.screenshot({path:out+'/'+version+'-'+profile+'-moved.jpg',type:'jpeg',quality:86,timeout:60000});
    assert.equal(initial.atlas,'offline');assert.equal(initial.reduced,true);
    assert.equal(initial.overflow,false);
    assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);assert.deepEqual(failedAssets,[]);
    const summarize=s=>({...s,colliders:s.colliders.length,roads:s.roads.length,colliderHash:digest(s.colliders.map(c=>JSON.stringify(c)).sort()),roadHash:digest(s.roads)});
    return {profile,version,readyMs,initial:summarize(initial),moved:summarize(moved),movement:Math.hypot(pre.position[0]-moved.position[0],pre.position[2]-moved.position[2]),frameMs:{median:cadence[5],p95:cadence[10],intervals:cadence},errors,shaderErrors,failedAssets};
  }finally{await ctx.close()}
}
try{
 for(const [profile,viewport,mobile,low,city] of [['desktop',{width:960,height:540},false,false,'kc'],['mobile',{width:390,height:844},true,true,'kc'],['london-low',{width:960,height:540},false,true,'ldn']]){
   if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==profile)continue;
   try{
    const a=await run(profile,'before',viewport,mobile,low,city);console.log(JSON.stringify(a));
    const b=await run(profile,'after',viewport,mobile,low,city);console.log(JSON.stringify(b));
    assert.equal(a.initial.colliderHash,b.initial.colliderHash,'collider bounds unchanged');
    assert.equal(a.initial.roadHash,b.initial.roadHash,'road graph unchanged');
    assert.deepEqual(a.initial.position,b.initial.position,'spawn unchanged');
    assert.deepEqual(a.initial.ground.position,b.initial.ground.position);
    if(city==='kc'){
      assert.equal(b.initial.ground.map.width,low?256:512);
      assert.equal(b.initial.ground.normalMap?.width??null,low?null:512);
      assert.equal(b.initial.ground.walk,true);
    } else assert.deepEqual(a.initial.ground,b.initial.ground,'non-KC terrain unchanged');
   }catch(e){console.error(JSON.stringify({profile,error:String(e),stack:e.stack}));process.exitCode=1}
 }
}finally{await browser.close();server.close()}
