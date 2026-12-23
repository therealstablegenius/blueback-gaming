// Paired exact-parent/candidate browser audit. npm run build:casino first.
// BASE_KIT=/path/to/parent/queen-kit.js CHROME_PATH=/path/to/chrome node deploy/test-queen-facades.mjs out
// Optional independent crossover: CROSSOVER=only STAGE=drop (menu or roofs also supported).
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { MachineCore } from '../src/machine.ts';
import { localServer, openStore } from '../local.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseline = readFileSync(process.env.BASE_KIT);
if(process.env.CROSSOVER==='only') assert.ok(['menu','drop','roofs'].includes(process.env.STAGE),'Choose one stage for an isolated crossover');
const out = process.argv[2] || 'queen-facade-evidence'; mkdirSync(out, { recursive: true });
const app = localServer(new MachineCore(openStore(), 'k'.repeat(32)), { assetsDir: 'dist-casino' });
await new Promise(r => app.listen(0, '127.0.0.1', r));
const url = 'http://127.0.0.1:' + app.address().port + '/infinite-queen';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'] });
const results = [], swaps = [], failures = [];
const profiles = [
  { name:'desktop', viewport:{width:960,height:640}, deviceScaleFactor:1 },
  { name:'portrait', viewport:{width:390,height:844}, deviceScaleFactor:1, isMobile:true, hasTouch:true, reducedMotion:'reduce' },
];
// Same-scene crossover holds camera, lights, gameplay state and renderer constant.
async function crossover(p, stage, profile) {
  const data=await p.evaluate(async ({stage,profile,first})=>{
    const {Zone}=await import('/casino-floor/queen-kit-parent-fixture.js');
    const THREE=await import('/casino-floor/three.module.js');
    const zone=Queen.zone, temp=new THREE.Scene();
    const old=new Zone(temp,JSON.parse(JSON.stringify(zone.stage)),zone.set,{low:zone.low,still:zone.still});
    const next=zone.g.children, prev=old.g.children;
    const i=next.findIndex(o=>o.name==='queen-city-facades');
    const j=prev.findIndex(o=>o.isInstancedMesh&&o.count>=120&&o.material.emissiveMap);
    if(i<0||j<0) throw Error('skyline not found');
    const facade=next[i], ground=next[i+1], road=next[i+2], bFacade=prev[j], bGround=prev[j+1], bRoad=prev[j+2];
    const mats=[facade.material,ground.material,road.material], oldMats=[bFacade.material,bGround.material,bRoad.material];
    const matrix=road.instanceMatrix.array.slice(), oldMatrix=bRoad.instanceMatrix.array;
    const tower=[]; zone.g.traverse(o=>{if(o!==facade&&o.material===mats[0])tower.push(o)});
    const renderer=Queen.renderer, gl=renderer.getContext(), px=new Uint8Array(4);
    const render=()=>{let start=performance.now();renderer.render(Queen.scene,Queen.camera);gl.finish();gl.readPixels(Math.floor(gl.drawingBufferWidth/2), Math.floor(gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-start};
    const set=which=>{const m=which==='base'?oldMats:mats; facade.material=m[0];ground.material=m[1];road.material=m[2];tower.forEach(o=>{o.material=m[0]});road.instanceMatrix.array.set(which==='base'?oldMatrix:matrix);road.instanceMatrix.needsUpdate=true};
    const order=(first || (profile==='desktop'?'base':'new'))==='base'?['base','new','new','base']:['new','base','base','new'];
    const blocks=[];
    for(const which of order){set(which);render();render();const samples=[];for(let k=0;k<4;k++)samples.push(render());blocks.push({which,samples});}
    set('new'); old.dispose(); render(); return {stage,profile,blocks,glError:gl.getError()};
  },{stage,profile,first:process.env.CROSSOVER_FIRST});
  assert.equal(data.glError,0);
  swaps.push(data); console.log('crossover',profile,stage,JSON.stringify(data.blocks));
}
async function probe(p, stage, variant, profile) {
  await p.evaluate(stage => {
    Queen.auto = false;
    if (stage !== 'menu') {
      Queen.save.sound = false; Queen.say.setSound(false);
      Queen.begin(stage === 'drop' ? 1 : 2); Queen.say.stop();
      if (stage === 'drop') Object.assign(Queen.game.play.p, { x:18, y:215, z:26, chute:true, vy:-7 });
    }
    Queen.frame(0); Queen.frame(.02); Queen.frame(0);
  }, stage);
  // Actual normal game capture incl. UI/postprocessing; not the isolated render probe.
  await p.screenshot({path:out+'/'+profile+'-'+stage+'-'+variant+'.png', timeout:180000});
  const result = await p.evaluate(async () => {
    const renderer = Queen.renderer, gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
    const facades = Queen.zone.g.children.find(o => o.isInstancedMesh && o.count >= 120 && o.material.emissiveMap || o.name==='queen-city-facades');
    const matrix = facades && Array.from(facades.instanceMatrix.array);
    const material = facades?.material, texture = material?.map || material?.emissiveMap;
    const times = [], pixels = new Uint8Array(4);
    const render=()=>{ const start=performance.now(); renderer.render(Queen.scene,Queen.camera); gl.finish(); gl.readPixels(Math.floor(gl.drawingBufferWidth/2),Math.floor(gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels); return performance.now()-start; };
    render(); render(); for(let i=0;i<6;i++) times.push(render());
    return { renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'masked', userAgent:navigator.userAgent,
      buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight], low:Queen.zone.low, reduced:Queen.zone.still,
      post:Queen.fx, times, tris:renderer.info.render.triangles, calls:renderer.info.render.calls,
      textures:renderer.info.memory.textures, geometries:renderer.info.memory.geometries, matrix,
      atlas:texture?[texture.image.width,texture.image.height]:null,
      glError:gl.getError(), overflow:document.documentElement.scrollWidth>innerWidth,
      state:Queen.game?{level:Queen.game.level.name, pos:[Queen.game.play.p.x,Queen.game.play.p.y,Queen.game.play.p.z]}:null };
  });
  assert.equal(result.glError,0); assert.equal(result.overflow,false); assert.ok(result.matrix?.length);
  results.push({profile,stage,variant,...result});
  console.log(profile,stage,variant,'buffer',result.buffer.join('x'),'samples',result.times.map(x=>x.toFixed(1)).join(','),'tri',result.tris,'calls',result.calls);
}
try {
  for (const profile of profiles) {
    if (process.env.ONLY_PROFILE && process.env.ONLY_PROFILE!==profile.name) continue;
    const {name,...opts}=profile;
    for (const variant of (name==='desktop'?['base','new']:['new','base'])) {
      const c=await browser.newContext(opts), p=await c.newPage();
      p.setDefaultTimeout(180000);
      p.on('pageerror',e=>failures.push(e.message));
      p.on('console',m=>{if(m.type()==='error' || /shader error/i.test(m.text())) failures.push(m.text())});
      p.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('favicon.ico')) failures.push(r.status()+' '+r.url())});
      await p.route('**/queen-kit-parent-fixture.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:baseline}));
      if(variant==='base') await p.route('**/queen-kit.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:baseline}));
      await p.addInitScript(()=>{let s=2749; Math.random=()=>((s=s*16807%2147483647)-1)/2147483646;});
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.Queen && (Queen.fx || Queen.zone.low)); await p.evaluate(()=>{Queen.auto=false;});
      for(const stage of (process.env.CROSSOVER==='only'?[process.env.STAGE]:['menu','drop','roofs'])) {await probe(p,stage,variant,name); if(variant==='new' && process.env.CROSSOVER==='only') await crossover(p,stage,name);}
      // Actual control event, not a rules override.
      if(process.env.CROSSOVER!=='only'){
      const before=await p.evaluate(()=>Queen.game.play.p.z);
      if(name==='desktop') {await p.keyboard.down('KeyW'); await p.evaluate(()=>{for(let i=0;i<4;i++) Queen.frame(.05)}); await p.keyboard.up('KeyW');}
      else {
        const stick=await p.locator('#stick').boundingBox(); assert.ok(stick);
        const client=await c.newCDPSession(p);
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:stick.x+stick.width/2,y:stick.y+stick.height*.2}]});
        await p.evaluate(()=>{for(let i=0;i<4;i++) Queen.frame(.05)});
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      const after=await p.evaluate(()=>Queen.game.play.p.z);
      assert.notEqual(after,before,name==='desktop'?'keyboard movement':'touch movement');
      }
      await c.close();
    }
    if(process.env.CROSSOVER!=='only') for(const stage of ['menu','drop','roofs']){
      const a=results.find(x=>x.profile===name&&x.stage===stage&&x.variant==='base'), b=results.find(x=>x.profile===name&&x.stage===stage&&x.variant==='new');
      assert.deepEqual(a.matrix,b.matrix,'seeded building transforms changed'); assert.equal(a.tris,b.tris); assert.equal(a.calls,b.calls); assert.deepEqual(a.state,b.state);
      assert.deepEqual(a.buffer,b.buffer); assert.equal(b.low,name==='portrait'); assert.equal(b.reduced,name==='portrait');
      assert.deepEqual(b.atlas,name==='portrait'?[128,256]:[256,512]);
    }
  }
  assert.deepEqual(failures,[]);
} finally { writeFileSync(out+'/measurements.json', JSON.stringify({results:results.map(({matrix,...x})=>x),swaps,failures},null,2)); await browser.close(); app.close(); }
console.log('Queen facade matched browser gates passed');
