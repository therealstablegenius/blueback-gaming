// Paired actual built-app test. All network access except fixture assets blocked.
// Production gameplay state is never mutated; scripted poses only in local fixture.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=resolve(process.env.BASELINE_ASSET_DIR||'../london-bridge-base');
const out=resolve(process.env.EVIDENCE_DIR||'../london-bridge-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles={desktop:[960,540,false,false],mobile:[390,844,true,false],landscape:[568,320,true,false],low:[960,540,false,true]};
const rows=[];const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
try{for(const profile of (process.env.PROFILES||'desktop,mobile,low').split(',')){
 const [width,height,mobile,low]=profiles[profile],pairs=[];
 try{for(const version of (process.env.VERSIONS||'before,after').split(',')){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],shader=[],missing=[];page.setDefaultTimeout(120000);
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',profile,version,e.message);});page.on('console',m=>{if(/WebGLProgram|shader error|GL_INVALID|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,300));});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|jpg|png|webp|glb|gz)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
  await ctx.addInitScript(()=>{let n=7529;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);window.__bbTime='2026-12-23T12:00:00Z';});
  await page.routeWebSocket('**/*',s=>s.close());
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();
    const f=u.pathname.split('/').at(-1);
    if(f==='london-landmarks.js'&&version==='before')return route.fulfill({path:resolve(base,f),contentType:'text/javascript'});
    if(f==='truth-ave.js'){
      let s=await readFile(resolve('dist-casino/casino-floor',f),'utf8');
      s=s.replace('requestAnimationFrame(animate);','if(!window.__bridgeFreeze) requestAnimationFrame(animate);');
      s+='\nwindow.__bridgeLab={draw,animate};';
      return route.fulfill({contentType:'text/javascript',body:s});
    }
    return route.continue();
  });
  const start=Date.now();
  await page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0&london-assets=0'+(low?'&quality=low':'')+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TruthAve&&TruthAve.atlas.osmStatus!=='pending'&&!document.getElementById('btn-start').disabled); console.log('BOOT',profile,version);
  const readyMs=Date.now()-start;
  await page.locator('#btn-start').click();await page.waitForFunction(()=>TruthAve.state.phase==='running'&&TruthAve.core.tick>0);
  const snap=()=>page.evaluate(()=>{const t=TruthAve;return {position:[t.core.x,t.core.y,t.core.z],task:t.state.taskIndex,health:t.state.health,credits:t.save.afk,osm:t.atlas.osmStatus,roads:t.atlas.roadSegments,colliders:t.atlas.colliders.map(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.maxY,c.tag]),bridgeDecks:t.atlas.bridgeDecks,warders:t.stl?.warders?.length};});
  const initial=await snap();
  if(mobile){
    const b=await page.locator('#stick').boundingBox(),cdp=await ctx.newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height*.8;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.25,[initial.position[0],initial.position[2]],{timeout:40000}).catch(()=>{});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  }else{await page.keyboard.down('KeyS');try{await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.25,[initial.position[0],initial.position[2]],{timeout:40000});}finally{await page.keyboard.up('KeyS');}}
  const moved=await snap();const metres=Math.hypot(moved.position[0]-initial.position[0],moved.position[2]-initial.position[2]);
  assert.ok(metres>.2,'movement '+profile+' '+version+' '+metres);
  const beforePause=await snap();
  if(mobile){await page.locator('#touch [data-t=more]').click();await page.locator('#touch [data-t=pause]').click();}else await page.keyboard.press('KeyP');
  await page.waitForFunction(()=>TruthAve.state.paused);const paused=await snap();await page.waitForTimeout(250);assert.deepEqual((await snap()).position,paused.position);
  await page.locator('#btn-resume').click();await page.waitForFunction(()=>!TruthAve.state.paused);
  // Hold actual game scene and rendering resolution. Test-only deterministic camera, no live mutation.
  await page.evaluate(()=>{window.__bridgeFreeze=true;TruthAve.state.paused=true;});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const setup=await page.evaluate(async()=>{
    const t=TruthAve; t.renderer.setPixelRatio(1);t.renderer.setSize(innerWidth,innerHeight);t.composer?.setPixelRatio?.(1);t.composer?.setSize(innerWidth,innerHeight);
    t.applyLight(true,new Date('2026-12-23T12:00:00Z'));t.scene.fog.color.copy(t.cityLook.frame(t.camera,0));
    for(const id of ['hud','combat-hud','center-ui','touch','voice-caption','event-toast','bb-chat-btn','live-feeds','osm-credit','ez-nav']){const el=document.getElementById(id);if(el)el.style.visibility='hidden';}
    document.querySelectorAll('.bb-build').forEach(e=>e.style.visibility='hidden');
    const {sourceLondonCrossings,sourceLondonFootbridges}=await import('/casino-floor/london-crossings.js');
    const m=([lon,lat])=>t.atlas.latLonToMeters(lat,lon);
    const passages=sourceLondonCrossings.filter(r=>[153173956,153173957].includes(r[0])).map(r=>m(r[3][0]));
    const bx=(passages[0].x+passages[1].x)/2,bz=(passages[0].z+passages[1].z)/2;
    const segment=(rows,name)=>rows.filter(r=>r[1]===name).flatMap(r=>r[3].slice(1).map((p,i)=>[m(r[3][i]),m(p),r[2]])).sort((a,b)=>Math.hypot(b[0].x-b[1].x,b[0].z-b[1].z)-Math.hypot(a[0].x-a[1].x,a[0].z-a[1].z))[0];
    const rail=segment(sourceLondonFootbridges,'MILLENNIUM BRIDGE'),west=segment(sourceLondonCrossings,'WESTMINSTER BRIDGE');
    const views={tower:[bx-100,29,bz-45,bx,28,bz],towerClose:[passages[0].x-45,16,passages[0].z-25,passages[0].x,26,passages[0].z]};
    for(const [name,[a,b,w]] of [['footbridge',rail],['westminster',west]]){
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2,dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
      views[name]=[x-dx/L*11,2.9,z-dz/L*11,x+dz/L*w/2+dx/L*13,1.4,z-dx/L*w/2+dz/L*13];
    }
    const R=t.renderer,G=R.getContext(),e=G.getExtension('WEBGL_debug_renderer_info');
    const details=t.atlas.worldGroup.children.filter(o=>o.name.startsWith('london-source-')||o.name.startsWith('london-tower-bridge-')).map(o=>({name:o.name,count:o.count,finite:o.instanceMatrix.array.every(Number.isFinite)}));
    return {views,details,gpu:e?G.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',resolution:[R.domElement.width,R.domElement.height],composer:!!t.composer,coarse:matchMedia('(pointer: coarse)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
  });
  if(version==='after'&&profile==='desktop'){assert(setup.details.length>10);assert(setup.details.every(x=>x.finite));}else assert.equal(setup.details.length,0);
  const record={profile,version,readyMs,metres,initial:{osm:initial.osm,task:initial.task,credits:initial.credits,health:initial.health,warders:initial.warders,roads:initial.roads.length,roadHash:hash(initial.roads),colliderCount:initial.colliders.length,colliderHash:hash(initial.colliders),deckCount:initial.bridgeDecks.length,deckHash:hash(initial.bridgeDecks)},setup,poses:{},errors,shader,missing};
  assert.equal(initial.task,beforePause.task);assert.equal(initial.credits,beforePause.credits);pairs.push({ctx,page,record});rows.push(record);
  console.log('READY',profile,version,JSON.stringify({readyMs,metres,setup:{...setup,details:setup.details.length},initial:record.initial}));
 } 
 for(const name of (process.env.POSES||'tower,towerClose,footbridge,westminster').split(',')){
  for(const p of pairs)await p.page.evaluate(v=>{const t=TruthAve;t.camera.position.set(...v.slice(0,3));t.camera.lookAt(...v.slice(3));t.camera.fov=59;t.camera.updateProjectionMatrix();t.scene.fog.color.copy(t.cityLook.frame(t.camera,0));},p.record.setup.views[name]);
  async function draw(p,screenshot=false){
    const a=await p.page.evaluate(()=>{const t=TruthAve,r=t.renderer,g=r.getContext(),px=new Uint8Array(4);r.info.autoReset=false;r.info.reset();const start=performance.now();__bridgeLab.draw();g.finish();g.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return {ms:performance.now()-start,calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures};});
    if(screenshot)await p.page.screenshot({path:out+'/'+p.record.version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:88,timeout:120000});
    return a;
  }
  for(const p of pairs){await draw(p);await draw(p,true);p.record.poses[name]=[];}
  for(let i=0;i<(Number(process.env.SAMPLES)||5);i++)for(const p of i%2?pairs.slice().reverse():pairs)p.record.poses[name].push(await draw(p));
  console.log('POSE',profile,name,JSON.stringify(pairs.map(p=>({version:p.record.version,probe:p.record.poses[name]}))));
  await writeFile(out+'/results.json',JSON.stringify(rows,null,2));
 }
 for(const p of pairs){assert.deepEqual(p.record.errors,[]);assert.deepEqual(p.record.shader,[]);assert.deepEqual(p.record.missing,[]);}
 if(pairs.length===2)assert.deepEqual(pairs[0].record.initial,pairs[1].record.initial,'route/collider/initial state parity');
 }finally{for(const p of pairs)await p.ctx.close();}
}}finally{await browser.close();server.close();await writeFile(out+'/results.json',JSON.stringify(rows,null,2));}
