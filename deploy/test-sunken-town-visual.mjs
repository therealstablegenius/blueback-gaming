// Local deterministic render/interaction probes; no production transactions or requests.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR; assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'sunken-evidence'); await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],wide:[1366,768,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles))for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
 const [width,height,mobile,dpr]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(45000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,800));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{let s=8272509;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;});
 await page.routeWebSocket('**/*',w=>w.close());
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();const f=u.pathname.split('/').at(-1);
 if(f==='sunken-town-3d.js'){
  let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');
  assert.ok(s.includes('raf = requestAnimationFrame(tick);'));s=s.replace('raf = requestAnimationFrame(tick);','if(!window.__stFreeze) raf = requestAnimationFrame(tick);');
  assert.ok(s.includes('hud(); tick();'));s=s.replace('hud(); tick();','hud(); window.__st={THREE,renderer,scene,camera,S,hold,keys,ciphers,monsters,spare,sauce,hud,tick, exitDive, setAngles:(y,p)=>{yaw=y;pitch=p;}}; tick();');
  return route.fulfill({contentType:'text/javascript',body:s});
 }
 if(version==='before'&&['sunken-town.html','sunken-town.css','sunken-town.js'].includes(f))return route.fulfill({contentType:f.endsWith('html')?'text/html':f.endsWith('css')?'text/css':'text/javascript',body:await readFile(resolve(base,f),'utf8')});
 return route.continue();
 });
 const t=Date.now();await page.goto(origin+'/casino-floor/sunken-town.html'+(process.env.QUALITY?'?quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'}); await page.getByRole('button',{name:'Begin the descent',exact:false}).waitFor();const storyMs=Date.now()-t;
 const storyBefore=await page.locator('#hud').innerText();
 await page.screenshot({path:out+'/'+version+'-'+profile+'-story.jpg',type:'jpeg',quality:85});
 const start=Date.now();await page.locator('#dive3dBtn').click();await page.waitForFunction(()=>window.__st);const startMs=Date.now()-start;
 await page.screenshot({path:out+'/'+version+'-'+profile+'-spawn.jpg',type:'jpeg',quality:85});
 const initial=await page.evaluate(()=>{const r=__st.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],aa:g.getContextAttributes().antialias,controls:[...document.querySelectorAll('#d3 button')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{id:e.id,w:b.width,h:b.height,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),inside:b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight};})};});
 const times=await page.evaluate(()=>new Promise(r=>{let last,n=0,a=[];function f(t){if(last&&n>4)a.push(t-last);last=t;if(++n>=25)r(a);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
 const y=await page.evaluate(()=>__st.camera.position.y);await page.keyboard.down('f');await page.waitForFunction(y=>__st.camera.position.y<y-.3,y);await page.keyboard.up('f');
 if(version==='after'){
  if(process.env.QUALITY!=='high')assert.equal(initial.aa,false);
  assert.ok(initial.controls.every(c=>c.w>=44&&c.h>=44&&c.hit&&c.inside),JSON.stringify(initial.controls));
  await page.keyboard.down('f');await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.ok(await page.evaluate(()=>!__st.keys.KeyF));await page.keyboard.up('f');
  if(mobile){const sess=await ctx.newCDPSession(page),b=await page.locator('#d3down').boundingBox(),y=await page.evaluate(()=>__st.camera.position.y);
   await sess.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await page.waitForFunction(y=>__st.camera.position.y<y-.2,y);await sess.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.ok(await page.evaluate(()=>!__st.hold.down));}
 }
 await page.evaluate(()=>window.__stFreeze=true);await page.waitForTimeout(100);
 const views=[['descent',[0,-35,-18],Math.PI,0],['town',[0,-114,-13],Math.PI,-.05],['bank',[-9,-116,17],Math.PI-.40,0],['church',[0,-112,42],Math.PI,0],['mouth',[0,-116,87],Math.PI,0],['cave',[0,-117,112],Math.PI,0]];
 const probes={};
 for(const [name,p,yaw,pitch] of views){
  await page.evaluate(({p,yaw,pitch})=>{const z=__st;z.camera.position.set(...p);z.setAngles(yaw,pitch);z.tick();},{p,yaw,pitch});
  // settle lighting/fog without advancing real un-staged play
  await page.evaluate(()=>{for(let i=0;i<5;i++)__st.tick();__st.hud();});
  await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:85});
  probes[name]=await page.evaluate(({width,height})=>{const z=__st,r=z.renderer,g=r.getContext(),ratio=r.getPixelRatio();r.setPixelRatio(1);r.setSize(width,height,false);const measure=()=>{const s=[],pix=new Uint8Array(4);for(let i=0;i<5;i++){let t=performance.now();r.render(z.scene,z.camera);g.finish();g.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,pix);if(i)s.push(performance.now()-t);}return s;};const s=measure();const v={samples:s,calls:r.info.render.calls,triangles:r.info.render.triangles,buffer:[r.domElement.width,r.domElement.height]};r.setPixelRatio(ratio);r.setSize(width,height,false);v.actualSamples=measure();return v;},{width,height});
  probes[name].median=med(probes[name].samples);probes[name].actualMedian=med(probes[name].actualSamples);
 }
 if(version==='after'){
  await page.evaluate(()=>{const z=__st;z.camera.position.set(0,-116.85,105);z.hold.down=false;z.tick();});assert.ok(await page.evaluate(()=>__st.camera.position.z<=104.1));
  assert.ok((await page.locator('#d3status').innerText()).includes('crouch'));
  await page.evaluate(()=>{const z=__st;z.camera.position.set(0,-118.35,108);z.hold.down=true;z.tick();z.hold.down=false;});assert.ok(await page.evaluate(()=>__st.camera.position.z>104.1));
 }
 // Isolated game-state probes use original live handlers and exact locations, not production saves.
 await page.evaluate(()=>{const z=__st;z.S.health=100;z.S.air=100;z.S.over=false;z.S.got=0;z.S.sauce=false;z.monsters.forEach(m=>{m.cool=1e6;});z.ciphers.forEach(c=>{c.userData.taken=false;c.visible=true;});for(const c of z.ciphers){z.camera.position.copy(c.position);z.hold.down=true;z.tick();}z.hold.down=false;});
 assert.equal(await page.evaluate(()=>__st.S.got),8);
 await page.evaluate(()=>{__st.camera.position.copy(__st.spare.position);__st.S.air=30;__st.tick();});
 assert.ok(await page.evaluate(()=>__st.S.air>54));
 await page.evaluate(()=>{__st.camera.position.set(0,-118.6,126);__st.tick();});assert.ok(await page.evaluate(()=>__st.S.sauce));
 await page.evaluate(()=>{__st.camera.position.set(0,-2,0);__st.tick();});assert.ok(await page.evaluate(()=>__st.S.won));
 if(version==='after'){
  assert.ok(await page.locator('#d3banner').isVisible());await page.locator('#d3exit2').click();
  assert.ok(await page.locator('#card').isVisible());assert.equal(await page.locator('#hud').innerText(),storyBefore);
  await page.evaluate(()=>window.__stFreeze=false);await page.locator('#dive3dBtn').click();await page.waitForFunction(()=>__st.S.got===0);
  assert.equal(await page.locator('#gl canvas').count(),1);assert.ok(!(await page.locator('#d3banner').isVisible()));await page.locator('#d3exit').click();
  await page.getByRole('button',{name:'Begin the descent',exact:false}).click();await page.getByText('Greenwater — 120 ft',{exact:true}).waitFor();
  // Separate start failure: ensure lazy module rejection does not hide the story and can be retried.
  await page.route('**/three.module.js',r=>r.abort());
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#dive3dBtn').click();
  await page.getByText('The 3D dive could not start on this device — the story dive still works.',{exact:true}).waitFor();
  assert.ok(await page.locator('#card').isVisible());assert.ok(!(await page.locator('#d3').isVisible()));
 }
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({profile,version,quality:process.env.QUALITY||'auto',motion:process.env.MOTION||'reduced',storyMs,startMs,initial,raf:{median:med(times),p95:p95(times),samples:times},probes,pooled:med(Object.values(probes).flatMap(p=>p.samples)),actualPooled:med(Object.values(probes).flatMap(p=>p.actualSamples)),errors,warnings,missing}));
 }finally{await ctx.close();}
}}finally{await browser.close();await new Promise(r=>server.close(r));}
