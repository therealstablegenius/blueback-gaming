import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import path from 'node:path';
const {chromium}=createRequire(new URL('../../engine/axiom/package.json',import.meta.url))('playwright');
const root=path.resolve(import.meta.dirname,'../..');
const output=path.join(root,'artifacts/holler-stray');
await mkdir(output,{recursive:true});
const baseline='3be3b59f5f2dd58678b4255958af1a94ae36e1b4';
const source='public/the-holler/art.js';
const original=execFileSync('git',['show',baseline+':'+source],{cwd:root});
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=createServer(async(req,res)=>{
 try {
  const u=new URL(req.url,'http://127.0.0.1');
  if(u.pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
  const match=u.pathname.match(/^\/(before|after)\/(.+)$/);
  if(!match){res.writeHead(404);return res.end()}
  const [,variant,file]=match;
  if(!(/^public\/the-holler\//.test(file)||/^tests\/realism\/holler-stray-fixture\.(html|mjs)$/.test(file))){res.writeHead(404);return res.end()}
  const target=path.resolve(root,file);
  if(!target.startsWith(path.join(root,'public/the-holler')+path.sep)&&!target.startsWith(path.join(root,'tests/realism')+path.sep)){res.writeHead(403);return res.end()}
  const content=variant==='before'&&file===source?original:await readFile(target);
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(content);
 } catch(e){res.writeHead(404);res.end('not found')}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const result={pinnedBefore:baseline,profiles:{},browser:null};
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 result.browser=browser.version();
 for(const [profile,options] of [['desktop',{viewport:{width:1000,height:700},deviceScaleFactor:1}],['touch',{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true}]]){
  const pair={};result.profiles[profile]=pair;
  for(const variant of ['before','after']){
   const context=await browser.newContext(options);
   const page=await context.newPage();page.setDefaultTimeout(30000);
   const errors=[],outside=[],httpFailures=[];
   await page.route('**/*',route=>{const u=route.request().url();if(u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:'))return route.continue();outside.push(u);return route.abort()});
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|THREE/i.test(m.text()))errors.push(m.text())});
   page.on('response',r=>{if(r.status()>=400)httpFailures.push([r.status(),r.url()])});
   try{
    await page.goto(origin+'/'+variant+'/tests/realism/holler-stray-fixture.html',{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>window.__STRAY_FIXTURE__,null,{timeout:90000});
    const fixture=await page.evaluate(()=>window.__STRAY_FIXTURE__);
    assert.ok(fixture.draws>0&&fixture.triangles>0);
    assert.equal(fixture.meshCount,variant==='before'?10:18);
    assert.ok(Math.abs(fixture.minY-(variant==='before'?.03:0))<1e-6);
    await page.screenshot({path:path.join(output,profile+'-'+variant+'-fixture.png')});
    await page.goto(origin+'/'+variant+'/public/the-holler/index.html?qa=1',{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>window.__HOLLER_QA__,null,{timeout:90000});
    await page.evaluate(()=>{document.getElementById('voices').checked=false;document.getElementById('sound').checked=false});
    const cases=[];
    for(const id of [4,41]){
     const start=await page.evaluate(id=>{const q=window.__HOLLER_QA__;q.load(id-1);return q.render()},id);
     assert.equal(start.id,id);assert.equal(start.mode,'mercy');assert.equal(start.phase,'play');assert.ok(start.triangles>0);assert.equal(start.targets.length,1);assert.equal(start.route,null);
     if(profile==='desktop'){
      await page.keyboard.down('w');
      try{await page.waitForFunction(z=>window.__HOLLER_QA__.snapshot().player[2]<z-.12,start.player[2],{timeout:30000})}finally{await page.keyboard.up('w')}
     }else{
      const box=await page.locator('[data-hold="w"]').boundingBox();assert.ok(box);
      const cdp=await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      try{await page.waitForFunction(z=>window.__HOLLER_QA__.snapshot().player[2]<z-.12,start.player[2],{timeout:30000})}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
      await cdp.detach();
     }
     const moved=await page.evaluate(()=>window.__HOLLER_QA__.snapshot());
     assert.ok(moved.player[2]<start.player[2]-.12);
     const close=await page.evaluate(()=>{const q=window.__HOLLER_QA__,t=q.snapshot().targets[0];q.teleport(t.x,t.z+.2);return q.render()});
     await page.screenshot({path:path.join(output,profile+'-'+variant+'-scene'+id+'.png')});
     if(profile==='desktop')await page.keyboard.press('e');else await page.locator('[data-act="interact"]').tap();
     await page.locator('#choice').waitFor({state:'visible'});
     if(profile==='desktop')await page.locator('#mercy').click();else await page.locator('#mercy').tap();
     const done=await page.evaluate(()=>window.__HOLLER_QA__.snapshot());
     assert.equal(done.id,id);assert.equal(done.progress,1);assert.equal(done.mercyCount,start.mercyCount+1);assert.equal(done.completed,true);assert.ok(done.targets[0].done);
     cases.push({id,start,moved,close,done});
    }
    assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);assert.deepEqual(httpFailures,[]);
    pair[variant]={fixture,cases,errors,outside,httpFailures};
   } finally{await context.close()}
  }
  const a=pair.before,b=pair.after;
  for(const key of ['projection','matrix','width','height','revision'])assert.deepEqual(a.fixture[key],b.fixture[key],key);
  for(let i=0;i<2;i++){
   const old=a.cases[i],now=b.cases[i];
   assert.deepEqual(old.start.targets,now.start.targets);
   for(const k of ['id','hp','soul','progress','mercyCount','seals','completed'])assert.equal(old.done[k],now.done[k],k);
  }
 }
}finally{
 await writeFile(path.join(output,'browser-results.json'),JSON.stringify(result,null,2));
 await browser?.close();await new Promise(resolve=>server.close(resolve));
}
console.log(JSON.stringify(result));
