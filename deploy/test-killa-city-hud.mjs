// Paired local build-only HUD fixture. No live network, audio/media playback,
// leaderboard join, combat, purchase, or real user save. BASELINE_ASSET_DIR
// points at the original built killa-city.js. Run against a rebuilt candidate.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { chromium } from 'playwright';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const baseline=process.env.BASELINE_ASSET_DIR;
assert.ok(baseline,'BASELINE_ASSET_DIR must contain original built killa-city.js');
const root=resolve('dist-casino'),out=resolve(process.env.EVIDENCE_DIR||'arena-hud-evidence');
await mkdir(out,{recursive:true});
const versions={
  before:await readFile(resolve(baseline,'killa-city.js'),'utf8'),
  after:await readFile(resolve(root,'casino-floor/killa-city.js'),'utf8'),
};
const server=localServer(new MachineCore(openStore()),{assetsDir:root});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles=[{name:'desktop',width:1280,height:720,dpr:1,mobile:false},{name:'portrait',width:390,height:844,dpr:2,mobile:true}];
const until=async(p,pred,timeout=90000)=>{let end=Date.now()+timeout;while(!await p.evaluate(pred)){assert.ok(Date.now()<end,'wait timed out');await p.waitForTimeout(150);}};
async function run(profile,version){
  const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:profile.dpr,isMobile:profile.mobile,hasTouch:profile.mobile,reducedMotion:'reduce',serviceWorkers:'block',locale:'en-US',timezoneId:'America/Chicago'});
  try{
    const p=await ctx.newPage(),errors=[],failed=[];
    p.on('pageerror',e=>{if(!/user gesture.*Pointer Lock/i.test(e.message))errors.push(e.message)});
    p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html)$/.test(new URL(r.url()).pathname))failed.push(r.status()+' '+r.url())});
    await p.clock.setFixedTime(new Date('2026-06-15T17:00:00Z'));
    await p.addInitScript(()=>{
      let seed=731992;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      let now=1000,queue=[],id=0;performance.now=()=>now;
      window.requestAnimationFrame=fn=>(queue.push([++id,fn]),id);
      window.cancelAnimationFrame=i=>{queue=queue.filter(q=>q[0]!==i)};
      window.__step=n=>{for(let i=0;i<n;i++){now+=1000/30;for(const [,fn] of queue.splice(0))fn(now)}};
    });
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin!==origin||u.pathname.startsWith('/api/')||r.request().resourceType()==='media'||/\.(mp[34]|ogg|wav|m4a|webm)$/i.test(u.pathname))return r.abort();
      if(u.pathname==='/casino-floor/killa-city.js')return r.fulfill({contentType:'text/javascript',body:versions[version]+'\nwindow.__arenaHudProbe={updateHud,renderer,camera,draw,get postfx(){return !!composer}};'});
      return r.continue();
    });
    const start=Date.now();
    await p.goto(origin+'/casino-floor/killa-city.html?wx=clear',{waitUntil:'domcontentloaded',timeout:90000});
    await until(p,()=>!!window.__arenaHudProbe&&!!window.KillaCity);
    const moduleReadyMs=Date.now()-start;
    await until(p,()=>window.__arenaHudProbe.postfx);
    await p.evaluate(()=>__step(1));
    const firstDrawMs=Date.now()-start;
    const yaw0=await p.evaluate(()=>KillaCity.yaw);
    await p.evaluate(()=>__step(2));
    assert.equal(await p.evaluate(()=>KillaCity.yaw),yaw0,'reduced-motion title orbit');
    await p.evaluate(()=>{KillaCity.state.music=false;});
    const deploy=p.locator('#btn-deploy-solo');
    await (profile.mobile?deploy.tap({timeout:25000}):deploy.click({timeout:25000}));
    await until(p,()=>KillaCity.state.phase==='playing');
    const startPos=await p.evaluate(()=>{KillaCity.state.intermission=1e9;return [KillaCity.core.x,KillaCity.core.z]});
    if(profile.mobile){
      const b=await p.locator('#stick').boundingBox(),cdp=await ctx.newCDPSession(p),x=b.x+b.width/2,y=b.y+b.height/2;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-32}]});
      await p.evaluate(()=>__step(8));
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
    }else{
      await p.keyboard.down('KeyW');await p.evaluate(()=>__step(8));await p.keyboard.up('KeyW');
    }
    const endPos=await p.evaluate(()=>[KillaCity.core.x,KillaCity.core.z]);
    const moved=Math.hypot(endPos[0]-startPos[0],endPos[1]-startPos[1]);assert.ok(moved>0.25,'real movement input');
    if(profile.mobile){await p.locator('[data-t=pause]').tap({timeout:20000});}
    else await p.keyboard.press('KeyP');
    await until(p,()=>KillaCity.state.paused);
    await p.evaluate(()=>__step(2));
    const pausePos=await p.evaluate(()=>[KillaCity.core.x,KillaCity.core.z]);assert.deepEqual(pausePos,endPos,'pause stops movement');
    if(profile.mobile)await p.locator('#btn-resume').tap({timeout:20000});else await p.keyboard.press('KeyP');
    await until(p,()=>!KillaCity.state.paused);
    // Authoring fixture exclusively in local memory. No actions purchase or
    // payout; change display inputs directly and restore before resuming.
    const m=await p.evaluate(()=>{
      const K=window.KillaCity,U=window.__arenaHudProbe.updateHud, by=id=>document.getElementById(id);
      const ids=['txt-hp','bar-hp','txt-armor','bar-armor','hud-wave','hud-kills','hud-afk2','wp-name','wp-ammo','wp-atts','tac-belt','kc-extract-title','kc-extract-bar','kc-boss','kc-boss-hp','kc-net','crosshair'];
      const snapshot=()=>ids.map(id=>[id,by(id).outerHTML]);
      const beforeCredits=K.save.afk, beforePhase=K.state.phase;
      K.tactical.reset(['frag_grenade','emp_pulse','stim_injector','deploy_shield','recon_dart']);U();
      const nodes=[...by('tac-belt').children];
      const obs=new MutationObserver(()=>{});
      for(const id of ids)obs.observe(by(id),{subtree:true,childList:true,characterData:true,attributes:true});
      obs.takeRecords();
      for(let i=0;i<120;i++)U();
      const records=obs.takeRecords(), count={total:records.length,text:records.filter(r=>r.type==='childList'||r.type==='characterData').length,tacticalAdded:0,tacticalRemoved:0};
      for(const r of records)if(r.type==='childList'&&r.target===by('tac-belt')){count.tacticalAdded+=r.addedNodes.length;count.tacticalRemoved+=r.removedNodes.length;}
      const stable=nodes.every((n,i)=>by('tac-belt').children[i]===n);
      const samples={steady:snapshot()};
      K.tactical.equipment.frag_grenade.charges=0;K.state.health=27.5;K.save.armory.armor=36;K.state.wave=2;K.state.kills=3;K.armory.ammoInMag=1;U();samples.damaged=snapshot();
      K.state.kills=8;K.state.zone=2.3;K.armory.reloadTimer=1;K.combat.crew.push({spec:{boss:true},hp:321,down:false});U();samples.holding=snapshot();
      K.combat.crew.pop();K.state.extracted=true;K.state.online=true;K.tactical.reset(['emp_pulse','recon_dart']);U();samples.finished=snapshot();
      K.state.online=false;K.state.extracted=false;K.state.zone=0;K.state.kills=0;K.tactical.reset([]);K.armory.reloadTimer=0;U();samples.empty=snapshot();
      K.tactical.reset(['frag_grenade','emp_pulse','stim_injector','deploy_shield','recon_dart']);K.tactical.equipment.frag_grenade.charges=0;U();
      obs.disconnect();
      const g=window.__arenaHudProbe.renderer.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info');
      return {count,stable,samples,creditsUnchanged:beforeCredits===K.save.afk,phaseUnchanged:beforePhase===K.state.phase,online:K.state.online,canvas:[g.drawingBufferWidth,g.drawingBufferHeight],gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),ua:navigator.userAgent,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
    });
    assert.ok(m.creditsUnchanged&&m.phaseUnchanged&&!m.online&&m.reduced);
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    // Screenshot the actual local UI with fixed pose and authored HUD fixture.
    await p.evaluate(()=>{const K=KillaCity;K.core.setPosition(0,30);K.look(0,0);K.state.intermission=1e9;__step(1);});
    if(profile.mobile){
      // The shared phone drawer refreshes on a 300ms real-time timer;
      // wait for the resumed controller before taking a matched screenshot.
      await p.locator('#ph-menu').waitFor({state:'visible',timeout:15000});
      await p.locator('#ph-menu').tap({timeout:15000});
      await p.getByRole('button',{name:'GEAR',exact:true}).tap({timeout:15000});
      assert.equal(await p.locator('#wp-ammo').isVisible(),true);
      assert.equal(await p.locator('#tac-belt').isVisible(),true);
      assert.match(await p.locator('#tac-belt').innerText(),/Frag ×0/);
      await p.screenshot({path:resolve(out,profile.name+'-'+version+'-gear.png'),timeout:90000,scale:'css'});
      await p.locator('#ph-away').tap({timeout:15000});
      await p.locator('#ph-menu').tap({timeout:15000});
      await p.getByRole('button',{name:'HEALTH',exact:true}).tap({timeout:15000});
      assert.equal(await p.locator('#txt-hp').isVisible(),true);
      assert.equal(await p.locator('#txt-hp').innerText(),'28 / 100');
      await p.locator('#ph-away').tap({timeout:15000});
      m.phoneDrawer='gear and health open/close passed';
    }
    await p.screenshot({path:resolve(out,profile.name+'-'+version+'.png'),timeout:90000,scale:'css'});
    const bytes=await readFile(resolve(out,profile.name+'-'+version+'.png'));
    m.screenshot=createHash('sha256').update(bytes).digest('hex');
    return {...m,moduleReadyMs,firstDrawMs,moved,errors,failed};
  }finally{await ctx.close()}
}
try{
 const result={sourceSHA256:Object.fromEntries(Object.entries(versions).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')])),cpu:cpus()[0]?.model,method:'local build; SwiftShader; virtual frames; mutation records from synchronous 120 updateHud calls, not real FPS'};
 for(const profile of profiles.filter(p=>!process.env.PROFILE||process.env.PROFILE===p.name)){
   const b=await run(profile,'before'),a=await run(profile,'after');
   assert.deepEqual(a.samples,b.samples,'all HUD states preserve exact markup');
   assert.ok(b.count.tacticalAdded>0&&b.count.tacticalRemoved>0&&!b.stable);
   assert.equal(a.count.tacticalAdded,0);assert.equal(a.count.tacticalRemoved,0);assert.equal(a.count.text,0);assert.ok(a.stable);
   assert.ok(a.count.total<b.count.total);
   result[profile.name]={before:b,after:a};
   console.log(profile.name,JSON.stringify({before:b.count,after:a.count,stable:a.stable,move:[b.moved,a.moved],moduleReady:[b.moduleReadyMs,a.moduleReadyMs],firstDraw:[b.firstDrawMs,a.firstDrawMs],canvas:a.canvas,gpu:a.gpu}));
   await writeFile(resolve(out,'results.json'),JSON.stringify(result,null,2));
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
