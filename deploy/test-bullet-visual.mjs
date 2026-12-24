// Isolated local lab. No live API, wagers, real transfers, remote imagery or multiplayer.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=resolve(process.env.BASELINE_ASSET_DIR||'../train-baseline'), out=resolve(process.env.EVIDENCE_DIR||'train-evidence');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,640,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const files=['bullet-train.js','bullet-train.css','bullet-train.html','bullet-cab.js','bullet-train-core.js','bullet-trivia-bank.js','bullet-quiz-voice.js'];
let all=[];
try{for(const profile of (process.env.PROFILES||'desktop').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const [width,height,mobile,dpr]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(90000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))warnings.push(m.text().slice(0,300));});page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{window.__fixtureSeed=7529;Math.random=()=>((window.__fixtureSeed=Math.imul(window.__fixtureSeed,1664525)+1013904223|0)>>>0)/4294967296;window.__bulletFreeze=true;});
 await page.routeWebSocket('**/*',w=>w.close());
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();const f=u.pathname.split('/').at(-1);
 if(f==='bullet-train.js'){let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');s=s.replace('requestAnimationFrame(loop); const raw','if(!window.__bulletFreeze) requestAnimationFrame(loop); const raw');s=s.replace('step(dt); quizFrame(); hud();','step(dt); if(window.__bulletAutoQuiz) quizFrame(); hud();');s+='\nwindow.__bullet={THREE,renderer,scene,camera,st,cars,cab,loop,step,quizFrame,keys,touch,trackAt,streamDecor,STATION,get tr(){return tr}};';return r.fulfill({contentType:'text/javascript',body:s});}
 if(version==='before'&&files.includes(f))return r.fulfill({contentType:f.endsWith('html')?'text/html':f.endsWith('css')?'text/css':'text/javascript',body:await readFile(resolve(base,f),'utf8')});return r.continue();});
 const begin=Date.now();await page.goto(origin+'/casino-floor/bullet-train.html?noimagery&sky=day&wx=clear'+(process.env.QUALITY?'&quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.__bullet,{timeout:120000});
 const ready=Date.now()-begin;const tick=()=>page.evaluate(()=>__bullet.loop(performance.now()));
 await page.locator('#bt-online').uncheck();if(await page.locator('#bt-quiz-auto').isEnabled())await page.locator('#bt-quiz-auto').uncheck();
 await page.locator('[data-dir="1"]').click();await page.waitForFunction(()=>__bullet.st.phase==='run');await tick();
 const boot=Date.now()-begin;
 if(process.env.FIXED_BUFFER)await page.evaluate(()=>{__bullet.renderer.setPixelRatio(1);__bullet.renderer.setSize(innerWidth,innerHeight);});
 const metrics=await page.evaluate(()=>{const z=__bullet,r=z.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return {gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,aa:g.getContextAttributes().antialias,shadow:r.shadowMap.enabled,fov:z.camera.fov};});
 const probes={};
 async function capture(name,probe=true){await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86});if(!probe)return;probes[name]=await page.evaluate(()=>{const z=__bullet,r=z.renderer,g=r.getContext(),pix=new Uint8Array(4),a=[];for(let i=0;i<4;i++){const t=performance.now();r.render(z.scene,z.camera);g.finish();g.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,pix);if(i>0)a.push(performance.now()-t);}return {samples:a,calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,camera:z.camera.position.toArray(),shadow:r.shadowMap.enabled,fov:z.camera.fov};});probes[name].median=med(probes[name].samples);await writeFile(out+'/'+version+'-'+profile+'-partial.json',JSON.stringify({profile,version,ready,boot,metrics,probes},null,2));}
 await capture('station');
 // Stage a matching route position; the real train model/camera and physical simulation remain authoritative.
 await page.evaluate(()=>{const z=__bullet;z.st.s=z.STATION.kc+15000;z.st.decoT=0;z.st.hudT=0;z.st.sideAt=null;document.getElementById('bt-toast').hidden=true;document.getElementById('ez-nav')?.style.setProperty('display','none');});
 await tick();await capture('cab');
 const hitTargets=()=>page.evaluate(()=>[...document.querySelectorAll('.bt-touch button')].map(e=>{const b=e.getBoundingClientRect();return{id:e.dataset.t||e.dataset.k,w:b.width,h:b.height,inside:b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),label:e.getAttribute('aria-label')};}));
 const controls=await hitTargets();
 if(mobile&&version==='after'){await page.locator('#ph-menu').tap();await page.locator('#ph-tabs button',{hasText:'SPEED'}).tap();await page.locator('#ph-sheet .bt-inst').waitFor({state:'visible'});await page.locator('#ph-away').tap();await page.locator('#ph-sheet').waitFor({state:'hidden'});await page.locator('#ph-menu').tap();await page.locator('#ph-tabs button',{hasText:'WEATHER'}).tap();await page.locator('#ph-sheet .bb-kcsky').waitFor({state:'visible'});await page.locator('#ph-away').tap();await page.locator('#ph-sheet').waitFor({state:'hidden'});}
 const key=async code=>{if(mobile&&version==='after')await page.locator('[data-k='+code+']').tap();else await page.keyboard.press(code==='KeyV'?'v':code==='KeyW'?'w':'s');};
 await key('KeyV');await tick();assert.equal(await page.evaluate(()=>__bullet.st.view),'chase');await capture('chase');
 await key('KeyV');await tick();assert.equal(await page.evaluate(()=>__bullet.st.view),'side');await capture('side');
 await key('KeyV');await tick();assert.equal(await page.evaluate(()=>__bullet.st.view),'sky');await capture('sky');
 await key('KeyV');await tick();assert.equal(await page.evaluate(()=>__bullet.st.view),'cab');
 const before=await page.evaluate(()=>({s:__bullet.st.s,v:__bullet.tr.v}));
 for(let i=0;i<5;i++)await key('KeyW');
 assert.equal(await page.evaluate(()=>__bullet.st.notch),5);
 await page.evaluate(()=>BulletTrain.simulate(5));
 const after=await page.evaluate(()=>({s:__bullet.st.s,v:__bullet.tr.v,heat:__bullet.tr.heat,notch:__bullet.st.notch}));
 assert.ok(after.s>before.s&&after.v>before.v);
 if(mobile&&version==='after'){
  const cd=await ctx.newCDPSession(page), b=await page.locator('[data-t=brake]').boundingBox();await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});assert.equal(await page.evaluate(()=>__bullet.touch.brake),true);await page.evaluate(()=>BulletTrain.simulate(1));await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>__bullet.touch.brake),false);await cd.detach();
  assert.ok(controls.every(x=>x.w>=44&&x.h>=44&&x.inside&&x.hit&&x.label),JSON.stringify(controls));
 }else{await page.keyboard.down('Space');await page.evaluate(()=>BulletTrain.simulate(1));await page.keyboard.up('Space');}
 const braked=await page.evaluate(()=>({v:__bullet.tr.v,brake:__bullet.tr.brake}));
 assert.ok(braked.v<after.v&&braked.brake>0);
 // Force the next wall-clock slot only for local repeatable UI; no quiz rules are mocked.
 await page.evaluate(()=>{__bullet.st.lastSlot=-1;window.__fixtureSeed=4321;const now=Date.now;try{Date.now=()=>1735000000000;__bullet.quizFrame();}finally{Date.now=now;}});await page.locator('#bt-quiz').waitFor({state:'visible'});
 const quiz=await page.evaluate(()=>({id:__bullet.st.quiz.id,text:__bullet.st.quiz.text,choices:__bullet.st.quiz.choices,answer:__bullet.st.quiz.answer,seen:__bullet.st.seenQuestions.size}));
 if(version==='after'&&mobile){const quizControls=await hitTargets();assert.ok(quizControls.every(x=>x.hit&&x.inside),JSON.stringify(quizControls));}
 await capture('quiz',false);
 await page.locator('#bt-q-choices button').nth(quiz.answer).click();
 const answered=await page.evaluate(()=>({done:__bullet.st.quiz.done,right:__bullet.st.riders[0].right,wrong:__bullet.st.riders[0].wrong,credits:JSON.parse(localStorage.getItem('bb-truth-ave-v1')||'{}').afk,seen:__bullet.st.seenQuestions.size}));assert.deepEqual(answered,{done:true,right:1,wrong:0,credits:252,seen:1});
 // Compare reverse-facing cab and nose without re-running the entire journey.
 await page.evaluate(()=>{const z=__bullet;z.st.quiz=null;document.getElementById('bt-quiz').hidden=true;z.st.dir=-1;z.st.s=z.STATION.stl-15000;z.st.view='cab';z.st.sideAt=null;z.st.decoT=0;z.st.hudT=0;});await tick();await capture('west-cab');
 const extra={};
 if(version==='after'&&process.env.MOTION!=='normal'){extra.motion=await page.evaluate(()=>({preferred:matchMedia('(prefers-reduced-motion: reduce)').matches,cabRoll:__bullet.cab.group.rotation.z,trainRoll:__bullet.cars[0].rotation.z,alarmAnimation:getComputedStyle(document.getElementById('bt-over')).animationName}));assert.deepEqual(extra.motion,{preferred:true,cabRoll:0,trainRoll:0,alarmAnimation:'none'});}
 if(version==='after' && process.env.EXTRA_INPUTS){
  // Horn event and camera look should remain responsive; do not claim audible output.
  const prior=await page.evaluate(()=>__bullet.st.horned);
  await key('KeyW'); if(mobile)await page.locator('[data-k=KeyH]').tap();else await page.keyboard.press('h');
  extra.horn=await page.evaluate(()=>({horned:__bullet.st.horned,t:__bullet.st.t,held:__bullet.keys.has('KeyH')}));assert.equal(extra.horn.horned,extra.horn.t);assert.notEqual(prior,extra.horn.horned);assert.equal(extra.horn.held,false);
  if(mobile){const cd=await ctx.newCDPSession(page),b=await page.locator('[data-t=emerg]').boundingBox();await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});assert.equal(await page.evaluate(()=>__bullet.touch.emerg),true);await page.evaluate(()=>BulletTrain.simulate(.2));extra.emergency=await page.evaluate(()=>({brake:__bullet.tr.brake,held:__bullet.touch.emerg}));await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>__bullet.touch.emerg),false);await cd.detach();}
  else{await page.keyboard.down('x');await page.evaluate(()=>BulletTrain.simulate(.2));extra.emergency=await page.evaluate(()=>({brake:__bullet.tr.brake,held:__bullet.keys.has('KeyX')}));await page.keyboard.up('x');assert.equal(await page.evaluate(()=>__bullet.keys.has('KeyX')),false);}
  assert.ok(extra.emergency.held&&extra.emergency.brake>0);
  if(!mobile){const old=await page.evaluate(()=>__bullet.st.look);await page.mouse.move(width*.5,height*.35);await page.mouse.down();await page.mouse.move(width*.6,height*.35,{steps:3});await page.mouse.up();extra.look=await page.evaluate(()=>__bullet.st.look);assert.ok(Math.abs(extra.look-old)>.1);}
 }
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 const result={profile,version,quality:process.env.QUALITY||'auto',motion:process.env.MOTION||'reduce',fixedBuffer:!!process.env.FIXED_BUFFER,ready,boot,metrics,probes,controls,before,after,braked,quiz,answered,extra,errors,warnings,missing};all.push(result);await writeFile(out+'/report.json',JSON.stringify(all,null,2));console.log(JSON.stringify(result));
 }finally{await ctx.close()}
}}finally{await browser.close();server.close()}
