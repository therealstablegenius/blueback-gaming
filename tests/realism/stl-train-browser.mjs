import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(resolve('engine/axiom/package.json')), {chromium}=require('playwright');
const root=resolve('dist-casino'), output=resolve('artifacts/stl-train');
mkdirSync(output,{recursive:true});
const path='axiom0-casino/floor/stl-kit.js', base='2aa1d743569ecb0082b68a746a154d8cfb7dbff6';
const before=execFileSync('git',['show',base+':'+path],{encoding:'utf8'}), after=readFileSync(path,'utf8');
assert.equal(readFileSync(resolve(root,'casino-floor/stl-kit.js'),'utf8'),after);
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{try{const file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+sep)||!statSync(file).isFile())throw Error('missing');res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(readFileSync(file));}catch{res.writeHead(404);res.end('not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port, sha=b=>createHash('sha256').update(b).digest('hex'),rows=[];
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-color-profile=srgb','--no-sandbox']});
try{for(const [device,low] of [['desktop',false],['touch',true]]){
  for(const variant of ['before','after']){
    const mobile=device==='touch',ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
    try{
      await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!==origin&&url.protocol!=='blob:'&&url.protocol!=='data:')return route.abort();if(url.pathname==='/casino-floor/stl-kit.js')return route.fulfill({status:200,contentType:'application/javascript',body:variant==='before'?before:after});return route.continue();});
      await ctx.addInitScript(()=>{let seed=13781;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('stl-nights-v1',JSON.stringify({open:2,at:{},ledger:{},sound:false}));HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();});
      const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(origin+'/casino-floor/stl-nights.html'+(low?'?quality=low':''),{waitUntil:'load',timeout:120000});
      await page.waitForFunction(()=>!!window.Heavell,null,{timeout:60000});
      const chapter=page.locator('#chapters button').filter({hasText:'Bridge Out'});
      if(mobile)await chapter.tap();else await chapter.click();
      await page.waitForFunction(()=>Heavell.game?.level.id===2&&Heavell.zone?.set==='compton'&&!Heavell.paused,null,{timeout:60000});
      await page.evaluate(()=>document.activeElement?.blur());
      const from=await page.evaluate(()=>{const p=Heavell.game.play.p;return [p.x,p.z];});
      if(mobile){const b=await page.locator('#stick').boundingBox();assert.ok(b);const cd=await ctx.newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height/2;await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-38}]});await page.waitForFunction(([x,z])=>Math.hypot(Heavell.game.play.p.x-x,Heavell.game.play.p.z-z)>0.2,from,{timeout:30000});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
      else{await page.keyboard.down('KeyW');await page.waitForFunction(([x,z])=>Math.hypot(Heavell.game.play.p.x-x,Heavell.game.play.p.z-z)>0.2,from,{timeout:30000});await page.keyboard.up('KeyW');}
      const to=await page.evaluate(()=>{const p=Heavell.game.play.p;return [p.x,p.z];});
      // Escape is a fixture control even on touch; actual movement above uses touch.
      const pauseHit=await page.evaluate(()=>{const e=document.querySelector('#pause'),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===e||e.contains(hit);});
      await page.keyboard.press('Escape');await page.waitForFunction(()=>Heavell.paused);
      const capture=await page.evaluate(()=>{
        const H=Heavell,{zone,camera}=H;H.auto=false;
        const car=zone.g.getObjectByName('compton-background-train')||zone.g.children.find(o=>o.isGroup&&o.children.length===48&&o.children[0]?.geometry?.parameters?.width===17);
        if(!car)throw Error('background train missing');
        const candidate=car.name==='compton-background-train';
        const triangles=car.children.reduce((s,o)=>s+o.geometry.index.count/3*(o.isInstancedMesh?o.count:1),0);
        const previous={position:camera.position.toArray(),quat:camera.quaternion.toArray(),fov:camera.fov,hands:H.hands.g.visible,x:car.position.x};
        window.__stlCar=car;window.__stlOld=previous;window.__stlDisposals=0;
        for(const o of car.children)if(o.isInstancedMesh)o.addEventListener('dispose',()=>window.__stlDisposals++);
        // Inspection camera within the actual valley scene, not a claimed reachable player viewpoint.
        car.position.x=30;H.hands.g.visible=false;camera.position.set(12,-7.9,-151);camera.fov=64;camera.lookAt(14,-9.2,-161);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
        const style=document.createElement('style');style.id='fixture-hide';style.textContent='body > :not(#view) { visibility:hidden !important; }';document.head.append(style);H.frame(0);
        return {candidate,triangles,batches:car.children.length,camera:camera.position.toArray(),quat:camera.quaternion.toArray(),low:zone.low,floor:JSON.stringify(H.game.play.stage.solids),ledger:JSON.stringify(H.game.ledger.pack()),fx:H.fx,car:[...car.position.toArray()]};
      });
      assert.equal(capture.candidate,variant==='after');assert.equal(capture.low,low);assert.equal(capture.batches,variant==='after'?5:48);assert.equal(capture.triangles,variant==='after'?(low?2832:3792):576);
      const png=await page.screenshot({timeout:60000,caret:'hide'});assert.ok(png.length>5000);writeFileSync(resolve(output,device+'-'+variant+'.png'),png);
      await page.evaluate(()=>{const H=Heavell,p=window.__stlOld;H.camera.position.fromArray(p.position);H.camera.quaternion.fromArray(p.quat);H.camera.fov=p.fov;H.camera.updateProjectionMatrix();H.hands.g.visible=p.hands;window.__stlCar.position.x=p.x;document.querySelector('#fixture-hide').remove();H.auto=true;});
      const resume=page.locator('#resume');if(mobile)await resume.tap();else await resume.click();await page.waitForFunction(()=>!Heavell.paused);
      await page.keyboard.press('Escape');await page.waitForFunction(()=>Heavell.paused);
      const quit=page.locator('#quit');if(mobile)await quit.tap();else await quit.click();await page.waitForFunction(()=>!Heavell.game);
      const disposal=await page.evaluate(()=>{let p=window.__stlCar;while(p?.parent)p=p.parent;return {removed:p!==Heavell.scene,events:window.__stlDisposals};});
      assert.ok(disposal.removed);assert.equal(disposal.events,variant==='after'?5:0);assert.deepEqual(errors,[]);
      const {floor,ledger,...rest}=capture;rows.push({device,variant,...rest,floorSha:sha(floor),ledgerSha:sha(ledger),motionM:Math.hypot(to[0]-from[0],to[1]-from[1]),pauseHit,disposal,pngSha256:sha(png),pngBytes:png.length,errors});console.log(JSON.stringify(rows.at(-1)));
    }finally{await ctx.close();}
  }
  const [a,b]=rows.filter(r=>r.device===device);
  assert.deepEqual(a.camera,b.camera);assert.deepEqual(a.quat,b.quat);assert.deepEqual(a.car,b.car);assert.equal(a.floorSha,b.floorSha);assert.equal(a.ledgerSha,b.ledgerSha);assert.equal(a.fx,b.fx);assert.notEqual(a.pngSha256,b.pngSha256,'same-camera image must change');
}
writeFileSync(resolve(output,'browser.json'),JSON.stringify(rows,null,2));}
finally{await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}
