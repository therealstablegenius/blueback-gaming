const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.DIST_ROOT,overlay=process.env.OVERLAY_ROOT,mode=process.env.MODE||'after',asset=process.env.ARENA_FILE,out=process.env.EVIDENCE||'evidence';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4'};
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const srv=http.createServer(async(req,res)=>{
 try{let p=new URL(req.url,'http://localhost').pathname;if(p.endsWith('/'))p+='index.html';if(req.method!=='GET'||p.includes('..')||!/^\/[a-zA-Z0-9_./-]+$/.test(p))return res.writeHead(404).end();
 let f=path.join(root,p);if(p==='/casino-floor/chess-arena.js')f=asset;
 else if(overlay&&p.startsWith('/casino-floor/')){const o=path.join(overlay,p.split('/').pop()==='index.html'?'floor.html':p.split('/').pop());try{await fs.access(o);f=o;}catch{}}
 const b=await fs.readFile(f);res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(b);
 }catch{res.writeHead(404).end()}});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port;
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const results=[];
 try{for(const [name,w,h,touch] of [['desktop',960,640,false],['portrait',390,844,true]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
 await ctx.route('**/*',r=>r.request().url().startsWith(url)&&r.request().method()==='GET'?r.continue():r.abort());await ctx.routeWebSocket(/.*/,ws=>ws.close());
 await ctx.addInitScript(()=>{if(window.top!==window)return;try{localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false}));localStorage.setItem('bb-narrator-off','1');}catch{}});
 const page=await ctx.newPage(),errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('page crashed'));
 const checks={},ck=async(name,fn)=>{try{await fn();checks[name]=true;console.log(name,'pass')}catch(e){checks[name]=false;console.log(name,e.message.slice(0,1200))}};
 const tap=async l=>touch?l.tap():l.click();
 const drawer=async label=>{
   if(!touch)return;
   await page.locator('#ph-menu').waitFor({state:'visible'});
   if(await page.locator('#ph-tabs').isHidden())await tap(page.locator('#ph-menu'));
   const tab=page.locator('#ph-tabs').getByRole('button',{name:label,exact:true,includeHidden:true});
   await tap(tab);
   await page.locator('#ph-sheet').waitFor({state:'visible'});
   assert.equal(await tab.getAttribute('aria-pressed'),'true');
 };

 await page.goto(url+'/casino-floor/?quality=low#/walk',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>window.Axiom0Walk?.debug?.sanctum&&Axiom0Walk.chess,{timeout:60000});
 await ck('world-boot',async()=>assert.ok(await page.locator('#walkStage canvas').count()));
 await ck('sound-muted',async()=>{await drawer('MENU');assert.ok(await page.locator('#owSound').isVisible());assert.equal(await page.locator('#owSound').getAttribute('aria-pressed'),'false');});
 await ck('oracle-reading',async()=>{await drawer('TALK');await page.locator('#owQuestion').fill('What is courage?');await page.locator('#owQuestion').press('Enter');await page.waitForFunction(()=>!document.querySelector('#owReading').hidden,{timeout:60000});});
 await ck('open-menu',async()=>{await drawer('DO');await tap(page.locator('#ocOpen'));await page.locator('#ocMenu').waitFor({state:'visible'});});
 await ck('analysis-board',async()=>{await tap(page.locator('#ocAnalysis'));await page.waitForFunction(()=>Axiom0Walk.chess.active&&Axiom0Walk.chess.mode==='analysis');});
 await ck('top-view',async()=>{await tap(page.locator('#ocTop'));await page.waitForFunction(()=>Axiom0Walk.chess.view==='top');});
 await ck('reduced-director-disabled',async()=>assert.ok(await page.locator('#ocDirector').isDisabled()));
 // Fixture camera pose is eased by the real walk renderer; wait until the
 // top view is settled, then dispatch actual browser pointer/touch events.
 await ck('camera-settled',async()=>{assert.ok(checks['top-view'],'top view not entered');await page.waitForFunction(()=>{const d=Axiom0Walk.debug;return d.camera.position.distanceTo(Axiom0Walk.chess.cameraPose().pos)<.05},null,{timeout:60000});});
 const pt=async sq=>page.evaluate(s=>{const {camera,renderer,THREE}=Axiom0Walk.debug;const root=Axiom0Walk.chess.arena.root;const x='abcdefgh'.indexOf(s[0])-3.5,z=3.5-(+s[1]-1);const v=root.localToWorld(new THREE.Vector3(x,.2,z)).project(camera);const r=renderer.domElement.getBoundingClientRect();return {x:r.x+(v.x+1)*r.width/2,y:r.y+(1-v.y)*r.height/2}},sq);
 await ck('move-input',async()=>{assert.ok(checks['camera-settled'],'camera not settled');for(const sq of ['e2','e4']){const p=await pt(sq);assert.ok(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.tagName==='CANVAS',p),'board square blocked');if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);}await page.waitForFunction(()=>Axiom0Walk.chess.game.get('e4')?.type==='p');});
 // Full-route rendering under software WebGL can exhaust screenshot resources.
 // Component gate captures before/after images; route smoke prioritizes interaction.
 await ck('exit',async()=>{await tap(page.locator('#ocExit'));await page.waitForFunction(()=>!Axiom0Walk.chess.active);});
 await ck('no-pageerrors',async()=>assert.deepEqual(errors,[]));
 results.push({name,w,h,touch,checks,errors});console.log(name,checks,errors);await ctx.close();
 }
 await fs.writeFile(path.join(out,mode+'-route.json'),JSON.stringify(results,null,2));
  assert.ok(results.every(r=>Object.values(r.checks).every(Boolean)));
 }finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
