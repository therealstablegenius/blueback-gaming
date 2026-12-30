import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const {chromium}=createRequire(new URL('../../engine/axiom/package.json',import.meta.url))('playwright');
const root=fileURLToPath(new URL('../../',import.meta.url));
const output=path.join(root,'artifacts/holler-contact'); await mkdir(output,{recursive:true});
const source='public/the-holler/creature.js';
const original=execFileSync('git',['show','a5f7d533f463c7d5369b0a731778f9340c81fb5c:'+source]);
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://127.0.0.1');const match=u.pathname.match(/^\/(before|after)\/(.+)$/);
  if(u.pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
  if(!match){res.writeHead(404);return res.end()}
  const [,variant,file]=match;
  if(!/^public\/the-holler\//.test(file)&&!/^tests\/realism\/holler-contact-fixture\.(html|mjs)$/.test(file)){res.writeHead(404);return res.end()}
  const target=path.resolve(root,file);
  if(!target.startsWith(path.join(root,'public/the-holler')+path.sep)&&!target.startsWith(path.join(root,'tests/realism')+path.sep)){res.writeHead(403);return res.end()}
  const body=variant==='before'&&file===source?original:await readFile(target);
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch(err){res.writeHead(404);res.end('not found')}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const result={pinnedBefore:'a5f7d533f463c7d5369b0a731778f9340c81fb5c',profiles:{}};
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const [profile,options] of [['desktop',{viewport:{width:1100,height:720},deviceScaleFactor:1}],['touch',{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true}]]){
  const pair={};result.profiles[profile]=pair;
  for(const variant of ['before','after']){
   const context=await browser.newContext(options);const page=await context.newPage();const errors=[],outside=[];
   await page.route('**/*',async route=>{const u=route.request().url();if(u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:'))return route.continue();outside.push(u);return route.abort()});
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|THREE/i.test(m.text()))errors.push(m.text())});
   try{
    await page.goto(origin+'/'+variant+'/tests/realism/holler-contact-fixture.html',{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>window.__CONTACT_FIXTURE__,null,{timeout:90000});
    const fixture=await page.evaluate(()=>window.__CONTACT_FIXTURE__);
    assert.equal(fixture.boots,2);assert.ok(fixture.draws>0&&fixture.triangles>0);
    if(variant==='before')assert.ok(fixture.minY<-.05,'pinned baseline visibly intersects the ground');
    else assert.ok(Math.abs(fixture.minY)<1e-6,'candidate sole exactly contacts plane');
    await page.screenshot({path:path.join(output,profile+'-'+variant+'.png')});
    await page.goto(origin+'/'+variant+'/public/the-holler/index.html?qa=1',{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>window.__HOLLER_QA__,null,{timeout:90000});
    await page.evaluate(()=>{document.getElementById('voices').checked=false;document.getElementById('sound').checked=false});
    const start=await page.evaluate(()=>{const q=window.__HOLLER_QA__;q.load(5);return q.render()});
    assert.equal(start.id,6);assert.equal(start.phase,'play');assert.ok(start.enemy.hp>0&&start.triangles>0);
    if(profile==='desktop'){
     await page.keyboard.down('w');
     try{await page.waitForFunction(z=>window.__HOLLER_QA__.snapshot().player[2]<z-.12,start.player[2],{timeout:15000})}finally{await page.keyboard.up('w')}
    }else{
     const box=await page.locator('[data-hold="w"]').boundingBox();assert.ok(box);
     const cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
     try{await page.waitForFunction(z=>window.__HOLLER_QA__.snapshot().player[2]<z-.12,start.player[2],{timeout:15000})}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
     await cdp.detach();
    }
    const moved=await page.evaluate(()=>window.__HOLLER_QA__.snapshot());
    assert.ok(moved.player[2]<start.player[2]-.12,'real input moved character');
    const advanced=await page.evaluate(()=>{const q=window.__HOLLER_QA__;for(let i=0;i<60;i++)q.step(.05);return q.render()});
    assert.equal(advanced.id,6);assert.equal(advanced.enemy.hp,start.enemy.hp);
    assert.ok(advanced.enemy.z>start.enemy.z+.5,'creature AI moves through playable scene');
    const boss=await page.evaluate(()=>{let q=window.__HOLLER_QA__;q.load(53);return q.render()});
    assert.equal(boss.id,54);assert.equal(boss.mode,'boss');assert.equal(boss.enemy.hp,240);assert.ok(boss.triangles>0);
    assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
    pair[variant]={fixture,playable:{scene6:{start,moved,advanced},scene54:boss},errors,outside};
   }finally{await context.close()}
  }
  const a=pair.before.fixture,b=pair.after.fixture;
  for(const key of ['camera','quaternion','width','height','draws','triangles','shadow','variant'])assert.deepEqual(a[key],b[key],'paired fixture parity: '+key);
 }
}finally{
 await writeFile(path.join(output,'browser-results.json'),JSON.stringify(result,null,2));
 await browser?.close();
 await new Promise(resolve=>server.close(resolve));
}
console.log(JSON.stringify(result));
