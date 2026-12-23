// Visual-only release probe. Run after building both exact parent and candidate.
// node deploy/test-drag-strip-visual.mjs /path/to/parent-dist /path/to/output
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync, mkdirSync, writeFileSync, statSync} from 'node:fs';
import {resolve, extname, join} from 'node:path';
import assert from 'node:assert/strict';
const base = resolve(process.argv[2]), out = resolve(process.argv[3]), candidate = resolve('dist-casino');
mkdirSync(out, {recursive:true});
const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4'};
function serve(root) {
  return createServer((req,res) => {
    try {
      let fp = resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
      if (!fp.startsWith(root + '/')) throw Error('path');
      if (!statSync(fp).isFile()) throw Error('not file');
      let data = readFileSync(fp);
      if (fp.endsWith('/casino-floor/drag.js') && req.headers['x-visual-probe'] === '1') {
        // Test-only freeze and synchronous submission; no probe code in production.
        data = data.toString().replaceAll('requestAnimationFrame(frame);','if (!window.__freeze) requestAnimationFrame(frame);').replace('function frame(now) {','function frame(now) { if (window.__freeze && !window.__step) return;') + `
window.__probe = {
  stage(distance=0) { window.__freeze = window.__step = true; race.me.s = race.you.s = distance; frame(performance.now()); window.__step = false;
    const tall=innerWidth<innerHeight*.85; cam.position.set(tall?-.6:-8.1,tall?5:3,distance+(tall?-21:-9.5)); cam.lookAt(tall?0:-1.6,tall?.6:1.1,distance+9); R.render(scene,cam);
  },
  measure() { const gl=R.getContext(), pixel=new Uint8Array(4); const t=performance.now(); R.render(scene,cam); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel); gl.finish(); return performance.now()-t; },
  info() { const gl=R.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info'); return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,draw:R.info.render.calls,triangles:R.info.render.triangles,textures:R.info.memory.textures,fov:cam.fov}; }
};`;
      }
      res.writeHead(200,{'Content-Type': types[extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'}); res.end(data);
    } catch {res.writeHead(404);res.end('not found');}
  });
}
const a=serve(base), b=serve(candidate);
for(const s of [a,b]) await new Promise(r=>s.listen(0,'127.0.0.1',r));
const url=s=>'http://127.0.0.1:'+s.address().port+'/casino-floor/drag.html';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']});
const errors=[];
async function open(s, viewport, touch, probe=true, reduced=true) {
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:reduced?'reduce':'no-preference',extraHTTPHeaders:probe?{'x-visual-probe':'1'}:{}});
  const p=await ctx.newPage(); p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url(s),{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.Drag && !document.querySelector('#menu').hidden);
  return {ctx,p};
}
const raw=[];
const stats=v=>{let t=[...v].sort((a,b)=>a-b);return {median:t[Math.floor(t.length/2)],p95:t[Math.ceil(.95*t.length)-1]};};
try {
 if(process.env.BB_INTERACTION_ONLY!=='1') for(const [tag,viewport,touch] of [['desktop',{width:1363,height:936},false],['phone',{width:390,height:844},true],['landscape',{width:844,height:390},true]]) {
    const pages=[];
    for(const [name,s] of [['before',a],['after',b]]) {
      const o=await open(s,viewport,touch); pages.push(o);
      await o.p.screenshot({path:join(out,tag+'-'+name+'-menu.png')});
      await o.p.locator('#race').click(); await o.p.evaluate(()=>window.__probe.stage());
      assert.equal(await o.p.locator('#dash').isVisible(),true);
      await o.p.screenshot({path:join(out,tag+'-'+name+'-strip.png')});
      for(let n=0;n<4;n++) await o.p.evaluate(()=>window.__probe.measure());
    }
    const data={tag,info:await Promise.all(pages.map(o=>o.p.evaluate(()=>window.__probe.info()))),times:[[],[]]};
    for(let i=0;i<12;i++) for(const j of i%2?[1,0]:[0,1]) data.times[j].push(await pages[j].p.evaluate(()=>window.__probe.measure()));
    data.summary=data.times.map(stats); raw.push(data); console.log(JSON.stringify(data));
    if (tag==='desktop') {
      for(const o of pages) { await o.p.evaluate(()=>window.__probe.stage(250)); for(let n=0;n<3;n++) await o.p.evaluate(()=>window.__probe.measure()); }
      const mid={tag:'desktop-250m',info:await Promise.all(pages.map(o=>o.p.evaluate(()=>window.__probe.info()))),times:[[],[]]};
      for(let i=0;i<8;i++) for(const j of i%2?[1,0]:[0,1]) mid.times[j].push(await pages[j].p.evaluate(()=>window.__probe.measure()));
      mid.summary=mid.times.map(stats); raw.push(mid); console.log(JSON.stringify(mid));
    }
    for(const o of pages) await o.ctx.close();
 }
 // Actual UI and keyboard/touch controls, real animation loop (no probe).
 if(process.env.BB_BENCH_ONLY!=='1') for(const [tag,viewport,touch,duo] of [['solo',{width:640,height:480},false,false],['touch',{width:390,height:844},true,false],['two',{width:320,height:568},false,true]]) {
    const {ctx,p}=await open(b,viewport,touch,false,true);
    await p.locator(duo?'#two':'#race').click(); await p.waitForFunction(()=>Drag.race?.t>=0);
    if(touch) await p.locator('#b-go').tap(); else await p.keyboard.press('Space');
    if(duo) await p.keyboard.press('Enter');
    await p.waitForFunction(()=>Drag.race.me.left!==null && Drag.race.me.v>0);
    if(duo) assert.notEqual(await p.evaluate(()=>Drag.race.you.left),null);
    if(touch) await p.locator('#b-burst').tap(); else await p.keyboard.press('b');
    await p.waitForFunction(()=>Drag.race.me.burst<1 || Drag.race.me.burning);
    const view=await p.evaluate(()=>({me:Drag.race.me.left,speed:Drag.race.me.v,other:Drag.race.you.left,w:innerWidth,scroll:document.documentElement.scrollWidth,button:document.querySelector('#b-go').getBoundingClientRect().toJSON()}));
    assert.equal(view.w,view.scroll); assert.ok(view.button.right<=view.w+1);
    console.log(tag,JSON.stringify(view)); await p.screenshot({path:join(out,tag+'-input.png')}); await ctx.close();
 }
 assert.deepEqual(errors,[]);
 if(process.env.BB_BENCH_ONLY!=='1') {
   const c=await browser.newContext({viewport:{width:390,height:844}}), p=await c.newPage();
   await p.addInitScript(()=>{ const old=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'||type==='webgl'?null:old.call(this,type,...args);}; });
   await p.goto(url(b)); await p.getByText('This browser can’t show 3D right now.',{exact:false}).waitFor();
   assert.equal(await p.getByRole('link',{name:'All games'}).isVisible(),true); console.log('No-WebGL fallback visible'); await c.close();
 }
} finally {writeFileSync(join(out,'benchmark.json'),JSON.stringify({raw,errors},null,2)); await browser.close();a.close();b.close();}
