/** I-70 road kit: matched before/after shots, input, fallback and frame-time samples on local builds. Never touches the live site.
 *  BASELINE_DIR=<dist-casino of main>  PLAYWRIGHT_MODULE=<path>  CHROMIUM_EXECUTABLE_PATH=<path>  node deploy/test-i70-kit-visual.mjs
 *  The pages are served with the production CSP and are not modified. ONLY=shots|input|fallback|tiers|frames runs one part. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.env.EVIDENCE_DIR||'docs/graphics-evidence/2026-12-22-i70-road-kit');await mkdir(out,{recursive:true});
const only=process.env.ONLY?.split(','),want=p=>!only||only.includes(p);
const servers={};
for(const [v,dir] of [['before',process.env.BASELINE_DIR],['after','dist-casino']]){assert.ok(dir,'BASELINE_DIR');const s=localServer(new MachineCore(openStore()),{assetsDir:resolve(dir)});await new Promise(r=>s.listen(0,'127.0.0.1',r));servers[v]={s,origin:'http://127.0.0.1:'+s.address().port};}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const DESK=[1280,720,false],PHONE=[390,844,true],report={};
async function open(version,{night=false,size=DESK,query='',block=null}={}){
 const [width,height,mobile]=size,{origin}=servers[version];
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await ctx.newPage(),log={errors:[],shader:[],csp:[],missing:[],kit:[],warnings:[],bytes:0};
 page.on('pageerror',e=>log.errors.push(e.message));
 page.on('console',m=>{const t=m.text();if(/Content Security Policy/i.test(t))log.csp.push(t.slice(0,300));else if(/shader error|WebGLProgram|VALIDATE_STATUS|GL_INVALID|INVALID_/i.test(t))log.shader.push(t.slice(0,300));else if(/road kit/i.test(t))log.warnings.push(t.slice(0,300));});
 page.on('response',async r=>{const u=new URL(r.url());if(u.origin!==origin)return;const f=u.pathname.split('/').pop();if(r.status()>=400&&/\.(js|css|html|webp|glb)$/.test(f)&&!block)log.missing.push(r.status()+' '+f);if(/^i70-kit/.test(f)){log.kit.push(f);log.bytes+=Number(r.headers()['content-length']||0);}});
 await ctx.addInitScript(({t})=>{window.__seed=n=>{Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);};window.__seed(1970);window.__bbTime=t;document.addEventListener('securitypolicyviolation',e=>console.error('Content Security Policy '+e.violatedDirective+' '+e.blockedURI));},{t:night?'2026-12-22T05:00:00Z':'2026-12-21T18:00:00Z'});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.protocol==='blob:'||u.protocol==='data:')return r.continue();if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();if(block&&block.test(u.pathname))return r.fulfill({status:404,body:'missing'});return r.continue();});
 await page.goto(origin+'/casino-floor/i70.html?night='+(night?1:0)+'&wx=clear'+query,{waitUntil:'load',timeout:90000});
 await page.waitForFunction(()=>window.I70,null,{timeout:60000});
 return {ctx,page,log};
}
const kitReady=p=>p.waitForFunction(()=>I70.gfx.state==='high',null,{timeout:120000});
const clean=l=>{assert.deepEqual(l.errors,[]);assert.deepEqual(l.shader,[]);assert.deepEqual(l.csp,[]);assert.deepEqual(l.missing,[]);};
// Same seed, same start, same pose, clock stopped: traffic and camera are identical in both builds.
const pose=async(page,s,veh='car',mode='open')=>{await page.evaluate(({s,veh,mode})=>{window.__seed(42);I70.start(mode,veh);if(s!==null)I70.st.s=s;I70.step(1/60);I70.st.phase='paused';},{s,veh,mode});await page.evaluate(()=>new Promise(done=>{let n=45;const f=()=>--n?requestAnimationFrame(f):done();f();}));return page.evaluate(()=>({s:I70.st.s,r:I70.st.r,traffic:I70.traffic.map(c=>[c.s,c.r,c.dir,c.on])}));};
try{
 if(want('shots')){
  const poses=JSON.parse(process.env.POSES||'{"spawn":null,"sign":150,"rural":3300}');
  for(const night of [false,true])for(const [name,size] of [['desktop',DESK],['mobile',PHONE]]){
   const seen={};
   for(const v of ['before','after']){
    if(process.env.VERSION&&process.env.VERSION!==v)continue;
    const {ctx,page,log}=await open(v,{night,size,query:'&quality=high'});
    if(v==='after'&&name==='desktop')await kitReady(page);else await page.waitForTimeout(3500);
    for(const [k,s] of Object.entries(poses)){if(name==='mobile'&&k!=='spawn')continue;const state=await pose(page,s);await page.screenshot({path:`${out}/${v}-${name}-${night?'night':'day'}-${k}.jpg`,type:'jpeg',quality:86,timeout:90000});if(seen[k])assert.deepEqual(state,seen[k],'same traffic and pose');seen[k]=state;}
    if(v==='after')(report.shots??={})[`${name}-${night?'night':'day'}`]={kitFiles:log.kit.length,bytes:log.bytes,info:await page.evaluate(()=>I70.kit?.info()??null)};
    if(name==='mobile')assert.deepEqual(log.kit,[],'phones download no kit files');
    clean(log);await ctx.close();
   }}
 }
 if(want('input')){
  for(const [name,size] of [['desktop',DESK],['mobile',PHONE]])for(const night of [false,true]){
   const {ctx,page,log}=await open('after',{night,size,query:'&quality=high'});if(name==='desktop')await kitReady(page);
   const tap=l=>name==='mobile'?l.tap({timeout:60000}):l.click({timeout:60000});
   await tap(page.locator('[data-mode=open]'));if(night)await tap(page.locator('[data-veh=bike]'));await tap(page.locator('#i70-go'));
   const at=()=>page.evaluate(()=>({s:I70.st.s,v:I70.st.v,r:I70.st.r,phase:I70.st.phase})),a=await at();let b,c,d;
   if(name==='mobile'){
    const cdp=await ctx.newCDPSession(page),mid=async id=>{const r=await page.locator(id).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};},g=await mid('#t-gas'),l=await mid('#t-left'),br=await mid('#t-brake');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...g,id:1}]});await page.waitForFunction(s=>I70.st.s>s+8,a.s,{timeout:60000});b=await at();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...g,id:1},{...l,id:2}]});await page.waitForFunction(r=>I70.st.r<r-.5,b.r,{timeout:60000});c=await at();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...br,id:3}]});const v=(await at()).v;await page.waitForFunction(v=>I70.st.v<v-2,v,{timeout:60000});d=await at();await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down('KeyW');await page.waitForFunction(s=>I70.st.s>s+8,a.s,{timeout:60000});b=await at();
    await page.keyboard.down('KeyA');await page.waitForFunction(r=>I70.st.r<r-.5,b.r,{timeout:60000});c=await at();await page.keyboard.up('KeyA');await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyS');const v=(await at()).v;await page.waitForFunction(v=>I70.st.v<v-2,v,{timeout:60000});d=await at();await page.keyboard.up('KeyS');
    await page.keyboard.press('KeyP');assert.equal((await at()).phase,'paused');
   }
   (report.input??={})[`${name}-${night?'night-bike':'day-car'}`]={start:a,gas:b,steer:c,brake:d,tier:await page.evaluate(()=>I70.gfx.tier)};clean(log);await ctx.close();
  }
 }
 if(want('fallback')){
  // every kit file in turn, plus the loader and the module itself
  for(const f of ['i70-kit-road.glb','i70-kit-guardrail.glb','i70-kit-guardrail-lod1.glb','i70-kit-sign-kc.glb','i70-kit-grass-base.webp','i70-kit-grass-normal.webp','i70-kit-night-env.webp','i70-kit-loaders.js','i70-kit.js']){
   const {ctx,page,log}=await open('after',{night:true,query:'&quality=high',block:new RegExp('/'+f.replaceAll('.','\\.')+'$')});
   await page.waitForFunction(()=>I70.gfx.state==='failed',null,{timeout:120000});
   const r=await page.evaluate(()=>({kit:I70.kit,...I70.gfx}));assert.equal(r.kit,null);assert.equal(log.warnings.length,1);assert.deepEqual(log.errors,[]);assert.deepEqual(log.shader,[]);assert.deepEqual(log.csp,[]);
   if(f==='i70-kit-road.glb'){await pose(page,null);await page.screenshot({path:`${out}/fallback-desktop-night-spawn.jpg`,type:'jpeg',quality:86});await page.evaluate(()=>{I70.st.phase='drive';});const s=await page.evaluate(()=>I70.st.s);await page.keyboard.down('KeyW');await page.waitForFunction(s=>I70.st.s>s+5,s,{timeout:60000});await page.keyboard.up('KeyW');}
   (report.fallback??={})[f]=r.error;await ctx.close();
  }
  // a kit that breaks mid-drive also hands back the original look
  const {ctx,page,log}=await open('after',{query:'&quality=high'});await kitReady(page);await page.evaluate(()=>{I70.start('open','car');I70.kit.update=()=>{throw new Error('forced');};});await page.waitForFunction(()=>I70.gfx.state==='failed'&&I70.kit===null);await page.waitForTimeout(1500);assert.deepEqual(log.errors,[]);assert.deepEqual(log.shader,[]);report.fallback['mid-drive']='reverted';await ctx.close();
 }
 if(want('tiers')){
  for(const [k,o] of Object.entries({'software GPU, automatic':{},'quality=low':{query:'&quality=low'},'phone, quality=high':{size:PHONE,query:'&quality=high'}})){const {ctx,page,log}=await open('after',o);await page.waitForTimeout(5000);const r=await page.evaluate(()=>({...I70.gfx}));assert.equal(r.tier,'low');assert.equal(log.kit.filter(f=>f!=='i70-kit.js').length,0);clean(log);(report.tiers??={})[k]={...r,files:log.kit};await ctx.close();}
 }
 if(want('frames')){
  for(const night of [false,true])for(const v of ['before','after','before','after']){
   const {ctx,page,log}=await open(v,{night,query:'&quality=high'});if(v==='after')await kitReady(page);else await page.waitForTimeout(3500);
   await page.evaluate(()=>{window.__seed(42);I70.start('open','car');});await page.keyboard.down('KeyW');await page.waitForTimeout(2000);
   const ms=await page.evaluate(()=>new Promise(done=>{const a=[];let l=performance.now();const f=n=>{a.push(n-l);l=n;a.length<60?requestAnimationFrame(f):done(a.slice(2));};requestAnimationFrame(f);}));await page.keyboard.up('KeyW');
   ms.sort((a,b)=>a-b);(((report.frames??={})[night?'night':'day']??={})[v]??=[]).push({median:+ms[ms.length>>1].toFixed(1),p95:+ms[Math.floor(ms.length*.95)].toFixed(1),n:ms.length});clean(log);await ctx.close();
  }
 }
 report.renderer=await (async()=>{const p=await browser.newPage();const r=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL);});await p.close();return r;})();
}finally{console.log(JSON.stringify(report,null,1));if(!process.env.NO_REPORT)await writeFile(`${out}/report${only?'-'+only.join('-'):''}.json`,JSON.stringify(report,null,1)+'\n');await browser.close();for(const {s} of Object.values(servers))s.close();}
