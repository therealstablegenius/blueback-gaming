// Paired isolated production-build browser studies. No backend, shared state writes, or live actions.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'prison-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]}, opts={timeout:60000};
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const views={hall:[[0,10,19],[0,1,-4]],cell:[[-3.8,4.6,3.7],[-10,1,-4]],dayroom:[[5.4,5.5,5],[0,1,-4]],actor:[[3,2.6,13],[0,1,10]],interior:[[-9.35,2.5,-9.9],[-12.5,.9,-14.4]]};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){
 const [width,height,mobile,dpr]=profiles[profile];
 for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,700));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp|gz)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{let seed=82057;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;});
 await page.routeWebSocket('**/*',ws=>ws.close());
 await page.route('**/*',async route=>{
 const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();
 const f=u.pathname.split('/').at(-1);
 if(f==='prison-sim.js'){
 let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');
 assert.ok(s.includes('requestAnimationFrame(animate);'));s=s.replace('requestAnimationFrame(animate);','if(!window.__prisonFreeze)requestAnimationFrame(animate);');
 s+='\nwindow.__pv={THREE,renderer,scene,camera,cells,guards,prisoners,playerMesh,playerState,schedule,keys,setCellLock,triggerScheduleChange};if(typeof animateActors==="function"){window.__prisonActors=actors;window.__prisonVisualFixture=()=>{for(const a of actors){a.last.copy(a.root.position);a.phase=0;}animateActors(0,false);};}';
 return route.fulfill({contentType:'text/javascript',body:s});
 }
 if(version==='before'&&['prison-sim.html','prison-sim.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(base,f),'utf8')});
 return route.continue();
 });
 const t0=Date.now();await page.goto(origin+'/casino-floor/prison-sim.html'+(process.env.QUALITY?'?quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded',...opts});
 await page.waitForFunction(()=>window.__pv,null,opts);const readyMs=Date.now()-t0;
 await page.waitForTimeout(450);
 const layout=await page.evaluate(()=>{const r=__pv.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),rect=e=>{const a=e.getBoundingClientRect();return [a.x,a.y,a.width,a.height];};
 const controls=[...document.querySelectorAll('button,summary')].filter(e=>e.getClientRects().length&&(!e.closest('details:not([open])')||e.matches('summary'))).map(e=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return {text:e.getAttribute('aria-label')||e.textContent.trim(),box:[b.x,b.y,b.width,b.height],hit:e.contains(document.elementFromPoint(x,y))};});
 return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',drawingBuffer:[r.domElement.width,r.domElement.height],antialias:gl.getContextAttributes().antialias,viewport:[innerWidth,innerHeight],canvasRect:rect(r.domElement),horizontalOverflow:document.documentElement.scrollWidth>innerWidth,verticalOverflow:document.documentElement.scrollHeight>innerHeight,controls,roster:document.querySelector('#inmate-board')?.textContent};
 });
 await page.screenshot({path:out+'/'+version+'-'+profile+'-initial.jpg',type:'jpeg',quality:84,...opts});
 const cadence=await page.evaluate(()=>new Promise(resolve=>{let prev=null,frames=0;const samples=[];function sample(t){if(prev!==null&&frames>4)samples.push(t-prev);prev=t;if(++frames>=35)resolve(samples);else requestAnimationFrame(sample);}requestAnimationFrame(sample);}));
 const actualCadence={samples:cadence,median:median(cadence),p95:[...cadence].sort((a,b)=>a-b)[Math.ceil(cadence.length*.95)-1]};
 const initial=await page.evaluate(()=>({z:__pv.playerMesh.position.z,cells:__pv.cells.map(c=>({id:c.id,closed:c.closedZ,open:c.openZ})),guards:__pv.guards.length,prisoners:__pv.prisoners.length,mode:__pv.schedule.mode}));
 assert.equal(initial.cells.length,6);assert.equal(initial.guards,2);assert.equal(initial.prisoners,6);
 await page.keyboard.down('w');await page.waitForFunction(z=>__pv.playerMesh.position.z<z-.40,initial.z);
 const gaitA=await page.evaluate(()=>window.__prisonActors?.find(a=>a.root===__pv.playerMesh)?.legs.map(l=>l.thigh.rotation.x));const gaitZ=await page.evaluate(()=>__pv.playerMesh.position.z);await page.waitForFunction(z=>__pv.playerMesh.position.z<z-.55,gaitZ);
 const gaitB=await page.evaluate(()=>window.__prisonActors?.find(a=>a.root===__pv.playerMesh)?.legs.map(l=>l.thigh.rotation.x));await page.keyboard.up('w');if(version==='after')assert.ok(gaitA.some((x,i)=>Math.abs(x-gaitB[i])>.005),'articulated gait changes while walking');
 const moved=await page.evaluate(()=>__pv.playerMesh.position.z);assert.ok(moved<initial.z-.15,'W moves player');
 await page.keyboard.press('c');assert.equal(await page.evaluate(()=>__pv.playerState.isCrouching),true);
 await page.keyboard.press('c');assert.equal(await page.evaluate(()=>__pv.playerState.isCrouching),false);
 const mode=await page.evaluate(()=>__pv.schedule.mode);await page.keyboard.press('t');assert.notEqual(await page.evaluate(()=>__pv.schedule.mode),mode);
 // Local deterministic staging near first cell, freeze guard tasks to isolate original E state transition.
 await page.evaluate(()=>{const p=__pv,c=p.cells[0];p.guards.forEach(g=>{g.taskQueue=[];g.currentTarget=null;g.actionTimer=0;});p.schedule.timer=99;p.playerMesh.position.copy(c.guardPanelPos);p.setCellLock(c,true);c.doorGroup.position.z=c.closedZ;});
 await page.waitForFunction(()=>document.getElementById('prompt').textContent.includes('Unlock Cell #1'));assert.match(await page.locator('#prompt').textContent(),/Unlock Cell #1/);
 await page.keyboard.press('e');assert.equal(await page.evaluate(()=>__pv.cells[0].locked),false);
 await page.waitForFunction(()=>Math.abs(__pv.cells[0].doorGroup.position.z-__pv.cells[0].openZ)<1.5);const door=await page.evaluate(()=>({z:__pv.cells[0].doorGroup.position.z,closed:__pv.cells[0].closedZ,open:__pv.cells[0].openZ}));assert.ok(Math.abs(door.z-door.open)<Math.abs(door.closed-door.open));
 await page.keyboard.press('e');assert.equal(await page.evaluate(()=>__pv.cells[0].locked),true);
 // Deterministic source-rule probes: unchanged standing/crouched guard range and automatic schedule transition.
 await page.evaluate(()=>{const p=__pv,g=p.guards[0];g.mesh.position.set(0,0,0);g.mesh.rotation.y=0;g.actionTimer=10;p.guards[1].mesh.position.set(10,0,-14);p.guards[1].actionTimer=10;p.playerMesh.position.set(0,0,5.5);});
 await page.waitForFunction(()=>__pv.playerState.detected);
 await page.keyboard.press('c');await page.waitForFunction(()=>!__pv.playerState.detected);await page.keyboard.press('c');
 const oldMode=await page.evaluate(()=>{__pv.schedule.timer=.001;return __pv.schedule.mode;});await page.waitForFunction(m=>__pv.schedule.mode!==m,oldMode);
 await page.evaluate(()=>{const p=__pv,c=p.cells[0];p.guards.forEach(g=>{g.actionTimer=10;g.taskQueue=[];g.currentTarget=null;});p.schedule.timer=99;p.playerMesh.position.copy(c.guardPanelPos);p.setCellLock(c,true);});
 let touch=null,access=null;
 if(version==='after'){
 assert.ok(layout.controls.every(x=>x.hit));assert.ok(!layout.horizontalOverflow&&!layout.verticalOverflow);
 const help=page.getByRole('button',{name:'Controls',exact:true}).or(page.locator('#help summary'));await help.first().click();assert.ok(await page.locator('#help').evaluate(e=>e.open));await help.first().click();
 const roster=page.locator('#roster summary');await roster.click();assert.ok(await page.locator('#roster').evaluate(e=>e.open));assert.ok(await page.locator('#inmate-board').isVisible());await roster.click();
 // A focus loss clears held movement; repeated toggles must not fire.
 await page.keyboard.down('w');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>!!__pv.keys.KeyW),false);await page.keyboard.up('w');
 const wasCrouch=await page.evaluate(()=>__pv.playerState.isCrouching);await page.keyboard.down('c');const crouch=await page.evaluate(()=>__pv.playerState.isCrouching);assert.notEqual(crouch,wasCrouch);await page.keyboard.down('c');assert.equal(await page.evaluate(()=>__pv.playerState.isCrouching),crouch);await page.keyboard.up('c');await page.waitForFunction(()=>window.__prisonActors.find(a=>a.root===__pv.playerMesh).hip.position.y<.75);const pose=await page.evaluate(()=>{const a=window.__prisonActors.find(a=>a.root===__pv.playerMesh),p=a.legs[0].ankle.getWorldPosition(new __pv.THREE.Vector3());return {hip:a.hip.position.y,knee:a.legs[0].shin.rotation.x,ankleY:p.y};});assert.ok(pose.hip<.85&&pose.knee>.35&&Math.abs(pose.ankleY-.068)<.06);await page.keyboard.press('c');
 if(mobile){
 const cdp=await ctx.newCDPSession(page),box=await page.getByRole('button',{name:'Move forward'}).boundingBox();
 const x=box.x+box.width/2,y=box.y+box.height/2,start=await page.evaluate(()=>__pv.playerMesh.position.z);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await page.waitForTimeout(650);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});const stop=await page.evaluate(()=>({z:__pv.playerMesh.position.z,held:!!__pv.keys.KeyW}));assert.ok(stop.z<start-.1);assert.equal(stop.held,false);
 const was=await page.evaluate(()=>__pv.playerState.isCrouching);await page.getByRole('button',{name:'Crouch',exact:true}).tap();assert.notEqual(await page.evaluate(()=>__pv.playerState.isCrouching),was);
 await page.getByRole('button',{name:'Crouch',exact:true}).tap();
 await page.evaluate(()=>{__pv.playerMesh.position.copy(__pv.cells[0].guardPanelPos);__pv.setCellLock(__pv.cells[0],true);});
 await page.getByRole('button',{name:'Door',exact:true}).tap();assert.equal(await page.evaluate(()=>__pv.cells[0].locked),false);
 const touchMode=await page.evaluate(()=>__pv.schedule.mode);await page.getByRole('button',{name:'Schedule',exact:true}).tap();assert.notEqual(await page.evaluate(()=>__pv.schedule.mode),touchMode);touch={start,stop,door:true,schedule:true};
 }
 access={help:true,roster:true,blur:true,repeat:true,pose};
 }
 // Stop simulation and compare identical authored camera positions and actor/door poses.
 await page.evaluate(()=>{window.__prisonFreeze=true;return new Promise(r=>requestAnimationFrame(r));});
 const studies={};
 for(const [key,[pos,target]] of Object.entries(views)){
 const result=await page.evaluate(({width,height,pos,target})=>{const p=__pv,r=p.renderer,camera=p.camera;
 r.setPixelRatio(1);r.setSize(width,height,false);Object.assign(r.domElement.style,{position:'fixed',inset:'0',width:width+'px',height:height+'px',display:'block',zIndex:'999'});
 camera.aspect=width/height;camera.fov=62;camera.updateProjectionMatrix();camera.position.set(...pos);camera.lookAt(...target);
 p.playerMesh.position.set(0,0,10);p.playerMesh.rotation.y=0;p.playerMesh.scale.y=1;
 p.prisoners.forEach(o=>{o.mesh.position.copy(o.homeCell.cellInteriorPos);o.mesh.rotation.y=0;});p.guards.forEach((g,i)=>{g.mesh.position.set(i?5:-5,0,-5);g.mesh.rotation.y=0;g.visionCone.scale.setScalar(1);g.visionCone.material.color.setHex(0xfacc15);g.visionCone.material.opacity=.16;});
 p.cells.forEach(c=>{p.setCellLock(c,true);c.doorGroup.position.z=c.closedZ;});
 if(typeof window.__prisonVisualFixture==='function')window.__prisonVisualFixture();
 const gl=r.getContext(),pix=new Uint8Array(width*height*4),samples=[];for(let i=0;i<9;i++){const t0=performance.now();r.render(p.scene,camera);gl.finish();gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pix);if(i>=2)samples.push(performance.now()-t0);}
 let sum=0,n=0;for(let i=0;i<pix.length;i+=16){sum+=.2126*pix[i]+.7152*pix[i+1]+.0722*pix[i+2];n++;}
 return {samples,render:{...r.info.render},memory:{...r.info.memory},meanLuma:sum/n,buffer:[r.domElement.width,r.domElement.height]};},{width,height,pos,target});
 result.median=median(result.samples);studies[key]=result;
 await page.screenshot({path:out+'/'+version+'-'+profile+'-'+key+'.jpg',type:'jpeg',quality:84,...opts});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({profile,version,quality:process.env.QUALITY||'default',motion:process.env.MOTION||'reduced',readyMs,layout,actualCadence,initial,moved,door,gait:version==='after'?{a:gaitA,b:gaitB}:null,touch,access,studies,errors,warnings,missing}));
 }finally{await ctx.close();}
 }
}}finally{await browser.close();await new Promise(r=>server.close(r));}
