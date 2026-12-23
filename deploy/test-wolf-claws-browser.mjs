/** Local, isolated, deterministic fixture only. Reconstructs the exact old paw geometry and material
 * within the same running game scene. No production calls, real wallets or network players.
 * npm run build:casino && PLAYWRIGHT_MODULE=... CHROMIUM_EXECUTABLE_PATH=... node deploy/test-wolf-claws-browser.mjs
 */
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.env.EVIDENCE_DIR||'wolf-claws-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report=[];
const views=[['ldn-desktop','ldn',1280,720,false,'no-preference'],['ldn-mobile','ldn',390,844,true,'reduce'],['dxb-desktop','dxb',1024,576,false,'no-preference'],['kc-desktop','kc',1024,576,false,'no-preference']];
try{
 for(const [name,city,width,height,mobile,reducedMotion] of views.filter(v=>!process.env.VIEW_FILTER||v[0].includes(process.env.VIEW_FILTER))){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion,serviceWorkers:'block'});
  try {
   const page=await ctx.newPage(),errors=[],shader=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'){const t=m.text();if(/WebGL|shader|VALIDATE_STATUS|GL_INVALID/i.test(t))shader.push(t);else if(!/Failed to load resource|net::ERR|WebSocket connection/i.test(t))errors.push(t);}});
   await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};window.__bbTime='2026-12-21T22:00:00Z';});
   await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin!==origin||u.pathname.startsWith('/api/')?r.abort():r.continue();});
   await page.goto(origin+'/casino-floor/truth-ave.html?city='+city+'&osm=0&quality=low'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.TruthAve&&!document.getElementById('btn-start').disabled,null,{timeout:180000});
   if(mobile)await page.locator('#btn-start').tap();else await page.locator('#btn-start').click();
   await page.waitForFunction(()=>TruthAve.state.phase==='running'&&TruthAve.core.tick>0,null,{timeout:90000});
   console.log("Booted",name);const row={name,city,width,height,mobile,reducedMotion};
   const before=await page.evaluate(()=>({x:TruthAve.core.x,z:TruthAve.core.z,tick:TruthAve.core.tick,paused:TruthAve.state.paused,nightmare:!!TruthAve.nightmare}));
   if(before.paused) await page.locator('#btn-resume').click();
   if(!mobile){
    await page.keyboard.down('KeyW');await page.waitForTimeout(550);await page.keyboard.up('KeyW');
    row.movement=await page.evaluate(b=>Math.hypot(TruthAve.core.x-b.x,TruthAve.core.z-b.z),before);
    assert.ok(row.movement>.001,'real desktop movement accepted');
   } else {
    const box=await page.locator('#stick').boundingBox();
    assert.ok(box&&box.width>0&&box.height>0);
    const cdp=await ctx.newCDPSession(page);
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-box.height*.32}]});
    await page.waitForTimeout(650);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    row.movement=await page.evaluate(b=>Math.hypot(TruthAve.core.x-b.x,TruthAve.core.z-b.z),before);
    assert.ok(row.movement>.001,'real touch-stick movement accepted');
   }
   if(city==='kc'){assert.equal(before.nightmare,false);row.errors=errors;row.shader=shader;assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);report.push(row);console.log(JSON.stringify(row));continue;}
   assert.ok(before.nightmare);
   assert.equal(await page.evaluate(()=>TruthAve.nightmare.claws.visible),false);
   // Supply rage in fixture only; real KeyF / touch button executes unchanged game rule.
   await page.evaluate(()=>TruthAve.nightmare.lycan.gain(100));
   if(mobile)await page.locator('#touch [data-t=wolf]').tap();else await page.keyboard.press('KeyF');
   await page.waitForFunction(()=>TruthAve.nightmare.lycan.on&&TruthAve.nightmare.claws.visible,null,{timeout:15000});
   row.pose=await page.evaluate(()=>{
    const n=TruthAve.nightmare;let meshes=0;n.claws.traverse(o=>{if(o.isMesh)meshes++;});return {visible:n.claws.visible,meshCount:meshes,body:document.body.classList.contains('wolf'),x:n.claws.children.map(h=>h.position.x),scale:n.claws.children[0].scale.x};
   });assert.equal(row.pose.meshCount,4);assert.ok(row.pose.body);
   if(mobile)assert.ok(Math.abs(row.pose.x[0])<.2); console.log('Transformed',name,JSON.stringify(row.pose));
   // Exercise the actual visual animation method, independent from combat or hit detection.
   row.swipe=await page.evaluate(()=>{const n=TruthAve.nightmare;n.swipe();const initial=n.claws.rotation.x;n.settle(.1);return {initial,settled:n.claws.rotation.x,still:n.still};});
   if(reducedMotion==='reduce'){assert.equal(row.swipe.initial,0);assert.equal(row.swipe.settled,0);}
   else {assert.equal(row.swipe.initial,-.5);assert.ok(Math.abs(row.swipe.settled)<.5);}
   // Frame comparison: same camera and city scene, old paws recreated from parent source.
   const pair=await page.evaluate(async(sampleCount)=>{
    const T=await import('/casino-floor/three.module.js'),t=TruthAve,n=t.nightmare,r=t.renderer,gl=r.getContext(),old=new T.Group();
    t.state.paused=true;n.claws.rotation.x=0;
    const ball=new T.SphereGeometry(.5,18,12),cone=new T.ConeGeometry(.5,1,14);
    const fur=new T.MeshStandardMaterial({color:0x2b2420,emissive:0x0c0808,roughness:.55});
    const brass=new T.MeshStandardMaterial({color:0xd4a24a,emissive:0x5a3c0c,emissiveIntensity:.6,roughness:.3,metalness:.8});
    const part=(g,geo,mat,x,y,z,sx,sy,sz,rx=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.x=rx;m.frustumCulled=false;g.add(m);};
    for(const s of [-1,1]){const paw=new T.Group();paw.position.set(s*.34,-.3,-.62);old.add(paw);part(paw,ball,fur,0,-.02,.1,.17,.11,.26);for(let k=-1.5;k<=1.5;k++)part(paw,cone,brass,k*.055,.02,-.17,.034,.24,.034,-Math.PI/2-.25);}
    t.camera.add(old);old.visible=false;
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixel=new Uint8Array(4);
    const render=(which,shot=false)=>{old.visible=which==='before';n.claws.visible=which==='after';const start=performance.now();r.render(t.scene,t.camera);gl.readPixels(w>>1,h>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);const ms=performance.now()-start;return {ms,draws:r.info.render.calls,tris:r.info.render.triangles,shot:shot?r.domElement.toDataURL('image/jpeg',.87):undefined};};
    const before=render('before',true),after=render('after',true),hidden=render('hidden',true);
    for(let i=0;i<3;i++){render('before');render('after');}
    const samples={before:[],after:[]};for(let i=0;i<sampleCount;i++){for(const which of (i%2?['after','before']:['before','after']))samples[which].push(render(which).ms);}
    const stats=arr=>{const s=[...arr].sort((a,b)=>a-b);return {median:(s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2,p95:s[Math.ceil(s.length*.95)-1],samples:arr};};
    const ext=gl.getExtension('WEBGL_debug_renderer_info'),gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    t.camera.remove(old);n.claws.visible=true;t.state.paused=false;
    return {before,after,hidden,width:w,height:h,gpu,timing:{before:stats(samples.before),after:stats(samples.after)}};
   },Math.max(12,Math.min(48,Number(process.env.PAIR_SAMPLES)||12)));
   for(const k of ['before','after','hidden']){await writeFile(out+'/'+name+'-'+k+'.jpg',Buffer.from(pair[k].shot.split(',')[1],'base64'));delete pair[k].shot;}
   assert.equal(pair.before.draws-pair.after.draws,6,'six fewer draws in same scene');
   assert.equal(pair.after.draws-pair.hidden.draws,4);
   row.render=pair; console.log('Paired renders',name,pair.timing.before.median,pair.timing.after.median);
   if(mobile)await page.locator('#touch [data-t=wolf]').tap();else await page.keyboard.press('KeyF');
   await page.waitForFunction(()=>!TruthAve.nightmare.lycan.on&&!TruthAve.nightmare.claws.visible,null,{timeout:15000});
   row.backToHuman=true;row.errors=errors;row.shader=shader;assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);
   report.push(row);console.log(JSON.stringify(row));await writeFile(out+'/report.json',JSON.stringify(report,null,2));
  }finally{await ctx.close();}
 }
}finally{await browser.close();server.close();}
await writeFile(out+'/report.json',JSON.stringify(report,null,2));console.log('PASS: London desktop and reduced-motion phone, Dubai, KC; paired visual/readback fixture and transformation.');
