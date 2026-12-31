const http=require('node:http'), fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const cwd=path.resolve(process.argv[2]||path.resolve(__dirname,'..')), results=[];
const server=http.createServer((req,res)=>{
 const p=path.resolve(cwd,'.'+new URL(req.url,'http://localhost').pathname);
 if(!p.startsWith(cwd+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end('not included in scoped snapshot');}
 const type={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'application/octet-stream';
 res.setHeader('Content-Type',type);fs.createReadStream(p).pipe(res);
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r)); const port=server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 for(const part of [1,2,3]) for(const touch of [false,true]) for(const rev of ['baseline','candidate']){
  const tag=rev+'-part'+part+'-'+(touch?'touch':'desktop');
  const ctx=await browser.newContext({viewport:touch?{width:390,height:650}:{width:900,height:650},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await ctx.newPage(); const errors=[],warnings=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='warning')warnings.push(m.text())});page.on('requestfailed',r=>requests.push([r.url(),r.failure()?.errorText]));
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:'+port)?route.continue():route.abort());
  await page.addInitScript(({part})=>{
    if(part===1)localStorage.setItem('salt.part1','2');
    const queue=[]; let stamp=null;
    window.requestAnimationFrame=f=>(queue.push(f),queue.length);
    window.__step=(n=1,dt=16.6666667)=>{if(stamp===null)stamp=performance.now();for(let i=0;i<n;i++){stamp+=dt;const f=queue.splice(0);for(const cb of f)cb(stamp);}return queue.length;};
    const orig=HTMLCanvasElement.prototype.requestPointerLock; // no lock when using the fixture; keyboard input remains real
    HTMLCanvasElement.prototype.requestPointerLock=function(){return Promise.resolve();};
    window.addEventListener('webglcontextlost',()=>window.__lost=(window.__lost||0)+1,true);
  },{part});
  try{
    await page.goto('http://127.0.0.1:'+port+'/'+rev+'/axiom0-casino/floor/black-salt.html?part='+part+'&kit=off'+(touch?'&quality=low':''),{waitUntil:'load',timeout:30000});
    await page.waitForFunction(()=>!!window.Salt,{timeout:30000}); 
    await page.evaluate(()=>{Salt.W.hold=true;__step(1);});
    assert.equal(await page.evaluate(()=>Salt.PART),part);
    await page.locator(part===1?'#resume':'#enter').click({timeout:5000});
    const inspect=()=>page.evaluate(()=>{const g=Salt.g;let cab;Salt.W.scene.traverse(o=>{if(o.userData.wheel&&o.userData.hands)cab=o;});return {chapter:g.chapter,cab:!!cab,held:Salt.W.held,talk:!document.getElementById('talk').hidden,veil:document.getElementById('veil').classList.contains('on'),goal:document.getElementById('goal').textContent,sound:document.getElementById('sound').getAttribute('aria-pressed'),time:g.t};});
    let st;
    for(let i=0;i<100;i++){
      // The actual authored frame updates, with the heavy view paused during scripted navigation only.
      await page.evaluate(()=>{__step(3,50);});await wait(10);
      st=await inspect();
      if(st.cab && (part===1?st.goal==='Listen'&&!st.veil:!st.veil))break;
      if(st.talk){await page.locator('#picks button').first().click({timeout:2000});}
    }
    st=await inspect();assert.ok(st.cab,tag+' no cabin '+JSON.stringify(st));
    // Pause the mirror during controlled steps only, then restore and call it for the evidence frame.
    await page.evaluate(()=>{let cab;Salt.W.scene.traverse(o=>{if(o.userData.wheel&&o.userData.hands)cab=o;});window.__cab=cab;window.__reflect=cab.userData.reflect;cab.userData.reflect=()=>{};});
    if(st.sound==='true')await page.locator('#sound').click({timeout:5000});
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
    // Part 3 authored road is steerable once opening card sequence is dismissed.
    let movement=null;
    if(part===3){
      for(let i=0;i<30;i++){const s=await inspect();if(!s.talk&&!s.veil&&!s.held)break;if(s.talk)await page.locator('#picks button').first().click({timeout:2000});await page.evaluate(()=>__step(3,50));await wait(10);}
      const before=await page.evaluate(()=>({z:Salt.g.w.z,x:Salt.g.w.x,angle:__cab.userData.wheel.rotation.z}));
      if(touch){
        const box=await page.locator('[data-k="KeyA"]').boundingBox();assert.ok(box);const cdp=await ctx.newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
        await page.evaluate(()=>__step(12,50));
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{await page.keyboard.down('KeyA');await page.evaluate(()=>__step(12,50));await page.keyboard.up('KeyA');}
      const after=await page.evaluate(()=>({z:Salt.g.w.z,x:Salt.g.w.x,angle:__cab.userData.wheel.rotation.z,key:Salt.keys.has('KeyA')}));
      movement={before,after};assert.ok(after.z<before.z&&after.angle>.45&&!after.key,tag+' steering '+JSON.stringify(movement));
    }
    // The actual camera is intentionally fixed at the same local-driver viewpoint and wheel angle in both versions.
    const frame=await page.evaluate(async()=>{
      const {W,g}=Salt,cab=__cab,u=cab.userData;u.reflect=__reflect;
      // Preserve wheel state of actual game. In stationary parts angle is zero.
      W.camera.position.copy(cab.localToWorld(new (await import(new URL('three.module.js',location.href).href)).Vector3(-.55,2.02,-2.30)));
      W.camera.lookAt(cab.localToWorld(new (await import(new URL('three.module.js',location.href).href)).Vector3(-.08,2.72,-3.315)));
      W.camera.updateMatrixWorld(true);
      u.reflect(W.renderer,W.scene);W.renderer.render(W.scene,W.camera);
      const gl=W.renderer.getContext();
      const THREE=await import(new URL('three.module.js',location.href).href);
      const bytes=new Uint8Array(u.mirror.rt.width*u.mirror.rt.height*4);W.renderer.readRenderTargetPixels(u.mirror.rt,0,0,u.mirror.rt.width,u.mirror.rt.height,bytes);
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
      const unique=new Set();for(let i=0;i<bytes.length;i+=4)unique.add(bytes[i]*65536+bytes[i+1]*256+bytes[i+2]);
      const expected=location.pathname.includes('/candidate/');const support=cab.getObjectByName('salt-mirror-stem');if(!!support!==expected)throw Error('mount missing/unexpected');
      const mount=!!support;
      const image=W.renderer.domElement.toDataURL('image/jpeg',0.87);return {image,mount,mirrorPixelDigest:digest,mirrorColors:unique.size,part:Salt.PART,chapter:g.chapter,angle:u.wheel.rotation.z,draws:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles,webgl2:!!gl,contextLost:gl.isContextLost(),cam:W.camera.position.toArray(),lost:window.__lost||0,cameraActive:!!Salt.eyes.stream};
    });
    assert.equal(frame.contextLost,false);assert.ok(frame.mirrorColors>1,tag+' empty mirror');assert.equal(frame.cameraActive,false);
    fs.writeFileSync(path.join(__dirname,tag+'.jpg'),Buffer.from(frame.image.split(',')[1],'base64'));delete frame.image;
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);const item={tag,ok:true,st,frame,movement,errors,warnings,requests};results.push(item);console.log(JSON.stringify(item));
  }catch(e){const item={tag,ok:false,error:String(e),errors,warnings,requests};results.push(item);console.log(JSON.stringify(item));}
  finally{await ctx.close();}
 }
 } finally {await browser.close();server.close();fs.writeFileSync(path.join(__dirname,'browser-results.json'),JSON.stringify(results,null,2));}
 if(results.some(r=>!r.ok))process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

