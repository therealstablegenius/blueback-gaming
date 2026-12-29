// Paired actual game, local static build, no external services or audio claims.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(resolve('engine/axiom/package.json'));
const {chromium}=require('playwright');
const root=resolve('dist-casino'), output=resolve('artifacts/heavell-lamps');
mkdirSync(output,{recursive:true});
const path='axiom0-casino/floor/heavell-kit.js', base='26e9d8355c2e000f3901b760a326d3f97c985150';
const baseline=execFileSync('git',['show',base+':'+path],{encoding:'utf8'}), candidate=readFileSync(path,'utf8');
assert.equal(readFileSync(resolve(root,'casino-floor/heavell-kit.js'),'utf8'),candidate);
const cssPath='axiom0-casino/floor/heavell.css';
const beforeCss=execFileSync('git',['show',base+':'+cssPath],{encoding:'utf8'}),afterCss=readFileSync(cssPath,'utf8');
assert.ok(afterCss.startsWith(beforeCss));
assert.equal(readFileSync(resolve(root,'casino-floor/heavell.css'),'utf8'),afterCss);
const cssAddition=afterCss.slice(beforeCss.length);
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{try{const file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+sep)||!statSync(file).isFile())throw Error('missing');res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(readFileSync(file));}catch{res.writeHead(404);res.end('not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-color-profile=srgb','--no-sandbox']});
const rows=[], sha=b=>createHash('sha256').update(b).digest('hex');
try{
  for(const [device,low] of [['desktop',false],['touch',true]]){
    const mobile=device==='touch',viewport=mobile?{width:390,height:844}:{width:1280,height:720};
    for(const variant of ['before','after']){
      const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
      try{
        await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!==origin&&url.protocol!=='blob:'&&url.protocol!=='data:')return route.abort();if(url.pathname==='/casino-floor/heavell-kit.js')return route.fulfill({status:200,contentType:'application/javascript',body:variant==='before'?baseline:candidate});if(url.pathname==='/casino-floor/heavell.css')return route.fulfill({status:200,contentType:'text/css',body:variant==='before'?beforeCss:afterCss});return route.continue();});
        await ctx.addInitScript(()=>{
          let seed=731992; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
          localStorage.setItem('heavell-v1',JSON.stringify({open:1,at:{},ledger:{},sound:false}));
          HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();
        });
        const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto(origin+'/casino-floor/heavell.html'+(low?'?quality=low':''),{waitUntil:'load',timeout:120000});
        await page.waitForFunction(()=>!!globalThis.Heavell,null,{timeout:60000});
        const click=async sel=>{const el=page.locator(sel);if(mobile)await el.tap();else await el.click();};
        await click('#go');
        await page.waitForFunction(()=>Heavell.game?.play.stage.set==='home'&&!Heavell.paused);
        // Enter the second already-authored stage using the Saga fixture API. No claim of finishing the house tutorial.
        await page.evaluate(()=>{Heavell.auto=false;Heavell.game.next();Heavell.frame(1/60);Heavell.auto=true;document.activeElement?.blur();});
        await page.waitForFunction(()=>Heavell.zone?.set==='veil'&&!Heavell.paused);
        const from=await page.evaluate(()=>{const p=Heavell.game.play.p;return [p.x,p.z];});
        if(mobile){
          const r=await page.locator('#stick').boundingBox();assert.ok(r);
          const cdp=await ctx.newCDPSession(page),x=r.x+r.width/2,y=r.y+r.height/2;
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-38}]});
          await page.waitForFunction(([x,z])=>Math.hypot(Heavell.game.play.p.x-x,Heavell.game.play.p.z-z)>0.2,from,{timeout:30000});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }else{
          await page.keyboard.down('KeyW');
          await page.waitForFunction(([x,z])=>Math.hypot(Heavell.game.play.p.x-x,Heavell.game.play.p.z-z)>0.2,from,{timeout:30000});
          await page.keyboard.up('KeyW');
        }
        const to=await page.evaluate(()=>{const p=Heavell.game.play.p;return [p.x,p.z];});
        const motion=Math.hypot(to[0]-from[0],to[1]-from[1]);assert.ok(motion>0.2);
        // Preserve the original baseline hit-test failure, then use the same HUD clearance
        // for both geometry variants. Actual candidate uses the served CSS, not an injected fix.
        await page.waitForFunction(()=>!!document.querySelector('.sx8-dock-tr .sx8-sw'),null,{timeout:20000});
        const hit=()=>page.evaluate(()=>{
          const rect=id=>document.querySelector(id).getBoundingClientRect();
          const status=id=>{const el=document.querySelector(id),r=rect(id),other=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {hit:el===other||el.contains(other),blocker:other?.closest('.sx8-dock')?.className||other?.id||null,rect:[r.x,r.y,r.width,r.height]};};
          const dock=document.querySelector('.sx8-dock-tr .sx8-sw');
          return {pause:status('#pause'),book:status('#book'),radioVisible:!!dock?.getClientRects().length,radioState:dock?.getAttribute('aria-checked')};
        });
        const baselineHit=await hit();
        if(variant==='before'){
          if(!mobile){assert.equal(baselineHit.pause.hit,false);assert.match(baselineHit.pause.blocker,/sx8-dock/);}
          await page.addStyleTag({content:cssAddition});
        }
        const cleared=await hit();
        assert.ok(cleared.pause.hit&&cleared.book.hit&&cleared.radioVisible&&cleared.radioState==='false',JSON.stringify(cleared));
        await click('#book');await page.waitForFunction(()=>Heavell.paused&&!document.querySelector('#page').hidden);
        await click('#shut');await page.waitForFunction(()=>!Heavell.paused&&document.querySelector('#page').hidden);
        await click('#pause');await page.waitForFunction(()=>Heavell.paused);
        const picture=await page.evaluate(({variant})=>{
          const H=Heavell,{camera,zone}=H; H.auto=false;
          const fixtures=zone.g.getObjectByName('veil-street-lights'), candidate=!!fixtures;
          const parts=candidate?fixtures.children.filter(o=>o.isInstancedMesh):zone.g.children.filter(o=>o.isMesh&&((o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.height===5.4)||(o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius===0.2&&o.position.y===5.4)));
          const lightCount=candidate?fixtures.children.filter(o=>o.isPointLight).length:zone.g.children.filter(o=>o.isPointLight&&o.intensity===26&&o.distance===15).length;
          const tri=parts.reduce((s,o)=>s+o.geometry.index.count/3*(o.isInstancedMesh?o.count:1),0);
          const floor=JSON.stringify(H.game.play.stage.solids), ledger=JSON.stringify(H.game.ledger.pack());
          const prev={position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,hands:H.hands.g.visible};
          H.hands.g.visible=false; camera.fov=74; camera.position.set(4.5,1.62,-7.2); camera.lookAt(7.1,3.6,-14);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
          const style=document.createElement('style');style.id='fixture-hide';style.textContent='body > :not(#view) { visibility: hidden !important; }';document.head.append(style);
          H.frame(0);window.__fixturePrevious=prev;
          return {candidate,fixtureBatches:parts.length,triangles:tri,lightCount,camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),floor,ledger,fx:H.fx};
        },{variant});
        assert.equal(picture.candidate,variant==='after');
        assert.equal(picture.fixtureBatches,variant==='before'?14:5);
        assert.equal(picture.triangles,variant==='before'?1736:low?700:924);
        assert.equal(picture.lightCount,low?2:4);
        const png=await page.screenshot({timeout:60000,caret:'hide'});assert.ok(png.length>5000);
        writeFileSync(resolve(output,device+'-'+variant+'.png'),png);
        await page.evaluate(()=>{const H=Heavell,p=window.__fixturePrevious;H.camera.position.fromArray(p.position);H.camera.quaternion.fromArray(p.quaternion);H.camera.fov=p.fov;H.camera.updateProjectionMatrix();H.hands.g.visible=p.hands;document.querySelector('#fixture-hide').remove();H.auto=true;});
        await click('#resume');await page.waitForFunction(()=>!Heavell.paused);
        await click('#pause');await page.waitForFunction(()=>Heavell.paused);
        await page.evaluate(()=>{const g=Heavell.zone.g.getObjectByName('veil-street-lights');window.__lampDisposals=0;if(g)g.traverse(o=>{if(o.isInstancedMesh)o.addEventListener('dispose',()=>window.__lampDisposals++);});});
        await click('#quit');await page.waitForFunction(()=>!Heavell.game&&!document.querySelector('#menu').hidden);
        const disposal=await page.evaluate(()=>({events:window.__lampDisposals,removed:!Heavell.scene.getObjectByName('veil-street-lights')}));
        assert.equal(disposal.events,variant==='after'?5:0);assert.ok(disposal.removed);assert.deepEqual(errors,[]);
        const {floor,ledger,...metrics}=picture;
        rows.push({device,variant,low,...metrics,floorSha:sha(floor),ledgerSha:sha(ledger),motionM:motion,baselineHit,cleared,disposal,pngBytes:png.length,pngSha256:sha(png),pausedResumed:true,errors});
        console.log(device,variant,JSON.stringify(rows.at(-1)));
      }finally{await ctx.close();}
    }
    const [a,b]=rows.filter(r=>r.device===device);
    assert.deepEqual(a.camera,b.camera);assert.deepEqual(a.quaternion,b.quaternion);
    assert.equal(a.floorSha,b.floorSha);assert.equal(a.ledgerSha,b.ledgerSha);assert.equal(a.fx,b.fx);
    assert.notEqual(a.pngSha256,b.pngSha256,'same camera captures must differ');
  }
  writeFileSync(resolve(output,'browser.json'),JSON.stringify(rows,null,2));
}finally{await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}