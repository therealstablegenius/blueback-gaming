import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
const root=resolve(process.env.BULLET_ROOT || 'arena-repo');
const dist=resolve(root,'dist-casino');
const base=resolve(process.env.BULLET_BASE || 'bullet-audit-20261225/base');
const candidate=resolve(process.env.BULLET_CANDIDATE || 'bullet-audit-20261225/candidate');
const out=resolve(process.env.BULLET_EVIDENCE || 'bullet-audit-20261225/evidence');
await mkdir(out,{recursive:true});
const {chromium}=createRequire(resolve(process.env.BULLET_PLAYWRIGHT_ROOT || root, 'package.json'))('playwright');
const types={js:'text/javascript',css:'text/css',html:'text/html',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml'};
let variant='base';
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const name=path.split('/').at(-1);
  try {
    if(path.startsWith('/api/')) {res.writeHead(503).end();return;}
    let bytes;
    if(name==='bullet-cab.js') bytes=await readFile(resolve(variant==='base'?base:candidate,name));
    else if(name==='bullet-train.js'){
      const js=await readFile(resolve(base,name),'utf8');
      const marker='requestAnimationFrame(loop); const raw';
      assert.ok(js.includes(marker));
      bytes=js.replace(marker,'if(!window.__manualClock) requestAnimationFrame(loop); const raw')+
        '\nwindow.__testCab={cab,renderer,camera,touch,loop,clock:()=>last};';
    }else bytes=await readFile(resolve(dist,'.'+path));
    res.writeHead(200,{'content-type':types[name.split('.').at(-1)]||'application/octet-stream'}).end(bytes);
  }catch {res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.BULLET_CHROME||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const report=[];
try {
for(const profile of [{name:'desktop',w:960,h:640,mobile:false},{name:'portrait',w:390,h:844,mobile:true},{name:'landscape',w:844,h:390,mobile:true}]){
  const pair=[];
  for(variant of ['base','candidate']){
    const ctx=await browser.newContext({viewport:{width:profile.w,height:profile.h},deviceScaleFactor:1,isMobile:profile.mobile,hasTouch:profile.mobile,reducedMotion:'reduce',serviceWorkers:'block'});
    try{
      const page=await ctx.newPage(), faults=[];
      page.on('pageerror',e=>faults.push(e.message));
      await page.addInitScript(()=>{
        if(self!==top)return;
        Date.now=()=>1798214400000;
        Math.random=(()=>{let s=90827;return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;})();
        localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false,vol:0}));
        localStorage.setItem('bb-narrator-off','1');
        window.__manualClock=true;
      });
      const origin='http://127.0.0.1:'+server.address().port;
      await page.route('**/*',r=>r.request().url().startsWith(origin)&&r.request().resourceType()!=='media'?r.continue():r.abort());
      const boot=performance.now();
      await page.goto(origin+'/casino-floor/bullet-train.html?quality=low&noimagery',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__testCab&&window.BulletTrain);
      const bootMs=Math.round(performance.now()-boot);
      await page.locator('#bt-online').uncheck();
      await page.locator('#bt-quiz-auto').uncheck();
      await page.locator('[data-dir="1"]').click();
      const scene=await page.evaluate(()=>{
        const q=__testCab, g=q.renderer.getContext(), tex=q.cab.tex;
        const wake=()=>q.loop(q.clock()+16);
        const steps=[];
        for(let i=0;i<6;i++){const stamp=performance.now();wake();g.finish();steps.push(performance.now()-stamp);}
        const ext=g.getExtension('WEBGL_debug_renderer_info');
        g.finish();
        const w=q.renderer.domElement.width,h=q.renderer.domElement.height;
        const png=q.renderer.domElement.toDataURL('image/png');
        return {png,screen:q.cab.canvas.toDataURL(),gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[w,h],framesMs:steps,drawCalls:q.renderer.info.render.calls,texVersion:tex.version,visible:q.cab.group.visible};
      });
      assert.ok(scene.visible);
      for(const [tag,png] of [['scene',scene.png],['display',scene.screen]]) await writeFile(resolve(out,`${profile.name}-${variant}-${tag}.png`),Buffer.from(png.split(',')[1],'base64'));
      const movement=await page.evaluate(()=>({s:BulletTrain.st.s,v:BulletTrain.tr.v,notch:BulletTrain.st.notch}));
      if(profile.mobile)await page.locator('[data-k="KeyW"]').tap();else await page.keyboard.press('w');
      await page.evaluate(()=>BulletTrain.simulate(2));
      const powered=await page.evaluate(()=>({s:BulletTrain.st.s,v:BulletTrain.tr.v,notch:BulletTrain.st.notch}));
      assert.equal(powered.notch,1);assert.ok(powered.s>movement.s&&powered.v>0);
      if(profile.mobile){
        const c=await ctx.newCDPSession(page),b=await page.locator('[data-t="brake"]').boundingBox();
        assert.ok(b&&b.width>=44&&b.height>=44);
        await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
        await page.waitForFunction(()=>__testCab.touch.brake===true);
        await page.evaluate(()=>BulletTrain.simulate(.25));
        await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
        await page.waitForFunction(()=>__testCab.touch.brake===false);
        await c.detach();
        await page.locator('[data-k="KeyV"]').tap();
      }else{
        await page.keyboard.down('Space');
        await page.evaluate(()=>BulletTrain.simulate(.25));
        await page.keyboard.up('Space');
        await page.keyboard.press('v');
      }
      assert.equal(await page.evaluate(()=>BulletTrain.st.view),'chase');
      const fixture=await page.evaluate(()=>{
        const c=__testCab.cab;
        const start={mph:0,limitMph:600,notch:0,brake:0,tilt:0,accelG:0,pipe:5,amps:0,slip:4,cabPa:101330,heat:60,odo:0,signal:{text:'CLEAR 600',color:'#00ff9d'},brakeNow:false};
        c.draw(start);
        const version=c.tex.version; let unchanged=c.canvas.toDataURL();
        for(let i=0;i<60;i++)c.update(.11,start);
        const steadyUploads=c.tex.version-version;
        const sameSteady=unchanged===c.canvas.toDataURL();
        const snapshots=[];
        const changes=[{heat:60.01},{heat:80.01},{slip:4.01},{brakeNow:true},{brakeNow:false},{mph:.2},{mph:601.1},{limitMph:601.2},{notch:.2},{brake:.7},{signal:{text:'STATION STOP\n0.3 mi',color:'#ffaa00'}},{odo:32.18,tilt:4,accelG:.1,pipe:4.3,amps:1234,cabPa:101117}];
        let t=start;for(const change of changes){t={...t,...change};const old=c.tex.version;c.update(.11,t);snapshots.push({screen:c.canvas.toDataURL(),updated:c.tex.version-old});}
        return {steadyUploads,sameSteady,snapshots,roll:c.group.rotation.z,lever:c.levers.master.rotation.x};
      });
      assert.equal(fixture.steadyUploads,variant==='base'?60:0);
      assert.ok(fixture.sameSteady&&fixture.snapshots.every(s=>s.updated===1));assert.equal(fixture.roll,0);
      // Exercise the non-reduced-motion warning blink and physical controller motion.
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
      const normal=await page.evaluate(()=>{
        const c=__testCab.cab;
        const t={mph:120,limitMph:600,notch:.4,brake:.2,tilt:4,accelG:0,pipe:5,amps:120,slip:0,cabPa:101330,heat:60,odo:10,signal:{text:'CLEAR 600',color:'#00ff9d'},brakeNow:true};
        const snapshots=[];
        for(const time of [0,.4,.7,1.1]){
          c.t=time;c.update(.11,t);
          snapshots.push(c.canvas.toDataURL());
        }
        return {snapshots,roll:c.group.rotation.z,lever:c.levers.master.rotation.x};
      });
      assert.notEqual(normal.snapshots[0],normal.snapshots[1]);
      assert.equal(normal.snapshots[0],normal.snapshots[2]);
      assert.equal(normal.snapshots[1],normal.snapshots[3]);
      assert.notEqual(normal.roll,0);
      assert.deepEqual(faults,[]);
      pair.push({scene,fixture,powered,normal});
      report.push({profile:profile.name,viewport:[profile.w,profile.h],variant,bootMs,buffer:scene.buffer,gpu:scene.gpu,drawCalls:scene.drawCalls,framesMs:scene.framesMs,steadyUploads:fixture.steadyUploads,changedSamples:fixture.snapshots.length,powered});
      await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');
    }finally{await ctx.close();}
  }
  assert.ok(pair[0].scene.screen===pair[1].scene.screen, "Initial display pixels differ");
  for(let i=0;i<pair[0].fixture.snapshots.length;i++){
    assert.ok(pair[0].fixture.snapshots[i].screen===pair[1].fixture.snapshots[i].screen, `Display transition ${i} pixels differ`);
  }
  assert.deepEqual(pair[0].powered,pair[1].powered);
  assert.deepEqual(pair[0].normal,pair[1].normal);
  assert.equal(pair[0].fixture.lever,pair[1].fixture.lever);
  console.log(profile.name,'initial display and 12 display transitions and normal-motion warning blink pixel-identical, movement and controller equal');
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
