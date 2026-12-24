// Matched actual-build browser scene, test-only deterministic clock and manual
// frame hook injected identically into both versions. Production code untouched.
// No external services, real accounts, gambling or actual audio verification.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'),base=resolve(process.env.BASELINE_ASSET_DIR||'../oracle-parent-assets'),out=resolve(process.env.EVIDENCE_DIR||'../oracle-hall-results');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm','.svg':'image/svg+xml','.mp4':'video/mp4'};
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/'))throw Error('path');const body=await readFile(p);res.writeHead(200,{'content-type':types[extname(p)]||'application/octet-stream'});res.end(body);}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profiles={desktop:[960,640,false,1,false],mobile:[390,844,true,1,true],landscape:[568,320,true,1,true],low:[960,640,false,1,true]};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const entries=[];
try{
for(const profile of (process.env.PROFILES||'desktop,mobile,landscape,low').split(',')){
 const contexts=[];
 try{
 for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const [width,height,mobile,dpr,still]=profiles[profile];
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,reducedMotion:still?'reduce':'no-preference',serviceWorkers:'block'});
 const p=await ctx.newPage(), errors=[], shaders=[], failed=[], http=[];p.setDefaultTimeout(120000);
 await ctx.addInitScript(()=>{let seed=5604;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);window.__oracleSkipRender=false;window.__oracleFixedResolution=true;window.__cameraRequests=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__cameraRequests++;return Promise.reject(Error('Camera forbidden'));};});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shaders.push(m.text());});p.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url());});p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))http.push([r.status(),new URL(r.url()).pathname]);});
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);
  if(u.origin!==origin)return r.abort();
  if(u.pathname==='/casino-floor/'||u.pathname==='/casino-floor')return r.fulfill({contentType:'text/html',body:await readFile(resolve(root,'casino-floor/index.html'))});
  if(file==='walk.js'){
    let js=await readFile(resolve(version==='before'?base:resolve(root,'casino-floor'),'walk.js'),'utf8');
    js=js.replace('requestAnimationFrame(animate);','/* test-only manual frames */');
    js=js.replace(/tuneQuality\((dt|raw)\); gpuBudget/,'if(!window.__oracleFixedResolution)tuneQuality($1); gpuBudget');
    js=js.replace('if (composer) composer.render(dt); else renderer.render(scene, camera);','if (!window.__oracleSkipRender) {if (composer) composer.render(dt); else renderer.render(scene, camera); }');
    js=js.replace('animate();\n  pendingJump();',`clock.getDelta=()=>{const d=window.__oracleTestDelta??.016;clock.elapsedTime+=d;return d;}; window.__oracleTest={ frame:animate, get hall(){return hall;}, get hallGroup(){return hallGroup;}, get player(){return player;}, get composer(){return composer;}, get sound(){return soundOn;}, get hunt(){return hunt;}, get presence(){return presence;}, get mode(){return mode;}, get keys(){return keys;}, get moveHeld(){return moveHeld;}, get chess(){return chess;}, get world(){return world;}, get sanctum(){return sanctum;}, aim:(x,y)=>pick(new THREE.Vector2(x,y)), click:(x,y)=>clickAt(new THREE.Vector2(x,y)), collision:collideWorld }; animate(); pendingJump();`);
    return r.fulfill({contentType:'text/javascript',body:js});
  }
  if(version==='before'&&file==='casino-hall.js'&&!u.searchParams.has('candidate'))return r.fulfill({contentType:'text/javascript',body:await readFile(resolve(base,file))});
  return r.continue();
 });
 const t0=Date.now();await p.goto(origin+'/casino-floor/'+(profile==='low'?'?quality=low':'')+'#/walk',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__oracleTest&&window.Axiom0Walk?.debug.renderer?.domElement?.width>0,{},{timeout:120000});
 const readyMs=Date.now()-t0;
 const data=await p.evaluate(()=>{const {renderer:r}=Axiom0Walk.debug,gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return {buffer:[r.domElement.width,r.domElement.height],renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null,composer:!!__oracleTest.composer};});
 const fixtures=await p.evaluate(()=>{const h=__oracleTest.hallGroup;
  const old=h.children.filter(o=>o.isGroup&&o.children.some(c=>c.geometry?.type==='OctahedronGeometry')&&o.children.some(c=>c.geometry?.type==='TorusGeometry'));
  const newer=h.children.filter(o=>o.name==='Oracle Art Deco chandelier');
  const stats=arr=>{const geos=new Set(), mats=new Set();let meshes=0,triangles=0;for(const p of arr)p.traverse(o=>{if(!o.isMesh)return;meshes++;geos.add(o.geometry);mats.add(o.material);triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);});return {objects:arr.length,meshes,triangles,geometries:geos.size,materials:mats.size,poses:arr.map(o=>[...o.position.toArray(),o.scale.x])};};
  const oldB=h.children.filter(o=>o.isMesh&&o.geometry?.type==='CylinderGeometry'&&Math.abs(o.position.z+43.6)<.0001&&o.position.y>2);
  const newB=h.children.filter(o=>o.name.startsWith('Oracle back bar '));
  const port=h=>h.map(x=>[x.userData.href,x.userData.name,...x.position.toArray(),...x.scale.toArray()]);
  return {fixtures:stats(newer.length?newer:old),bottles:stats(newB.length?newB:oldB),bottleBodies:newB.length?newB.filter(o=>o.name.endsWith('glass')).reduce((a,b)=>a+b.count,0):oldB.length,
    bottlePositions:(newB.length?newB.filter(o=>o.name.endsWith('glass')).flatMap(o=>Array.from({length:o.count},(_,i)=>Array.from(o.instanceMatrix.array.slice(i*16+12,i*16+15)))):oldB.map(o=>o.position.toArray())).map(v=>v.map(n=>Math.round(n*1000))).sort(),portals:port(__oracleTest.hall.portals),bounds:__oracleTest.hallGroup.position.toArray()};
 });
 assert.equal(fixtures.fixtures.objects,6);assert.equal(fixtures.bottleBodies,78);assert.equal(fixtures.portals.length,16);
 const rec={profile,version,readyMs,...data,fixture:fixtures,views:{},errors,shaders,failed,http};
 contexts.push({ctx,p,rec});
 }
 if(process.env.SWAP_ONLY){
  assert.equal(contexts.length,1);const {p,rec}=contexts[0];assert.equal(rec.version,'before');
  await p.evaluate(async()=>{const {THREE}=Axiom0Walk.debug,h=__oracleTest.hallGroup;
    const old=h.children.filter(o=>(o.isGroup&&o.children.some(c=>c.geometry?.type==='OctahedronGeometry')&&o.children.some(c=>c.geometry?.type==='TorusGeometry'))||(o.isMesh&&o.geometry?.type==='CylinderGeometry'&&Math.abs(o.position.z+43.6)<.0001&&o.position.y>2));
    const module=await import('./casino-hall.js?candidate=1');const detached=new THREE.Group();module.buildCasinoHall(detached,{atlas:new THREE.Texture()});
    const replacement=detached.children.filter(o=>o.name==='Oracle Art Deco chandelier'||o.name.startsWith('Oracle back bar '));
    for(const o of replacement){h.add(o);o.visible=false;}
    window.__oracleSwap={old,replacement,version(v){for(const o of old)o.visible=v==='before';for(const o of replacement)o.visible=v==='after';}};
  });
  const views=[['foyer',0,21,.28],['floor',-4,1,.32],['pit',0,-15,.28],['bar',0,-34,0],['outside',0,32,0]];
  const report={profile,buffer:rec.buffer,renderer:rec.renderer,views:{}};
  for(const [name,x,z,pitch] of views){
   await p.evaluate(([x,z,pitch])=>{const {THREE,renderer:r}=Axiom0Walk.debug,g=__oracleTest.hallGroup,v=g.localToWorld(new THREE.Vector3(x,1.7,z));Axiom0Walk.look([v.x,v.z],pitch,g.rotation.y);window.__oracleSkipRender=true;for(let i=0;i<20;i++)__oracleTest.frame();window.__oracleSkipRender=false;r.info.autoReset=false;},[x,z,pitch]);
   const one=version=>p.evaluate(version=>{const {renderer:r}=Axiom0Walk.debug,gl=r.getContext(),px=new Uint8Array(4);__oracleSwap.version(version);r.info.reset();const t=performance.now();__oracleTest.composer.render(.016);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return {ms:performance.now()-t,calls:r.info.render.calls,triangles:r.info.render.triangles};},version);
   for(const v of ['before','after','after','before'])await one(v);
   const m={before:[],after:[]};for(const v of ['before','after','after','before','after','before','before','after','before','after','after','before'])m[v].push(await one(v));
   report.views[name]=m;console.log(JSON.stringify({profile,name,before:m.before,after:m.after}));
  }
  assert.deepEqual(rec.errors,[]);assert.deepEqual(rec.shaders,[]);await writeFile(out+'/swap-'+profile+'.json',JSON.stringify(report,null,2));continue;
 }
 // Alternate exact pages and matched camera poses; one actual render context
 // per version, no frame loops running in background. Use the real composer.
 const poses=process.env.INTERACTION_ONLY?[]:process.env.PARITY_ONLY?[['foyer',0,21,0,.28],['bar',0,-34,0,0]]:[['foyer',0,21,0,.28],['floor',-4,1,0,.32],['pit',0,-15,0,.28],['bar',0,-34,0,0],['outside',0,32,0,0]];
 const pose=async(p,[,x,z,yaw,pitch])=>p.evaluate(([x,z,yaw,pitch])=>{const {THREE,renderer:r,camera:c}=Axiom0Walk.debug;const g=__oracleTest.hallGroup;const v=g.localToWorld(new THREE.Vector3(x,1.7,z));Axiom0Walk.look([v.x,v.z],pitch,yaw+g.rotation.y);window.__oracleSkipRender=true;for(let i=0;i<20;i++)__oracleTest.frame();window.__oracleSkipRender=false;c.updateMatrixWorld();r.info.autoReset=false;},[x,z,yaw,pitch]);
 const capture=async(p)=>p.evaluate(()=>{const {renderer:r,camera,scene}=Axiom0Walk.debug,gl=r.getContext(),px=new Uint8Array(4);r.info.reset();const t=performance.now();if(__oracleTest.composer)__oracleTest.composer.render(.016);else r.render(scene,camera);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return {ms:performance.now()-t,calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometries:r.info.memory.geometries,pixel:[...px],camera:camera.position.toArray()};});
 for(const v of poses){
  for(const {p,rec} of contexts){await pose(p,v);await capture(p);await capture(p);rec.views[v[0]]=[];}
  if(process.env.PARITY_ONLY){
   const data=[];
   for(const {p,rec} of contexts){await capture(p);data.push(await p.evaluate(()=>{const {renderer:r}=Axiom0Walk.debug,gl=r.getContext();const w=r.domElement.width,h=r.domElement.height,a=new Uint8Array(w*h*4);__oracleTest.composer.render(.016);gl.finish();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return {w,h,base64:btoa(s)};}));rec.views[v[0]].push(await capture(p));}
   const [a,b]=data.map(x=>Buffer.from(x.base64,'base64'));assert.equal(a.length,b.length);
   let channels=0,pixels=0,maxDelta=0;for(let i=0;i<a.length;i+=4){let hit=false;for(let j=0;j<4;j++){const d=Math.abs(a[i+j]-b[i+j]);if(d){channels++;hit=true;maxDelta=Math.max(maxDelta,d);}}if(hit)pixels++;}
   for(const {rec} of contexts){rec.views[v[0]][0].parity={channels,pixels,maxDelta,bytes:a.length};}
   console.log(JSON.stringify({profile,view:v[0],channels,pixels,maxDelta}));
   assert.equal(channels,0,'Low-tier framebuffer mismatch');
  } else for(let i=0;i<6;i++)for(const {p,rec} of (i%2?contexts.slice().reverse():contexts)){const x=await capture(p);rec.views[v[0]].push(x);}
  for(const {p,rec} of contexts){if(!process.env.TIMING_ONLY)await p.screenshot({path:out+'/'+rec.version+'-'+profile+'-'+v[0]+'.jpg',type:'jpeg',quality:90,timeout:120000});console.log(JSON.stringify({profile,version:rec.version,view:v[0],samples:rec.views[v[0]].map(x=>x.ms),calls:rec.views[v[0]][0].calls,triangles:rec.views[v[0]][0].triangles}));}
 }
 for(const {p,rec} of contexts){
  p.setDefaultTimeout(20000);
  const mobile=profiles[profile][2];
  async function panel(name,selector){
    if(!mobile||await p.locator(selector).isVisible())return;
    await p.locator('#ph-menu').click();
    await p.getByRole('button',{name,exact:true}).click();
    await p.locator(selector).waitFor({state:'visible'});
  }
  async function closePhone(){if(mobile&&await p.locator('#ph-away').isVisible())await p.locator('#ph-away').click();}
  // Actual UI controls, manual fixed simulation steps; no navigation into a bet.
  const step=(n=30)=>p.evaluate(n=>{window.__oracleSkipRender=true;for(let i=0;i<n;i++)__oracleTest.frame();window.__oracleSkipRender=false;},n);
  await panel('GO TO','[data-jump=hall]');await p.locator('[data-jump=hall]').click();await step();
  const layout=await p.evaluate(()=>{const c=document.querySelector('#walkStage').getBoundingClientRect();
    return ['#owLeave','#owSound','#owView','#owHelp','#owQuestion','#walkEnter','[data-jump=hall]','[data-move=forward]'].map(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {sel,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),inside:r.width===0||(r.left>=c.left-1&&r.right<=c.right+1&&r.top>=c.top-1&&r.bottom<=c.bottom+1)};});});
  const collision=await p.evaluate(async()=>{const {THREE}=Axiom0Walk.debug;const h=await import('./casino-hall.js');
    return [[0,24],[4,24],[0,-12],[8,-12],[-22,16],[0,-3.6],[0,-41.2]].map(([x,z])=>{const v=new THREE.Vector3(x+.01,1.7,z+.01);h.hallCollide(v);return v.toArray();});
  });
  const start=await p.evaluate(()=>__oracleTest.player.toArray());await closePhone();
  if(mobile){const b=p.locator('[data-move=forward]');assert(await b.isVisible());await b.dispatchEvent('pointerdown');await step(120);await b.dispatchEvent('pointercancel');}
  else{await p.keyboard.down('w');await step(120);await p.keyboard.up('w');}
  const end=await p.evaluate(()=>__oracleTest.player.toArray());assert(Math.hypot(end[0]-start[0],end[2]-start[2])>1);
  await step();
  const state=await p.evaluate(()=>({keys:__oracleTest.keys.w||false,held:__oracleTest.moveHeld.forward||false,mode:__oracleTest.mode.kind,inside:__oracleTest.hallGroup.worldToLocal(__oracleTest.player.clone()).toArray(),camera:window.__cameraRequests}));
  assert(!state.keys&&!state.held&&!state.camera);if(rec.version==='after'){assert(end[0]<start[0]-6);assert(state.inside[2]<24&&state.inside[2]>-44,JSON.stringify(state));}
  // All clickable hall surfaces have their existing exact href/name and position;
  // ray-test the four original cabinet volumes and the original table surfaces.
  const witnessed=await p.evaluate(()=>{const {THREE}=Axiom0Walk.debug;const ray=new THREE.Raycaster(); const portals=__oracleTest.hall.portals;return portals.map(o=>{o.updateWorldMatrix(true,false);const center=o.getWorldPosition(new THREE.Vector3()),rot=o.getWorldQuaternion(new THREE.Quaternion());const directions=[new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0),new THREE.Vector3(1,0,0)];const hit=directions.some(d=>{d.applyQuaternion(rot);ray.set(center.clone().addScaledVector(d,6),d.clone().negate());return ray.intersectObject(o,false).length>0;});return {name:o.userData.name,href:o.userData.href,hit};});});
  assert(witnessed.every(x=>x.hit));
  await panel('MENU','#owHelp');await p.locator('#owHelp').click();const help=await p.locator('#owHelp').getAttribute('aria-expanded');assert.equal(help,'true');if(mobile)await p.getByRole('button',{name:'Close help'}).click();else await p.locator('#owHelp').click();
  await panel('MENU','#owView');await p.locator('#owView').click();assert.equal(await p.evaluate(()=>__oracleTest.mode.kind),'orbit');await p.locator('#owView').click();
  // Existing live world data-hunt and Ezmerelda visible state; no real wager.
  await closePhone();await panel('DO','#owHuntBtn');await p.locator('#owHuntBtn').click();assert.match(await p.locator('#owHunt').innerText(),/0\/12/);
  await closePhone();await panel('TALK','#owQuestion');await p.locator('#owQuestion').fill('What is the city?');await p.locator('#owAsk button[type=submit]').click();await step();
  const reading=await p.locator('#owReading').innerText();assert.match(reading,/EZMERELDA|ORACLE/);
  const sound=await p.locator('#owSound').getAttribute('aria-pressed');
  await closePhone();await panel('MENU','#owSound');if(sound==='true')await p.locator('#owSound').click();await closePhone();
  
  const pacing=await p.evaluate(()=>{const {quality:q}=Axiom0Walk.debug;
    const initial=q.pr;window.__oracleSkipRender=true;window.__oracleFixedResolution=false;
    window.__oracleTestDelta=.5;for(let i=0;i<6;i++)__oracleTest.frame();
    const result={initial,pixelRatio:q.pr,fps:q.fps,telemetry:document.querySelector('#owTelemetry').textContent};
    if('skip' in q){document.dispatchEvent(new Event('visibilitychange'));window.__oracleTestDelta=9;__oracleTest.frame();result.afterResume={fps:q.fps,acc:q.acc,frames:q.frames,slow:q.slow};}
    window.__oracleTestDelta=.016;window.__oracleFixedResolution=true;window.__oracleSkipRender=false;return result;
  });
  if(rec.version==='after'){assert.equal(pacing.fps,2);assert(pacing.pixelRatio<pacing.initial);assert.equal(pacing.afterResume.frames,0);assert.equal(pacing.afterResume.acc,0);assert.match(pacing.telemetry,/^2 FPS/);}
  rec.interaction={layout,collision,start,end,state,witnessed,help,readingVisible:reading.length>0,soundAfterAsk:sound,soundAfter:await p.locator('#owSound').innerText(),mobile,pacing};
  assert.deepEqual(rec.errors,[]);assert.deepEqual(rec.shaders,[]);
  entries.push(rec);
 }
 if(contexts.length===2){let a=contexts[0].rec,b=contexts[1].rec;if(a.version==='after')[a,b]=[b,a];assert.deepEqual(a.fixture.fixtures.poses,b.fixture.fixtures.poses);assert.deepEqual(a.fixture.portals,b.fixture.portals);assert.deepEqual(a.fixture.bottlePositions,b.fixture.bottlePositions);if(profile!=='desktop'){assert.deepEqual(a.fixture.fixtures,b.fixture.fixtures);assert.deepEqual(a.fixture.bottles,b.fixture.bottles);}assert.deepEqual(a.interaction.layout,b.interaction.layout);assert.deepEqual(a.interaction.collision,b.interaction.collision);}
 await writeFile(out+'/results-'+profile+'.json',JSON.stringify(entries,null,2));
 } finally {for(const {ctx} of contexts)await ctx.close();}
}
}finally{await browser.close();server.close();}
