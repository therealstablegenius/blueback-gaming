// Offline rendering regression: actual built Ozark assets, a synthetic local origin,
// no HTTP server, no external requests, no music, no live account or save.
// Run after build:casino, with prior built ozark-dive.js in BASELINE_ASSET_DIR.
import assert from 'node:assert/strict';
import {resolve,basename} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;
assert.ok(baseline,'BASELINE_ASSET_DIR required');
const out=resolve(process.env.EVIDENCE_DIR||'ozark-particles-evidence');
await mkdir(out,{recursive:true});
const assets=resolve('dist-casino/casino-floor');
const origin='http://localhost:41111';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles=[['desktop',960,640,false,'no-preference'],['mobile',390,844,true,'reduce'],['landscape',568,320,true,'reduce']];
const all=[];
const header={'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; media-src 'none'; frame-src 'none'; worker-src 'self' blob:"};
try{
 for(const [profile,width,height,mobile,motion] of profiles){
  if(process.env.PROFILE&&profile!==process.env.PROFILE)continue;
  for(const version of ['before','after']){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,serviceWorkers:'block'});
   try{
    const page=await ctx.newPage(),errors=[],shaders=[],external=[],missing=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/WebGLProgram|GL_INVALID|shader error/i.test(m.text()))shaders.push(m.text().slice(0,500));});
    await page.routeWebSocket('**/*',w=>w.close());
    await page.addInitScript(()=>{let s=8272509;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;window.AudioContext=undefined;window.webkitAudioContext=undefined;Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true});Object.defineProperty(HTMLCanvasElement.prototype,'requestPointerLock',{value(){return Promise.resolve();},configurable:true});window.__freezeOzark=true;});
    await page.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin!==origin){external.push(u.origin);return route.abort();}
     if(u.pathname==='/casino/me')return route.fulfill({status:401,body:'{}',contentType:'application/json'});
     if(!u.pathname.startsWith('/casino-floor/'))return route.abort();
     const f=basename(u.pathname),rel=u.pathname.slice('/casino-floor/'.length);if(!/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(rel))return route.abort();
     if(f==='ozark-dive.html'){
      // Drop only separately owned injected radio; mute audio APIs in test above.
      const html=(await readFile(resolve(assets,f),'utf8')).replace(/<script[^>]+src="[^"]*sexchun8\.js"[^>]*><\/script>/g,'');
      return route.fulfill({body:html,contentType:'text/html',headers:header});
     }
     if(f==='ozark-dive.js'){
      let js=await readFile(resolve(version==='before'?baseline:assets,f),'utf8');
      assert.ok(js.includes('function loop(now) {\n  requestAnimationFrame(loop);'));
      js=js.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if(!window.__freezeOzark)requestAnimationFrame(loop);');
      // Test-only hook in the actual module; does not alter shipping globals.
      js+='\nwindow.__ozParticles={THREE,renderer,scene,camera,st,pos,vel,keys,swim,hud,snow,snowPos,snowGeo,bubbles,bubPos,bubV,bubGeo,siltCloud,siltPos,siltLife,siltGeo,motion,surfU,causticU,step:()=>loop(last+1000/60),get diver(){return diver}};';
      return route.fulfill({body:js,contentType:'text/javascript'});
     }
     try{const body=await readFile(resolve(assets,rel));const type=f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.json')?'application/json':f.endsWith('.webp')?'image/webp':'application/octet-stream';return route.fulfill({body,contentType:type});}
     catch{missing.push(f);return route.fulfill({status:404,body:''});}
    });
    const start=performance.now();
    await page.goto(origin+'/casino-floor/ozark-dive.html?quality=low',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.__ozParticles,{},{timeout:60000});
    const readyMs=performance.now()-start;
    // Actual scene starts (real handlers), then freeze-frame fixture for exact positions.
    await page.getByRole('button',{name:'DIVE ▸',exact:true}).click({timeout:60000});
    assert.equal(await page.evaluate(()=>__ozParticles.st.phase),'dive');
    const input=await page.evaluate(()=>{const z=__ozParticles;z.st.breathT=100;return {y:z.pos.y,gas:z.diver.gasL};});
    if(mobile){
     const b=page.getByRole('button',{name:'Swim down'}),r=await b.boundingBox(),sess=await ctx.newCDPSession(page);
     assert.ok(r.width>=44&&r.height>=44);
     await sess.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
     assert.ok(await page.evaluate(()=>__ozParticles.keys.has('KeyC')));
     await page.evaluate(()=>{const z=__ozParticles;for(let i=0;i<10;i++)z.swim(1/30);});
     await sess.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
     assert.equal(await page.evaluate(()=>__ozParticles.keys.has('KeyC')),false);
     await page.getByRole('button',{name:'Dive light'}).tap();
    }else{
     await page.keyboard.down('c');assert.ok(await page.evaluate(()=>__ozParticles.keys.has('KeyC')));
     await page.evaluate(()=>{const z=__ozParticles;for(let i=0;i<10;i++)z.swim(1/30);});
     await page.keyboard.up('c');assert.equal(await page.evaluate(()=>__ozParticles.keys.has('KeyC')),false);
     await page.keyboard.press('f');
    }
    const afterInput=await page.evaluate(()=>{const z=__ozParticles;return {y:z.pos.y,gas:z.diver.gasL,light:z.st.light};});
    assert.ok(afterInput.y<input.y);assert.equal(afterInput.light,true);
    const setup=await page.evaluate(()=>{
     const z=__ozParticles,r=z.renderer,gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
     z.st.phase='visual-fixture';z.st.t=42;
     // Keep HUD visible; eliminate transient toast/card from paired screenshots.
     for(const id of ['dv-card','dv-toast','dv-caption'])document.getElementById(id).hidden=true;
     const count=[0,0,0];[z.snow,z.bubbles,z.siltCloud].forEach((o,i)=>o.onBeforeRender=()=>count[i]++);
     z.fixture={count,versions:()=>[z.snowGeo,z.bubGeo,z.siltGeo].map(g=>g.attributes.position.version)};
     return {viewport:[innerWidth,innerHeight],buffer:[r.domElement.width,r.domElement.height],gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',reduced:z.motion.matches,overflow:[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight],controls:[...document.querySelectorAll('.dv-touch button')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return [b.dataset.k,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];})};
    });
    assert.ok(!setup.overflow.some(Boolean));assert.ok(setup.controls.every(c=>c[1]>=44&&c[2]>=44&&c[3]));
    const step=async (name,p,active,repeat=1)=>page.evaluate(({name,p,active,repeat})=>{
     const z=__ozParticles,r=z.renderer,gl=r.getContext();z.pos.set(...p);z.st.yaw=0;z.st.pitch=0;z.st.t=42;z.st.light=true;
     // Empty pools or deterministic visible test particles, without gameplay RNG.
     z.bubPos.fill(9999);z.bubV.fill(.6);z.siltPos.fill(9999);z.siltLife.fill(0);
     for(let i=0;i<active;i++){const a=i*3,dx=(i%6-2.5)*.23,dy=Math.floor(i/6)*.11+.1;z.bubPos.set([p[0]+dx,p[1]+dy,p[2]-2.2-i*.013],a);z.siltPos.set([p[0]+dx*.9,p[1]-.65+dy,p[2]-3.2-i*.013],a);z.siltLife[i]=4;}
     const count=z.fixture.count;count.fill(0);const old=z.fixture.versions(); const samples=[];
     for(let i=0;i<repeat;i++){const t=performance.now();z.step();gl.finish();samples.push(performance.now()-t);}
     let within=0;for(let i=0;i<z.snowPos.length;i+=3)if([0,1,2].every(a=>Math.abs(z.snowPos[i+a]-p[a])<=15.0001))within++;
     return {name,draws:[...count],uploads:z.fixture.versions().map((v,i)=>v-old[i]),within,repeat,samples,points:r.info.render.points,calls:r.info.render.calls,triangles:r.info.render.triangles,geometry:r.info.memory.geometries,textures:r.info.memory.textures,buffer:[r.domElement.width,r.domElement.height],visible:[z.snow.visible,z.bubbles.visible,z.siltCloud.visible],bounds:[z.snowGeo,z.bubGeo,z.siltGeo].map(g=>g.boundingSphere?g.boundingSphere.center.toArray():null),waveTime:z.surfU.uTime.value};
    },{name,p,active,repeat});
    // First surface establishes old render bounds; then actual distant views.
    const surface=await step('surface',[37,.2,241],0,4);
    await page.screenshot({path:resolve(out,version+'-'+profile+'-surface.jpg'),type:'jpeg',quality:85});
    const shallow=await step('shallow',[30,-6,100],24,3);
    await page.screenshot({path:resolve(out,version+'-'+profile+'-shallow.jpg'),type:'jpeg',quality:85});
    const cave=await step('cave',[0,-121,-480],24,3);
    await page.screenshot({path:resolve(out,version+'-'+profile+'-cave.jpg'),type:'jpeg',quality:85});
    // Empty pool relocation without updating previously seeded GPU arrays in this test;
    // visibility gate prevents stale rendered particles in the candidate.
    const idle=await step('idle',[0,-121,-480],0,4);
    if(version==='after'){
     assert.deepEqual(surface.uploads,[0,0,0]);assert.deepEqual(surface.draws,[0,0,0]);
     for(const a of [shallow,cave]){assert.equal(a.within,1600);assert.deepEqual(a.draws,[a.repeat,a.repeat,a.repeat]);assert.ok(a.points>=2240);}
     assert.deepEqual(idle.draws.slice(1),[0,0]);assert.deepEqual(idle.uploads.slice(1),[0,0]);
     if(motion==='reduce'){assert.equal(cave.waveTime,0);assert.equal(idle.uploads[0],0);}
    }
    assert.deepEqual(errors,[]);assert.deepEqual(shaders,[]);assert.deepEqual(external,[]);assert.deepEqual(missing,[]);
    const result={profile,version,browser:browser.version(),readyMs,input,afterInput,setup,surface,shallow,cave,idle,errors,shaders,external,missing};
    all.push(result);console.log(JSON.stringify(result));
   }finally{await ctx.close();}
  }
  const [a,b]=all.slice(-2);assert.deepEqual(a.input,b.input);assert.deepEqual(a.afterInput,b.afterInput);
 }
}finally{await writeFile(resolve(out,'results.json'),JSON.stringify(all,null,2));await browser.close();}
