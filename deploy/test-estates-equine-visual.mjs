// Actual local Estates browser, controlled paired screenshots and input smoke.
// APIs/websocket and external network blocked; no real ownership or economics.
// BASELINE_ASSET_DIR=<old floor assets> EVIDENCE_DIR=<output> node deploy/test-estates-equine-visual.mjs
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir,readFile } from 'node:fs/promises';
import { localServer,openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;assert.ok(baseline);
// RIDING_CONTROLS=1 isolates the mounted HUD and runs a real dismount instead of the longer pose studies.
const ridingControls=process.env.RIDING_CONTROLS==='1';
const surfacePass=process.env.SURFACE_PASS==='1';
const swapPass=process.env.SWAP_PASS==='1';
const out=resolve(process.env.EVIDENCE_DIR||'equine-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2]};
const opts={timeout:90000};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){
 const [width,height,mobile,dpr]=profiles[profile];
 for(const version of process.env.VERSION?[process.env.VERSION]:process.env.REVERSE==='1'?['after','before']:['before','after']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.NORMAL_MOTION==='1'?'no-preference':'reduce',serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(90000);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)|Skinned humans unavailable/i.test(m.text()))warnings.push(m.text().slice(0,500));});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp|gz)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
   await ctx.addInitScript(()=>{let n=0x118aab;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);});
   await page.routeWebSocket('**/*',ws=>ws.close());
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/ws'))return route.abort();
    const f=u.pathname.split('/').at(-1);
    if(swapPass&&f==='estate-equine-baseline.js')return route.fulfill({contentType:'text/javascript',body:await readFile(resolve(baseline,'estate-equine.js'),'utf8')});
    if(f==='estates.js'){
     let s=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor',f),'utf8');
     const raf='  requestAnimationFrame(loop);';assert.ok(s.includes(raf));s=s.replace(raf,'  if(!window.__freezeEstate)requestAnimationFrame(loop);');
     s+='\nwindow.__estateVisual={THREE,step:loop,touch:()=>({...touchMove}),sun,scene,camera,renderer,walk,pets,beat,driveWagon};';
     return route.fulfill({contentType:'text/javascript',body:s});
    }
    if(version==='before'&&surfacePass&&f==='estate-equine.js')return route.fulfill({contentType:'text/javascript',body:await readFile(resolve(baseline,f),'utf8')});
    if(version==='before'&&['estate-horses.js','estate-world.js','estates.css','estates.html','truth-ave-humans.js'].includes(f))return route.fulfill({contentType:f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'text/javascript',body:await readFile(resolve(baseline,f),'utf8')});
    return route.continue();
   });
   const t0=Date.now();await page.goto(origin+'/casino-floor/estates.html?at=kc&flat&noimagery&sky=day&wx=clear'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',...opts});await page.waitForFunction(()=>window.Estates&&window.__estateVisual,null,opts);
   const readyMs=Date.now()-t0;
   const layout=await page.evaluate(()=>{const r=Estates.renderer,gl=r.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');return {gpu:ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'unknown',canvas:[r.domElement.width,r.domElement.height],estateCount:Object.keys(Estates.estates).length,breeds:Estates.estates.kc.horses.map(h=>h.userData.breed)};});
   // Select local deed via existing menu (not a real/remote charge).
   const claim=page.locator('button',{hasText:'Claim the deed'}).first();await claim.click();
   await page.waitForFunction(()=>Estates.st.mode==='estate',null,opts);
   // Dismiss the real chapter UI before testing stable and movement.
   await page.locator('#es-story-go').click();
   await page.evaluate(()=>{const b=Estates.estates.kc;Estates.me.x=b.e.x+100;Estates.me.z=b.e.z+60;Estates.me.yaw=0;Estates.me.camYaw=0;Estates.openStable();});
   const horse=page.locator('#es-horses button',{hasText:'Quarter Horse'});assert.equal(await horse.count(),1);await horse[mobile?'tap':'click']();await page.waitForFunction(()=>Estates.me.horse?.userData.breed==='quarter',null,opts);
   if(ridingControls){
    await page.waitForFunction(()=>!document.querySelector('#es-prompt').hidden);
    const report=await page.evaluate(()=>{
     const visible={};
     for(const sel of ['#es-where','#es-gps','#es-farm','#es-toast','#es-help','#es-credit','.bb-kcsky','#es-prompt','#es-gallop','.sx8']){
      const e=document.querySelector(sel);
      if(!e||!e.checkVisibility({visibilityProperty:true}))continue;
      const {x,y,width,height}=e.getBoundingClientRect();
      visible[sel]={x,y,width,height};
     }
     const overlaps=[];
     for(const [name,a] of Object.entries(visible))for(const [other,b] of Object.entries(visible)){
      if(name<other&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y)overlaps.push([name,other]);
     }
     return {visible,overlaps,hint:document.querySelector('#es-toast').textContent};
    });
    await page.screenshot({path:out+'/'+version+'-'+profile+'-mount.jpg',type:'jpeg',quality:84,...opts});
    console.log(JSON.stringify({profile,version,layout,report,readyMs}));
    if(version==='after'){
     assert.deepEqual(report.overlaps,[]);
     assert.doesNotMatch(report.hint,/land is real/);
     assert.ok(report.visible['#es-toast']);
     if(mobile){
      assert.doesNotMatch(report.hint,/Shift|E to/);
      const btn=page.getByRole('button',{name:'Gallop',exact:true});
      const rect=report.visible['#es-gallop'];
      assert.ok(rect.width>=44&&rect.height>=44&&rect.x>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height);
      await btn.tap();
      assert.equal(await btn.getAttribute('aria-pressed'),'true');
      await page.evaluate(()=>dispatchEvent(new Event('blur')));
      assert.equal(await btn.getAttribute('aria-pressed'),'false');
      await btn.tap();
      assert.equal(await btn.getAttribute('aria-pressed'),'true');
     }else{
      assert.equal(await page.locator('#es-gallop').isVisible(),false);
      await page.keyboard.down('Shift');
     }
    }
   }
   const rigLoaded=await page.evaluate(async()=>{const m=Estates.me.mesh;return m.userData.humanReady?!!(await m.userData.humanReady):false;});
   // Move with real DOM input. Permissions and gameplay remain local.
   const p0=await page.evaluate(()=>[Estates.me.x,Estates.me.z]);
   if(mobile){
    // Wait for the mount prompt to settle before finding an unobstructed
    // canvas point. It moves during the first frame after selecting a horse.
    await page.waitForTimeout(1000);
    const cdp=await ctx.newCDPSession(page);
    const point=await page.evaluate(()=>{const canvas=Estates.renderer.domElement;for(const fy of [.36,.45,.55,.65,.80,.88])for(const fx of [.08,.15,.24,.35]){const x=innerWidth*fx,y=innerHeight*fy;if(document.elementFromPoint(x,y)===canvas&&document.elementFromPoint(x,y-66)===canvas)return {x,y};}return null;});if(!point){console.error(await page.evaluate(()=>[.1,.2,.3,.4,.5,.6,.7,.8,.9].map(y=>[y,...[.08,.24,.45,.70].map(x=>{const e=document.elementFromPoint(innerWidth*x,innerHeight*y);return e?.tagName+'#'+e?.id+'.'+e?.className;})])));await page.screenshot({path:out+'/'+version+'-'+profile+'-blocked.jpg',type:'jpeg',quality:85,...opts});}assert.ok(point,'left canvas available');
    const {x,y}=point;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await page.waitForTimeout(150);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-66,id:1}]});
    await page.waitForFunction(p=>Math.hypot(Estates.me.x-p[0],Estates.me.z-p[1])>.2,p0,{timeout:20000});
    await cdp.send('Input.dispatchTouchEvent',{type:version==='after'?'touchCancel':'touchEnd',touchPoints:[]});
    if(version==='after')assert.deepEqual(await page.evaluate(()=>__estateVisual.touch()),{x:0,y:0});
    await cdp.detach();
   }else{
    await page.keyboard.down('KeyW');await page.waitForFunction(p=>Math.hypot(Estates.me.x-p[0],Estates.me.z-p[1])>.2,p0,opts);await page.keyboard.up('KeyW');
   }
   const moved=await page.evaluate(p=>Math.hypot(Estates.me.x-p[0],Estates.me.z-p[1]),p0);
   assert.ok(moved>.2);
   await page.screenshot({path:out+'/'+version+'-'+profile+'-hud.jpg',type:'jpeg',quality:83,...opts});
   if(ridingControls){
    if(version==='after'){
     if(mobile)assert.equal(await page.locator('#es-gallop').getAttribute('aria-pressed'),'false','touch cancel releases gallop');
     else await page.keyboard.up('Shift');
    }
    if(version==='after'){
     // A DOM-only check missed the horse disappearing behind the state fallback.
     // Compare identical camera/pose pixels against a reference with only that
     // distant plane hidden. Alternate the old and new geometry in one JS task.
     const depth=await page.evaluate(()=>{
      const {scene,camera,renderer:r,THREE}=__estateVisual;
      const h=Estates.me.horse,gl=r.getContext();
      const c=h.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1.5,0)).project(camera);
      const x=Math.round((1+c.x)*gl.drawingBufferWidth/2)-12;
      const y=Math.round((1+c.y)*gl.drawingBufferHeight/2)-12;
      const plane=scene.children.find(o=>o.geometry?.parameters?.width===900000);
      const original=plane.geometry,old=new THREE.PlaneGeometry(900000,520000);
      const result={x,y,geometries:r.info.memory.geometries,textures:r.info.memory.textures,quad:[],grid:[]};
      const pixels=new Uint8Array(24*24*4);
      function draw(){
       const start=performance.now();
       r.render(scene,camera);
       gl.readPixels(x,y,24,24,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       return performance.now()-start;
      }
      try{
       plane.visible=false;draw();
       const reference=pixels.slice();
       plane.visible=true;
       for(let i=0;i<6;i++)for(const k of i%2?['grid','quad']:['quad','grid']){
        plane.geometry=k==='grid'?original:old;
        const ms=draw();
        let changed=0;
        for(let p=0;p<pixels.length;p+=4)if(Math.abs(pixels[p]-reference[p])+Math.abs(pixels[p+1]-reference[p+1])+Math.abs(pixels[p+2]-reference[p+2])>24)changed++;
        if(i)result[k].push({ms,changed,calls:r.info.render.calls,triangles:r.info.render.triangles});
       }
       return result;
      }finally{plane.visible=true;plane.geometry=original;old.dispose();r.render(scene,camera);}
     });
     console.log(JSON.stringify({profile,depth}));
     assert.ok(depth.x>=0&&depth.y>=0&&depth.x+24<=layout.canvas[0]&&depth.y+24<=layout.canvas[1]);
     assert.ok(depth.grid.every(m=>m.changed<30),'rider patch matches unobstructed reference');
     assert.equal(depth.grid[0].calls,depth.quad[0].calls);
    }
    if(mobile)await page.locator('#es-prompt').tap();
    else await page.keyboard.press('KeyE');
    await page.waitForFunction(()=>!Estates.me.horse);
    assert.equal(await page.locator('#es-gallop').isVisible(),false);
    assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(warnings,[]);
    console.log(JSON.stringify({profile,version,moved,rigLoaded,dismount:true,errors,missing,warnings}));
    continue;
   }
   await page.evaluate(()=>{window.__freezeEstate=true;return new Promise(r=>requestAnimationFrame(r));});
   // Compare the identical player/horse breed in the actual ranch renderer.
   const studies={};
   async function capture(name,speed,phase){
    const row=await page.evaluate(({speed,phase,surfacePass})=>{
     const E=Estates,{THREE,step,walk}=__estateVisual,b=E.estates.kc,h=E.me.horse;
     const p=E.me; let j=0;for(const other of b.horses){if(other===h)continue;other.position.set(83+(j%3)*4,0,27+Math.floor(j/3)*4);other.rotation.y=.8;j++;}p.x=b.e.x+112;p.z=b.e.z+58;p.camYaw=p.yaw=0;p.speed=speed;E.st.t=phase;
     if(surfacePass&&h.userData.equine){h.userData.phase=.19;h.userData.lastT=phase;}
     // Exercise ordinary mounted rendering with deterministic time and no input.
     walk(0);E.camera.position.set(p.x+4.6,E.ground(p.x,p.z)+1.85,p.z+2.7);E.camera.lookAt(p.x,E.ground(p.x,p.z)+1.46,p.z+.22);
     E.scene.updateMatrixWorld(true);
     // Hide UI only for the controlled side view.
     for(const el of document.body.children)if(el.id!=='stage')el.style.visibility='hidden';
     const r=E.renderer,gl=r.getContext(),pix=new Uint8Array(surfacePass?4:r.domElement.width*r.domElement.height*4),samples=[];
     for(let i=0;i<9;i++){const t=performance.now();r.render(E.scene,E.camera);gl.finish();if(surfacePass)gl.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);else gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pix);if(i>=2)samples.push(performance.now()-t);}
     const median=[...samples].sort((a,b)=>a-b)[Math.floor(samples.length/2)];const rig=p.mesh.userData.rig,wp=o=>o.getWorldPosition(new THREE.Vector3()).toArray(),hips=wp(rig.hips),knees=rig.legs.map(l=>wp(l.knee)),ankles=rig.legs.map(l=>wp(l.ankle));
     const legNames=h.userData.shape?.legs.map(l=>[l.upper,l.middle,l.lower,l.foot].map(i=>wp(h.userData.bones[i])))??null;
     const skin=h.getObjectByName('equine-body'),attr=skin?.geometry.attributes.surfaceRoughness,weights=skin?.geometry.attributes.skinWeight;let mixed=0,invalid=0;for(let j=0;j<(weights?.count??0);j++){const w=weights.getX(j),v=weights.getY(j);if(w>0&&v>0)mixed++;if(!Number.isFinite(w+v)||Math.abs(w+v-1)>1e-5)invalid++;}const surface=attr?{count:attr.count,classes:[...new Set(attr.array)].sort((a,b)=>a-b),mixed,invalid}:null;
     const horseMetrics={drawables:0,triangles:0};h.traverseVisible(o=>{if(o.isMesh){horseMetrics.drawables++;horseMetrics.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});return {median,samples,surface,horseMetrics,render:{...r.info.render},memory:{...r.info.memory},hips,knees,ankles,hoofJoints:legNames,horse:wp(h),saddle:!!h.userData.tack?.saddle.visible,rig:!!rig.body,playerPos:[p.x,p.z]};
    },{speed,phase,surfacePass});
    await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86,...opts});return row;
   }
   studies.idle=await capture('idle',0,10);
   studies.trot=await capture('trot',6,10.08);
   studies.gallop=await capture('gallop',14,10.16);
   if(surfacePass){
    // Close-up of the same actual animal/lighting, after the fixed gait shots.
    // This isolates visible surface and joint details without changing gameplay.
    await page.evaluate(()=>{
     const E=Estates, h=E.me.horse, p=E.me; p.speed=0; E.st.t=10.24;
     __estateVisual.walk(0); E.camera.position.set(p.x+2.7,E.ground(p.x,p.z)+1.2,p.z+.6);
     E.camera.lookAt(p.x,E.ground(p.x,p.z)+1.05,p.z+.25); E.renderer.render(E.scene,E.camera);
    });
    await page.screenshot({path:out+'/'+version+'-'+profile+'-close.jpg',type:'jpeg',quality:90,...opts});
    if(version==='after'){const d=studies.idle.surface;assert.ok(d&&d.classes.length>=6&&d.mixed>100&&d.invalid===0,'normalized continuous skin and PBR classes');}
   }
   if(version==='after'){
    assert.ok(studies.idle.saddle&&studies.gallop.saddle);
    const i=studies.idle;assert.ok(Math.abs(i.hips[1]-i.horse[1]-1.98)<.2,'pelvis rests on saddle');
    assert.ok(i.ankles[0][0]<i.horse[0]-.32&&i.ankles[1][0]>i.horse[0]+.32,'boots straddle horse');
    assert.ok(i.knees.every(k=>k[2]>i.horse[2]+.1),'knees forward');
    assert.ok(i.hoofJoints.every(j=>Math.abs(j[3][1]-i.horse[1]-.135*.98)<.04),'idle planted hooves');
    assert.notDeepEqual(studies.trot.hoofJoints,studies.gallop.hoofJoints);
   }
   if(swapPass&&version==='after'){
    const swaps=await page.evaluate(async({mobile})=>{
     const E=Estates,{THREE}=__estateVisual;
     const base=await import('./estate-equine-baseline.js'), {BREEDS}=await import('./estate-horses.js');
     const h=E.me.horse,p=E.me,r=E.renderer,gl=r.getContext(),pix=new Uint8Array(4);
     p.speed=0;E.st.t=20;h.userData.phase=.19;h.userData.lastT=20;__estateVisual.walk(0);
     E.camera.position.set(p.x+4.6,E.ground(p.x,p.z)+1.85,p.z+2.7);
     E.camera.lookAt(p.x,E.ground(p.x,p.z)+1.46,p.z+.22);E.scene.updateMatrixWorld(true);
     const entries=[],cache=new Map();
     E.scene.traverse(o=>{
      if(!o.isSkinnedMesh||!['equine-body','equine-body-low'].includes(o.name))return;
      const breed=o.parent.parent.userData.breed,b=BREEDS[breed];
      if(!b)throw Error('missing breed for equine comparison');
      const key=o.geometry.uuid;
      if(!cache.has(key)){
       const low=o.name==='equine-body-low'||mobile;
       const ref=base.createEquine(breed,b,{low});
       const old=ref.getObjectByName('equine-body');
       cache.set(key,{geometry:old.geometry,material:old.material});
       base.releaseEquine(ref);
      }
      const b0=cache.get(key);
      entries.push({o,before:b0,after:{geometry:o.geometry,material:o.material}});
     });
     const renderVersion=version=>{
      for(const x of entries){x.o.geometry=x[version].geometry;x.o.material=x[version].material;}
      const ts=performance.now();r.render(E.scene,E.camera);gl.finish();
      gl.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
      return {ms:performance.now()-ts,triangles:r.info.render.triangles,calls:r.info.render.calls};
     };
     // Warm both shader variants and alternate balanced order in one frozen scene.
     for(const v of ['before','after','after','before'])renderVersion(v);
     const samples=[];for(let i=0;i<6;i++)for(const v of (i%2?['after','before','before','after']:['before','after','after','before'])){
      samples.push({version:v,...renderVersion(v)});
     }
     for(const x of entries){x.o.geometry=x.after.geometry;x.o.material=x.after.material;}
     return {samples,swapped:entries.length,geometryPairs:cache.size};
    },{mobile});
    assert.ok(swaps.swapped>=8);for(const v of ['before','after'])assert.equal(swaps.samples.filter(s=>s.version===v).length,12);
    assert.ok(swaps.samples.filter(s=>s.version==='after').every(s=>s.triangles<swaps.samples.find(x=>x.version==='before').triangles));
    assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
    console.log(JSON.stringify({profile,version,swapProbe:swaps,errors,warnings,missing}));
    continue; // dedicated same-scene performance probe; complete interaction gate is separate
   }
   // Capture other actual stable animals and verify patrol seated pose.
   const herd=await page.evaluate(()=>{
    const {THREE}=__estateVisual,E=Estates,b=E.estates.kc,base=b.e,types=b.horses;
    let j=0;for(const h of types){if(h===E.me.horse)continue;h.position.set(118+(j%3)*2.8,0,60+Math.floor(j/3)*3.1);h.rotation.y=-.68;j++;}
    E.camera.position.set(base.x+128,5.9,base.z+69);E.camera.lookAt(base.x+120,1.1,base.z+63);E.renderer.render(E.scene,E.camera);
    const officer=E.beat.units[0],r=officer?.userData.rider?.userData.rig;
    return {count:types.length,officer:!!r,officerSaddled:!!officer?.userData.horse.userData.tack?.saddle.visible,officerHips:r?.hips.position.y??null};
   });
   await page.screenshot({path:out+'/'+version+'-'+profile+'-herd.jpg',type:'jpeg',quality:86,...opts});
   assert.equal(herd.count,8);assert.ok(herd.officer);if(version==='after')assert.ok(herd.officerSaddled);
   const dismounted=await page.evaluate(()=>{const E=Estates,h=E.me.horse;E.dismount();E.simulateGround(.1);return {horse:!!E.me.horse,saddle:!!h.userData.tack?.saddle.visible,hips:E.me.mesh.userData.rig.hips.position.y,legSpread:E.me.mesh.userData.rig.legs.map(l=>l.hip.rotation.z)};});
   assert.equal(dismounted.horse,false);if(version==='after'){assert.equal(dismounted.saddle,false);assert.ok(dismounted.legSpread.every(v=>Math.abs(v)<.01));}
   await page.evaluate(()=>{for(const el of document.body.children)el.style.visibility='';Estates.openStable();});
   const wagonBtn=page.locator('#es-missions button',{hasText:'HAY RUN'});await wagonBtn[mobile?'tap':'click']();
   const wagon=await page.evaluate(()=>{
    const E=Estates,w=E.st.wagon;E.keys.add('KeyW');E.simulateGround(.7);E.keys.delete('KeyW');
    const r=E.me.mesh.userData.rig,seat=w.g.userData.bench.clone().applyEuler(w.g.rotation).add(w.g.position);
    E.scene.updateMatrixWorld(true);const pelvis=r.hips.getWorldPosition(new __estateVisual.THREE.Vector3());
    return {team:w.g.userData.horses.length,wheels:w.g.userData.wheels.length,speed:w.v,seatY:seat.y,pelvisY:pelvis.y,mission:E.mission.def.kind};
   });assert.equal(wagon.team,2);assert.equal(wagon.wheels,4);assert.ok(wagon.speed>0);if(version==='after')assert.ok(Math.abs(wagon.pelvisY-wagon.seatY)<.20);
   await page.keyboard.press('KeyE');assert.equal(await page.evaluate(()=>!!Estates.st.wagon),false);
   await page.evaluate(()=>{Estates.openStable();});
   await page.locator('#es-pets button',{hasText:'Bring'}).first()[mobile?'tap':'click']();
   const pets=await page.evaluate(()=>{Estates.simulateGround(.1);const n=Estates.st.pets.length;Estates.setPets(false);return n;});assert.equal(pets,2);
   assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
   console.log(JSON.stringify({profile,version,readyMs,layout,moved,rigLoaded,studies,herd,dismounted,wagon,pets,errors,warnings,missing}));
  }finally{await ctx.close();}
 }
}}finally{await browser.close();await new Promise(r=>server.close(r));}
