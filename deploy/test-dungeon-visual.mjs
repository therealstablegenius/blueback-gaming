// Local-only paired rendering/input validation; never connects to production.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'dungeon-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
const views={hall:[[0,3.4,11.3],[0,1.5,-12]],cabinet:[[3,2.8,-4.5],[5.2,1.2,-8.5]],gate:[[0,3,-11],[0,2,-20]],figure:[[2.7,2.3,3.1],[0,1.1,0]]};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){const [width,height,mobile,dpr]=profiles[profile];
for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
try{
const page=await ctx.newPage(),errors=[],missing=[],warnings=[];page.setDefaultTimeout(60000);
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,700));});
page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
await page.addInitScript(()=>{let s=80917;Math.random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;});
await page.routeWebSocket('**/*',w=>w.close());
await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();const f=u.pathname.split('/').at(-1);
if(u.pathname==='/underground')return route.fulfill({contentType:'text/html',body:'<title>Local exit fixture</title>Exit reached'});
if(f==='dungeon-chamber.js'){let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');assert.ok(s.includes('requestAnimationFrame(animate);'));s=s.replace('requestAnimationFrame(animate);','if(!window.__freezeDungeon)requestAnimationFrame(animate);');s+='\nwindow.__dv={renderer,scene,camera,player,maiden,st,keys,leftDoor,rightDoor,ledger,portcullis,exitGlow,exitLight,ledgerLight,torches,cages,step,THREE};if(typeof limbs!=="undefined")window.__dLimbs=limbs;';return route.fulfill({contentType:'text/javascript',body:s});}
if(version==='before'&&['dungeon-chamber.html','dungeon-chamber.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(base,f),'utf8')});
return route.continue();});
const start=Date.now();await page.goto(origin+'/casino-floor/dungeon-chamber.html'+(process.env.QUALITY?'?quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>window.__dv);const readyMs=Date.now()-start;
await page.waitForTimeout(500);
const layout=await page.evaluate(()=>{const r=__dv.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',drawingBuffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],aa:g.getContextAttributes().antialias,overflow:[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight],controls:[...document.querySelectorAll('button,summary')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{name:e.getAttribute('aria-label')||e.textContent.trim(),w:b.width,h:b.height,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};})};});
await page.screenshot({path:out+'/'+version+'-'+profile+'-initial.jpg',type:'jpeg',quality:85});
const cadence=await page.evaluate(()=>new Promise(r=>{let prev,n=0;const a=[];function f(t){if(prev&&n>4)a.push(t-prev);prev=t;if(++n>=35)r(a);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
const z=await page.evaluate(()=>__dv.player.position.z);await page.keyboard.down('w');await page.waitForFunction(z=>__dv.player.position.z<z-.5,z);const ga=await page.evaluate(()=>window.__dLimbs?.map(l=>l.hip.rotation.x));const gz=await page.evaluate(()=>__dv.player.position.z);await page.waitForFunction(z=>__dv.player.position.z<z-.4,gz);const gb=await page.evaluate(()=>window.__dLimbs?.map(l=>l.hip.rotation.x));await page.keyboard.up('w');if(version==='after')assert.ok(ga.some((x,i)=>Math.abs(x-gb[i])>.005),'locomotion articulation');const moved=await page.evaluate(()=>__dv.player.position.z);assert.ok(moved<z-.5);
await page.keyboard.press('f');assert.equal(await page.evaluate(()=>__dv.st.wolf),true);await page.keyboard.press('f');assert.equal(await page.evaluate(()=>__dv.st.wolf),false);
await page.evaluate(()=>{__dv.player.position.set(5.2,0,-5.8);});
await page.waitForFunction(()=>document.getElementById('prompt').textContent.toLowerCase().includes('cabinet'));
if(version==='after'&&mobile)await page.getByRole('button',{name:'Interact'}).tap();else await page.keyboard.press('e');assert.equal(await page.evaluate(()=>__dv.st.open),true);
await page.waitForFunction(()=>__dv.leftDoor.rotation.y<-.5);
if(version==='after'&&mobile)await page.getByRole('button',{name:'Interact'}).tap();else await page.keyboard.press('e');assert.equal(await page.evaluate(()=>__dv.st.claimed),true);await page.waitForFunction(()=>__dv.portcullis.position.y>2);assert.equal(await page.evaluate(()=>__dv.ledger.visible),false);assert.equal(await page.evaluate(()=>__dv.exitGlow.visible),true);
if(version==='after'){
assert.ok(layout.controls.every(c=>c.hit));assert.ok(!layout.overflow.some(Boolean));
const motionA=await page.evaluate(()=>__dv.cages[0].anchor.rotation.z);await page.waitForTimeout(350);const motionB=await page.evaluate(()=>__dv.cages[0].anchor.rotation.z);
if(process.env.MOTION==='normal')assert.ok(Math.abs(motionA-motionB)>.0001);else assert.equal(motionA,motionB);
const cameraBounds=await page.evaluate(()=>{const p=__dv,save=p.player.position.clone(),samples=[];for(const x of [-7.8,0,7.8])for(const z of [8.5,10.8,-18.8]){p.player.position.set(x,0,z);p.step(1);p.camera.updateMatrixWorld();samples.push({x,z,head:new p.THREE.Vector3(x,1.73,z).project(p.camera).toArray(),feet:new p.THREE.Vector3(x,.03,z).project(p.camera).toArray(),camera:p.camera.position.toArray()});}p.player.position.copy(save);p.step(1);return samples;});assert.ok(cameraBounds.every(v=>v.camera[2]<=11.43&&Math.abs(v.head[0])<1&&Math.abs(v.head[1])<1&&Math.abs(v.feet[0])<1&&Math.abs(v.feet[1])<1),'avatar within frame at movement limits');
if(mobile){const touch=page.getByRole('button',{name:'Move forward'}),b=await touch.boundingBox(),s=await ctx.newCDPSession(page),before=await page.evaluate(()=>__dv.player.position.z);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await page.waitForFunction(z=>__dv.player.position.z<z-.4,before);await s.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>!!__dv.keys.KeyW),false);
const wolf=page.getByRole('button',{name:'Wolf-eye vision'});await wolf.tap();assert.equal(await page.evaluate(()=>__dv.st.wolf),true);await wolf.tap();}
await page.keyboard.down('w');await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>!!__dv.keys.KeyW),false);await page.keyboard.up('w');
await page.keyboard.down('f');const w=await page.evaluate(()=>__dv.st.wolf);await page.keyboard.down('f');assert.equal(await page.evaluate(()=>__dv.st.wolf),w);await page.keyboard.up('f');if(w)await page.keyboard.press('f');
}
await page.evaluate(()=>{window.__freezeDungeon=true;});await page.waitForTimeout(250);
const probes={};for(const [name,[pos,target]] of Object.entries(views)){
const result=await page.evaluate(({name,pos,target,width,height})=>{const p=__dv,r=p.renderer,c=p.camera; p.player.position.set(0,0,0);p.player.rotation.y=0;p.st.wolf=false;p.st.open=false;p.st.claimed=false;p.ledger.visible=true;p.exitGlow.visible=false;p.exitLight.intensity=0;p.ledgerLight.intensity=0;document.getElementById('quest-badge').textContent='OBJECTIVE: FIND THE HIDDEN LEDGER';document.getElementById('quest-badge').className='';p.portcullis.position.y=0;p.leftDoor.rotation.y=-.04;p.rightDoor.rotation.y=.04;p.step(0);
r.setPixelRatio(1);r.setSize(width,height,false);c.aspect=width/height;c.fov=62;c.updateProjectionMatrix();c.position.set(...pos);c.lookAt(...target);
const gl=r.getContext(),samples=[],px=new Uint8Array(4);for(let i=0;i<9;i++){const t=performance.now();r.render(p.scene,c);gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=2)samples.push(performance.now()-t);}return{samples,calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometry:r.info.memory.geometries};},{name,pos,target,width,height});
probes[name]={...result,median:median(result.samples)};
if(profile==='desktop'||name==='hall')await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:85});
}
// Simulate the original boundary only after the actual two interaction actions have succeeded.
await page.evaluate(()=>{const p=__dv;p.st.open=true;p.st.claimed=true;p.player.position.set(0,0,-22.6);p.step(0);});
assert.equal(await page.evaluate(()=>__dv.st.leaving),true);await page.waitForURL('**/underground',{timeout:15000,waitUntil:'commit'});
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
console.log(JSON.stringify({profile,version,readyMs,layout,cadence:{samples:cadence,median:median(cadence),p95:p95(cadence)},moved,probes,probeMedian:median(Object.values(probes).flatMap(p=>p.samples)),errors,warnings,missing}));
}finally{await ctx.close();}
}}}finally{await browser.close();await new Promise(r=>server.close(r));}
