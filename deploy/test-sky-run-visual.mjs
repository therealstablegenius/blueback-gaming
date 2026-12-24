// Isolated, deterministic browser probes for Sky Run. No production state or network.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR; assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'sky-run-evidence'); await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
try {for (const profile of process.env.PROFILE?process.env.PROFILE.split(','):['desktop','mobile']) for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
 const [width,height,mobile,dpr]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
 try {
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(60000);
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.stack||e.message);});page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,800));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{let s=8272509;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;});
 await page.routeWebSocket('**/*',w=>w.close());
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();const f=u.pathname.split('/').at(-1);
 if(f==='paramotor.js'){
  let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');
  s=s.replace('requestAnimationFrame(loop);','if(!window.__skyFreeze) requestAnimationFrame(loop);');
  s+='\nwindow.__sky={THREE,renderer,rig,scene,camera,terrain,st,get pm(){return pm},loop,input,touchHold};';
  return route.fulfill({contentType:'text/javascript',body:s});
 }
 if(version==='before'&&['paramotor.html','paramotor.css','paramotor-core.js','paraglider-asset.js','kc-sky.js'].includes(f))return route.fulfill({contentType:f.endsWith('html')?'text/html':f.endsWith('css')?'text/css':'text/javascript',body:await readFile(resolve(base,f),'utf8')});
 return route.continue();
 });
 const t=Date.now();await page.goto(origin+'/casino-floor/paramotor.html?'+(process.env.TERRAIN==='offline'?'':'flat&noimagery&')+'sky=day&wx='+(process.env.WEATHER||'clear')+(process.env.QUALITY?'&quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__sky);
 await page.getByRole('button',{name:/FREE FLIGHT/}).click();await page.waitForFunction(()=>__sky.st.phase==='fly');const startMs=Date.now()-t;
 await page.evaluate(()=>__sky.rig.userData.pilot.userData.humanReady||false);
 const initial=await page.evaluate(()=>{const r=__sky.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],aa:g.getContextAttributes().antialias,controls:[...document.querySelectorAll('.pm-touch button')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{id:e.dataset.hold||e.dataset.k,w:b.width,h:b.height,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),inside:b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight};}),fog:[__sky.scene.fog.near,__sky.scene.fog.far],skinned:!!__sky.rig.userData.pilot.userData.rig.body};});
 const times=await page.evaluate(()=>new Promise(r=>{let last,n=0,a=[];function f(t){if(last&&n>2)a.push(t-last);last=t;if(++n>=12)r(a);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
 await page.evaluate(()=>window.__skyFreeze=true);await page.waitForTimeout(100);
 const probes={};
 const stage=async (name,air,view)=>{await page.evaluate(({air,view})=>{const z=__sky,p=z.pm;p.onGround=!air;p.inflate=air?1:0;p.pos.y=z.terrain.height(p.pos.x,p.pos.z)+(air?300:0);p.bank=0;p.rpm=air?5000:0;p.v=air?11:0;p.runV=0;z.st.phase='paused';z.st.view=view;z.st.inp={bl:0,br:0,bar:0};let now=Math.max(performance.now(),window.__skyTestNow||0);for(let i=0;i<14;i++)z.loop(now+=50);window.__skyTestNow=now;},{air,view});
 await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86});
 probes[name]=await page.evaluate(({width,height})=>{const z=__sky,r=z.renderer,g=r.getContext(),ratio=r.getPixelRatio(),m=z.rig.userData.pilot.userData.rig;const visual={hip:m.legs[0].hip.rotation.x,knee:m.legs[0].knee.rotation.x,shoulder:m.arms[0].sh.rotation.x,elbow:m.arms[0].elbow.rotation.x,clouds:z.scene.children.filter(o=>o.name==='Sky Run cloud layer').length,fog:[z.scene.fog.near,z.scene.fog.far]};r.setPixelRatio(1);r.setSize(width,height,false);const measure=()=>{const s=[],pix=new Uint8Array(4);for(let i=0;i<4;i++){let t=performance.now();r.render(z.scene,z.camera);g.finish();g.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,pix);if(i)s.push(performance.now()-t);}return s;};const samples=measure(),v={samples,calls:r.info.render.calls,triangles:r.info.render.triangles,buffer:[r.domElement.width,r.domElement.height],visual};r.setPixelRatio(ratio);r.setSize(width,height,false);v.actualSamples=measure();return v;},{width,height});
 probes[name].median=med(probes[name].samples);probes[name].actualMedian=med(probes[name].actualSamples);
 };
 await stage('ground',false,'side');await stage('airborne-side',true,'side');if(!process.env.SMOKE){await stage('airborne-chase',true,'chase');await stage('pilot',true,'pilot');}
 // Dedicated matched inspection camera, not a claim about the normal gameplay scale.
 await page.evaluate(()=>{const z=__sky,p=z.pm;z.camera.position.set(p.pos.x+3.4,p.pos.y+2.2,p.pos.z+4.5);z.camera.lookAt(p.pos.x,p.pos.y+1.05,p.pos.z);z.renderer.render(z.scene,z.camera);window.__skyHidden=[...document.body.children].filter(e=>e.id!=='stage').map(e=>[e,e.style.visibility]);window.__skyHidden.forEach(([e])=>e.style.visibility='hidden');});
 await page.screenshot({path:out+'/'+version+'-'+profile+'-equipment-inspection.jpg',type:'jpeg',quality:86});
 await page.evaluate(()=>window.__skyHidden.forEach(([e,v])=>e.style.visibility=v));
 // Real game input and physics, using a fresh free-flight state in memory.
 await page.evaluate(()=>{window.SkyRun.startMission('free');});
 await page.keyboard.down('w');await page.keyboard.down('Shift');assert.equal(await page.evaluate(()=>__sky.input().run&&__sky.input().thrUp),true);await page.evaluate(()=>SkyRun.simulate(8));await page.keyboard.up('Shift');await page.keyboard.up('w');
 const flight=await page.evaluate(()=>({onGround:__sky.pm.onGround,agl:__sky.pm.agl,run:__sky.input().run,throttle:__sky.pm.throttle}));assert.ok(!flight.onGround,JSON.stringify(flight));
 await page.keyboard.press('v');const viewAfter=await page.evaluate(()=>__sky.st.view);
 await page.keyboard.press('p');const pauseAfter=await page.evaluate(()=>__sky.st.phase);await page.keyboard.press('p');const resumeAfter=await page.evaluate(()=>__sky.st.phase);
 if(version==='after'){
  assert.equal(pauseAfter,'paused');assert.equal(resumeAfter,'fly');assert.equal(probes['ground'].visual.hip,0);assert.ok(probes['airborne-side'].visual.hip<-.8&&probes['airborne-side'].visual.knee>.6);
  const joined=await page.evaluate(()=>{const z=__sky,u=z.rig.userData,g=u.straps.geometry.attributes.position;z.rig.updateMatrixWorld(true);let max=0;for(let i=0;i<2;i++){const s=i?1:-1,p=z.rig.worldToLocal(u.asset.linesGroup.localToWorld(new z.THREE.Vector3(-s*.24,.45,0)));max=Math.max(max,p.distanceTo(new z.THREE.Vector3(g.getX(i*2+1),g.getY(i*2+1),g.getZ(i*2+1))));}return max;});
  assert.ok(joined<.0001,joined);
  const def=await page.evaluate(()=>{const a=__sky.rig.userData.asset,g=a.lineAnchors[1].geometry.attributes.position;a.updateAeroelasticDeformation(0,0,0,100,.05,true);const first=g.getY(3),last=g.getY(g.count-1);a.updateAeroelasticDeformation(1,0,0,100,.05,true);return {left:g.getY(3)-first,right:g.getY(g.count-1)-last};});
  assert.ok(def.left<0&&Math.abs(def.right)<1e-5,JSON.stringify(def));
  await page.keyboard.down('w');await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>__sky.input().run),false);await page.keyboard.up('w');
  if(mobile){assert.ok(initial.controls.every(c=>c.w>=44&&c.h>=44&&c.hit&&c.inside),JSON.stringify(initial.controls));const sess=await ctx.newCDPSession(page),b=await page.locator('[data-hold=KeyW]').boundingBox();await sess.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});assert.equal(await page.evaluate(()=>__sky.input().run),true);await sess.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>__sky.input().run),false);await page.locator('[data-k=KeyP]').tap();assert.equal(await page.evaluate(()=>__sky.st.phase),'paused');await page.locator('[data-k=KeyP]').tap();assert.equal(await page.evaluate(()=>__sky.st.phase),'fly');
    await page.evaluate(()=>SkyRun.startMission('free'));
    const power=await page.locator('[data-hold=ShiftLeft]').boundingBox();
    await sess.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2},{id:2,x:power.x+power.width/2,y:power.y+power.height/2}]});
    assert.ok(await page.evaluate(()=>__sky.input().run&&__sky.input().thrUp));
    await page.evaluate(()=>SkyRun.simulate(8));assert.ok(await page.evaluate(()=>!__sky.pm.onGround));
    await sess.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    assert.ok(await page.evaluate(()=>!__sky.input().run&&!__sky.input().thrUp));
    await page.locator('#ph-menu').tap();await page.getByRole('button',{name:'MAP',exact:true}).tap();assert.ok(await page.locator('#pm-map').isVisible());await page.locator('#ph-away').tap();
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({profile,version,terrain:process.env.TERRAIN||'flat',weather:process.env.WEATHER||'clear',quality:process.env.QUALITY||'auto',motion:process.env.MOTION||'reduced',startMs,initial,raf:{median:med(times),samples:times},probes,flight,viewAfter,pauseAfter,resumeAfter,pooled:med(Object.values(probes).flatMap(p=>p.samples)),actualPooled:med(Object.values(probes).flatMap(p=>p.actualSamples)),errors,warnings,missing}));
 }finally{await ctx.close();}
}}finally{await browser.close();await new Promise(r=>server.close(r));}
