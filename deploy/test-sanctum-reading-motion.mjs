// Local built route only. Baseline module is supplied separately; all other
// files use the same build. Manual frames make the texture counter reproducible.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(process.env.SANCTUM_ASSET_DIR||'dist-casino');
const out=resolve(process.env.EVIDENCE_DIR||'../oracle-sanctum-evidence');
const baseline=resolve(process.env.BASELINE_SANCTUM||out+'/baseline.js');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm'};
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
  try {
    const u=new URL(req.url,'http://localhost');
    const p=resolve(root,'.'+(u.pathname==='/casino-floor/'?'/casino-floor/index.html':u.pathname));
    if(!p.startsWith(root+'/'))throw Error('path');
    const body=await readFile(p);res.writeHead(200,{'content-type':types[extname(p)]||'application/octet-stream'});res.end(body);
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const results=[];
const fixture='The city is a record we write together. Listen carefully and let each voice be heard. Follow the light, take a breath, and enjoy the world at your own pace.';
try{
 for(const profile of (process.env.PROFILES||'desktop,mobile,low').split(','))for(const version of ['before','after']){
  const mobile=profile!=='desktop',width=profile==='low'?568:mobile?390:960,height=profile==='low'?320:mobile?844:640;
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],shaders=[];
  page.setDefaultTimeout(120000);
  try{
   await ctx.addInitScript(()=>{
    let seed=884;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>Promise.reject(Error('Disabled in audit'));
   });
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shaders.push(m.text());});
   await page.route('**/*',async r=>{
    const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);
    if(u.origin!==origin)return r.abort();
    if(file==='sanctum.js'&&version==='before')return r.fulfill({contentType:'text/javascript',body:await readFile(baseline)});
    if(file==='walk.js'){
     let js=await readFile(resolve(root,'casino-floor/walk.js'),'utf8');
     js=js.replace('requestAnimationFrame(animate);','/* deterministic test frames */');
     js=js.replace('tuneQuality(raw); gpuBudget','/* fixed resolution */ gpuBudget');
     js=js.replace('if (composer) composer.render(dt); else renderer.render(scene, camera);','if (!window.__skipRender) { if (composer) composer.render(dt); else renderer.render(scene, camera); }');
     js=js.replace('animate();\n  pendingJump();',`clock.getDelta=()=>{clock.elapsedTime+=.016;return .016;}; window.__audit={frame:animate, get composer(){return composer;}, get hall(){return hall;},get player(){return player;}}; window.__skipRender=true; animate(); pendingJump();`);
     return r.fulfill({contentType:'text/javascript',body:js});
    }
    return r.continue();
   });
   const start=performance.now();
   await page.goto(origin+'/casino-floor/'+(profile==='low'?'?quality=low':'')+'#/walk',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__audit&&window.Axiom0Walk?.debug.sanctum);
   const readyMs=performance.now()-start;
   // Use the actual world module, actual renderer, and deterministic signal.
   const metrics=await page.evaluate(({fixture,mobile})=>{
    const {THREE,sanctum,renderer:r,camera,scene}=Axiom0Walk.debug;
    const panel=sanctum.root.children.find(o=>o.geometry?.parameters?.width===6.4&&o.geometry?.parameters?.height===3.2);
    const holo=sanctum.root.children.find(o=>o.isGroup&&o.children.length===6&&o.children.every(x=>x.isLineSegments));
    const tex=panel.material.map, signal={subBass:.75,kick:.3,midRange:.4,level:.5};
    let t=0;const tick=(n=1,s=signal)=>{for(let i=0;i<n;i++){t+=.016;sanctum.update(t,.016,camera,s);}};
    const canvas=tex.image, g=canvas.getContext('2d'), original=g.fillText;
    let strings=[];g.fillText=function(str,...args){strings.push(str);return original.call(this,str,...args);};
    const text=()=>strings.join(' '); const clear=()=>{strings=[];};
    camera.position.set(0,5.8,19);camera.lookAt(0,5.4,0);camera.updateMatrixWorld();
    // Count update requests, not inferred GPU transfers or FPS.
    const before=tex.version;clear();sanctum.showReading('AUDIT READING',fixture);tick();
    const first={version:tex.version-before,opacity:panel.material.opacity,visible:panel.visible,text:text(),scale:holo.scale.x};
    tick(299);
    const full={updates:tex.version-before,text:text(),opacity:panel.material.opacity,scale:holo.scale.x};
    clear(); const secondStart=tex.version;sanctum.showReading('NEXT READING','Fresh text only.');const replacement={updates:tex.version-secondStart,text:text()};tick();
    sanctum.hideReading(); const hiddenStart=tex.version;tick(120);
    const hidden={updates:tex.version-hiddenStart,visible:panel.visible};
    // Exercise real perform/drop callback and record identity, not the audio device.
    let drops=0;sanctum.perform({title:'AUDIT READING',text:fixture,onDrop:()=>drops++});tick(140);
    const disk=sanctum.platters.find(p=>p.disk);const a=disk?.disk.rotation.y;tick(160);
    const record={drops,spinning:disk?.spinning,angleDelta:disk?.disk.rotation.y-a};
    const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    window.__testPanel={panel,holo,tex,signal,tick,fixture,scene,camera};
    return {first,full,replacement,hidden,record,buffer:[r.domElement.width,r.domElement.height],renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
   },{fixture,mobile});
   assert.equal(metrics.record.drops,1);assert.equal(metrics.record.spinning,true);
   assert.equal(metrics.hidden.visible,false);
   if(version==='after'){
    assert.match(metrics.replacement.text,/NEXT READING/);assert.equal(metrics.hidden.updates,0);
    if(mobile){assert.equal(metrics.full.updates,1);assert.equal(metrics.first.opacity,1);assert.equal(metrics.first.scale,1);assert.equal(metrics.record.angleDelta,0);assert.ok(metrics.first.text.includes('at your own pace.'));}
    else{assert.ok(metrics.full.updates>100);assert.ok(metrics.record.angleDelta>0);}
   }
   // Screenshot the actual composer at a matched pose and elapsed time after drop.
   const snapshot=await page.evaluate(()=>{
     const {renderer:r}=Axiom0Walk.debug;
     const {panel,tex,camera}=__testPanel;
     let uploaded=0;tex.onUpdate=()=>uploaded++;
     r.info.reset();
     const begin=performance.now();
     __audit.composer.render(.016);
     r.getContext().finish();
     return {renderSubmitAndFinishMs:performance.now()-begin,uploads:uploaded,visible:panel.visible,camera:camera.position.toArray()};
   });
   await page.screenshot({path:out+'/'+version+'-'+profile+'-reading.jpg',type:'jpeg',quality:90});
   // Real application interaction: ask a local question using the existing HUD.
   if(mobile&&!await page.locator('#owQuestion').isVisible()){
     await page.locator('#ph-menu').click();
     await page.getByRole('button',{name:'TALK',exact:true}).click();
   }
   await page.locator('#owQuestion').fill('What is the city?');
   await page.locator('#owAsk button[type=submit]').click();
   const reading=await page.locator('#owReading').innerText();
   assert.match(reading,/EZMERELDA|ORACLE/);
   const portals=await page.evaluate(()=>{
    const {THREE}=Axiom0Walk.debug;
    const ray=new THREE.Raycaster();
    return __audit.hall.portals.map(o=>{
      o.updateWorldMatrix(true,false);
      const center=o.getWorldPosition(new THREE.Vector3()),q=o.getWorldQuaternion(new THREE.Quaternion());
      const hit=[new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(-1,0,0)].some(d=>{
        d.applyQuaternion(q);ray.set(center.clone().addScaledVector(d,12),d.clone().negate());return ray.intersectObject(o,false).length>0;
      });
      return [o.userData.name,o.userData.href,...o.position.toArray(),hit];
    });
   });
   assert.equal(portals.length,16);assert(portals.every(p=>p.at(-1)));
   const mute=await page.locator('#owSound').getAttribute('aria-pressed');
   if(mobile&&await page.locator('#ph-away').isVisible())await page.locator('#ph-away').click();
   await page.evaluate(()=>{Axiom0Walk.jump('hall');for(let i=0;i<30;i++)__audit.frame();});
   const position=()=>page.evaluate(()=>__audit.player.toArray());
   const from=await position();
   if(mobile){
     const b=page.locator('[data-move=forward]');assert(await b.isVisible());await b.dispatchEvent('pointerdown');await page.evaluate(()=>{for(let i=0;i<120;i++)__audit.frame();});await b.dispatchEvent('pointercancel');
   }else{
     await page.keyboard.down('w');await page.evaluate(()=>{for(let i=0;i<120;i++)__audit.frame();});await page.keyboard.up('w');
   }
   const to=await position();const movement=Math.hypot(to[0]-from[0],to[2]-from[2]);assert(movement>1);
   // Preference change at runtime, with an unfinished fresh reading.
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.evaluate(()=>{const {sanctum}=Axiom0Walk.debug;sanctum.showReading('PREFERENCE TEST',__testPanel.fixture);__testPanel.tick();});
   await page.emulateMedia({reducedMotion:'reduce'});
   const changed=await page.evaluate(()=>{const {panel,tex,tick,holo}=__testPanel;const start=tex.version;tick(1);const first=tex.version-start;tick(120);return {first,after:tex.version-start,opacity:panel.material.opacity,scale:holo.scale.x};});
   if(version==='after'){assert.equal(changed.first,1);assert.equal(changed.after,1);assert.equal(changed.opacity,1);assert.equal(changed.scale,1);}
   assert.deepEqual(errors,[]);assert.deepEqual(shaders,[]);
   const rec={profile,version,width,height,readyMs,metrics:{...metrics,full:{updates:metrics.full.updates}},snapshot,changed,portals,mute,movement,readingVisible:reading.length>0,errors,shaders};
   results.push(rec);console.log(JSON.stringify({...rec,portals:undefined,metrics:{...rec.metrics,first:{...rec.metrics.first,text:undefined}}}));
   await writeFile(out+'/results.json',JSON.stringify(results,null,2));
  }finally{await ctx.close();}
 }
 for(const profile of (process.env.PROFILES||'desktop,mobile,low').split(',')){
  const a=results.find(r=>r.profile===profile&&r.version==='before'),b=results.find(r=>r.profile===profile&&r.version==='after');
  assert.deepEqual(a.portals,b.portals);assert.equal(a.mute,b.mute);assert.equal(a.movement,b.movement);
 }
}finally{await browser.close();server.close();}
