// Exact Keeper page on a local, read-only static copy, no production requests.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(resolve('engine/axiom/package.json'));
const {chromium}=require('playwright');
const folder=resolve('dist-casino'), output=resolve('artifacts/keeper-rack');
mkdirSync(output,{recursive:true});
const path='axiom0-casino/floor/keeper-view.js', baseline=execFileSync('git',['show','8d458c7e3d1f57eb7161152016daa184ecbc1c3d:'+path],{encoding:'utf8'}), candidate=readFileSync(path,'utf8');
assert.equal(readFileSync(resolve(folder,'casino-floor/keeper-view.js'),'utf8'),candidate,'built source matches exact candidate');
const cssPath='axiom0-casino/floor/keeper.css', oldCss=execFileSync('git',['show','7c70ea78e7044948d3fd5e511b5d4499d75f03b0:'+cssPath],{encoding:'utf8'}), newCss=readFileSync(cssPath,'utf8');
assert.equal(readFileSync(resolve(folder,'casino-floor/keeper.css'),'utf8'),newCss,'built stylesheet matches exact candidate');
assert.notEqual(oldCss,newCss);
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4','.glb':'model/gltf-binary','.gz':'application/gzip','.wasm':'application/wasm'};
const server=createServer((req,res)=>{try{let target=resolve(folder,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname)); if(!target.startsWith(folder+sep)||!statSync(target).isFile())throw Error('missing');res.writeHead(200,{'content-type':types[extname(target)]||'application/octet-stream','cache-control':'no-store'});res.end(readFileSync(target));}catch{res.writeHead(404);res.end('not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const result=[];
// Measure the real interactive hit target, not a forced/programmatic click.
const hudHit=page=>page.evaluate(()=>{
 const r=document.querySelector('#pause').getBoundingClientRect(), n=document.querySelector('#count').getBoundingClientRect();
 const samples=[[.5,.5],[.18,.18],[.82,.18],[.18,.82],[.82,.82]].map(([x,y])=>document.elementFromPoint(r.x+r.width*x,r.y+r.height*y));
 const el=samples[0];
 const rect=a=>({x:a.x,y:a.y,w:a.width,h:a.height});
 const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 const radio=[...document.querySelectorAll('.sx8-dock .sx8-bar,.sx8-dock .sx8:not(.sx8-fold)')].map(e=>e.getBoundingClientRect());
 return {pause:rect(r),count:rect(n),target:el?.id||el?.className||null,radioBlocked:samples.some(e=>!!e?.closest('.sx8-dock')),pauseOwns:samples.every(e=>!!e?.closest('#pause')),sampleTargets:samples.map(e=>e?.id||e?.className||null),countClear:!radio.some(b=>intersects(n,b)),pauseClear:!radio.some(b=>intersects(r,b))};
});
async function cssVersion(page,version){
 await page.evaluate(v=>new Promise((ok,fail)=>{
   const link=[...document.querySelectorAll('link[rel=stylesheet]')].find(e=>new URL(e.href).pathname.endsWith('/keeper.css'));
   if(!link)return fail(Error('Keeper stylesheet missing'));
   link.addEventListener('load',ok,{once:true});link.addEventListener('error',fail,{once:true});
   link.href='keeper.css?reserve='+v;
 }),version);
}

try{
 for(const device of ['desktop','touch']){
  const mobile=device==='touch', viewport=mobile?{width:390,height:844}:{width:1280,height:720};
  for(const variant of ['before','after']){
   const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
   try{
    await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();if(url.pathname==='/casino-floor/keeper-view.js')return route.fulfill({status:200,contentType:'application/javascript',body:variant==='before'?baseline:candidate});if(url.pathname==='/casino-floor/keeper.css'&&url.searchParams.has('reserve'))return route.fulfill({status:200,contentType:'text/css',body:url.searchParams.get('reserve')==='baseline'?oldCss:newCss});return route.continue();});
    await ctx.addInitScript(()=>{localStorage.setItem('blueback_keeper_rage_v1',JSON.stringify({series:0,stage:1,opened:true}));localStorage.setItem('keeper_mute','1');localStorage.setItem('keeper_flat','0');});
    const page=await ctx.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/casino-floor/keeper.html',{waitUntil:'domcontentloaded'});
    const act=async selector=>{if(mobile)await selector.tap();else await selector.click();};
    await act(page.locator('#go'));
    await page.waitForFunction(()=>globalThis.keeper?.mode==='brief'&&keeper.view?.solid&&keeper.view.run===keeper.run&&document.querySelector('#load').hidden,{},{timeout:45000});
    const picture=await page.evaluate(()=>{const {view:v,run:r}=keeper;v.look.x=5;v.look.y=3.9;v.time=0;v.draw(r,0);const rack=v.set.children.filter(o=>o.isInstancedMesh&&o.material?.color?.getHex()===0x514d48);return {png:v.cv.toDataURL('image/png'),camera:v.cam.position.toArray(),quaternion:v.cam.quaternion.toArray(),rack:rack.map(o=>o.count),stage:r.stage,series:r.series};});
    assert.equal(picture.stage,1);assert.equal(picture.series,0);assert.deepEqual(picture.rack,variant==='after'?[350]:[]);
    const png=Buffer.from(picture.png.split(',')[1],'base64');assert.ok(png.length>5000,'nonempty render');
    writeFileSync(resolve(output,device+'-'+variant+'.png'),png);
    await act(page.getByRole('button',{name:'Begin',exact:true}));await page.waitForFunction(()=>keeper.mode==='run',{},{timeout:15000});
    await page.locator('.sx8-dock-tr .sx8-anchor').waitFor();
    const radio=page.locator('.sx8-dock-tr .sx8-anchor');
    assert.equal(await radio.getAttribute('aria-expanded'),'false');
    let previousHit=null;
    if(variant==='before'){await cssVersion(page,'baseline');previousHit=await hudHit(page);console.log(device,'old HUD hit',JSON.stringify(previousHit));if(!mobile)assert.ok(!previousHit.pauseClear&&!previousHit.countClear,'reproduce original desktop dock overlap; exact hit ownership can vary with radio title width');await cssVersion(page,'candidate');}
    const foldedHit=await hudHit(page);assert.ok(foldedHit.pauseOwns&&foldedHit.pauseClear&&foldedHit.countClear,'candidate folded dock leaves both game controls clear');
    assert.ok(foldedHit.pause.w>=44&&foldedHit.pause.h>=44,'accessible pause target');
    // Leave the station off and exercise its real open/close controls.
    await act(radio);await page.waitForFunction(()=>document.querySelector('.sx8-anchor').getAttribute('aria-expanded')==='true');
    const expandedHit=await hudHit(page);assert.ok(expandedHit.pauseOwns&&expandedHit.pauseClear&&expandedHit.countClear,'expanded dock leaves both controls clear');
    await act(radio);await page.waitForFunction(()=>document.querySelector('.sx8-anchor').getAttribute('aria-expanded')==='false');
    assert.equal(await page.locator('.sx8-bar .sx8-sw').getAttribute('aria-checked'),'false');
    const x=await page.evaluate(()=>keeper.run.p.x);
    if(mobile){const rect=await page.locator('#pad [data-k="r"]').boundingBox();assert.ok(rect);const cdp=await ctx.newCDPSession(page);const p={x:rect.x+rect.width/2,y:rect.y+rect.height/2};await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await page.waitForFunction(old=>keeper.run.p.x>old+5,x,{timeout:12000});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    else{await page.keyboard.down('ArrowRight');await page.waitForFunction(old=>keeper.run.p.x>old+5,x,{timeout:12000});await page.keyboard.up('ArrowRight');}
    const newX=await page.evaluate(()=>keeper.run.p.x);
    await act(page.locator('#pause'));await page.waitForFunction(()=>keeper.mode==='paused');
    await act(page.getByRole('button',{name:'Keep walking',exact:true}));await page.waitForFunction(()=>keeper.mode==='run');
    assert.ok(await page.evaluate(()=>keeper.view.solid));assert.deepEqual(errors,[]);
    result.push({device,variant,camera:picture.camera,quaternion:picture.quaternion,rack:picture.rack,pngBytes:png.length,pngSha256:createHash('sha256').update(png).digest('hex'),movedPx:newX-x,pausedResumed:true,baselineHit:previousHit,foldedHit,expandedHit,pageErrors:errors});
     writeFileSync(resolve(output,'browser-partial.json'),JSON.stringify(result,null,2));
   }finally{await ctx.close();}
  }
  const [a,b]=result.filter(r=>r.device===device);assert.deepEqual(a.camera,b.camera);assert.deepEqual(a.quaternion,b.quaternion);assert.notEqual(a.pngSha256,b.pngSha256,'render changed');
 }
 console.log(JSON.stringify(result,null,2));writeFileSync(resolve(output,'browser.json'),JSON.stringify(result,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
