// Paired synthetic, offline browser boundary. No production/assets/provider URLs.
// Run against byte-pinned current-main and reserve modules. Not a full KC map test.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';

const baseline = await readFile(process.argv[2]);
const candidate = await readFile(process.argv[3]);
const out = process.argv[4] || '/tmp/transport-audio-native.json';
const gitHash = b => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
assert.equal(gitHash(baseline), 'f7778aac78be3aedac53f2a36afe405cfe3b424e');
assert.equal(gitHash(candidate), '7251e0d9c8d39d86b960344afbccc9ff79cf76d1');

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Local transport audio fault test</title>
<button id="start">Enable fictional transport sound</button>
<button id="mute">Mute</button><canvas width="64" height="64"></canvas>
<script type="module">
import { TransportAudio } from './transport-audio.js';
const audio = new TransportAudio(), canvas=document.querySelector('canvas');
const gl=canvas.getContext('webgl2') || canvas.getContext('webgl');
const camera={position:{x:0,y:0,z:0},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
const air={group:{visible:true},models:new Map([['a',{object:{position:{x:12,y:0,z:30}},speed:30}]])};
const railModel={object:{position:{x:6,y:0,z:9}},speed:5};
const rail={group:{visible:true},models:new Map([['b',railModel]])};
const faults={string:'unavailable',object:{},nan:NaN,positive:Infinity,negative:-Infinity};
let frames=0, running=false, initialVoice=null, ended=false;
const ext=gl?.getExtension('WEBGL_debug_renderer_info');
const state=()=>({
  frames, enabled:audio.enabled, context:audio.ctx?.state ?? null,
  audioNative:!!audio.ctx && audio.ctx instanceof AudioContext,
  gl:!!gl, renderer:ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
  voices:[...audio.voices.keys()].sort(),
  railNative:audio.voices.get('streetcar:b')?.osc instanceof OscillatorNode,
  initialEnded:ended, railOriginal:!!initialVoice && audio.voices.get('streetcar:b')===initialVoice
});
function frame(){
  if(!running)return;
  // Exact relative order in kc-3d.js: optional audio -> render -> schedule.
  // No try/catch: a thrown native AudioParam exception must stop the chain.
  audio.update(camera,air,rail);
  gl.clearColor((frames%8)/8,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  frames++;requestAnimationFrame(frame);
}
document.querySelector('#start').onclick=async()=>{
  if(!gl)throw new Error('WebGL unavailable in controlled harness');
  if(await audio.toggle()){running=true;requestAnimationFrame(frame);}
};
document.querySelector('#mute').onclick=async()=>{await audio.toggle();};
window.fixture={
  state, inject(name){
    initialVoice=audio.voices.get('streetcar:b');
    if(!initialVoice)throw Error('missing initial native voice');
    initialVoice.osc.onended=()=>ended=true;
    railModel.speed=faults[name];
  }, restore(){railModel.speed=8;},
  idle(){railModel.speed=null;},
  hide(){rail.group.visible=false;},
  close:async()=>{running=false;if(audio.enabled)await audio.toggle();if(audio.ctx)await audio.ctx.close();}
};
</script></html>`;
const server=createServer((req,res)=>{
  const match=/^\/(baseline|candidate)\/(index.html|transport-audio.js)$/.exec(req.url);
  if(!match){res.writeHead(404).end();return;}
  res.setHeader('Cache-Control','no-store');
  if(match[2]==='index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);}
  else {res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(match[1]==='baseline'?baseline:candidate);}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
const profiles={
  desktop:{viewport:{width:1280,height:800},deviceScaleFactor:1},
  touch:{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}
};
const records=[];let browser;
try{
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
  for(const [profile,options] of Object.entries(profiles)){
    const context=await browser.newContext({...options,reducedMotion:'reduce'});
    // All page network access confined to local fixture; no provider or live calls.
    await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    try{
      for(const build of ['baseline','candidate']){
        for(const fault of ['string','object','nan','positive','negative']){
          const page=await context.newPage();const errors=[],external=[];
          page.on('pageerror',e=>errors.push({name:e.name,message:e.message}));
          page.on('request',req=>{if(!req.url().startsWith(origin+'/'))external.push(req.url());});
          try{
            await page.goto(`${origin}/${build}/index.html`);
            await page.waitForFunction(()=>!!window.fixture);
            assert.equal(await page.evaluate(()=>fixture.state().context),null,'opt-in must defer AudioContext');
            if(profile==='touch')await page.locator('#start').tap();else await page.locator('#start').click();
            await page.waitForFunction(()=>fixture.state().frames>=3,{},{timeout:8000});
            const before=await page.evaluate(()=>{const s=fixture.state();return s;});
            assert.ok(before.audioNative && before.gl && before.railNative);
            assert.equal(before.context,'running');assert.deepEqual(before.voices,['aircraft:a','streetcar:b']);
            const injectionFrame=await page.evaluate(name=>{fixture.inject(name);return fixture.state().frames;},fault);
            if(build==='baseline'&&['string','object','nan'].includes(fault)){
              await page.waitForFunction(()=>fixture.state().frames>=0,{},{timeout:1000});
              // Confirm pageerror and a frozen frame counter over two separate observations.
              const deadline=Date.now()+5000;while(!errors.length&&Date.now()<deadline)await page.waitForTimeout(50);
              const stopped=await page.evaluate(()=>fixture.state());
              await page.waitForTimeout(250);
              const again=await page.evaluate(()=>fixture.state());
              records.push({profile,build,fault,before,injectionFrame,after:stopped,stableFrames:again.frames,errors:[...errors],external:[...external],outcome:'native exception freezes frame chain'});
              assert.equal(errors.length,1);assert.equal(errors[0].name,'TypeError');assert.match(errors[0].message,/finite|non-finite/i);
              assert.equal(stopped.frames,injectionFrame);assert.equal(again.frames,stopped.frames);
              assert.deepEqual(stopped.voices,['aircraft:a','streetcar:b']);
              assert.equal(external.length,0);
            }else{
              await page.waitForFunction(n=>fixture.state().frames>=n+4,injectionFrame,{timeout:8000});
              const after=await page.evaluate(()=>fixture.state());
              if(build==='baseline'){
                records.push({profile,build,fault,before,injectionFrame,after,errors:[...errors],external:[...external],outcome:'invalid infinite speed kept audible voice'});
                assert.deepEqual(after.voices,['aircraft:a','streetcar:b']);
                assert.ok(after.railOriginal);
              }else{
                assert.deepEqual(after.voices,['aircraft:a']);assert.equal(after.railOriginal,false);
                // Original oscillator truly ended (native event, not mocked stop()).
                await page.waitForFunction(()=>fixture.state().initialEnded,{},{timeout:8000});
                const restoreFrame=await page.evaluate(()=>{fixture.restore();return fixture.state().frames;});
                await page.waitForFunction(n=>fixture.state().frames>=n+3&&fixture.state().voices.length===2,restoreFrame,{timeout:8000});
                const restored=await page.evaluate(()=>fixture.state());
                assert.ok(restored.railNative&&!restored.railOriginal);
                const idleFrame=await page.evaluate(()=>{fixture.idle();return fixture.state().frames;});
                await page.waitForFunction(n=>fixture.state().frames>=n+3,idleFrame,{timeout:8000});
                assert.deepEqual(await page.evaluate(()=>fixture.state().voices),['aircraft:a','streetcar:b']);
                const hideFrame=await page.evaluate(()=>{fixture.hide();return fixture.state().frames;});
                await page.waitForFunction(n=>fixture.state().frames>=n+3,hideFrame,{timeout:8000});
                assert.deepEqual(await page.evaluate(()=>fixture.state().voices),['aircraft:a']);
                if(profile==='touch')await page.locator('#mute').tap();else await page.locator('#mute').click();
                await page.waitForFunction(()=>!fixture.state().enabled&&fixture.state().voices.length===0,{},{timeout:8000});
                const muted=await page.evaluate(()=>fixture.state());
                records.push({profile,build,fault,before,injectionFrame,after,restored,muted,errors:[...errors],external:[...external],outcome:'frame chain alive; invalid voice ended, restored valid/idle, visibility and mute'});
              }
              assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
            }
          }finally{
            await page.evaluate(()=>fixture.close()).catch(()=>{});
            await page.close();
          }
        }
      }
    }finally{await context.close();}
  }
  assert.equal(records.length,20);
  console.log('PASS: 6 baseline native frame interruptions, 4 retained invalid infinity voices, 10 candidate repairs; two browser profiles.');
}finally{
  const report={version:browser?.version(),baselineBlob:gitHash(baseline),candidateBlob:gitHash(candidate),profiles,host:process.platform+' '+process.arch,records};
  await writeFile(out,JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
  console.log('Paired results:',out);
}
