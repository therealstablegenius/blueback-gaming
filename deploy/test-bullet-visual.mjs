// Local-only screenshots and input probe; no production session, account or credits.
// Source substitution for paired baseline; diagnostic view draws freeze simulation.
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const version=process.env.VISUAL_VERSION||'after';
const profile=process.env.PROFILE||'desktop',sizes={desktop:[960,540],mobile:[390,844],small:[320,568],landscape:[844,390]};
const [w,h]=sizes[profile],mobile=profile!=='desktop';
const evidence=resolve(process.env.EVIDENCE_DIR||'bullet-evidence');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
const data={version,profile,viewport:[w,h],errors:[],shader:[],missing:[],problems:[]};
try {
 const p=await ctx.newPage();p.on('pageerror',e=>data.errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))data.shader.push(m.text().slice(0,1000))});p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|glb|png|jpg|hdr)$/.test(new URL(r.url()).pathname))data.missing.push(r.status()+' '+new URL(r.url()).pathname)});
 await ctx.addInitScript(()=>{let seed=93177;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
 await p.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   const f=u.pathname.split('/').pop();
   if(['bullet-train.js','bullet-train.css','bullet-train.html','bullet-cab.js','phone-hud.js'].includes(f)){
     let body=await readFile(resolve(version==='before'?process.env.BASELINE_ASSET_DIR:'dist-casino/casino-floor',f),'utf8');
     if(f==='bullet-train.css')body+='\nbody[data-local-audit] :is(#bt-hud,#ez-nav,#bt-toast,#bt-quiz,.bb-kcsky,.bb-jukebox,#ph,#ph-msgs){visibility:hidden!important}';
     if(f==='bullet-train.js'){
       assert.ok(body.includes('function loop(now) {\n  requestAnimationFrame(loop);'));
       body=body.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if(!window.__auditFreeze)requestAnimationFrame(loop);');
       body+='\nwindow.__audit={renderer,cab,camera,cars,quiz:()=>{st.lastSlot=-1;quizFrame()},draw:(view)=>{st.phase="audit";st.t=12;st.s=STATION.kc+8500;st.dir=1;st.view=view;st.sideAt=null;st.look=0;tr.v=120/MPH;tr.tilt=0;st.decoT=0;cab.drawT=0;last=performance.now();loop(last)}};';
     }
     return r.fulfill({contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body});
   }return r.continue();
 });
 let t=Date.now();await p.goto(origin+'/casino-floor/bullet-train.html?noimagery&sky=day&wx=clear',{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.BulletTrain&&document.querySelectorAll('.bt-rider input').length===1,null,{timeout:120000});data.readyMs=Date.now()-t;
 const snap=()=>p.evaluate(()=>{
   const B=BulletTrain,a=__audit,r=a.renderer,gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
   const rect=el=>{let b=el.getBoundingClientRect();return[b.x,b.y,b.width,b.height]};const hit=el=>{let [x,y,w,h]=rect(el),v=document.elementFromPoint(x+w/2,y+h/2);return w>0&&h>0&&(v===el||el.contains(v))};
   const buttons=Array.from(document.querySelectorAll('.bt-touch button,#bt-q-choices button,#ez-nav .ezn-mute,.bb-jukebox .bbj-off,.bt-music-toggle')).filter(b=>b.getBoundingClientRect().width>0).map(b=>({key:b.dataset.k||b.dataset.t||b.className||b.textContent,rect:rect(b),hit:hit(b),name:b.getAttribute('aria-label')||b.textContent}));
   const panels=Object.fromEntries(['.bt-inst','#bt-mile','#bt-gps','#bt-next','#bt-net','#bt-feed','#bt-board','#bt-quiz','#ez-nav','#bt-toast','.bt-touch','.bb-jukebox'].map(s=>{let el=document.querySelector(s);return[s,el?rect(el):null]}));
   return {phase:B.st.phase,view:B.st.view,s:B.st.s,mph:B.tr.mph,notch:B.st.notch,brake:B.tr.brake,dir:B.st.dir,quiz:!!B.st.quiz,quizDone:!!B.st.quiz?.done,buttons,panels,fog:B.scene.fog.far,canvas:[r.domElement.width,r.domElement.height],docWidth:document.documentElement.scrollWidth,render:{...r.info.render},memory:{...r.info.memory},camera:a.camera.position.toArray(),fov:a.camera.fov,cabVisible:a.cab.group.visible,leadVisible:a.cars[0].visible,gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
 });
 const shot=name=>p.screenshot({path:evidence+'/'+name+'.jpg',type:'jpeg',quality:85,timeout:120000});
 await shot('menu');data.menu=await snap();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));data.menuRepeat=await snap();
 await p.locator('#bt-online').uncheck();t=Date.now();await p.locator('[data-dir="1"]').click({timeout:60000});await p.waitForFunction(()=>BulletTrain.st.phase==='run',null,{timeout:60000});data.startMs=Date.now()-t;data.launch=await snap();await shot('launch');
 async function tap(key){const el=p.locator(`[data-k="${key}"]`);const b=await el.boundingBox();const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 if(mobile){if(data.launch.buttons.find(b=>b.key==='KeyW')?.hit){await tap('KeyW');await tap('KeyW');}else data.problems.push('throttle obstructed');}
 else{await p.keyboard.press('KeyW');await p.keyboard.press('KeyW');}
 if((await snap()).notch>0){await p.waitForFunction(()=>BulletTrain.tr.mph>0.3,null,{timeout:60000});data.movement=await snap();}
 else data.problems.push('no throttle movement');
 if(mobile){const b=(await snap()).buttons.find(b=>b.key==='KeyV');if(b?.hit)await tap('KeyV');else data.problems.push('camera obstructed')}
 else await p.keyboard.press('KeyV');
 data.cameraChange=await snap();await shot('moving');
 // Local fixture triggers the existing quiz UI, not actual online rewards.
 await p.evaluate(()=>{if(!BulletTrain.st.quiz)__audit.quiz()});await p.waitForFunction(()=>!document.querySelector('#bt-quiz').hidden&&document.querySelectorAll('#bt-q-choices button').length===4,null,{timeout:30000});data.quiz=await snap();await shot('quiz');
 const choices=data.quiz.buttons.filter(b=>/^[1-4]  /.test(b.name));data.choiceCount=choices.length;
 if(version==='after'&&mobile){assert.equal(data.launch.buttons.filter(b=>['KeyS','KeyW','brake','emerg','KeyH','KeyV'].includes(b.key)&&b.hit).length,6);assert.equal(data.quiz.buttons.filter(b=>['KeyS','KeyW','brake','emerg','KeyH','KeyV'].includes(b.key)&&b.hit).length,6);assert.ok(choices.every(b=>b.hit&&b.rect[2]>=44&&b.rect[3]>=44));assert.equal(data.quiz.docWidth,w);assert.ok(data.movement?.mph>0.3);assert.equal(data.cameraChange.view,'chase');}
 // Actual brake press/release while quiz visible. Inspect the existing input state
 // via the HUD; don't answer the quiz, avoid credit side effects.
 if(mobile){const b=data.quiz.buttons.find(b=>b.key==='brake');if(b?.hit){const [x,y,bw,bh]=b.rect,cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+bw/2,y:y+bh/2,id:1}]});await p.waitForFunction(()=>document.querySelector('#bt-thr').textContent.includes('BRAKE'),null,{timeout:15000});data.brakeHeld=await snap();await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(()=>!document.querySelector('#bt-thr').textContent.includes('BRAKE'),null,{timeout:15000});await cdp.detach();data.brakeReleased=true;}else data.problems.push('brake obstructed during quiz')}
 else{await p.keyboard.down('Space');await p.waitForFunction(()=>document.querySelector('#bt-thr').textContent.includes('BRAKE'),null,{timeout:15000});data.brakeHeld=await snap();await p.keyboard.up('Space');await p.waitForFunction(()=>!document.querySelector('#bt-thr').textContent.includes('BRAKE'),null,{timeout:15000});data.brakeReleased=true;}
 if(version==='after'&&mobile){
   const emerg=p.locator('[data-t="emerg"]'), eb=await emerg.boundingBox(), ec=await ctx.newCDPSession(p);
   await ec.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:eb.x+eb.width/2,y:eb.y+eb.height/2,id:1}]});
   await p.waitForFunction(()=>document.querySelector('#bt-thr').textContent.includes('EMERGENCY'),null,{timeout:15000});
   await ec.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   await p.waitForFunction(()=>!document.querySelector('#bt-thr').textContent.includes('EMERGENCY'),null,{timeout:15000});
   await ec.detach();data.emergencyCancelled=true;
   await p.locator('#ph-menu').waitFor({state:'visible',timeout:15000}); await p.locator('#ph-menu').click();
   await p.getByRole('button',{name:'SPEED',exact:true}).click();
   data.drawer=await p.evaluate(()=>({visible:!document.querySelector('#ph-sheet').hidden,gauge:document.querySelector('#ph-sheet #bt-mph')?.textContent,quizInDock:!!document.querySelector('.bt-dock #bt-quiz'),ezInDrawer:!!document.querySelector('#ph-sheet #ez-nav'),musicInDrawer:!!document.querySelector('#ph-sheet .bb-jukebox')}));
   assert.ok(data.drawer.visible&&data.drawer.gauge!==undefined&&data.drawer.quizInDock&&data.drawer.ezInDrawer&&data.drawer.musicInDrawer);
   await shot('drawer');await p.locator('#ph-away').click();
   assert.deepEqual(data.menu.camera,data.menuRepeat.camera,'reduced-motion menu camera');
 }
 if(version==='after'){assert.equal(data.brakeReleased,true);assert.ok(data.movement?.mph>0.3);assert.equal(data.cameraChange.view,'chase');assert.equal(data.choiceCount,4)}
 await p.evaluate(()=>{window.__auditFreeze=true;document.body.dataset.localAudit=''});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
 data.views={};
 for(const view of (['small','landscape'].includes(profile)?['cab']:['cab','chase','side','sky'])){
   await p.evaluate(view=>__audit.draw(view),view);await shot(view);data.views[view]=await snap();
 }
 if(version==='after'){assert.equal(data.views.cab.cabVisible,true);assert.equal(data.views.cab.leadVisible,false);if(w<h)assert.ok(data.views.cab.fov>64);if(data.views.side)assert.equal(data.views.side.leadVisible,true);}
 const timing=await p.evaluate(()=>{const x=[];for(let k=0;k<7;k++){const t=performance.now();__audit.draw('cab');__audit.renderer.getContext().finish();x.push(performance.now()-t)}return x.sort((a,b)=>a-b)});
 data.finishedMs={samples:timing,p50:timing[3],p95:timing[6]};assert.deepEqual(data.errors,[]);assert.deepEqual(data.shader,[]);assert.deepEqual(data.missing,[]);
 console.log(JSON.stringify({profile,version,readyMs:data.readyMs,startMs:data.startMs,launch:data.launch.buttons,quiz:data.quiz.buttons,problems:data.problems,render:data.views.cab.render,finishedMs:data.finishedMs,fog:data.views.cab.fog,brake:data.brakeReleased}));
} finally {await writeFile(evidence+'/results.json',JSON.stringify(data,null,2));await ctx.close();await browser.close();server.close()}
