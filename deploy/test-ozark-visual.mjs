// Deterministic, isolated browser study; no production writes or external network.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR; assert.ok(base,'freeze a live-matched baseline first');
const out=resolve(process.env.EVIDENCE_DIR||'ozark-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
const stats=a=>({median:med(a),p95:p95(a),samples:a});
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles))for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
 const [width,height,mobile,dpr]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(45000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,800));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{let s=8272509;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296; Object.defineProperty(HTMLCanvasElement.prototype,'requestPointerLock',{value(){return Promise.resolve();},configurable:true});});
 await page.routeWebSocket('**/*',w=>w.close());
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();const f=u.pathname.split('/').at(-1);
 if(f==='ozark-dive.js'){
  let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');
  assert.ok(s.includes('requestAnimationFrame(loop);'));
  s=s.replace('requestAnimationFrame(loop);','if(!window.__ozFreeze)requestAnimationFrame(loop);');
  s+='\nwindow.__oz={THREE,renderer,scene,camera,st,pos,vel,keys,touch,swim,caveEvents,hud,interact,BOAT,TOWN,TOWN_Y,TREASURE,CAVE_NODES,CIPHERS,gate,rockfall,beam,lamp,surfU,causticU,life,chests,ciphers,monsters,get diver(){return diver},get composer(){return composer},stepFrame:()=>loop(last+1000/60),get gateAnim(){return gateAnim}};';
  if(version==='after')s+='\n__oz.motion=motion;__oz.quality=quality;__oz.waterLight=waterLight;';
  return route.fulfill({contentType:'text/javascript',body:s});
 }
 if(version==='before'&&['ozark-dive.html','ozark-dive.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(base,f),'utf8')});
 return route.continue();});
 const t=Date.now(); await page.goto(origin+'/casino-floor/ozark-dive.html'+(process.env.QUALITY?'?quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__oz);const readyMs=Date.now()-t;
 await page.screenshot({path:out+'/'+version+'-'+profile+'-menu.jpg',type:'jpeg',quality:85});
 const start=Date.now();await page.getByRole('button',{name:'DIVE ▸',exact:true}).click();await page.waitForFunction(()=>window.__oz?.st.phase==='dive');const startMs=Date.now()-start;
 await page.waitForTimeout(450);await page.screenshot({path:out+'/'+version+'-'+profile+'-spawn.jpg',type:'jpeg',quality:85});
 const initial=await page.evaluate(()=>{const z=__oz,r=z.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',drawingBuffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],aa:g.getContextAttributes().antialias,post:!!z.composer,overflow:[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight],controls:[...document.querySelectorAll('.dv-touch button')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{name:e.getAttribute('aria-label')||e.textContent.trim(),k:e.dataset.k,w:b.width,h:b.height,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};})};});
 const cadence=await page.evaluate(()=>new Promise(r=>{let prev,n=0;const a=[];function f(t){if(prev&&n>4)a.push(t-prev);prev=t;if(++n>=35)r(a);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
 // Real key press and actual held simulation; fixture below accelerates coverage of remote chambers.
 const y=await page.evaluate(()=>__oz.pos.y);await page.keyboard.down('c');await page.waitForFunction(v=>__oz.pos.y<v-.18,y);await page.keyboard.up('c');
 await page.keyboard.press('f');assert.equal(await page.evaluate(()=>__oz.st.light),true);await page.keyboard.press('f');assert.equal(await page.evaluate(()=>__oz.st.light),false);
 if(version==='after'){
  assert.ok(!initial.overflow.some(Boolean));assert.ok(initial.controls.every(c=>c.w>=44&&c.h>=44&&c.hit),JSON.stringify(initial.controls));
  if(mobile){
   const sess=await ctx.newCDPSession(page),point=await page.locator('.dv-touch [data-k="KeyC"]').boundingBox(),y=await page.evaluate(()=>__oz.pos.y);
   await sess.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x+point.width/2,y:point.y+point.height/2}]});await page.waitForFunction(y=>__oz.pos.y<y-.12,y);
   await sess.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>__oz.keys.has('KeyC')),false);
   const light=page.getByRole('button',{name:'Dive light'});await light.tap();assert.equal(await page.evaluate(()=>__oz.st.light),true);await light.tap();assert.equal(await page.evaluate(()=>__oz.st.light),false);
   // Shared phone drawer still opens and shows real gauge values.
   await page.getByRole('button',{name:'Screens: map, health and more'}).tap();
   await page.getByRole('button',{name:'GAUGES',exact:true}).tap();assert.ok(await page.locator('.dv-computer').isVisible());
   await page.getByRole('button',{name:'Put this screen away'}).tap();
  }
  await page.keyboard.down('c');await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>__oz.keys.has('KeyC')),false);await page.keyboard.up('c');
 }
 await page.evaluate(()=>{window.__ozFreeze=true;});await page.waitForTimeout(350);
 // All game mechanics remain real: test actual chest interaction, all ciphers, gate and finish with no production save.
 await page.evaluate(()=>{const z=__oz;z.pos.copy(z.chests[0].g.position).add(new z.THREE.Vector3(0,.5,0));z.interact();});assert.equal(await page.evaluate(()=>__oz.st.treasure.length),1);
 await page.evaluate(()=>{const z=__oz;z.pos.set(...z.CAVE_NODES.H);z.caveEvents(1/60);});assert.equal(await page.evaluate(()=>__oz.st.collapsed),true);
 await page.evaluate(()=>{const z=__oz;for(const c of z.ciphers){z.pos.copy(c.g.position);z.caveEvents(1/60);}});assert.ok(await page.evaluate(()=>__oz.st.ciphers===8&&__oz.st.gateOpen));
 // Comparative camera fixtures: surface looking toward the dive boat, shallows looking toward the descent rope,
 // bank entry, cave chamber and unlit chamber. Keep exact positions, orientation and light toggle equal.
 const views=[
 {name:'boat',p:[36,.18,239],target:[40,1,250],light:false},
 {name:'shallow',p:[30,-6,100],target:[30,-27,90],light:true},
 {name:'town',p:[-28,-43,1],target:[-30,-43,-14],light:true},
 {name:'cave',p:[0,-121,-480],target:[-8,-120,-489],light:true},
 {name:'dark',p:[0,-121,-480],target:[-8,-120,-489],light:false}
 ];
 // actual visual fixture update without progressing gameplay. Direct timings are GL sync/readback, not physical FPS.
 await page.evaluate(()=>{const z=__oz;z.st.phase='visual-fixture';z.st.t=42;for(const id of ['dv-card','dv-toast','dv-caption'])document.getElementById(id).hidden=true;document.querySelectorAll('#ez-nav').forEach(e=>e.hidden=true);});
 const fixed={};
 for(const v of views){
 const result=await page.evaluate(({v,width,height})=>{const z=__oz,r=z.renderer,gl=r.getContext();z.pos.set(...v.p);const d=new z.THREE.Vector3(...v.target).sub(z.pos).normalize();z.st.yaw=Math.atan2(-d.x,-d.z);z.st.pitch=Math.asin(d.y);z.st.light=v.light;z.st.t=42;z.stepFrame();const actual=[r.domElement.width,r.domElement.height];return {actual};},{v,width,height});
 if(v.name!=='dark'||profile==='desktop')await page.screenshot({path:out+'/'+version+'-'+profile+'-'+v.name+'.jpg',type:'jpeg',quality:85});
 fixed[v.name]=await page.evaluate(({width,height})=>{
  const z=__oz,r=z.renderer,gl=r.getContext(),prior=r.getPixelRatio();r.setPixelRatio(1);r.setSize(width,height,false);
  if(z.composer){z.composer.setPixelRatio(1);z.composer.setSize(width,height);}
  const px=new Uint8Array(4),samples=[];for(let i=0;i<9;i++){const t=performance.now();z.stepFrame();gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=2)samples.push(performance.now()-t);}
  const ret={samples,calls:r.info.render.calls,triangles:r.info.render.triangles,geometry:r.info.memory.geometries,textures:r.info.memory.textures,buffer:[r.domElement.width,r.domElement.height],center:[...px],light:z.lamp.intensity,beam:z.beam.visible,waveTime:z.surfU.uTime.value};
  r.setPixelRatio(prior);r.setSize(width,height,false);if(z.composer){z.composer.setPixelRatio(prior);z.composer.setSize(width,height);}return ret;
 },{width,height});fixed[v.name].median=med(fixed[v.name].samples);
 if(version==='after'){assert.equal(fixed[v.name].beam,v.light);assert.ok(v.light?fixed[v.name].light>0:fixed[v.name].light===0);if(process.env.MOTION!=='normal')assert.equal(fixed[v.name].waveTime,0);}
 }
 // Test return to boat & outcome UI on isolated context, then retry. Diver has accumulated negligible simulated depth.
 await page.evaluate(()=>{const z=__oz;z.st.phase='dive';z.pos.set(z.BOAT.x,.2,z.BOAT.z+5.6);z.interact();});
 assert.match(await page.locator('#dv-end-title').innerText(),/OUT ALIVE|BACK ON THE BOAT/);
 await page.getByRole('button',{name:'Dive again ▸'}).click();assert.equal(await page.evaluate(()=>__oz.st.phase),'dive');
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({profile,version,quality:process.env.QUALITY||'auto',motion:process.env.MOTION||'reduced',readyMs,startMs,initial,cadence:stats(cadence),probes:fixed,probeMedian:med(Object.values(fixed).flatMap(p=>p.samples)),errors,warnings,missing}));
 }finally{await ctx.close();}
}}finally{await browser.close();await new Promise(r=>server.close(r));}
