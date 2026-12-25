// Discardable local browser test. Terrain, radar/weather responses are fixtures, not provider observations.
import {chromium} from '../engine/axiom/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';
import {MachineCore} from '../src/machine.ts';
import {localServer,openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const out=process.env.EVIDENCE_DIR||'/tmp/kc-air-npc-shots';mkdirSync(out,{recursive:true});
const raw=Buffer.alloc(256*769);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y*769+1+x*3;raw[i]=129;raw[i+1]=12;raw[i+2]=0;}
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c]);};
const hdr=Buffer.alloc(13);hdr.writeUInt32BE(256);hdr.writeUInt32BE(256,4);hdr[8]=8;hdr[9]=2;
const dem=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
const cache=new Map(),server=localServer(new MachineCore(openStore()),{assetsDir:'dist-casino',kcFetch:fakeSources(),kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>cache.set(k,v)}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const result=[];
try{
 for(const profile of [{name:'desktop',width:1280,height:720,mobile:false,reduce:false},{name:'mobile-still',width:390,height:844,mobile:true,reduce:true}]){
  const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:1,hasTouch:profile.mobile,isMobile:profile.mobile,reducedMotion:profile.reduce?'reduce':'no-preference',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url()); if(u.origin===origin){if(u.pathname==='/api/kc-today')return r.fulfill({status:503});return r.continue();}
    if(u.pathname.includes('/terrarium/14/'))return r.fulfill({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:dem});
    return r.abort();});
  await page.routeWebSocket('**/*',w=>w.close());
  await page.goto(origin+'/kc-3d?quality='+(profile.mobile?'low':'high'),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.KC3D&&[...KC3D.city.live.values()].some(e=>e.tile.ground),null,{timeout:120000});
  const button=page.getByRole('button',{name:'Sim air traffic',exact:true});
  assert.equal(await button.getAttribute('aria-pressed'),'false');
  const before=await page.evaluate(()=>({enabled:KC3D.airNPC.enabled,parts:KC3D.airNPC.parts.length,mode:KC3D.cam.mode}));
  assert.deepEqual(before,{enabled:false,parts:0,mode:'orbit'});
  await page.screenshot({path:out+'/'+profile.name+'-default-off.png'});
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>KC3D.airNPC.group?.visible&&KC3D.airNPC.world.tick>3,null,{timeout:30000});
  assert.equal(await page.evaluate(()=>KC3D.cam.mode),'orbit');
  const start=await page.evaluate(()=>{const w=KC3D.airNPC.world,a=w.aircraft[0];return {tick:w.tick,x:a.x,z:a.z};});
  await page.waitForFunction(t=>KC3D.airNPC.world.tick>t+10,start.tick,{timeout:30000});
  const movement=await page.evaluate(s=>{const w=KC3D.airNPC.world,a=w.aircraft[0];return {ticks:w.tick-s.tick,metres:Math.hypot(a.x-s.x,a.z-s.z),count:w.aircraft.length,parts:KC3D.airNPC.parts.length};},start);
  assert.ok(movement.metres>1);assert.equal(movement.count,profile.mobile?1:3);assert.equal(movement.parts,9);
  // Controlled camera fixture: same scene and pose, toggled group visibility only. No live-world/player-location data.
  const stats=await page.evaluate(()=>{const k=KC3D;const a=k.airNPC.world.aircraft[0];k.hold=true;k.airNPC.group.visible=false;
    const pose=[a.x+26,a.y+12,a.z+28],aim=[a.x,a.y,a.z];k.camera.position.set(...pose);k.camera.lookAt(...aim);k.camera.updateMatrixWorld();k.renderer.render(k.scene,k.camera);
    window.airFixture={pose,aim};return {calls:k.renderer.info.render.calls,triangles:k.renderer.info.render.triangles};});
  await page.screenshot({path:out+'/'+profile.name+'-fixture-before.png'});
  const after=await page.evaluate(()=>{const k=KC3D;const {pose,aim}=window.airFixture;k.airNPC.group.visible=true;k.camera.position.set(...pose);k.camera.lookAt(...aim);k.camera.updateMatrixWorld();k.renderer.render(k.scene,k.camera);
    const gl=k.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {calls:k.renderer.info.render.calls,triangles:k.renderer.info.render.triangles,gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]};});
  await page.screenshot({path:out+'/'+profile.name+'-fixture-after.png'});
  assert.ok(after.calls-stats.calls<=9&&after.calls>=stats.calls); // only nine instanced parts
  await page.evaluate(()=>{KC3D.hold=false;});
  await page.getByRole('button',{name:'Walk',exact:true}).click();
  await page.waitForFunction(()=>KC3D.cam.mode==='walk'&&!KC3D.airNPC.group.visible);
  const paused=await page.evaluate(()=>KC3D.airNPC.world.tick);
  await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>KC3D.airNPC.world.tick),paused);
  await page.getByRole('button',{name:'Fly',exact:true}).click();
  await page.waitForFunction(()=>KC3D.cam.mode==='fly'&&KC3D.airNPC.group.visible);
  await button.click();assert.equal(await button.getAttribute('aria-pressed'),'false');
  assert.deepEqual(await page.evaluate(()=>({parts:KC3D.airNPC.parts.length,world:KC3D.airNPC.world,group:KC3D.airNPC.group})),{parts:0,world:null,group:null});
  assert.equal(await page.evaluate(()=>KC3D.cam.mode),'fly');
  // No changes to mode controls or live requests. Existing external endpoints are blocked in fixture.
  assert.deepEqual(errors,[]);
  result.push({profile,movement,before:stats,after,errors});writeFileSync(out+'/results.json',JSON.stringify(result,null,2));
  await ctx.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
