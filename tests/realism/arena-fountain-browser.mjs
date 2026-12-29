// Paired exact Killa City page via an isolated local static server; no remote requests.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(resolve('engine/axiom/package.json'));
const {chromium}=require('playwright');
const folder=resolve('dist-casino'), output=resolve('artifacts/arena-fountain');
mkdirSync(output,{recursive:true});
const path='axiom0-casino/floor/killa-city.js', base='26e9d8355c2e000f3901b760a326d3f97c985150';
const baseline=execFileSync('git',['show',base+':'+path],{encoding:'utf8'}), candidate=readFileSync(path,'utf8');
assert.equal(readFileSync(resolve(folder,'casino-floor/killa-city.js'),'utf8'),candidate);
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{try{const file=resolve(folder,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(folder+sep)||!statSync(file).isFile())throw Error('missing');res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(readFileSync(file));}catch{res.writeHead(404);res.end('not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-color-profile=srgb','--no-sandbox']});
const rows=[];
const sha=b=>createHash('sha256').update(b).digest('hex');
async function poll(page,fn,ms=60000){for (const end=Date.now()+ms;!(await page.evaluate(fn));await page.waitForTimeout(100)){if(Date.now()>end)throw Error('wait timeout');}}
try{
  for(const [device,low] of [['desktop',false],['touch',true]]) {
    const mobile=device==='touch', viewport=mobile?{width:390,height:844}:{width:1280,height:720};
    for(const variant of ['before','after']){
      const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
      try{
        await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!==origin&&url.protocol!=='blob:'&&url.protocol!=='data:')return route.abort();if(url.pathname==='/casino-floor/killa-city.js')return route.fulfill({status:200,contentType:'application/javascript',body:variant==='before'?baseline:candidate});return route.continue();});
        await ctx.addInitScript(()=>{
          let seed=731992;
          Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
          // Browser fixture only: neutralize headless pointer-lock permission, not keys or touch movement.
          HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();
        });
        const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.clock.setFixedTime(new Date('2026-06-15T17:00:00Z'));
        await page.goto(origin+'/casino-floor/killa-city.html?kit=off&sky=night&wx=clear'+(low?'&quality=low':''),{waitUntil:'load',timeout:120000});
        await poll(page,()=>!!globalThis.KillaCity);
        await page.waitForTimeout(1500);
        const deploy=page.locator('#btn-deploy-solo'); if(mobile)await deploy.tap({force:true});else await deploy.click({force:true});
        await poll(page,()=>KillaCity.state.phase==='playing'&&!KillaCity.state.online);
        await page.evaluate(()=>{KillaCity.core.setPosition(0,30);KillaCity.look(0,0);document.activeElement?.blur();});
        const initialTick=await page.evaluate(()=>KillaCity.core.tick);
        await page.waitForFunction(t=>KillaCity.core.tick>t,initialTick,{timeout:15000});
        const from=await page.evaluate(()=>[KillaCity.core.x,KillaCity.core.z]);
        console.log(device,variant,'motion start',from,'tick',await page.evaluate(()=>KillaCity.core.tick));
        if(mobile){
          const r=await page.locator('#stick').boundingBox();assert.ok(r);
          const cdp=await ctx.newCDPSession(page),x=r.x+r.width/2,y=r.y+r.height/2;
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-40}]});
          await page.waitForFunction(([x,z])=>Math.hypot(KillaCity.core.x-x,KillaCity.core.z-z)>0.2,from,{timeout:15000});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }else{await page.keyboard.down('KeyW');await page.waitForFunction(([x,z])=>Math.hypot(KillaCity.core.x-x,KillaCity.core.z-z)>0.2,from,{timeout:15000});await page.keyboard.up('KeyW');}
        const to=await page.evaluate(()=>[KillaCity.core.x,KillaCity.core.z]);
        assert.ok(Math.hypot(to[0]-from[0],to[1]-from[1])>0.2,'actual movement');
        console.log(device,variant,'motion end',to);
        if(mobile){await page.locator('#touch [data-t="more"]').tap({force:true});
          await page.locator('#touch [data-t="pause"]').tap({force:true});}else await page.keyboard.press('KeyP');
        await poll(page,()=>KillaCity.state.paused);
        const picture=await page.evaluate(()=>{
          const {scene,camera}=KillaCity;
          const body=scene.children.find(o=>o.isMesh&&o.position.x===-16&&o.position.z===34&&['LatheGeometry','CylinderGeometry'].includes(o.geometry.type)&&o.material.color.getHex()===0x8b8d92);
          if(!body)throw Error('fallback basin missing');
          camera.position.set(-16,9.3,42.5);camera.lookAt(-16,0.65,34);camera.updateMatrixWorld();
          // Hide HUD only for capture; restore immediately afterwards.
          const style=document.createElement('style');style.id='fixture-hide';style.textContent='body > :not(#tv-stage) { visibility: hidden !important; } #tv-stage, #tv-stage canvas { visibility: visible !important; }';document.head.append(style);
          return {camera:camera.position.toArray(),quat:camera.quaternion.toArray(),type:body.geometry.type,triangles:body.geometry.index.count/3};
        });
        assert.equal(picture.type,variant==='before'?'CylinderGeometry':'LatheGeometry');
        assert.equal(picture.triangles,variant==='before'?128:low?256:512);
        await page.waitForTimeout(400);
        const png=await page.screenshot({timeout:60000,caret:'hide'});assert.ok(png.length>5000);
        writeFileSync(resolve(output,device+'-'+variant+'.png'),png);
        await page.evaluate(()=>document.querySelector('#fixture-hide').remove());
        if(mobile)await page.locator('#btn-resume').tap({force:true});else await page.locator('#btn-resume').click({force:true});await poll(page,()=>!KillaCity.state.paused);
        assert.deepEqual(errors,[]);
        rows.push({device,variant,low,...picture,motionM:Math.hypot(to[0]-from[0],to[1]-from[1]),pngBytes:png.length,pngSha256:sha(png),pausedResumed:true,errors});
      } finally {await ctx.close();}
    }
    const [a,b]=rows.filter(r=>r.device===device);assert.deepEqual(a.camera,b.camera);assert.deepEqual(a.quat,b.quat);assert.notEqual(a.pngSha256,b.pngSha256);
  }
  console.log(JSON.stringify(rows,null,2));writeFileSync(resolve(output,'browser.json'),JSON.stringify(rows,null,2));
} finally {await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}
