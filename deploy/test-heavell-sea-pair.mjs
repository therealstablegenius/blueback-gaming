// Paired Sea of Glass visual and interaction fixture. A software-rendering latency proxy, not FPS.
// Usage: CHROME_PATH=... node deploy/test-heavell-sea-pair.mjs <parent dist> <candidate dist> <output dir>
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MachineCore } from '../src/machine.ts';
import { localServer, openStore } from '../local.mjs';
const [base, candidate, out] = process.argv.slice(2).map(p => resolve(p));
mkdirSync(out, {recursive:true});
const apps = [base, candidate].map(assetsDir => localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir}));
await Promise.all(apps.map(app => new Promise(r=>app.listen(0,'127.0.0.1',r))));
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox','--disable-dev-shm-usage']});
const results = [], errors = [];
const profiles = [
  {name:'desktop', viewport:{width:1180,height:700}, reducedMotion:'reduce', deviceScaleFactor:1},
  {name:'portrait', viewport:{width:390,height:844}, reducedMotion:'reduce', deviceScaleFactor:1, hasTouch:true,isMobile:true},
  {name:'landscape', viewport:{width:844,height:390}, reducedMotion:'reduce', deviceScaleFactor:1, hasTouch:true,isMobile:true}
];
async function setup(app,i,profile) {
  const {name,...options}=profile;
  const context = await browser.newContext(options), page=await context.newPage();
  const label = name+'-'+(i?'candidate':'parent');
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push([label,e.message]));
  page.on('console',m=>{ if (m.type()==='error' && !/favicon/.test(m.location().url) || /shader error|WebGL.*error/i.test(m.text())) errors.push([label,m.text()]); });
  page.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url())) errors.push([label,r.status()+' '+r.url()]);});
  await page.goto('http://127.0.0.1:'+app.address().port+'/heavell');
  await page.waitForFunction(()=>window.Heavell&&(Heavell.fx||matchMedia('(pointer:coarse)').matches));
  await page.evaluate(()=>{Heavell.auto=false; Heavell.save.sound=false; Heavell.begin('sea'); Heavell.frame(.02);});
  await page.evaluate(()=>{Object.assign(Heavell.game.play.king,{x:0,y:3.6,z:0,a:Math.PI}); Heavell.cam.pitch=0.02; for(let j=0;j<9;j++)Heavell.frame(.02);});
  await page.waitForTimeout(600);
  await page.evaluate(()=>Heavell.frame(0));
  assert.equal(await page.locator('#view').isVisible(),true);
  await page.screenshot({path:out+'/'+label+'-forward.png'});
  await page.evaluate(()=>{Heavell.cam.pitch=-.7; Heavell.frame(0);});
  await page.screenshot({path:out+'/'+label+'-down.png'});
  // Compare identical simulation state and renderer path. Timing includes synchronous readback.
  const meta=await page.evaluate(()=>{
    const H=Heavell, r=H.renderer, gl=r.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
    const state={pos:[H.game.play.p.x,H.game.play.p.y,H.game.play.p.z], king:[H.game.play.king.hp,H.game.play.king.phase], solids:H.game.play.stage.solids, anchors:H.game.play.stage.anchors, canvas:[r.domElement.width,r.domElement.height], bloom:H.fx, ratio:r.getPixelRatio(), motion:matchMedia('(prefers-reduced-motion:reduce)').matches, gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
    r.render(H.scene,H.camera); gl.finish();
    state.rawCalls=r.info.render.calls;state.rawTriangles=r.info.render.triangles;
    return state;
  });
  const rec={label,meta,timings:[],interaction:null};results.push(rec);
  return {context,page,rec};
}
async function measure(page) {return page.evaluate(()=>{const H=Heavell,gl=H.renderer.getContext(),pixel=new Uint8Array(4); const t=performance.now(); H.frame(0); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel); gl.finish(); const ms=performance.now()-t; return {ms,glError:gl.getError(),pixel:[...pixel]};});}
async function interaction(entry,profile) {
  const {page,rec,context}=entry;
  console.log(rec.label,'interaction starting');
  const initial=await page.evaluate(()=>{Heavell.cam.pitch=0;Heavell.frame(0);return {x:Heavell.game.play.p.x,z:Heavell.game.play.p.z};});
  if(profile.hasTouch) {
    const b=await page.locator('#stick').boundingBox(); assert.ok(b);
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+12}]});
    await page.evaluate(()=>{for(let i=0;i<6;i++)Heavell.frame(.04);});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  } else {
    await page.keyboard.down('w');
    await page.evaluate(()=>{for(let i=0;i<6;i++)Heavell.frame(.04);});
    await page.keyboard.up('w');
  }
  console.log(rec.label,'movement input dispatched');
  const after=await page.evaluate(()=>({x:Heavell.game.play.p.x,z:Heavell.game.play.p.z}));
  const moved=Math.hypot(initial.x-after.x,initial.z-after.z);
  assert.ok(moved>.15,'movement not observed: '+rec.label+' '+moved);
  console.log(rec.label,'moved',moved);
  const pointerLock=await page.evaluate(()=>document.pointerLockElement?.id||null);
  if(profile.hasTouch)await page.locator('#pause').tap({timeout:8000});
  else await page.keyboard.press('Escape');
  assert.equal(await page.locator('#stop').isVisible(),true);
  if(profile.hasTouch)await page.locator('#resume').tap({timeout:8000});
  else await page.keyboard.press('Escape');
  assert.equal(await page.locator('#stop').isVisible(),false);
  if(profile.hasTouch)await page.locator('#book').tap({timeout:8000});
  else await page.keyboard.press('l');
  assert.equal(await page.locator('#page').isVisible(),true);
  if(profile.hasTouch)await page.locator('#shut').tap({timeout:8000});
  else await page.keyboard.press('l');
  assert.equal(await page.locator('#page').isVisible(),false);
  const noOverflow=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  assert.ok(noOverflow);
  const controls=await page.locator('#pause').boundingBox();assert.ok(controls&&controls.x>=0&&controls.x+controls.width<=profile.viewport.width+1);
  rec.interaction={moved,pauseResume:true,ledger:true,pointerLock,noOverflow,controls,hardwarePhysical:false};
}
try{
  for(const profile of profiles.filter(p=>!process.env.ONLY||process.env.ONLY.split(',').includes(p.name))){
    const pair=[];
    // Only one active tab: two GPU contexts can stall Chromium's software rasterizer.
    // Reverse parent/candidate order on a repeat run, without claiming this removes host drift.
    const reverse = (profile.name==='portrait') !== (process.env.REVERSE==='1');
    for(const i of (reverse?[1,0]:[0,1])){
      const e=pair[i]=await setup(apps[i],i,profile);
      console.log(e.rec.label,'prepared');
      if(process.env.INTERACTION_ONLY!=='1'){
        for(let j=0;j<2;j++)await measure(e.page);
        for(let j=0;j<8;j++){const m=await measure(e.page);assert.equal(m.glError,0);e.rec.timings.push(m);}
      }
      console.log(e.rec.label,'measured',JSON.stringify(e.rec.timings.map(t=>t.ms)));
      writeFileSync(out+'/measurements.json',JSON.stringify({results,errors},null,2));
      if(process.env.INTERACTION==='1'||process.env.INTERACTION_ONLY==='1')await interaction(e,profile);
      await e.context.close();
      writeFileSync(out+'/measurements.json',JSON.stringify({results,errors},null,2));
    }
    assert.deepEqual(pair[0].rec.meta.pos,pair[1].rec.meta.pos);
    assert.deepEqual(pair[0].rec.meta.solids,pair[1].rec.meta.solids);
    assert.deepEqual(pair[0].rec.meta.anchors,pair[1].rec.meta.anchors);
    assert.deepEqual(pair[0].rec.meta.canvas,pair[1].rec.meta.canvas);
    console.log(profile.name,JSON.stringify(pair.map(e=>({meta:{calls:e.rec.meta.rawCalls,triangles:e.rec.meta.rawTriangles,canvas:e.rec.meta.canvas},times:e.rec.timings.map(t=>t.ms),interaction:e.rec.interaction}))));
    writeFileSync(out+'/measurements.json',JSON.stringify({results,errors},null,2));
  }
  assert.deepEqual(errors,[]);
}finally{writeFileSync(out+'/measurements.json',JSON.stringify({results,errors},null,2));await browser.close();apps.forEach(a=>a.close());}
