import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out=[];
for(const name of ['base','candidate'])for(const profile of ['desktop','touch','high']){
  const touch=profile==='touch';
  const ctx=await browser.newContext({viewport:touch?{width:430,height:850}:{width:1000,height:720},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  await ctx.addInitScript(()=>{let seed=1917;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;const q=[];window.requestAnimationFrame=cb=>(q.push(cb),q.length);window.__tick=(count)=>{for(let i=0;i<count;i++){const f=q.shift();if(f)f(i*16)}};});
  const page=await ctx.newPage(), errors=[],bad=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('requestfailed',r=>bad.push(r.url()));
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.host!=='fixture.test')return route.abort();
    const p=name+u.pathname;
    if(!fs.existsSync(p)||!fs.statSync(p).isFile())return route.fulfill({status:404,body:'fixture not found'});
    let body=fs.readFileSync(p); const type= p.endsWith('.html')?'text/html':p.endsWith('.css')?'text/css':'application/javascript';
    if(p.endsWith('/prison-sim.js')){
      // Test-only instrumentation: unchanged renderer/scene, fixed time tick and diagnostic camera.
      let s=body.toString().replace('const dt = Math.min(clock.getDelta(), 0.05);','const dt = 0.016;');
      s=s.replace(/\nanimate\(\);\s*$/, `
window.__diag={
 state:()=>({pos:playerMesh.position.toArray(),mode:schedule.mode,crouch:playerState.isCrouching,locked:cells.map(c=>c.locked),roster:document.querySelector('#inmate-board').innerText}),
 view:()=>{camera.position.set(-10.90,1.65,-5.15);camera.lookAt(-12.60,.80,-6.51);camera.fov=43;camera.updateProjectionMatrix();renderer.render(scene,camera);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,materials:[...new Set(scene.children.filter(x=>x.isMesh).map(x=>x.material.uuid))].length,textureCount:renderer.info.memory.textures,gl:renderer.getContext().getParameter(renderer.getContext().VERSION),img:renderer.domElement.toDataURL("image/jpeg",.90)}},
 game:()=>{renderer.render(scene,camera);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,img:renderer.domElement.toDataURL("image/jpeg",.88)}},
};animate();`);
      body=Buffer.from(s);
    }
    return route.fulfill({status:200,contentType:type,body});
  });
  try {
    await page.goto('http://fixture.test/prison-sim.html?quality='+({desktop:'medium',touch:'low',high:'high'}[profile]),{waitUntil:'load',timeout:45000});
    await page.waitForFunction(()=>!!window.__diag,{timeout:45000});
    const initial=await page.evaluate(()=>{window.__tick(2);return window.__diag.state()});
    assert.equal(initial.locked.length,6);
    if(touch){
      const cdp=await ctx.newCDPSession(page), b=await page.locator('[data-hold="KeyW"]').boundingBox();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
      await page.evaluate(()=>window.__tick(9));
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      for(const id of ['#crouch','#schedule-action']){const b=await page.locator(id).boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);}
    }else{
      await page.keyboard.down('KeyW');await page.evaluate(()=>window.__tick(9));await page.keyboard.up('KeyW');
      await page.keyboard.press('KeyC');await page.keyboard.press('KeyT');
    }
    const after=await page.evaluate(()=>{window.__tick(2);return window.__diag.state()});
    assert(Math.abs(initial.pos[2]-after.pos[2]-.72)<1e-6);
    assert(after.crouch); assert.notEqual(after.mode,initial.mode);
    const game=await page.evaluate(()=>window.__diag.game());
    fs.writeFileSync(name+'-'+profile+'-play.jpg',Buffer.from(game.img.split(',')[1],'base64'));delete game.img;
    const detail=await page.evaluate(()=>window.__diag.view());
    fs.writeFileSync(name+'-'+profile+'-detail.jpg',Buffer.from(detail.img.split(',')[1],'base64'));delete detail.img;
    assert.equal(errors.length,0,errors.join('\n'));assert.equal(bad.length,0,bad.join('\n'));
    out.push({name,profile,initial,after,game,detail,errors,bad});
    console.log(JSON.stringify(out.at(-1)));
  } catch(e){console.error(name,profile,e,errors,bad);throw e;}
  finally {await ctx.close();}
}
for(const profile of ['desktop','touch','high']){
 const a=out.find(x=>x.profile===profile&&x.name==='base'),b=out.find(x=>x.profile===profile&&x.name==='candidate');
 assert.deepEqual(a.initial,b.initial);assert.deepEqual(a.after,b.after);
 assert.equal(a.detail.calls,b.detail.calls);assert.equal(a.detail.geometries,b.detail.geometries);assert.equal(a.detail.materials,b.detail.materials);assert.equal(a.detail.textureCount,b.detail.textureCount);
}
await browser.close();
fs.writeFileSync('browser.json',JSON.stringify(out,null,2));console.log('6/6 paired actual browser cases, state and draw budgets preserved');
