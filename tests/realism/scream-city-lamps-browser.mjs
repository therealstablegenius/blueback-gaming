// Reserve-only local, paired actual city page. No production requests.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium } from '../../engine/axiom/node_modules/playwright/index.mjs';
const base='1cbcbd6c2817a58a460a0a33d4856b80c5eea239';
const root='public/no-one-can-hear-you-scream',out='artifacts/scream-city-lamps';
mkdirSync(out,{recursive:true});
const old=execFileSync('git',['show',base+':'+root+'/src/city.js'],{encoding:'utf8'});
const next=readFileSync(root+'/src/city.js','utf8');
const hook=`\nwindow.__lampCapture=(pose)=>{
  camera.position.set(...pose.position);camera.lookAt(...pose.target);renderer.render(scene,camera);
  return {position:camera.position.toArray(),target:pose.target,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,png:renderer.domElement.toDataURL('image/png')};
};\n`;
const dir=resolve(root);
const server=http.createServer((req,res)=>{
  try{
    const m=new URL(req.url,'http://127.0.0.1').pathname.match(/^\/(before|after)\/(.+)$/);
    if(!m)throw Error('route');
    const file=resolve(dir,m[2]);if(!file.startsWith(dir+sep))throw Error('path');
    const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
    const body=m[2]==='src/city.js'?(m[1]==='before'?old:next)+hook:readFileSync(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const poses=[{name:'close',position:[-27,3.7,-15.5],target:[-22.5,2.5,-22.5]},{name:'wide',position:[-32,5,-8],target:[-24,2.6,-29]}];
const reports=[];
try{
 for(const profile of [{name:'desktop',viewport:{width:960,height:640},hasTouch:false,isMobile:false},{name:'touch',viewport:{width:390,height:844},hasTouch:true,isMobile:true}]){
  for(const variant of ['before','after']){
   const ctx=await browser.newContext({viewport:profile.viewport,hasTouch:profile.hasTouch,isMobile:profile.isMobile,deviceScaleFactor:1,serviceWorkers:'block'});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const page=await ctx.newPage(),errors=[],bad=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))bad.push(r.url());});
   try{
    await page.goto(origin+'/'+variant+'/city.html');
    await page.waitForFunction(()=>window.cityDiagnostics?.().calls>0&&!!window.__lampCapture);
    const rows=[];
    for(const pose of poses){
     const row=await page.evaluate(p=>window.__lampCapture(p),pose);
     const bytes=Buffer.from(row.png.split(',')[1],'base64');assert.ok(bytes.length>1000);
     delete row.png;row.pose=pose.name;row.sha256=createHash('sha256').update(bytes).digest('hex');
     writeFileSync(out+'/'+profile.name+'-'+variant+'-'+pose.name+'.png',bytes);rows.push(row);
    }
    const press=async(selector,key)=>profile.hasTouch?await page.locator(selector).tap():await page.keyboard.press(key);
    const hold=async(selector,key,cond,arg)=>{
     if(profile.hasTouch){
      const b=await page.locator(selector).boundingBox();assert.ok(b);
      const cdp=await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
      try{await page.waitForFunction(cond,arg,{timeout:20000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
     }else{
      await page.keyboard.down(key);try{await page.waitForFunction(cond,arg,{timeout:20000});}finally{await page.keyboard.up(key);}
     }
    };
    if(profile.hasTouch)await page.locator('#begin').tap();else await page.locator('#begin').click();
    await press('#enter','e');await page.waitForFunction(()=>cityDiagnostics().driving);
    await hold('[data-hold="w"]','w',()=>cityDiagnostics().car.speed>3);
    await hold('[data-hold=" "]','Space',()=>Math.abs(cityDiagnostics().car.speed)<1);
    await press('#enter','e');await page.waitForFunction(()=>!cityDiagnostics().driving);
    const pos=await page.evaluate(()=>cityDiagnostics().body);
    await hold('[data-hold="w"]','w',p=>cityDiagnostics().body.z<p.z-.15,pos);
    await press('#pause','Escape');await page.waitForFunction(()=>cityDiagnostics().paused);
    await press('#pause','Escape');await page.waitForFunction(()=>!cityDiagnostics().paused);
    const diag=await page.evaluate(()=>cityDiagnostics());
    assert.equal(diag.unlocked,0);assert.equal(diag.contextLost,false);assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
    reports.push({profile:profile.name,variant,smoke:{enterDriveBrakeExitWalkPauseResume:true,unlocked:diag.unlocked},rows});
   }finally{await ctx.close();}
  }
 }
 for(const profile of ['desktop','touch']){
  const a=reports.find(r=>r.profile===profile&&r.variant==='after'),b=reports.find(r=>r.profile===profile&&r.variant==='before');
  for(let j=0;j<poses.length;j++){assert.deepEqual(a.rows[j].position,b.rows[j].position);assert.deepEqual(a.rows[j].target,b.rows[j].target);assert.notEqual(a.rows[j].sha256,b.rows[j].sha256);}
 }
 writeFileSync(out+'/paired.json',JSON.stringify(reports,null,2));console.log(JSON.stringify(reports,null,2));
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
