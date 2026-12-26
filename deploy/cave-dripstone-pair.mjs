// Isolated diagnostic for the actual built Cave World page. Run after build:casino.
// Input: CAVE_BASELINE_FILE=path to the exact original module. No network or live account traffic.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require=createRequire(new URL('../engine/axiom/package.json',import.meta.url));
const {chromium}=require('playwright');
const {PNG}=require('pngjs');
const pixelmatch=require('pixelmatch').default;
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const old=await readFile(process.env.CAVE_BASELINE_FILE,'utf8');
const output=resolve(repo,'engine/axiom/visual-output/cave-dripstone');
await mkdir(output,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve(repo,'dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const settings=[
  {id:'desktop-high',viewport:{width:1280,height:720},quality:'high',reducedMotion:'no-preference',mobile:false},
  {id:'mobile-low-reduced',viewport:{width:390,height:844},quality:'low',reducedMotion:'reduce',mobile:true}
];
let browser;
function frozenFrames(){
  let now=1000,id=0,queue=[];
  performance.now=()=>now;
  window.requestAnimationFrame=fn=>{queue.push([++id,fn]);return id;};
  window.cancelAnimationFrame=x=>{queue=queue.filter(q=>q[0]!==x);};
  window.__step=frames=>{for(let j=0;j<frames;j++){now+=1000/30;for(const [,fn] of queue.splice(0))fn(now);}};
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){if(/^webgl/.test(type))this.dataset.webgl='1';return get.call(this,type,...args);};
}
async function capture(profile,variant){
  const context=await browser.newContext({viewport:profile.viewport,deviceScaleFactor:1,isMobile:profile.mobile,hasTouch:profile.mobile,reducedMotion:profile.reducedMotion,serviceWorkers:'block',locale:'en-US',timezoneId:'America/Chicago'});
  try{
    const p=await context.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error'&&/shader|webgl|program/i.test(m.text()))errors.push(m.text());});
    await p.clock.setFixedTime(new Date('2026-12-25T10:50:00Z'));
    await p.addInitScript(frozenFrames);
    await p.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(u.origin!==origin && !['blob:','data:'].includes(u.protocol))return r.abort();
      if(u.pathname.startsWith('/api/')||['media'].includes(r.request().resourceType()))return r.abort();
      if(variant==='before'&&u.pathname==='/casino-floor/cave-world.js')return r.fulfill({contentType:'text/javascript',body:old});
      return r.continue();
    });
    await p.goto(origin+'/casino-floor/cave-world.html?quality='+profile.quality,{waitUntil:'load',timeout:90000});
    // No waitForFunction, whose polling would require virtual RAF.
    for(let i=0;!(await p.evaluate(()=>!!window.CAVE));i++){if(i>80)throw Error('CAVE did not initialize');await p.waitForTimeout(250);}
    await p.locator('#click').click({timeout:30000});
    assert.equal(await p.locator('#click').isVisible(),false,'entry consumed');
    const canvas=p.locator('canvas[data-webgl]');
    assert.equal(await canvas.count(),1);
    const shots={};
    async function shot(name){
      await p.evaluate(()=>window.__step(3));
      const png=await p.screenshot({timeout:90000,caret:'hide'});
      const decoded=PNG.sync.read(png),colors=new Set();
      for(let i=0;i<decoded.data.length;i+=4*97)colors.add([decoded.data[i]>>3,decoded.data[i+1]>>3,decoded.data[i+2]>>3].join(','));
      assert.ok(colors.size>8,'blank-looking frame');
      await writeFile(resolve(output,profile.id+'-'+name+'-'+variant+'.png'),png);
      shots[name]=decoded;
    }
    await shot('entry');
    if(profile.mobile){
      await p.locator('#tele summary').click({timeout:30000});
      await p.locator('#stops button').nth(3).tap({timeout:30000});
    }else await p.keyboard.press('4');
    await shot('deep-lake');
    assert.equal(await p.locator('#place').textContent(),'CATHEDRAL OF THE DEEP LAKE');
    await p.locator('#walk-toggle').click({timeout:30000});
    assert.equal(await p.locator('#walk-toggle').getAttribute('aria-pressed'),'true');
    await p.locator('#walk-toggle').click({timeout:30000});
    assert.equal(await p.locator('#walk-toggle').getAttribute('aria-pressed'),'false');
    assert.deepEqual(errors,[],'page/GL errors');
    const renderer=await p.evaluate(()=>{
      const el=document.querySelector('canvas[data-webgl]'),gl=el.getContext('webgl2')||el.getContext('webgl');
      const ext=gl?.getExtension('WEBGL_debug_renderer_info');
      return {canvas:[el.width,el.height],dpr:devicePixelRatio,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
    });
    return {shots,renderer};
  }finally{await context.close();}
}
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-color-profile=srgb']});
  const results=[];
  for(const profile of settings){
    const a=await capture(profile,'before'),b=await capture(profile,'after');
    const changes={};
    for(const name of Object.keys(a.shots)){
      const x=a.shots[name],y=b.shots[name];assert.deepEqual([x.width,x.height],[y.width,y.height]);
      const diff=new PNG({width:x.width,height:x.height});
      const n=pixelmatch(x.data,y.data,diff.data,x.width,x.height,{threshold:.1});
      changes[name]={pixels:n,ratio:n/(x.width*x.height)};
      await writeFile(resolve(output,profile.id+'-'+name+'-diff.png'),PNG.sync.write(diff));
    }
    const result={profile,baseline:a.renderer,candidate:b.renderer,changes,entry:true,teleport:true,walkToggle:true};
    results.push(result);console.log(JSON.stringify(result));
  }
  await writeFile(resolve(output,'metrics.json'),JSON.stringify({method:'SwiftShader, synthetic fixed frames, no FPS or actual latency claims',results},null,2));
}finally{await browser?.close();server.closeAllConnections?.();server.close();}
