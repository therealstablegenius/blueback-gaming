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
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4','.glb':'model/gltf-binary','.gz':'application/gzip','.wasm':'application/wasm'};
const server=createServer((req,res)=>{try{let target=resolve(folder,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname)); if(!target.startsWith(folder+sep)||!statSync(target).isFile())throw Error('missing');res.writeHead(200,{'content-type':types[extname(target)]||'application/octet-stream','cache-control':'no-store'});res.end(readFileSync(target));}catch{res.writeHead(404);res.end('not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const result=[];
try{
 for(const device of ['desktop','touch']){
  const mobile=device==='touch', viewport=mobile?{width:390,height:844}:{width:1280,height:720};
  for(const variant of ['before','after']){
   const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
   try{
    await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();if(url.pathname==='/casino-floor/keeper-view.js')return route.fulfill({status:200,contentType:'application/javascript',body:variant==='before'?baseline:candidate});return route.continue();});
    await ctx.addInitScript(()=>{localStorage.setItem('blueback_keeper_rage_v1',JSON.stringify({series:0,stage:1,opened:true}));localStorage.setItem('keeper_mute','1');localStorage.setItem('keeper_flat','0');});
    const page=await ctx.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/casino-floor/keeper.html',{waitUntil:'domcontentloaded'});
    await page.locator('#go').click();
    await page.waitForFunction(()=>globalThis.keeper?.mode==='brief'&&keeper.view?.solid&&keeper.view.run===keeper.run&&document.querySelector('#load').hidden,{},{timeout:45000});
    const picture=await page.evaluate(()=>{const {view:v,run:r}=keeper;v.look.x=5;v.look.y=3.9;v.time=0;v.draw(r,0);const rack=v.set.children.filter(o=>o.isInstancedMesh&&o.material?.color?.getHex()===0x514d48);return {png:v.cv.toDataURL('image/png'),camera:v.cam.position.toArray(),quaternion:v.cam.quaternion.toArray(),rack:rack.map(o=>o.count),stage:r.stage,series:r.series};});
    assert.equal(picture.stage,1);assert.equal(picture.series,0);assert.deepEqual(picture.rack,variant==='after'?[350]:[]);
    const png=Buffer.from(picture.png.split(',')[1],'base64');assert.ok(png.length>5000,'nonempty render');
    writeFileSync(resolve(output,device+'-'+variant+'.png'),png);
    await page.getByRole('button',{name:'Begin',exact:true}).click();await page.waitForFunction(()=>keeper.mode==='run',{},{timeout:15000});
    const x=await page.evaluate(()=>keeper.run.p.x);
    if(mobile){const rect=await page.locator('#pad [data-k="r"]').boundingBox();assert.ok(rect);const cdp=await ctx.newCDPSession(page);const p={x:rect.x+rect.width/2,y:rect.y+rect.height/2};await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await page.waitForFunction(old=>keeper.run.p.x>old+5,x,{timeout:12000});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    else{await page.keyboard.down('ArrowRight');await page.waitForFunction(old=>keeper.run.p.x>old+5,x,{timeout:12000});await page.keyboard.up('ArrowRight');}
    const newX=await page.evaluate(()=>keeper.run.p.x);
    await page.locator('#pause').click();await page.waitForFunction(()=>keeper.mode==='paused');
    await page.getByRole('button',{name:'Keep walking',exact:true}).click();await page.waitForFunction(()=>keeper.mode==='run');
    assert.ok(await page.evaluate(()=>keeper.view.solid));assert.deepEqual(errors,[]);
    result.push({device,variant,camera:picture.camera,quaternion:picture.quaternion,rack:picture.rack,pngBytes:png.length,pngSha256:createHash('sha256').update(png).digest('hex'),movedPx:newX-x,pausedResumed:true,pageErrors:errors});
   }finally{await ctx.close();}
  }
  const [a,b]=result.filter(r=>r.device===device);assert.deepEqual(a.camera,b.camera);assert.deepEqual(a.quaternion,b.quaternion);assert.notEqual(a.pngSha256,b.pngSha256,'render changed');
 }
 console.log(JSON.stringify(result,null,2));writeFileSync(resolve(output,'browser.json'),JSON.stringify(result,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
