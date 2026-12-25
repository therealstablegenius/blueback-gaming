// Isolated local production build, before/after evidence and same-resolution direct render/readback.
// No production gameplay writes, financial calls, external APIs, or real sentences.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASELINE_ASSET_DIR;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'court-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2]}, opts={timeout:60000};
const cameras=['wide','judge','witness','prosecution','defense','jury'];
const fixed={wide:[[0,6.5,8.5],[0,1.5,-8]],judge:[[0,2.8,-6.5],[0,2,-12.6]],witness:[[-1.2,2.2,-7.2],[-4.6,1.5,-10.6]],prosecution:[[-1.5,2,-6.8],[-3.4,1.2,-2.3]],defense:[[1.5,2,-6.8],[3.6,1.2,-2.3]],jury:[[-3.5,2.4,-4.5],[-10.4,1.3,-4.5]]};
function median(a){const s=[...a].sort((a,b)=>a-b);return s[Math.floor(s.length/2)];}
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){
 const [width,height,mobile,dpr]=profiles[profile];
 for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[],warnings=[],missing=[],blocked=[];page.setDefaultTimeout(60000);
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,700));});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp|gz)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
   await page.routeWebSocket('**/*',ws=>ws.close());
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();
    const f=u.pathname.split('/').at(-1);
    if(f==='courtroom.js'){
      let s=await readFile(resolve(version==='before'?base:'dist-casino/casino-floor',f),'utf8');
      assert.ok(s.includes('requestAnimationFrame(animate);'));s=s.replace('requestAnimationFrame(animate);','if(!window.__courtFreeze)requestAnimationFrame(animate);');
      s+='\nwindow.__cv={THREE,renderer,scene,camera,actors,presets,setCam,get pos(){return tPos;},get look(){return tLook;},get shake(){return shake;}};';
      return route.fulfill({contentType:'text/javascript',body:s});
    }
    if(version==='before'&&['courtroom.html','courtroom.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(base,f),'utf8')});
    return route.continue();
   });
   const t0=Date.now();await page.goto(origin+'/casino-floor/courtroom.html?manual&trial=classic'+(process.env.QUALITY?'&quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded',...opts});
   await page.waitForFunction(()=>window.COURT&&window.__cv,null,opts);const readyMs=Date.now()-t0;
   await page.evaluate(()=>{__cv.setCam('judge',true);});
   await page.waitForTimeout(180);
   const layout=await page.evaluate(()=>{const r=__cv.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'), rect=e=>{const a=e.getBoundingClientRect();return [a.x,a.y,a.width,a.height];};
    const controls=[...document.querySelectorAll('.cam-btn,#btn-next,#btn-object,#sentence-panel button,#sentence-panel summary')].filter(e=>e.getClientRects().length&&(!e.closest('details:not([open])')||e.matches('summary'))).map(e=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return {text:e.textContent.trim(),box:[b.x,b.y,b.width,b.height],hit:e.contains(document.elementFromPoint(x,y))};});
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',drawingBuffer:[r.domElement.width,r.domElement.height],antialias:gl.getContextAttributes().antialias,viewport:[innerWidth,innerHeight],canvasRect:rect(r.domElement),horizontalOverflow:document.documentElement.scrollWidth>innerWidth,controls,ui:['#cam-bar','#cred','#dialogue-hud','#sentence-panel'].map(s=>({selector:s,box:rect(document.querySelector(s))}))};});
   await page.screenshot({path:out+'/'+version+'-'+profile+'-initial.jpg',type:'jpeg',quality:85,...opts});
   // Observed browser animation cadence at the actual layout buffer (software only).
   const cadence=await page.evaluate(()=>new Promise(resolve=>{let prev=null,frames=0;const samples=[];function sample(t){if(prev!==null&&frames>4)samples.push(t-prev);prev=t;if(++frames>=35)resolve(samples);else requestAnimationFrame(sample);}requestAnimationFrame(sample);}));
   const cadenceSorted=[...cadence].sort((a,b)=>a-b),actualCadence={samples:cadence,median:median(cadence),p95:cadenceSorted[Math.ceil(cadenceSorted.length*.95)-1]};
   async function click(locator,label){
    const visible=await locator.evaluate(el=>{const a=el.getBoundingClientRect();return el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2));});
    if(!visible&&version==='before'){blocked.push(label);await locator.evaluate(el=>el.click());}else if(mobile){await locator.tap();}else await locator.click();
   }
   const menu=page.locator('#court-menu');if(version==='after'&&await menu.isVisible())await click(menu,'Menu');
   for(const k of cameras){const label=k[0].toUpperCase()+k.slice(1);await click(page.getByRole('button',{name:label,exact:true}),'camera '+k);assert.ok(await page.evaluate(k=>__cv.pos.distanceTo(__cv.presets[k].pos)<.0001,k));}
   assert.equal(await page.locator('#fsm-state').textContent(),'STATE: OPENING');assert.ok(await page.locator('#btn-object').isDisabled());
   const next=async(s)=>{await click(page.locator('#btn-next'),'Next');assert.equal(await page.locator('#fsm-state').textContent(),'STATE: '+s);};
   await next('EXAMINATION');await next('TESTIMONY');
   // Opening the sentencing form and typing O must not fire an objection or change trial state.
   const summary=page.locator('#sentence-panel summary');if(await summary.count())await click(summary,'Sentencing toggle');
   const name=page.locator('#sentence-panel input').first();await name.fill('Local Test');await name.press('o');
   const keyboardState=await page.locator('#fsm-state').textContent();
   if(version==='after'){assert.equal(keyboardState,'STATE: TESTIMONY');assert.ok((await name.inputValue()).endsWith('o'));}
   // Baseline shortcut is globally bound; if typing triggered it, use the resulting state.
   if(keyboardState==='STATE: TESTIMONY')await click(page.locator('#btn-object'),'Objection 1');
   if(await summary.count())await click(summary,'Close sentencing');
   assert.equal(await page.locator('#fsm-state').textContent(),'STATE: OBJECTION_INTERRUPT');assert.equal(await page.locator('#cred-n').textContent(),'-1');
   await next('RULING_OVERRULED');await next('TESTIMONY');await click(page.locator('#btn-object'),'Objection 2');
   assert.equal(await page.locator('#fsm-state').textContent(),'STATE: OBJECTION_INTERRUPT');assert.equal(await page.locator('#cred-n').textContent(),'0');
   await next('RULING_SUSTAINED');await next('CLOSING_EXAM');await next('VERDICT_DELIBERATION');await next('OPENING');
   if(await summary.count())await click(summary,'Sentencing toggle');
   await name.fill('Local Visual Fixture');await page.locator('#sentence-panel input[type=number]').fill('17');
   const go=page.getByRole('button',{name:'PASS SENTENCE',exact:true});await click(go,'Sentencing');
   const sentence=await page.locator('#sentence-out').textContent();assert.match(sentence,/Local Visual Fixture: 17 days/);assert.match(sentence,/cell \d+/i);
   assert.equal(await page.locator('#sentence-out a').getAttribute('href'),'/prison-sim');
   const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('bb-underground-sentences')||'[]'));assert.equal(stored.at(-1).name,'Local Visual Fixture');assert.equal(stored.at(-1).days,17);
   await page.screenshot({path:out+'/'+version+'-'+profile+'-sentence.jpg',type:'jpeg',quality:85,...opts});
   if(await summary.count())await click(summary,'Close sentencing');
   // Verify reduced-motion speaker animation and normal-motion articulation in candidate.
   let motion=null;if(version==='after'){
    const read=()=>page.evaluate(()=>{const g=__cv.actors.judge;return {y:g.position.y,head:g.userData.head.rotation.toArray().slice(0,3),hand:g.userData.gesture.rotation.toArray().slice(0,3)};});
    const a=await read();await page.waitForTimeout(450);const b=await read();motion={rootDelta:Math.abs(a.y-b.y),jointDelta:Math.max(...a.head.concat(a.hand).map((v,i)=>Math.abs(v-b.head.concat(b.hand)[i])))};assert.equal(motion.rootDelta,0);
    if(process.env.MOTION==='normal')assert.ok(motion.jointDelta>.0005);else assert.equal(motion.jointDelta,0);
   }
   await page.evaluate(()=>{window.__courtFreeze=true;return new Promise(r=>requestAnimationFrame(r));});
   // Comparable same-resolution measurements with original camera coordinates/FOV. UI screenshots above use actual layout.
   const studies={};for(const [key,[pos,target]] of Object.entries(fixed)){
    const result=await page.evaluate(({width,height,pos,target})=>{const {THREE,renderer:r,scene,camera,actors}=__cv;
     r.setPixelRatio(1);r.setSize(width,height,false);Object.assign(r.domElement.style,{position:'fixed',inset:'0',width:width+'px',height:height+'px',display:'block',zIndex:'999'});
     camera.aspect=width/height;camera.fov=50;camera.updateProjectionMatrix();camera.position.set(...pos);camera.lookAt(...target);
     Object.values(actors).forEach(g=>{g.position.y=g.userData.baseY;if(g.userData.head){g.userData.head.rotation.set(0,0,0);g.userData.gesture.rotation.x=0;g.userData.gesture.rotation.y=0;}});
     const gl=r.getContext(),pix=new Uint8Array(width*height*4),samples=[];for(let i=0;i<9;i++){const t0=performance.now();r.render(scene,camera);gl.finish();gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pix);if(i>=2)samples.push(performance.now()-t0);}
     let sum=0,n=0;for(let i=0;i<pix.length;i+=16){sum+=.2126*pix[i]+.7152*pix[i+1]+.0722*pix[i+2];n++;}
     return {samples,render:{...r.info.render},memory:{...r.info.memory},meanLuma:sum/n,buffer:[r.domElement.width,r.domElement.height]};
    },{width,height,pos,target});
    result.median=median(result.samples);studies[key]=result;
    await page.screenshot({path:out+'/'+version+'-'+profile+'-'+key+'.jpg',type:'jpeg',quality:85,...opts});
   }
   if(version==='after'){assert.ok(layout.controls.every(x=>x.hit));assert.ok(!layout.horizontalOverflow);assert.deepEqual(blocked,[]);}
   assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
   console.log(JSON.stringify({profile,version,quality:process.env.QUALITY||'default',motionPreference:process.env.MOTION||'reduced',readyMs,layout,actualCadence,blocked,keyboardState,sentence,motion,studies,errors,warnings,missing}));
  }finally{await ctx.close();}
 }
}}finally{await browser.close();await new Promise(r=>server.close(r));}
