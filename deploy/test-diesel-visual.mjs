// Local fixture only. No production user, wager, wallet or credit transaction.
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {cpus,platform,arch} from 'node:os';
import {createHash} from 'node:crypto';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const version=process.env.VISUAL_VERSION||'after';
const profile=process.env.PROFILE||'desktop',sizes={desktop:[960,540],mobile:[390,844],small:[320,568],landscape:[844,390]};
const [w,h]=sizes[profile],mobile=profile!=='desktop';
const evidence=resolve(process.env.EVIDENCE_DIR||'diesel-evidence');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
const data={version,profile,viewport:[w,h],dpr:1,browser:browser.version(),host:{cpu:cpus()[0]?.model,platform:platform(),arch:arch()},errors:[],shader:[],missing:[],problems:[],sourceSHA256:{}};
try {
 const p=await ctx.newPage();p.on('pageerror',e=>data.errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))data.shader.push(m.text().slice(0,1000))});p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|glb|png|jpg|hdr)$/.test(new URL(r.url()).pathname))data.missing.push(r.status()+' '+new URL(r.url()).pathname)});
 await ctx.addInitScript(()=>{let seed=93177;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
 await p.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   const f=u.pathname.split('/').pop();
   if(['diesel.js','diesel.css','diesel.html'].includes(f)){
     let body=await readFile(resolve(version==='before'?process.env.BASELINE_ASSET_DIR:'dist-casino/casino-floor',f),'utf8');
     data.sourceSHA256[f]=createHash('sha256').update(body).digest('hex');
     if(f==='diesel.css')body+='\nbody[data-local-audit] :is(#sd-hud,#sd-setup,#sd-over,#sd-toast,.bb-kcsky,#ph,#ph-msgs){visibility:hidden!important}';
     if(f==='diesel.js'){
       assert.ok(body.includes('function loop(now) {\n  requestAnimationFrame(loop);'));
       body=body.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if(!window.__auditFreeze)requestAnimationFrame(loop);');
       body+='\nwindow.__audit={renderer,camera,scene,draw:(view)=>{st.phase="audit";st.cam=view==="hero"||view==="rear"?"chase":view;st.follow=0;st.drive=null;st.look=0;st.t=12;const t=trucks[0],p=pointAt(STOP_S[0]+600);t.place(p.x+Math.cos(p.hdg)*-5.5,p.z-Math.sin(p.hdg)*-5.5,p.hdg);t.steer=0;poseRig(rigs[0],t);camera.position.set(0,2000,0);last=performance.now();loop(last);if(view==="hero"||view==="rear"){const dir=view==="hero"?1:-1,h=t.hdg;camera.position.set(t.x+Math.sin(h)*(dir===1?11:-23)+Math.cos(h)*10,5.5,t.z+Math.cos(h)*(dir===1?11:-23)-Math.sin(h)*10);camera.lookAt(t.x-Math.sin(h)*(dir===1?1:12),2.15,t.z-Math.cos(h)*(dir===1?1:12));renderer.render(scene,camera)}},wheelProbe:()=>{const t=trucks[0],r=rigs[0],u=r.userData,result={};const wheel=u.steerL,read=()=>wheel.userData.roll?.rotation.x??wheel.rotation.x;for(const n of [30,60]){t.place(0,0,0);t.v=0;t.steer=0;poseRig(r,t);const start=read();t.v=10;for(let i=0;i<n;i++){t.z+=10/n;poseRig(r,t)}result[n]=Math.atan2(Math.sin(read()-start),Math.cos(read()-start));}t.v=-3;t.steer=0.25;const before=read();t.z-=3;poseRig(r,t);result.reverse=Math.atan2(Math.sin(read()-before),Math.cos(read()-before));result.steer=wheel.rotation.y;result.nested=!!wheel.userData.roll;return result}};';
     }
     return r.fulfill({contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body});
   }return r.continue();
 });
 let t=Date.now();await p.goto(origin+'/casino-floor/diesel.html?sky=day&wx=clear',{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.StartYoDiesel&&document.querySelectorAll('.sd-seat').length===6,null,{timeout:120000});data.readyMs=Date.now()-t;
 const snap=()=>p.evaluate(()=>{
   const B=StartYoDiesel,a=__audit,r=a.renderer,gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),T=B.trucks[0];
   const rect=el=>{let b=el.getBoundingClientRect();return[b.x,b.y,b.width,b.height]};const hit=el=>{let [x,y,w,h]=rect(el),v=document.elementFromPoint(x+w/2,y+h/2);return w>0&&h>0&&(v===el||el.contains(v))};
   const buttons=Array.from(document.querySelectorAll('.sd-touch button,#sd-broker button,#sd-roll,#sd-start,#ph-menu')).filter(b=>b.getBoundingClientRect().width>0).map(b=>({key:b.dataset.k||b.dataset.t||b.id||b.textContent,rect:rect(b),hit:hit(b),name:b.getAttribute('aria-label')||b.textContent}));
   return {phase:B.st.phase,view:B.st.cam,tablePhase:B.table?.phase,v:T?.v,steer:T?.steer,brake:T?.brake,throttle:T?.throttle,x:T?.x,z:T?.z,touch:{...B.st.touch},buttons,setup:rect(document.querySelector('#sd-setup')),board:rect(document.querySelector('#sd-board')),canvas:[r.domElement.width,r.domElement.height],docWidth:document.documentElement.scrollWidth,render:{...r.info.render},memory:{...r.info.memory},camera:a.camera.position.toArray(),fov:a.camera.fov,truckCount:B.trucks.length,gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
 });
 const shot=name=>p.screenshot({path:evidence+'/'+name+'.jpg',type:'jpeg',quality:85,timeout:120000});
 data.menu=await snap();await shot('menu');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));data.menuRepeat=await snap();
 if(version==='after'){assert.ok(data.menu.setup[0]>=-1&&data.menu.setup[0]+data.menu.setup[2]<=w+1);if(mobile)assert.deepEqual(data.menu.camera,data.menuRepeat.camera);}
 t=Date.now();await p.locator('#sd-start').click({timeout:60000});await p.waitForFunction(()=>StartYoDiesel.table?.phase==='roll',null,{timeout:60000});data.startMs=Date.now()-t;data.table=await snap();await shot('table');
 await p.locator('#sd-roll').click({timeout:60000});await p.waitForFunction(()=>!document.querySelector('#sd-broker').hidden,null,{timeout:120000});data.broker=await snap();await shot('broker');
 const opts=p.locator('#sd-options .sd-opt.pay'); assert.ok(await opts.count()>0,'fixture rolled a freight option');await opts.first().click({timeout:60000});await p.waitForFunction(()=>StartYoDiesel.st.phase==='drive',null,{timeout:60000});data.drive=await snap();await shot('drive');
 async function touch(key,type='touchStart'){const el=p.locator('[data-t="'+key+'"],[data-k="'+key+'"]').first(),b=await el.boundingBox(),cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]:[]});return cdp;}
 if(mobile){
  const gas=data.drive.buttons.find(b=>b.key==='gas');if(gas?.hit){const cd=await touch('gas');await p.waitForFunction(()=>StartYoDiesel.trucks[0].v>0.3,null,{timeout:60000});data.movement=await snap();await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cd.detach();}else data.problems.push('gas obstructed');
 }else{await p.keyboard.down('KeyW');await p.waitForFunction(()=>StartYoDiesel.trucks[0].v>0.3,null,{timeout:60000});data.movement=await snap();await p.keyboard.up('KeyW');}
 if(mobile){const b=(await snap()).buttons.find(b=>b.key==='KeyV');if(b?.hit){const cd=await touch('KeyV');await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cd.detach();}else data.problems.push('camera obstructed');}else await p.keyboard.press('KeyV');
 if(version==='after')await p.waitForFunction(()=>StartYoDiesel.st.cam==='cab',null,{timeout:15000});
 data.cam=await snap();await shot('cab-live');
 if(mobile){const b=(await snap()).buttons.find(b=>b.key==='brake');if(b?.hit){const cd=await touch('brake');await p.waitForFunction(()=>StartYoDiesel.trucks[0].brake>0.5,null,{timeout:15000});data.brakeHeld=await snap();await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForFunction(()=>!StartYoDiesel.st.touch.brake,null,{timeout:15000});await cd.detach();data.brakeReleased=true;}else data.problems.push('brake obstructed');}
 else{await p.keyboard.down('Space');await p.waitForFunction(()=>StartYoDiesel.trucks[0].brake>0.5,null,{timeout:15000});data.brakeHeld=await snap();await p.keyboard.up('Space');await p.waitForFunction(()=>StartYoDiesel.trucks[0].brake<0.5,null,{timeout:15000});data.brakeReleased=true;}
 if(version==='after'){assert.ok(data.movement?.v>0.3);assert.equal(data.cam.view,'cab');assert.ok(data.brakeReleased);if(mobile){assert.equal(data.drive.buttons.filter(b=>['left','right','brake','gas','KeyR','KeyJ','KeyY','KeyV'].includes(b.key)&&b.hit&&b.rect[2]>=44&&b.rect[3]>=44).length,8);await p.locator('#ph-menu').waitFor({state:'visible',timeout:15000});await p.locator('#ph-menu').click();await p.getByRole('button',{name:'TRUCK',exact:true}).click();data.drawer=await p.evaluate(()=>({visible:!document.querySelector('#ph-sheet').hidden,speed:document.querySelector('#ph-sheet #sd-mph')?.textContent}));assert.ok(data.drawer.visible&&data.drawer.speed!==undefined);await shot('drawer');await p.locator('#ph-away').click();}}
 if(version==='after'&&mobile){const cd=await touch('right');await p.waitForFunction(()=>StartYoDiesel.st.touch.right,null,{timeout:15000});await p.evaluate(()=>dispatchEvent(new Event('blur')));await p.waitForFunction(()=>!StartYoDiesel.st.touch.right,null,{timeout:15000});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cd.detach();data.blurReleased=true;}
 data.raf=await p.evaluate(()=>new Promise(resolve=>{const samples=[];let last;function frame(t){if(last!==undefined)samples.push(t-last);last=t;if(samples.length<40)requestAnimationFrame(frame);else{const sorted=[...samples].sort((a,b)=>a-b);resolve({samples,p50:sorted[19],p95:sorted[37],max:sorted[39]})}}requestAnimationFrame(frame)}));
 await p.evaluate(()=>{window.__auditFreeze=true;document.body.dataset.localAudit=''});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));data.views={};
 for(const view of ['hero','rear','cab','chase','dock']){await p.evaluate(view=>__audit.draw(view),view);await shot(view);data.views[view]=await snap();}
 const timing=await p.evaluate(()=>{const x=[];for(let k=0;k<7;k++){const t=performance.now();__audit.draw('cab');__audit.renderer.getContext().finish();x.push(performance.now()-t)}return x.sort((a,b)=>a-b)});
 data.finishedMs={samples:timing,p50:timing[3],p95:timing[6]};data.wheels=await p.evaluate(()=>__audit.wheelProbe());
 if(version==='after'){assert.ok(data.wheels.nested);assert.ok(Math.abs(data.wheels[30]-data.wheels[60])<1e-6);assert.ok(Math.abs(data.wheels[60]-Math.atan2(Math.sin(10/.52),Math.cos(10/.52)))<1e-6);assert.ok(Math.abs(data.wheels.steer-.25)<1e-6);assert.ok(Math.abs(data.wheels.reverse-Math.atan2(Math.sin(-3*Math.cos(.25)/.52),Math.cos(-3*Math.cos(.25)/.52)))<1e-6);}
 assert.deepEqual(data.errors,[]);assert.deepEqual(data.shader,[]);assert.deepEqual(data.missing,[]);
 console.log(JSON.stringify({profile,version,readyMs:data.readyMs,startMs:data.startMs,drive:data.drive.buttons,problems:data.problems,render:data.views.cab.render,finishedMs:data.finishedMs,raf:data.raf,wheels:data.wheels,brake:data.brakeReleased}));
} finally {await writeFile(evidence+'/results.json',JSON.stringify(data,null,2));await ctx.close();await browser.close();server.close()}
