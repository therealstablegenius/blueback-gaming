// Local paired browser check. No live service requests, camera images or audio capture.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium } from '../../engine/axiom/node_modules/playwright/index.mjs';
import { poses } from './hha-depth-probe.mjs';
const base='74402c737b3d229c5400cc56a6031f1d62712f78',root='public/hells-half-acre/',outfile='artifacts/hha-depth';
mkdirSync(outfile,{recursive:true});
const before=execFileSync('git',['show',base+':'+root+'game.js'],{encoding:'utf8'});
const after=readFileSync(root+'game.js','utf8');
const html=readFileSync(root+'index.html'),css=readFileSync(root+'game.css');
const server=http.createServer((req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const m=path.match(/^\/(before|after)\/(index\.html|game\.js|game\.css)$/);
  if(!m){res.writeHead(404);res.end();return;}
  let body,type;
  if(m[2]==='index.html'){body=html;type='text/html';}
  else if(m[2]==='game.css'){body=css;type='text/css';}
  else {body=m[1]==='before'?before:after;type='text/javascript';}
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const profiles=[{name:'desktop',viewport:{width:1280,height:720},hasTouch:false,isMobile:false},
 {name:'touch',viewport:{width:390,height:844},hasTouch:true,isMobile:true}];
const evidence=[];
try {
 for(const profile of profiles)for(const variant of ['before','after']){
  const context=await browser.newContext({viewport:profile.viewport,hasTouch:profile.hasTouch,isMobile:profile.isMobile,reducedMotion:'reduce',deviceScaleFactor:1,serviceWorkers:'block'});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/'+variant+'/index.html?audit=1');
   await page.waitForFunction(()=>!!window.__HHA_AUDIT__);
   assert.equal(await page.evaluate(()=>window.__HHA_AUDIT__.scenes().length),23);
   await page.locator('#voiceSetting').uncheck();await page.locator('#soundSetting').uncheck();
   await page.locator('#guideSetting').uncheck();await page.locator('#reduceSetting').check();
   if(profile.hasTouch)await page.locator('#start').tap();else await page.locator('#start').click();
   const initial=await page.evaluate(()=>window.__HHA_AUDIT__.get());
   if(profile.hasTouch){
    const box=await page.locator('[data-key="w"]').boundingBox();assert.ok(box,'touch movement control present');
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]});
    await page.waitForFunction(x=>window.__HHA_AUDIT__.get().x>x+.10,initial.x);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down('w');
    await page.waitForFunction(x=>window.__HHA_AUDIT__.get().x>x+.10,initial.x);
    await page.keyboard.up('w');
   }
   const moved=await page.evaluate(()=>window.__HHA_AUDIT__.get());
   assert.ok(moved.x>initial.x);
   if(profile.hasTouch)await page.locator('#pause').tap();else await page.keyboard.press('Escape');
   await page.waitForFunction(()=>window.__HHA_AUDIT__.get().paused);
   const button=page.getByRole('button',{name:'Resume',exact:true});
   if(profile.hasTouch)await button.tap();else await button.click();
   await page.waitForFunction(()=>!window.__HHA_AUDIT__.get().paused);
   const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('blueback.hha.cinematic.v2')));
   assert.equal(save.scene,0);assert.ok(Array.isArray(save.clues));
   const rows=[];
   for(const pose of poses){
    const rec=await page.evaluate(p=>{
      // Test-only scene setup, using the game's real scene entry and actual Canvas2D renderer.
      // No test hook is added to production code. Disable animation and capture identical camera tuples.
      enter(p.scene,new Set());running=false;paused=false;reduced=true;elapsed=0;bump=0;
      Object.assign(state,{x:p.x,y:p.y,angle:p.angle,goal:p.goal,time:2,crouch:false});
      if(state.pursuer)state.pursuer.active=false;
      updateHUD();
      const far=sprite(p.far),near=sprite(p.near);
      const cols=Array.from({length:canvas.width},()=>[]);
      const native=ctx.drawImage;
      ctx.drawImage=function(img,...args){const j=args[4];if(Number.isInteger(j)&&j>=0&&j<cols.length){if(img===far)cols[j].push('far');if(img===near)cols[j].push('near');}return native.call(this,img,...args);};
      try{render();}finally{ctx.drawImage=native;}
      let shared=0,inverted=0;
      for(const c of cols){const f=c.indexOf('far'),n=c.indexOf('near');if(f>=0&&n>=0){shared++;if(f>n)inverted++;}}
      return {scene:p.scene+1,camera:[state.x,state.y,state.angle],width:canvas.width,height:canvas.height,shared,inverted,png:canvas.toDataURL('image/png')};
    },pose);
    const bytes=Buffer.from(rec.png.split(',')[1],'base64');
    const file=profile.name+'-'+variant+'-scene'+rec.scene+'.png';
    writeFileSync(outfile+'/'+file,bytes);
    delete rec.png;rec.sha256=createHash('sha256').update(bytes).digest('hex');rec.file=file;
    rows.push(rec);
   }
   assert.deepEqual(errors,[]);
   evidence.push({profile:profile.name,variant,smoke:{move:moved.x-initial.x,pauseResume:true,checkpoint:true,sceneCount:23},rows});
  }finally{await context.close();}
 }
 const report=[];
 for(const profile of profiles){
  const b=evidence.find(r=>r.profile===profile.name&&r.variant==='before'),
   a=evidence.find(r=>r.profile===profile.name&&r.variant==='after');
  for(let i=0;i<b.rows.length;i++){
   const br=b.rows[i],ar=a.rows[i];assert.deepEqual(br.camera,ar.camera);
   assert.equal(br.width,ar.width);assert.equal(br.height,ar.height);assert.equal(br.shared,ar.shared);
   assert.equal(ar.inverted,0);
   if(profile.hasTouch)assert.ok(br.shared>0&&br.inverted===br.shared);
   report.push({profile:profile.name,scene:br.scene,beforeInverted:br.inverted,afterInverted:ar.inverted,canvasChanged:br.sha256!==ar.sha256});
  }
 }
 console.log(JSON.stringify({report,evidence},null,2));
 writeFileSync(outfile+'/paired.json',JSON.stringify({report,evidence},null,2));
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
