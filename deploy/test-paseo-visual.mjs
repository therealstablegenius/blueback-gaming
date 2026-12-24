// Local-only before/after Paseo review. BASELINE_ASSET_DIR contains previous
// paseo.js/html/css (exact pre-change build), and dist-casino is rebuilt.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;
assert.ok(baseline,'BASELINE_ASSET_DIR required');
const out=resolve(process.env.EVIDENCE_DIR||'paseo-visual-evidence');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1,'day'],mobile:[390,844,true,1,'day'],night:[960,540,false,1,'night'],compact:[320,568,true,2,'night']};
const selected=process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles);
try{
 for(const profile of selected){
  const [width,height,mobile,dpr,sky]=profiles[profile], results={};
  for(const version of (process.env.VERSION?[process.env.VERSION]:process.env.AFTER_FIRST?['after','before']:['before','after'])){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
   try{
    const page=await ctx.newPage(),errors=[],warnings=[],missing=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,500));});
    page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
    await ctx.addInitScript(()=>{let n=0xab217;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);});
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/ws'))return route.abort();
      const f=u.pathname.split('/').at(-1);
      if(f==='paseo.js'){
        let s=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor',f),'utf8');
        assert.ok(s.includes('function loop(now) {\n  requestAnimationFrame(loop);'));
        s=s.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if(!window.__freezePaseo)requestAnimationFrame(loop);');
        s+='\nwindow.__paseoVisual={renderer,scene,camera,world,pose,tanAt,norAt,placeVehicle,traffic,STOPS,wpS,HALF,STEP,TOTAL,lampPool,sun,hemi,sky,step:loop};';
        return route.fulfill({contentType:'text/javascript',body:s});
      }
      if(version==='before'&&['paseo.css','paseo.html','paseo-mansion.js'].includes(f))return route.fulfill({contentType:f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'text/javascript',body:await readFile(resolve(baseline,f),'utf8')});
      return route.continue();
    });
    const t0=Date.now();
    await page.goto(origin+'/casino-floor/paseo.html?sky='+sky+'&wx=clear'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.Paseo&&window.__paseoVisual,null,{timeout:90000});
    const readyMs=Date.now()-t0;
    const intro=await page.locator('#pd-intro').boundingBox();
    const overflow=Math.max(0,-intro.x,intro.x+intro.width-width);
    await page.screenshot({path:out+'/'+version+'-'+profile+'-intro.jpg',type:'jpeg',quality:85,timeout:90000});
    const spawn=await page.evaluate(()=>({mode:Paseo.run.mode,s:Paseo.you.s,d:Paseo.you.d,leg:Paseo.run.leg,stops:Paseo.STOPS,total:Paseo.TOTAL,ride:Paseo.you.car.userData.L}));
    await page.locator('#pd-go')[mobile?'tap':'click']({timeout:60000});
    await page.waitForFunction(()=>Paseo.run.mode==='drive',null,{timeout:60000});
    const start=await page.evaluate(()=>Paseo.you.s);
    if(mobile){
      const b=await page.locator('#pd-t-gas').boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);
      const cdp=await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      try{await page.waitForFunction(s=>Paseo.you.s>s+.24,start,{timeout:45000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }else{
      await page.keyboard.down('KeyW');try{await page.waitForFunction(s=>Paseo.you.s>s+.24,start,{timeout:45000});}finally{await page.keyboard.up('KeyW');}
    }
    const move=await page.evaluate(s=>Paseo.you.s-s,start);
    const driveUi=await page.evaluate(()=>{
      const r=e=>{const b=e.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {id:e.id,x:b.x,y:b.y,w:b.width,h:b.height,hit:hit===e||e.contains(hit)}};
      return {buttons:[...document.querySelectorAll('.pd-touch button')].filter(e=>e.getBoundingClientRect().width).map(r),group:document.querySelector('.pd-touch').getAttribute('aria-label'),gps:document.querySelector('#pd-gps').ariaLabel,voice:!!document.querySelector('#ez-nav'),howardS:Paseo.howard.s,howardVisible:Paseo.howard.car.visible,camDistance:__paseoVisual.camera.position.distanceTo(Paseo.you.car.position),canvas:[__paseoVisual.renderer.domElement.width,__paseoVisual.renderer.domElement.height]};
    });
    await page.screenshot({path:out+'/'+version+'-'+profile+'-drive.jpg',type:'jpeg',quality:85,timeout:90000});
    // Freeze and take matched street samples with a fixed camera and actual render path.
    await page.evaluate(()=>{window.__freezePaseo=true;});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    const layout=await page.evaluate(()=>{
      const {world,pose,STOPS,TOTAL,HALF}=__paseoVisual;
      // Route and exact placement samples; independent of texture and chunk changes.
      const positions=[0,20,150,500,...STOPS.map(s=>s-25),TOTAL-2].map(s=>[s,...pose(s,HALF).toArray(),...pose(s,-HALF).toArray()]);
      let instanceCount=0;const matrices=[];world.traverse(o=>{if(o.isInstancedMesh){instanceCount+=o.count;for(let i=0;i<o.count;i++)matrices.push(Array.from(o.instanceMatrix.array.slice(i*16,i*16+16)).map(v=>Math.round(v*1000)).join(','));}});
      matrices.sort();let hash=2166136261;for(const s of matrices)for(let i=0;i<s.length;i++)hash=Math.imul(hash^s.charCodeAt(i),16777619);
      return {positions,instanceCount,instanceHash:hash>>>0};
    });
    const prepare=await page.evaluate(()=>{
      const {scene,traffic,renderer}=__paseoVisual; for(const c of traffic)c.g.visible=false;Paseo.you.car.visible=false;Paseo.howard.car.visible=false;
      for(const e of document.querySelectorAll('#pd-hud,#pd-cap,#pd-fight,#pd-intro,#ph,.bb-kcsky,#ez-nav,#ph-msgs,.bb-jukebox'))e.style.visibility='hidden';
      const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
    });
    async function study(name,s,edge=0){
      const result=await page.evaluate(({s,edge})=>{
        const {renderer:r,scene,camera:c,pose,tanAt,sun,lampPool}=__paseoVisual;
        const p=pose(s,edge);p.y=2.8;c.position.copy(p);const t=pose(s+55,0);t.y=1.8;c.lookAt(t);c.fov=62;c.updateProjectionMatrix();
        sun.position.set(c.position.x-120,260,c.position.z+80);sun.target.position.copy(p);
        if(Paseo.sky.state.night){let j=0;for(let l=Math.ceil((s-12)/32)*32;l<s+70&&j<4;l+=32)for(const side of [-1,1]){if(j>=4)break;lampPool[j].position.copy(pose(l,side*7.8));lampPool[j].position.y=7.4;lampPool[j++].intensity=70;}}
        const gl=r.getContext(),pixels=new Uint8Array(r.domElement.width*r.domElement.height*4),samples=[];
        for(let i=0;i<7;i++){const t=performance.now();r.render(scene,c);gl.finish();gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(i>=2)samples.push(performance.now()-t);}
        const sorted=samples.slice().sort((a,b)=>a-b);return {s,edge,canvas:[r.domElement.width,r.domElement.height],median:sorted[2],samples,render:{...r.info.render},memory:{...r.info.memory}};
      },{s,edge});
      await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86,timeout:90000});return result;
    }
    const studies={boulevard:await study('boulevard',150,1.8)};
    if(!mobile){studies.plaza=await study('plaza',spawn.stops[1]-45,2);studies.downtown=await study('downtown',spawn.stops[2]-150,1.8);}
    // Fixture-only fight entry; no outcome/credits, no backend. Restore actor visibility and freeze after one render.
    const fight=await page.evaluate(()=>{
      const {renderer,scene,camera,step}=__paseoVisual;Paseo.you.car.visible=true;Paseo.howard.car.visible=true;
      document.querySelector('#pd-fight').style.visibility='visible';
      Paseo.startFight('Local visual check');step(performance.now()+20);return {phase:Paseo.run.mode,hp:Paseo.F.hp,hhp:Paseo.F.hhp,med:Paseo.F.med,actor:!!Paseo.F.hw,voice:!!document.querySelector('#ez-nav'),touch:[...document.querySelectorAll('.pd-ftouch button')].filter(e=>e.getBoundingClientRect().width).map(e=>{const b=e.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {id:e.id,w:b.width,h:b.height,hit:hit===e||e.contains(hit)}})};
    });
    await page.screenshot({path:out+'/'+version+'-'+profile+'-fight.jpg',type:'jpeg',quality:85,timeout:90000});
    const mansion=await page.evaluate(()=>{Paseo.toMansion();return {phase:Paseo.run.mode,active:!!Paseo.mansion};});
    await page.evaluate(()=>__paseoVisual.step(performance.now()+20));
    await page.screenshot({path:out+'/'+version+'-'+profile+'-mansion.jpg',type:'jpeg',quality:85,timeout:90000});
    assert.ok(move>.24);assert.equal(fight.phase,'fight');assert.ok(fight.actor);assert.equal(mansion.phase,'mansion');assert.ok(mansion.active);
    assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
    if(version==='after'&&!process.env.AUDIT_ONLY){assert.equal(overflow,0);assert.ok(driveUi.camDistance>5);if(driveUi.howardS<0)assert.equal(driveUi.howardVisible,false);if(mobile){assert.ok(driveUi.buttons.every(b=>b.hit&&b.w>=44&&b.h>=44));assert.equal(driveUi.group,'Driving controls');assert.ok(fight.touch.every(b=>b.hit&&b.w>=44&&b.h>=44));assert.ok(driveUi.canvas[0]<=width*1.25&&driveUi.canvas[1]<=height*1.25);}}
    const row={profile,version,readyMs,overflow,spawn,move,driveUi,layout,prepare,studies,fight,mansion,errors,warnings,missing};
    results[version]=row;console.log(JSON.stringify(row));
   }finally{await ctx.close();}
  }
  if(results.before&&results.after){assert.deepEqual(results.before.spawn,results.after.spawn);assert.deepEqual(results.before.layout,results.after.layout);}
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
