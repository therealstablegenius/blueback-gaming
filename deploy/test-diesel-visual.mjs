// Local disposable browser comparison. Does not call production APIs or settle a real transaction.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=resolve(process.env.BASELINE_ASSET_DIR||'../truck-baseline');
const out=resolve(process.env.EVIDENCE_DIR||'truck-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,640,false,1],mobile:[390,844,true,1],compact:[320,568,true,2],landscape:[568,320,true,1]};
const med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
let all=[];
try{for(const profile of (process.env.PROFILES||'desktop').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
const [width,height,mobile,dpr]=profiles[profile],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
try{
const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(60000);
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))warnings.push(m.text().slice(0,300));});page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
await page.addInitScript(()=>{window.__fixtureSeed=7529;Math.random=()=>((window.__fixtureSeed=Math.imul(window.__fixtureSeed,1664525)+1013904223|0)>>>0)/4294967296;});
await page.routeWebSocket('**/*',w=>w.close());
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();const f=u.pathname.split('/').at(-1);
 if(f==='diesel.js'){let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');s=s.replace('requestAnimationFrame(loop); const raw','if(!window.__dieselFreeze) requestAnimationFrame(loop); const raw');s+='\nwindow.__diesel={THREE,renderer,scene,camera,st,trucks,rigs,loop,poseRig,driveInput,diceFrame,driveFrame,get table(){return table}};';return r.fulfill({contentType:'text/javascript',body:s});}
 if(version==='before'&&['diesel.html','diesel.css','diesel-core.js'].includes(f))return r.fulfill({contentType:f.endsWith('html')?'text/html':f.endsWith('css')?'text/css':'text/javascript',body:await readFile(resolve(base,f),'utf8')});return r.continue();
});
const begin=Date.now();await page.goto(origin+'/casino-floor/diesel.html?sky=day&wx=clear'+(process.env.QUALITY?'&quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__diesel);
const ready=Date.now()-begin;await page.waitForLoadState('networkidle');await page.evaluate(()=>window.__dieselFreeze=true);
const tick=()=>page.evaluate(()=>{const z=__diesel;z.loop(performance.now());});
await page.locator('#sd-start').click();await page.waitForFunction(()=>__diesel.st.phase==='table');await tick();
const boot=Date.now()-begin;
if(process.env.FIXED_BUFFER)await page.evaluate(()=>{__diesel.renderer.setPixelRatio(1);__diesel.renderer.setSize(innerWidth,innerHeight);});
const metrics=await page.evaluate(()=>{const z=__diesel,r=z.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return {gpu:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,aa:g.getContextAttributes().antialias,shadow:r.shadowMap.enabled};});
const probes={};
async function capture(name){await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86});probes[name]=await page.evaluate(()=>{const z=__diesel,r=z.renderer,g=r.getContext(),pix=new Uint8Array(4),a=[];for(let i=0;i<5;i++){const t=performance.now();r.render(z.scene,z.camera);g.finish();g.readPixels(r.domElement.width>>1,r.domElement.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,pix);if(i>0)a.push(performance.now()-t);}const p=z.camera.position;return {samples:a,calls:r.info.render.calls,triangles:r.info.render.triangles,camera:[p.x,p.y,p.z],shadow:r.shadowMap.enabled};});probes[name].median=med(probes[name].samples);}
await capture('board');
// Real local roll and broker option used. We fast-forward only the decorative dice animation in fixture.
await page.evaluate(()=>window.__fixtureSeed=4130);await page.locator('#sd-roll').click();await page.evaluate(()=>{for(let i=0;i<32;i++)__diesel.diceFrame(.05);});await page.locator('#sd-broker').waitFor({state:'visible'});
const rolled=await page.locator('#sd-dice').innerText();const first=page.locator('#sd-options .pay').first();assert.ok(await first.count(),'seed must have freight option');const selected=await first.innerText();await first.click();await page.waitForFunction(()=>__diesel.st.phase==='drive');await tick();
const initial=await page.evaluate(()=>{const z=__diesel,t=z.trucks[0];return {x:t.x,z:t.z,hdg:t.hdg,v:t.v,cost:z.table.cur.cash,target:z.st.drive.target,controls:[...document.querySelectorAll('.sd-touch button')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return{id:e.dataset.t||e.dataset.k,w:b.width,h:b.height,inside:b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}})};});
await capture('chase');
if(version==='after'){
 const x=width*.50,y=height*.38,old=await page.evaluate(()=>__diesel.st.look);
 if(!mobile){await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+24,y);await page.mouse.up();assert.ok(Math.abs(await page.evaluate(()=>__diesel.st.look)-old)>.05);await page.evaluate(v=>__diesel.st.look=v,old);}
 else{const c=await ctx.newCDPSession(page),point=async q=>{const b=await page.locator(q).boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2};},gas=await point('[data-t=gas]'),steer=await point('[data-t=left]');await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...gas,id:1},{...steer,id:2}]});let input=await page.evaluate(()=>__diesel.driveInput());assert.equal(input.throttle,1);assert.equal(input.steer,1);await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});input=await page.evaluate(()=>__diesel.driveInput());assert.equal(input.throttle,0);assert.equal(input.steer,0);await c.detach();}
}

// Distinct frontal/side detail view of the same truck at the actual start location.
await page.evaluate(()=>{const z=__diesel,t=z.trucks[0],h=t.hdg,c=z.camera;c.position.set(t.x+Math.sin(h)*8+Math.cos(h)*7,4.1,t.z+Math.cos(h)*8-Math.sin(h)*7);c.lookAt(t.x-Math.sin(h)*5,2,t.z-Math.cos(h)*5);z.renderer.render(z.scene,c);window.__hidden=[...document.body.children].filter(e=>e.id!=='stage').map(e=>[e,e.style.visibility]);__hidden.forEach(([e])=>e.style.visibility='hidden');});
await page.screenshot({path:out+'/'+version+'-'+profile+'-rig.jpg',type:'jpeg',quality:86});await page.evaluate(()=>__hidden.forEach(([e,v])=>e.style.visibility=v));
if(mobile&&version==='after')await page.locator('[data-k=KeyV]').tap();else await page.keyboard.press('v');await tick();assert.equal(await page.evaluate(()=>__diesel.st.cam),'cab');await capture('cab');
if(mobile&&version==='after')await page.locator('[data-k=KeyV]').tap();else await page.keyboard.press('v');await tick();assert.equal(await page.evaluate(()=>__diesel.st.cam),'dock');await capture('dock');
if(mobile&&version==='after')await page.locator('[data-k=KeyV]').tap();else await page.keyboard.press('v');await tick();assert.equal(await page.evaluate(()=>__diesel.st.cam),'chase');
const inputBefore=await page.evaluate(()=>({x:__diesel.trucks[0].x,z:__diesel.trucks[0].z,v:__diesel.trucks[0].v}));
if(mobile){const s=await ctx.newCDPSession(page),gas=await page.locator('[data-t=gas]').boundingBox();await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width/2,y:gas.y+gas.height/2}]});const held=await page.evaluate(()=>__diesel.driveInput().throttle);if(version==='after')assert.equal(held,1);await page.evaluate(()=>StartYoDiesel.simulate(3));await s.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});if(version==='after')assert.equal(await page.evaluate(()=>__diesel.driveInput().throttle),0);}
else{await page.keyboard.down('w');assert.equal(await page.evaluate(()=>__diesel.driveInput().throttle),1);await page.evaluate(()=>StartYoDiesel.simulate(3));await page.keyboard.up('w');}
const moved=await page.evaluate(()=>({x:__diesel.trucks[0].x,z:__diesel.trucks[0].z,v:__diesel.trucks[0].v,spin:__diesel.rigs[0].userData.spin}));if(version==='after'||!mobile)assert.ok(Math.hypot(moved.x-inputBefore.x,moved.z-inputBefore.z)>0.1);
if(version==='after'){ const wheel=await page.evaluate(()=>{const z=__diesel,u=z.rigs[0].userData,t=z.trucks[0];t.steer=.3;z.poseRig(z.rigs[0],t);return {axle:u.wheels[0].rotation.x,steer:u.steerL.rotation.y,roll:u.wheels[0].children[0].rotation.x};});assert.ok(Math.abs(wheel.steer-.3)<1e-6&&wheel.axle===0&&Math.abs(wheel.roll)>0.1,JSON.stringify(wheel));}
if(version==='after'){ if(mobile){await page.locator('#ph-menu').tap();await page.getByRole('button',{name:'TRUCK',exact:true}).tap();assert.ok(await page.locator('.sd-cluster').isVisible());await page.locator('#ph-away').tap();}}
const dock=await page.evaluate(()=>{const z=__diesel,D=z.st.drive,t=z.trucks[D.k],d=StartYoDiesel.depots[D.target];t.place(d.lotC.x,d.lotC.z,d.face||0);z.driveFrame(.016);return {stage:D.stage,target:D.target,door:!!D.door,cash:z.table.cur.cash};});assert.equal(dock.stage,'dock',JSON.stringify(dock));await tick();await capture('arrival');
await page.evaluate(()=>window.__fixtureSeed=4321);if(mobile&&version==='after')await page.locator('[data-k=KeyY]').tap();else await page.keyboard.press('y');await page.locator('#sd-card').waitFor({state:'visible'});const question=await page.locator('#sd-q').innerText();const correct=await page.evaluate(()=>__diesel.table.card.ans);const freightCash=await page.evaluate(()=>__diesel.table.cur.cash);await page.locator('#sd-answers button').filter({hasText:correct}).first().click();const finalCash=await page.evaluate(()=>__diesel.table.drivers[0].cash);assert.equal(finalCash,freightCash+10000);const settlement={dock,question,correct,freightCash,finalCash};
if(version==='after'){
 assert.ok(initial.controls.every(c=>c.w>=44&&c.h>=44&&c.hit&&c.inside),JSON.stringify(initial.controls));


}
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
const result={profile,version,fixedBuffer:!!process.env.FIXED_BUFFER,quality:process.env.QUALITY||'auto',motion:process.env.MOTION||'reduce',ready,boot,metrics,initial,rolled,selected,moved,settlement,probes,errors,warnings,missing};all.push(result);await writeFile(out+'/report.json',JSON.stringify(all,null,2));console.log(JSON.stringify(result));
}finally{await ctx.close()}
}}finally{await browser.close();server.close()}
