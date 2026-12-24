// Paired local-only graphics and input regression; production is never contacted.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'werewolf-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
const views={hall:[[0,8,12],[0,1,-8],'human'],human:[[2.5,2.2,3.7],[0,.95,0],'human'],wolf:[[3.1,2.4,4.0],[0,1.2,0],'wolf'],drac:[[2.5,2.2,4.1],[0,1.1,0],'drac'],cell:[[-4,2.7,-7],[-10,1.7,-4],'human']};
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
if(f==='prison-werewolf.js'){let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');assert.ok(s.includes('requestAnimationFrame(animate);'));s=s.replace('requestAnimationFrame(animate);','if(!window.__freezeWolf)requestAnimationFrame(animate);');s+='\nwindow.__wv={renderer,scene,camera,playerGroup,humanMesh,wolfGroup,drac,pl,keys,cells,guards,prisoners,shattered,sched,step,setForm,THREE};if(typeof wolfRig!=="undefined"){window.__wolfRig=wolfRig;window.__humanRig=actors.find(a=>a.root===humanMesh);}if(typeof updateActors!=="undefined")window.__updateActors=updateActors;';return route.fulfill({contentType:'text/javascript',body:s});}
if(version==='before'&&['prison-werewolf.html','prison-werewolf.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(base,f),'utf8')});
return route.continue();});
const start=Date.now();await page.goto(origin+'/casino-floor/prison-werewolf.html'+(process.env.QUALITY?'?quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__wv);const readyMs=Date.now()-start;
await page.waitForTimeout(600);
const layout=await page.evaluate(()=>{const r=__wv.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',drawingBuffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],aa:g.getContextAttributes().antialias,overflow:[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight],controls:[...document.querySelectorAll('button,summary')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{name:e.getAttribute('aria-label')||e.textContent.trim(),w:b.width,h:b.height,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};})};});
await page.screenshot({path:out+'/'+version+'-'+profile+'-initial.jpg',type:'jpeg',quality:85});
const cadence=await page.evaluate(()=>new Promise(r=>{let prev,n=0;const a=[];function f(t){if(prev&&n>4)a.push(t-prev);prev=t;if(++n>=35)r(a);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
await page.keyboard.press('q');assert.equal(await page.evaluate(()=>__wv.pl.form),'wolf');
const z=await page.evaluate(()=>__wv.playerGroup.position.z);await page.keyboard.down('w');await page.waitForFunction(z=>__wv.playerGroup.position.z<z-.5,z);
const ga=await page.evaluate(()=>window.__wolfRig?.legs.map(l=>l.thigh.rotation.x));const gz=await page.evaluate(()=>__wv.playerGroup.position.z);await page.waitForFunction(z=>__wv.playerGroup.position.z<z-.4,gz);const gb=await page.evaluate(()=>window.__wolfRig?.legs.map(l=>l.thigh.rotation.x));await page.keyboard.up('w');if(version==='after')assert.ok(ga.some((x,i)=>Math.abs(x-gb[i])>.005),'wolf joint articulation');
await page.keyboard.press('r');assert.equal(await page.evaluate(()=>__wv.pl.rageOn),true);
await page.keyboard.press('q');assert.equal(await page.evaluate(()=>__wv.pl.form),'human');
await page.keyboard.press('c');assert.equal(await page.evaluate(()=>__wv.pl.crouch),true);if(version==='after'){await page.waitForFunction(()=>__humanRig.hip.position.y<.75);assert.ok(await page.evaluate(()=>__humanRig.legs.every(l=>l.shin.rotation.x>.25)));}await page.keyboard.press('c');
await page.keyboard.press('t');assert.equal(await page.evaluate(()=>__wv.sched.lock),false);
await page.keyboard.press('v');assert.equal(await page.evaluate(()=>__wv.pl.form),'drac');
await page.keyboard.press('Shift');assert.ok(await page.evaluate(()=>__wv.drac.state.isMistDashing));await page.waitForFunction(()=>!__wv.drac.state.isMistDashing);
await page.keyboard.down('Space');await page.waitForFunction(()=>__wv.pl.y>.1);await page.waitForFunction(()=>__wv.drac.state.isGliding);await page.keyboard.up('Space');await page.waitForFunction(()=>__wv.pl.y===0);
await page.evaluate(()=>{const p=__wv;p.playerGroup.position.set(0,0,1);p.playerGroup.rotation.y=0;p.guards[0].mesh.position.set(0,0,4);p.guards[0].frozen=0;p.scene.updateMatrixWorld(true);});
await page.keyboard.press('e');assert.ok(await page.evaluate(()=>__wv.drac.state.isHypnotizing));assert.ok(await page.evaluate(()=>__wv.guards[0].frozen>0));
await page.keyboard.press('v');assert.equal(await page.evaluate(()=>__wv.pl.form),'human');
await page.waitForFunction(()=>!__wv.drac.state.isHypnotizing);
if(version==='after'){
assert.deepEqual(layout.viewport,[width,height],'layout viewport must not auto-expand');
assert.ok(layout.controls.every(c=>c.hit),'visible controls reachable');assert.ok(!layout.overflow.some(Boolean));
if(mobile){const touch=page.getByRole('button',{name:'Move forward'}),b=await touch.boundingBox(),s=await ctx.newCDPSession(page),before=await page.evaluate(()=>__wv.playerGroup.position.z);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await page.waitForFunction(z=>__wv.playerGroup.position.z<z-.3,before);await s.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>!!__wv.keys.KeyW),false);await page.getByRole('button',{name:'Werewolf form'}).tap();assert.equal(await page.evaluate(()=>__wv.pl.form),'wolf');await page.getByRole('button',{name:'Werewolf form'}).tap();assert.equal(await page.evaluate(()=>__wv.pl.form),'human');}
await page.keyboard.down('w');await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>!!__wv.keys.KeyW),false);await page.keyboard.up('w');
await page.keyboard.down('q');const f=await page.evaluate(()=>__wv.pl.form);await page.keyboard.down('q');assert.equal(await page.evaluate(()=>__wv.pl.form),f);await page.keyboard.up('q');if(f==='wolf')await page.keyboard.press('q');
}
await page.evaluate(()=>{window.__freezeWolf=true;});await page.waitForTimeout(250);
if(version==='after'){
const motion=await page.evaluate(()=>{const p=__wv;p.playerGroup.position.set(0,0,0);p.pl.shake=.35;p.step(.05);const c=p.camera.position.toArray();p.pl.shake=0;p.step(.05);return{before:c,after:p.camera.position.toArray()};});
if(process.env.MOTION!=='normal')assert.deepEqual(motion.before,motion.after,'reduced motion camera shake removed');else assert.notDeepEqual(motion.before,motion.after);
}
await page.evaluate(()=>{const p=__wv;p.guards.forEach(g=>{g.frozen=0;g.cur=null;g.queue=[];g.timer=0;});p.sched.lock=true;p.cells.forEach(c=>{c.locked=true;c.door.position.z=c.closedZ;c.statusMat.color.setHex(0xff2244);});p.guards[0].mesh.position.set(-5,0,-14);p.guards[1].mesh.position.set(5,0,6);p.guards.forEach(g=>g.mesh.rotation.y=0);});
const probes={};for(const [name,[pos,target,form]] of Object.entries(views)){
const result=await page.evaluate(({pos,target,form,width,height})=>{const p=__wv,r=p.renderer,c=p.camera;p.playerGroup.position.set(0,0,0);p.playerGroup.rotation.set(0,0,0);p.pl.crouch=false;p.playerGroup.scale.y=1;p.pl.shake=0;p.setForm(form);p.step(0);
r.setPixelRatio(1);r.setSize(width,height,false);c.aspect=width/height;c.fov=62;c.updateProjectionMatrix();c.position.set(...pos);c.lookAt(...target);c.updateMatrixWorld();window.__updateActors?.(0);
const gl=r.getContext(),samples=[],px=new Uint8Array(4);for(let i=0;i<9;i++){const t=performance.now();r.render(p.scene,c);gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=2)samples.push(performance.now()-t);}return{samples,calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,geometry:r.info.memory.geometries};},{pos,target,form,width,height});
probes[name]={...result,median:median(result.samples)};
if(profile==='desktop'||name==='wolf')await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:85});
}
// Test original schedule/door travel directly on the intact cell, using a local guard-at-panel fixture.
await page.keyboard.press('t');
const opened=await page.evaluate(()=>{const p=__wv,c=p.cells[0];p.guards[0].mesh.position.copy(c.panelPos);for(let i=0;i<45;i++)p.step(.05);p.scene.updateMatrixWorld(true);return{locked:c.locked,position:c.door.position.z,target:c.openZ,barZ:c.bars[0].getWorldPosition(new p.THREE.Vector3()).z,localZ:c.bars[0].position.z};});
assert.equal(opened.locked,false);assert.ok(Math.abs(opened.position-opened.target)<.05);assert.ok(Math.abs(opened.barZ-opened.position-opened.localZ)<.001);
await page.keyboard.press('t');
const closed=await page.evaluate(()=>{const p=__wv,c=p.cells[0],g=p.guards[0];g.cur=null;g.timer=0;g.mesh.position.copy(c.panelPos);for(let i=0;i<45;i++)p.step(.05);return{locked:c.locked,position:c.door.position.z,target:c.closedZ};});
assert.equal(closed.locked,true);assert.ok(Math.abs(closed.position-closed.target)<.05);
await page.evaluate(()=>{const p=__wv;p.setForm('wolf');p.playerGroup.position.copy(p.cells[0].doorPos);p.playerGroup.position.y=0;p.scene.updateMatrixWorld(true);});
await page.keyboard.press('f');assert.ok(await page.evaluate(()=>__wv.cells[0].smashed));if(version==='after')assert.ok(await page.evaluate(()=>!__wv.cells[0].intactBars.visible&&__wv.cells[0].bars.every(b=>b.visible&&b.parent===__wv.scene)));assert.equal(await page.evaluate(()=>__wv.cells[0].bars.length),await page.evaluate(()=>__wv.shattered.length));
await page.evaluate(()=>{for(let i=0;i<180;i++)__wv.step(.05);});assert.equal(await page.evaluate(()=>__wv.shattered.length),0);assert.ok(await page.evaluate(()=>__wv.prisoners[0].escaped));assert.equal(await page.evaluate(()=>PW.escaped),1);
await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.keyboard.press('y')]);await page.waitForFunction(()=>window.PW?.cells.length===6);assert.equal(await page.evaluate(()=>PW.escaped),0);assert.ok(await page.evaluate(()=>PW.cells.every(c=>!c.smashed)));
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
console.log(JSON.stringify({profile,version,readyMs,layout,cadence:{samples:cadence,median:median(cadence),p95:p95(cadence)},probes,probeMedian:median(Object.values(probes).flatMap(p=>p.samples)),errors,warnings,missing}));
}finally{await ctx.close();}
}}}finally{await browser.close();await new Promise(r=>server.close(r));}
