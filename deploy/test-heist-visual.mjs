// Repeatable local-only rendering and practice input audit. No live API, credit or crew changes.
// BASELINE_ASSET_DIR = folder containing heist.{js,css,html} from pre-change full build.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out=resolve(process.env.EVIDENCE_DIR||'heist-visual-evidence'), baseline=process.env.BASELINE_ASSET_DIR;
if(!baseline)throw Error('BASELINE_ASSET_DIR required');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases={desktop:[960,540,false],mobile:[390,844,true],small:[320,568,true]};
const casesToRun=process.env.VISUAL_CASE?[process.env.VISUAL_CASE]:Object.keys(cases);
try {
 for(const profile of casesToRun){
  const [width,height,mobile]=cases[profile]; const results={};
  for(const version of (process.env.AFTER_FIRST?['after','before']:['before','after'])){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:Number(process.env.DPR||1),isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
   try{
    const page=await ctx.newPage(),errors=[],warnings=[],missing=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/shader|reflection probe unavailable|WebGL.*(error|invalid)|GL_INVALID/i.test(m.text()))warnings.push(m.text().slice(0,600));});
    page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
    await ctx.addInitScript(()=>{let state=0x9b4da2;Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};});
    await page.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/truth-ave/ws'))return route.abort();
     const f=u.pathname.split('/').at(-1);
     if(f==='heist.js'){
      let s=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor',f),'utf8');
      assert.ok(s.includes('function loop(now) {\n  requestAnimationFrame(loop);'));
      s=s.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if(!window.__freezeHeist)requestAnimationFrame(loop);');
      // Expose diagnostics only in this fixture. Production does not contain the hook.
      s+='\nwindow.__heistVisual={renderer,scene,camera,doorPivot,walkable,VAULT,step:jobFrame,view:()=>viewmodel};';
      return route.fulfill({contentType:'text/javascript',body:s});
     }
     if(version==='before'&&['heist.css','heist.html'].includes(f)){
      return route.fulfill({contentType:f.endsWith('.css')?'text/css':'text/html',body:await readFile(resolve(baseline,f),'utf8')});
     }
     return route.continue();
    });
    const t0=Date.now();
    await page.goto(origin+'/casino-floor/heist.html?crew=off'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.Heist&&window.__heistVisual&&document.querySelector('#stage canvas'),null,{timeout:120000});
    const readyMs=Date.now()-t0;
    const box=await page.locator('#hx-board').boundingBox();
    const boardOverflow=Math.max(0,-box.x,box.x+box.width-width);
    const initially=await page.evaluate(()=>({phase:Heist.st.phase,ready:!document.querySelector('#hx-go').disabled,practice:!document.querySelector('#hx-practice').disabled}));
    assert.deepEqual(initially,{phase:'board',ready:false,practice:true});
    await page.screenshot({path:out+'/'+version+'-'+profile+'-board.jpg',type:'jpeg',quality:85,timeout:60000});
    const press=mobile?'tap':'click';
    await page.locator('#hx-practice')[press]({timeout:60000});
    await page.waitForFunction(()=>Heist.st.phase==='job'&&Heist.st.practice&&Heist.st.t>0,null,{timeout:60000});
    const spawn=await page.evaluate(()=>({x:Heist.me.x,z:Heist.me.z,guards:Heist.st.setup.guards,alive:Heist.combat.alive,loot:Heist.st.loot,door:Heist.st.door,stacks:Heist.stacks.map(s=>[s.x,s.z,s.taken]),map:__heistVisual.VAULT,ammo:Heist.st.ammo}));
    if(mobile){
      const cdp=await ctx.newCDPSession(page);
      const x=Math.round(width*.25),y=Math.round(height*.60);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-45}]});
      try{await page.waitForFunction(z=>Heist.me.z>z+.22,spawn.z,{timeout:30000})}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }else{
      await page.keyboard.down('KeyW');
      try{await page.waitForFunction(z=>Heist.me.z>z+.22,spawn.z,{timeout:30000})}finally{await page.keyboard.up('KeyW');}
    }
    const move=await page.evaluate(()=>Math.hypot(Heist.me.x,Heist.me.z-2.5));
    const ui=await page.evaluate(()=>{
      const bounds=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
      const buttons=[...document.querySelectorAll('.hx-touch button')].filter(b=>b.getBoundingClientRect().width).map(b=>{const r=bounds(b),hit=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);return {...r,id:b.id,hit:hit===b||b.contains(hit)}});
      return {buttons,groupLabel:document.querySelector('.hx-touch').getAttribute('aria-label'),alarmAnimation:getComputedStyle(document.querySelector('#hx-alarm')).animationName,canvas:[document.querySelector('#stage canvas').width,document.querySelector('#stage canvas').height],voice:!!document.querySelector('#ez-nav')};
    });
    await page.screenshot({path:out+'/'+version+'-'+profile+'-practice.jpg',type:'jpeg',quality:85,timeout:60000});
    if(version==='after'){
      assert.equal(ui.alarmAnimation,'none');assert.ok(ui.voice);
      if(mobile){assert.equal(ui.groupLabel,'Touch game controls');assert.equal(ui.buttons.length,3);assert.ok(ui.buttons.every(b=>b.hit&&b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.x+b.w<=width&&b.y+b.h<=height));}
      const cap=mobile?1.25:1.75; assert.ok(ui.canvas[0]<=width*cap&&ui.canvas[1]<=height*cap);
    }
    // Freeze the actual render loop, then remove people and viewmodel only from
    // the material-study fixture; both versions receive the same fixed camera.
    await page.evaluate(()=>{window.__freezeHeist=true}); await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    const frozen=await page.evaluate(()=>{
      const {renderer:r,scene:s,camera:c,doorPivot:d,view}=__heistVisual;
      const g=Heist.combat.crew; for(const bot of g) {const m=bot.mesh||bot.group||bot.model;if(m)m.visible=false;}
      if(view())view().visible=false;
      for(const id of ['hx-hud','hx-toast','ez-nav','hx-board']){const e=document.getElementById(id);if(e)e.style.visibility='hidden';}
      return {doorRotation:d.rotation.y,gl:r.getContext().getParameter(r.getContext().MAX_TEXTURE_SIZE)};
    });
    assert.equal(frozen.doorRotation,0);
    async function study(name,position,target){
     const result=await page.evaluate(({position,target})=>{
      const {renderer:r,scene:s,camera:c}=__heistVisual,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      c.position.set(...position);c.lookAt(...target);
      // Seven synchronized GL render/readback intervals, after 2 warmups. Not presented FPS.
      const pixels=new Uint8Array(r.domElement.width*r.domElement.height*4);
      let info, samples=[];
      for(let i=0;i<9;i++){
       const t=performance.now();r.render(s,c);gl.finish();
       gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       if(i>=2)samples.push(performance.now()-t);info={...r.info.render};
      }
      const sorted=samples.slice().sort((a,b)=>a-b);
      const surfaces=[];s.traverse(o=>{if(o.isMesh&&o.material?.envMap&&!surfaces.includes(o.material.uuid))surfaces.push(o.material.uuid);});
      return {canvas:[r.domElement.width,r.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',samples,median:sorted[3],max:sorted.at(-1),render:info,memory:{...r.info.memory},probeMaterials:surfaces.length};
     },{position,target});
     await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:88,timeout:60000});return result;
    }
    const hall=await study('hall',[0,1.65,25],[0,2.2,50]);
    const vault=await study('vault',[3,2.2,75],[0,1.0,63]);
    const door=await study('door',[0,2.1,44],[0,2.6,50]);
    // Preserve game invariants: real practiced movement and unchanged layout,
    // inventory and loot, without triggering any combat or payouts. Exercise
    // opening/closing animation presentation without changing game rule code.
    const doorState=await page.evaluate(()=>{const {doorPivot:d}=__heistVisual;const before=d.rotation.y;d.rotation.y=-1.7;const hinge=[d.position.x,d.position.y,d.position.z]; d.rotation.y=before;return {hinge,before,after:d.rotation.y};});
    const final=await page.evaluate(()=>({practice:Heist.st.practice,loot:Heist.st.loot,door:Heist.st.door,stacks:Heist.stacks.map(s=>s.taken)}));
    assert.equal(final.loot,0);assert.equal(final.door,false);assert.ok(final.practice);assert.ok(final.stacks.every(x=>!x));assert.ok(move>.22);
    assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
    if(version==='after'){
      assert.equal(boardOverflow,0);assert.equal(hall.probeMaterials,0,'no costly probe on default path');
      const visualStacks=await page.evaluate(()=>Heist.stacks.map(s=>s.g.children.find(m=>m.isInstancedMesh)?.count));
      assert.ok(visualStacks.every(n=>n===12));
    }
    const swing=await page.evaluate(()=>{
      const d=__heistVisual.doorPivot;Heist.openDoor('Local visual fixture');for(let i=0;i<60;i++)__heistVisual.step(.05);
      return {door:Heist.st.door,angle:d.rotation.y,loot:Heist.st.loot,practice:Heist.st.practice};
    });
    assert.ok(swing.door&&swing.practice&&swing.angle<=-1.7&&swing.angle>=-1.74&&swing.loot===0);
    const row={profile,version,viewport:[width,height],readyMs,boardOverflow,spawn,move,ui,final,doorState,swing,hall,vault,door,errors,warnings,missing};
    results[version]=row;console.log(JSON.stringify(row));
   }finally{await ctx.close()}
  }
  assert.deepEqual(results.after.spawn,results.before.spawn);assert.deepEqual(results.after.doorState,results.before.doorState);assert.deepEqual(results.after.swing,results.before.swing);
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
