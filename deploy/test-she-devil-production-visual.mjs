// Paired production-built scenes, localhost only. Inputs are actual keyboard/touch;
// read-only renderer export and deterministic camera/phase for matched diagnostic
// screenshots, never shipped or used on production. No transactions or live API.
import {resolve} from 'node:path';
import {readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const before=process.env.BASELINE_ASSET_DIR;
if(!before) throw Error('BASELINE_ASSET_DIR must contain the original built she-devil.js/css/html');
const evidence=resolve(process.env.EVIDENCE_DIR||'she-devil-visual-evidence');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const cases=process.env.MISSION_SMOKE?[
 ['desktop-bike',640,360,false,2,'day','cloudy'],
 ['mobile-truck-small',320,568,true,3,'day','cloudy'],
 ['mobile-boat-landscape',844,390,true,4,'day','cloudy'],
]:[
 ['desktop-foot',960,540,false,0,'day','cloudy'],
 ['mobile-foot',390,844,true,0,'day','cloudy'],
 ['desktop-car-night',960,540,false,1,'night','clear'],
 ['mobile-plane',390,844,true,5,'night','clear'],
];
const paired=['she-devil.js','she-devil.css','she-devil.html','truth-ave-humans.js'];
async function run([profile,w,h,mobile,mission,sky,wx],version) {
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try {
  const p=await ctx.newPage(), errors=[], shader=[], missing=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text())) shader.push(m.text().slice(0,400))});
  p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=731992; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
    const f=u.pathname.split('/').pop();
    if(paired.includes(f)){
      let body=await readFile(resolve(version==='before'?before:'dist-casino/casino-floor',f),'utf8');
      if(f==='she-devil.js'){
        const trailer='window.SheDevil = {';
        assert.ok(body.includes(trailer),'instrumentation anchor');
        body=body.replace(trailer, 'window.SheDevil = { renderer, camera, scene, camPos, sky, ');
      }
      return r.fulfill({contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body});
    }
    return r.continue();
  });
  const t=Date.now(), url=origin+'/casino-floor/she-devil.html?mission='+mission+'&sky='+sky+'&wx='+wx;
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.SheDevil&&document.getElementById('sd-prologue').textContent.length>0,null,{timeout:30000});
  const readyMs=Date.now()-t; const tap=loc=>mobile?loc.tap({timeout:30000}):loc.click({timeout:30000});
  await p.screenshot({path:evidence+'/'+version+'-'+profile+'-intro.jpg',type:'jpeg',quality:87,timeout:60000});
  await tap(p.locator('#sd-go'));
  await p.waitForFunction(()=>SheDevil.run.phase==='card'&&SheDevil.W.group&&SheDevil.you.obj,null,{timeout:30000});
  const card=await p.locator('#sd-card-t').textContent();
  const snapshot=async()=>p.evaluate(()=>{
    const s=SheDevil,g=s.W.group,b=s.W.group.children.find(o=>o.isInstancedMesh),m=b.material,curbs=g.children.filter(o=>o.name.startsWith('sd-curb-'));
    const ext=s.renderer.getContext().getExtension('WEBGL_debug_renderer_info');
    const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
    const ids=['sd-street','sd-mission','sd-hexbox','sd-gps','sd-speed','sd-cap','sd-t-left','sd-t-right','sd-t-duck','sd-t-brake','sd-t-gas','sd-up','sd-down'];
    const boxes=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)]).filter(([id,e])=>!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).map(([id,e])=>[id,{r:rect(e),hit:(()=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return h===e||e.contains(h)})()}]));
    return{mission:s.run.mi,mode:s.you.mode,phase:s.run.phase,s:s.you.s,d:s.you.d,v:s.you.v,hex:s.run.hex,gemCount:s.run.gems,stars:s.run.stars,
      route:s.W.P.map(p=>p.toArray()),half:s.W.half,L:s.W.L,notes:s.W.noteS,buildings:b.count,matrices:Array.from(b.instanceMatrix.array),
      entities:s.ent.map(e=>[e.kind,e.s,e.d??null]),gems:s.gems.map(e=>[e.id,e.s,e.d,e.alt]),rings:s.W.rings.map(e=>[e.s,e.alt]),
      asset:{size:m.map.image.width,bump:m.bumpMap?.image.width||0,emissive:m.emissiveMap.image.width,curbs:curbs.map(o=>[o.name,o.geometry.attributes.position.count,o.geometry.index.count]),
        topUV: Array.from(b.geometry.attributes.normal.array).slice(24,36), colorSpace:m.map.colorSpace,bumpColorSpace:m.bumpMap?.colorSpace??null},
      camera:s.camera.position.toArray(), cameraRot:s.camera.rotation.toArray(), render:{...s.renderer.info.render},memory:{...s.renderer.info.memory},canvas:[s.renderer.domElement.width,s.renderer.domElement.height],
      gpu:ext?s.renderer.getContext().getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',boxes,document:[document.documentElement.scrollWidth,innerWidth],reduced:matchMedia('(prefers-reduced-motion: reduce)').matches, night:s.sky.state.night
    };
  });
  const initial=await snapshot();
  await tap(p.locator('#sd-card-go')); await p.waitForFunction(()=>SheDevil.run.phase==='play',null,{timeout:30000});
  // Actual keyboard or touchscreen held throttle, release after demonstrable progress.
  const startPlay=await snapshot();let inputError=null;
  if(mobile){
    const button=p.locator('#sd-t-gas'), r=await button.boundingBox();assert.ok(r,'gas visible');
    const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
    try{await p.waitForFunction(start=>SheDevil.you.s>start+.35,initial.s,{timeout:12000})}
    catch(e){inputError=String(e);if(version==='after')throw e;}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
  }else{
    await p.keyboard.down('KeyW');try{await p.waitForFunction(start=>SheDevil.you.s>start+.35,initial.s,{timeout:25000})}finally{await p.keyboard.up('KeyW')}
  }
  const moved=await snapshot();if(version==='after'||!mobile)assert.ok(moved.s>initial.s+.35);assert.equal(moved.phase,'play');
  let roadSamples=[];
  if(profile==='desktop-foot'){
    // Sustained physical keyboard input on the route. Pixel probes sample two
    // clear foreground strips at matched distance intervals, not a claimed FPS.
    await p.keyboard.down('KeyW');
    try{
      for(const k of [1,2,3,4,5]){
        await p.waitForFunction(start=>SheDevil.you.s>=start,moved.s+k,{timeout:20000});
        roadSamples.push(await p.evaluate(()=>{const s=SheDevil,g=s.renderer.getContext(),a=[];s.renderer.render(s.scene,s.camera);
          for(const v of [.28,.72]){const p=new Uint8Array(4);g.readPixels(Math.floor(g.drawingBufferWidth*v),Math.floor(g.drawingBufferHeight*.21),1,1,g.RGBA,g.UNSIGNED_BYTE,p);a.push(Array.from(p));}return{s:s.you.s,pixels:a};}));
      }
    }finally{await p.keyboard.up('KeyW')}
    await p.screenshot({path:evidence+'/'+version+'-'+profile+'-moving.jpg',type:'jpeg',quality:90,timeout:60000});
    if(version==='after')assert.ok(roadSamples.every(s=>s.pixels.every(([r,g,b])=>!(g>r*1.35&&g>b*1.35))),'no green surface in five foreground movement probes');
  }
  if(inputError)await p.screenshot({path:evidence+'/'+version+'-'+profile+'-blocked-touch.jpg',type:'jpeg',quality:90,timeout:60000});
  // Set a matched gameplay-camera spawn pose at rest after checking genuine input.
  // Phase is frozen solely in this local fixture; no story outcome or rewards.
  await p.evaluate(()=>{const s=SheDevil; s.run.phase='card';s.run.hex=0;Object.assign(s.you,{s:3,d:s.you.mode==='foot'||s.you.mode==='boat'?0:4,rel:0,v:0,h:0});});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.evaluate(()=>{const s=SheDevil,o=s.you.obj,back={foot:4.6,car:9,bike:6.5,truck:10,boat:14,plane:22}[s.you.mode],up={foot:2.4,car:3.4,bike:3,truck:4.2,boat:5.5,plane:7}[s.you.mode];s.camPos.set(o.position.x-Math.sin(o.rotation.y)*back,o.position.y+up,o.position.z-Math.cos(o.rotation.y)*back);s.camera.fov=62;s.camera.updateProjectionMatrix();});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const scene=await snapshot();
  const rig=await p.evaluate(()=>{const r=SheDevil.you.rider.userData.rig;let meshes=0,tri=0;SheDevil.you.rider.traverseVisible(o=>{if(o.isMesh){meshes++;tri+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});return {detailed:!!r.detailed,meshes,tri,height:r.hips.position.y,shoulders:r.arms.map(a=>a.sh.position.toArray()),joints:r.legs.map(a=>[a.hip.rotation.x,a.knee.rotation.x,a.ankle.rotation.x])}});
  await p.screenshot({path:evidence+'/'+version+'-'+profile+'-scene.jpg',type:'jpeg',quality:90,timeout:60000});
  // A close diagnostic camera (not gameplay), driven by the same rig.
  if(mission===0){
    await p.evaluate(()=>{const s=SheDevil,o=s.you.obj;s.camPos.set(o.position.x+Math.sin(o.rotation.y)*2.6,o.position.y+1.6,o.position.z+Math.cos(o.rotation.y)*2.6); s.camera.fov=42;s.camera.position.copy(s.camPos);s.camera.lookAt(o.position.x,1,o.position.z);s.camera.updateProjectionMatrix();});
    // render on paused requestAnimationFrame by using the renderer directly
    await p.evaluate(()=>{const s=SheDevil,o=s.you.obj,c=s.camera;c.position.set(o.position.x+Math.sin(o.rotation.y)*3.1,o.position.y+1.3,o.position.z+Math.cos(o.rotation.y)*3.1);c.lookAt(o.position.x,1.03,o.position.z);c.fov=43;c.updateProjectionMatrix();s.renderer.render(s.scene,c);});
    // Export actual framebuffer immediately, before the normal loop resets camera.
    const data=await p.evaluate(()=>{const s=SheDevil,o=s.you.obj,c=s.camera;c.position.set(o.position.x+Math.sin(o.rotation.y)*3.1,o.position.y+1.3,o.position.z+Math.cos(o.rotation.y)*3.1);c.lookAt(o.position.x,1.03,o.position.z);c.fov=43;c.updateProjectionMatrix();s.renderer.render(s.scene,c);return s.renderer.domElement.toDataURL('image/jpeg',.90);});
    const {writeFile}=await import('node:fs/promises');await writeFile(evidence+'/'+version+'-'+profile+'-character.jpg',Buffer.from(data.split(',')[1],'base64'));
    await p.evaluate(()=>{const s=SheDevil,o=s.you.obj;s.camPos.set(o.position.x-Math.sin(o.rotation.y)*4.6,o.position.y+2.4,o.position.z-Math.cos(o.rotation.y)*4.6);s.camera.fov=62;s.camera.updateProjectionMatrix();});
  }
  // Optional fixed-resolution synchronized render probe; no mutation on live route.
  // Software GL finish measures this synthetic render loop, not presented FPS.
  const fixed=process.env.FIXED_RENDER?await p.evaluate(readback=>{
    const s=SheDevil,r=s.renderer,gl=r.getContext(),old=r.info.autoReset;
    r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);
    r.info.autoReset=false;
    const pixels=readback?new Uint8Array(r.domElement.width*r.domElement.height*4):null;
    const draw=()=>{r.info.reset();r.render(s.scene,s.camera);gl.finish();if(pixels)gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);};
    try{
      for(let i=0;i<2;i++)draw();
      const vals=[];let render;
      for(let i=0;i<(readback?11:7);i++){const a=performance.now();draw();vals.push(performance.now()-a);render={...r.info.render};}
      const sorted=vals.slice().sort((a,b)=>a-b);
      return{canvas:[r.domElement.width,r.domElement.height],samples:vals,median:sorted[(sorted.length-1)/2],max:sorted.at(-1),readback,checksum:pixels?pixels.reduce((a,b)=>(a+b)>>>0,0):null,render};
    }finally{r.info.autoReset=old;}
  },process.env.FIXED_READBACK==='1'):null;
  if(fixed){assert.deepEqual(fixed.canvas,[w,h]);if(fixed.readback)assert.ok(fixed.checksum>0);}
  const cad=await p.evaluate(()=>new Promise(r=>{let a=[],prev;function f(n){if(prev!==undefined)a.push(n-prev);prev=n;if(a.length>=12)r(a);else requestAnimationFrame(f)}requestAnimationFrame(f)}));
  cad.sort((a,b)=>a-b);
  assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(missing,[]);
  if(version==='after'){
    assert.ok(rig.detailed,'original enhanced figure');
    assert.ok(rig.meshes>0&&rig.tri>0);
    assert.equal(scene.asset.size,mobile?256:512);assert.equal(scene.asset.bump,0);
    assert.equal(scene.asset.curbs.length,mission===4||mission===5?0:2);
    assert.equal(scene.asset.colorSpace,'srgb');assert.equal(scene.asset.bumpColorSpace,null);
    assert.equal(scene.document[0],scene.document[1]);
    if(mobile){
      for(const id of ['sd-t-left','sd-t-right','sd-t-duck','sd-t-brake','sd-t-gas',...(mission===5?['sd-up','sd-down']:[])]){
        const b=moved.boxes[id];assert.ok(b?.hit,id+' center hit-test');assert.ok(b.r[2]>=44&&b.r[3]>=44,id+' target size');assert.ok(b.r[0]>=0&&b.r[1]>=0&&b.r[0]+b.r[2]<=w&&b.r[1]+b.r[3]<=h,id+' inside viewport');
      }
      const overlap=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
      for(const a of ['sd-street','sd-mission','sd-hexbox'])assert.ok(overlap(moved.boxes[a].r,moved.boxes['sd-gps'].r)<1,a+' GPS overlap');
      assert.ok(overlap(moved.boxes['sd-hexbox'].r,moved.boxes['sd-mission'].r)<1,'mission/hex overlap');
    }
  }
  let fight=null;
  if(process.env.MISSION_SMOKE&&mission===3&&version==='after'){
    await p.evaluate(()=>SheDevil.startFight()); await p.waitForFunction(()=>SheDevil.run.phase==='fight'&&SheDevil.F.on);
    fight=await p.evaluate(()=>{const ids=['sd-f-back','sd-f-in','sd-f-block','sd-f-jab','sd-f-hook'];return ids.map(id=>{const el=document.getElementById(id),r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{id,w:r.width,h:r.height,x:r.x,y:r.y,hit:hit===el||el.contains(hit),aria:el.closest('[aria-hidden=true]')!==null}})});
    for(const b of fight)assert.ok(b.hit&&b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.x+b.w<=w&&b.y+b.h<=h&&!b.aria,b.id+' fight target');
    await p.screenshot({path:evidence+'/'+version+'-'+profile+'-fight.jpg',type:'jpeg',quality:88,timeout:60000});
    // Hold the existing block button, confirm active input then release.
    const r=await p.locator('#sd-f-block').boundingBox(),cdp=await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
    try{await p.waitForFunction(()=>SheDevil.F.block,null,{timeout:10000})}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(()=>!SheDevil.F.block,null,{timeout:10000});await cdp.detach()}
  }
  const slim=o=>({...o,route:digest(o.route),matrices:digest(o.matrices),notes:digest(o.notes)});
  return{profile,version,readyMs,card,fight,rig,roadSamples,inputPassed:moved.s>initial.s+.35,inputError,startPlay:slim(startPlay),initial:slim(initial),moved:slim(moved),scene:slim(scene),fixed,cadence:{median:(cad[5]+cad[6])/2,p95:cad[11],intervals:cad},errors,shader,missing};
 }finally{await ctx.close()}
}
try{
 for(const c of cases){
  if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==c[0])continue;
  let a,b;
  for(const version of (process.env.MISSION_SMOKE?['after']:['before','after'])){
    if(process.env.VISUAL_VERSION&&process.env.VISUAL_VERSION!==version)continue;
    try{const r=await run(c,version); if(version==='before')a=r;else b=r;console.log(JSON.stringify(r))}
    catch(e){console.error(JSON.stringify({profile:c[0],version,error:String(e),stack:e.stack}));process.exitCode=1}
  }
  if(a&&b){for(const k of ['mission','mode','route','half','L','notes','buildings','matrices','entities','gems','rings','gemCount','stars','canvas'])assert.deepEqual(b.initial[k],a.initial[k],k)}
 }
}finally{await browser.close();server.close()}
