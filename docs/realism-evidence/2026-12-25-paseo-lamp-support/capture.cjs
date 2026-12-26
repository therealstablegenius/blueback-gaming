/* Paired local source-page smoke. Serve exact parent as /before/ and
 * candidate as /floor/, including pinned Three 0.170 and source imports.
 * External media/API/campaign content blocked. Fixed-timestep diagnostic
 * drives actual UI and loop but skips intermediate renders; no FPS claim. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const origin=process.env.PASEO_ORIGIN||'http://127.0.0.1:8765';
 const out=process.env.EVIDENCE_DIR||__dirname;
 const sky=process.env.SKY||'day';
 const revs=process.env.VERSION?[process.env.VERSION]:['before','floor'];
 const profiles=process.env.PROFILE?[process.env.PROFILE]:['desktop','touch'];
 const result=[];
 for(const version of revs) for(const profile of profiles) {
  const touch=profile==='touch', width=touch?390:960,height=touch?844:540;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],missing=[],warnings=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{ if(/shader error|WebGLProgram|GL_INVALID|context lost/i.test(m.text()))warnings.push(m.text()); });
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin)&&/\.(js|css|html)$/.test(r.url()))missing.push(r.url());});
  await ctx.addInitScript(()=>{let n=0xab217;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);window.__hold=true;window.__skipRender=true;});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/casino/')||u.pathname.includes('/campaign/'))return route.abort();
   if(u.pathname.endsWith('/paseo.js')){
     const resp=await route.fetch();let src=await resp.text();
     assert.ok(src.includes('requestAnimationFrame(loop); const raw'));
     src=src.replace('requestAnimationFrame(loop); const raw','if(!window.__hold)requestAnimationFrame(loop); const raw');
     assert.ok(src.includes('renderer.render(scene, camera);'));
     src=src.replace('renderer.render(scene, camera);','if(!window.__skipRender)renderer.render(scene, camera);');
     src+='\nwindow.__probe={renderer,scene,camera,world,pose,norAt,tanAt,lampS,lampPool,sky,HALF,sun,step:()=>loop(last+50), render:()=>renderer.render(scene,camera)};';
     return route.fulfill({response:resp,body:src});
   }
   return route.continue();
  });
  try {
   await page.goto(origin+'/'+version+'/paseo.html?quality=low&sky='+sky+'&wx=clear'+(touch?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.Paseo&&window.__probe,{},{timeout:90000});
   await page.locator('#pd-go')[touch?'tap':'click']();
   await page.waitForFunction(()=>Paseo.run.mode==='drive');
   const start=await page.evaluate(()=>Paseo.you.s);
   let cdp;
   if(touch) {
    const b=await page.locator('#pd-t-gas').boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);
    cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
   }else await page.keyboard.down('KeyW');
   await page.evaluate(()=>{for(let i=0;i<24;i++)__probe.step();});
   if(touch){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else await page.keyboard.up('KeyW');
   const sample=await page.evaluate(async()=>{
    const q=__probe,THREE=await import('./three.module.js');
    const supports=q.world.children.filter(o=>o.isInstancedMesh&&o.material.color.getHex()===0x3a3f47);
    const heads=q.world.children.filter(o=>o.isInstancedMesh&&o.material.color.getHex()===0x222222);
    let count=0, headCount=0, supportTris=0, headTris=0, contact=0, maxArmGap=0, maxBaseOffset=0, maxHeadOffset=0;
    const points=[],hp=[], m=new THREE.Matrix4(), mp=new THREE.Vector3(), mn=new THREE.Vector3();
    for(const batch of supports){supportTris+=batch.count*batch.geometry.index.count/3; for(let i=0;i<batch.count;i++){batch.getMatrixAt(i,m);const p=new THREE.Vector3().setFromMatrixPosition(m);const end=new THREE.Vector3(0,3.9,1.4).applyMatrix4(m);batch.geometry.computeBoundingBox();const arm=batch.geometry.boundingBox.max.z>1;points.push({p,end,arm});count++;}}
    for(const batch of heads){headTris+=batch.count*batch.geometry.index.count/3;for(let i=0;i<batch.count;i++){batch.getMatrixAt(i,m);hp.push(new THREE.Vector3().setFromMatrixPosition(m));headCount++;}}
    for(let k=0;k<points.length;k++){
     const {p,end,arm}=points[k],h=hp[k];const station=q.lampS[Math.floor(k/2)],side=k%2?-1:1,n=q.norAt(station),expected=q.pose(station,side*(q.HALF+.8));expected.y=4;
     maxBaseOffset=Math.max(maxBaseOffset,expected.distanceTo(p));mp.copy(expected).addScaledVector(n,-side*1.4);mp.y=7.9;maxHeadOffset=Math.max(maxHeadOffset,mp.distanceTo(h));
     if(arm&&end.distanceTo(h)<.001)contact++;
     // Conservative free gap before: any yaw of the 0.6×1m head is bounded by half diagonal.
     maxArmGap=Math.max(maxArmGap,arm?end.distanceTo(h):Math.hypot(p.x-h.x,p.z-h.z)-.12-Math.hypot(.3,.5));
    }
    // True game scene at selected lamp, same fixed camera and exposure each revision.
    const s=q.lampS[0],p=q.pose(s,q.HALF+.8),n=q.norAt(s),t=q.tanAt(s);
    q.camera.position.copy(p).addScaledVector(n,-9).addScaledVector(t,-11);q.camera.position.y=4.5;
    q.camera.lookAt(p.x-n.x*.55,6.8,p.z-n.z*.55);q.camera.fov=52;q.camera.updateProjectionMatrix();
    q.sun.position.set(q.camera.position.x-120,260,q.camera.position.z+80);q.sun.target.position.copy(p);
    q.render();const image=q.renderer.domElement.toDataURL('image/jpeg',.9);
    return {image,mode:Paseo.run.mode,travel:Paseo.you.s,stops:Paseo.STOPS,total:Paseo.TOTAL,lamps:count,headCount,contact,maxArmGap,maxBaseOffset,maxHeadOffset,supportTris,headTris,supportBatches:supports.length,headBatches:heads.length,drawCalls:q.renderer.info.render.calls,triangles:q.renderer.info.render.triangles,actualLights:q.lampPool.map(l=>[l.intensity,l.distance,l.decay]),sky:q.sky.state.night?'night':'day'};
   });
   assert.ok(sample.travel>start+.24);assert.equal(sample.mode,'drive');assert.equal(sample.sky,sky);assert.ok(sample.actualLights.every(l=>l[0]===(sky==='night'?70:0)&&l[1]===26&&l[2]===1.5));assert.equal(sample.lamps,sample.headCount);assert.ok(sample.maxBaseOffset<.002&&sample.maxHeadOffset<.002);
   if(version==='floor')assert.equal(sample.contact,sample.lamps);else assert.equal(sample.contact,0);
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(warnings,[]);
   fs.writeFileSync(path.join(out,version+'-'+profile+(sky==='day'?'':'-'+sky)+'.jpg'),Buffer.from(sample.image.split(',')[1],'base64'));delete sample.image;
   const row={version,profile,start,movement:sample.travel-start,...sample,errors,missing,warnings};result.push(row);console.log(JSON.stringify(row));fs.appendFileSync(path.join(out,'browser-results.jsonl'),JSON.stringify(row)+'\n');
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exit(1);});
