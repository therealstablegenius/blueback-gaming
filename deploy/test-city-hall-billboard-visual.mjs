// Disposable browser verification with generated terrain and mock city data; no production mutation.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {deflateSync,crc32} from 'node:zlib';
import {mkdirSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer,openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const dir=process.argv[2]||'/tmp/city-hall-test';mkdirSync(dir,{recursive:true});
const pixels=Buffer.alloc(256*769);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y*769+x*3+1;pixels[i]=129;pixels[i+1]=12;}
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c]);};
const hdr=Buffer.alloc(13);hdr.writeUInt32BE(256,0);hdr.writeUInt32BE(256,4);hdr[8]=8;hdr[9]=2;
const dem=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
const cache=new Map(),server=localServer(new MachineCore(openStore()),{assetsDir:'dist-casino',kcFetch:fakeSources(),kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>cache.set(k,v)}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
try {
 for(const phone of [false,true]){
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1100,height:720},hasTouch:phone,isMobile:phone,reducedMotion:phone?'reduce':'no-preference'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(u.pathname.includes('/terrarium/14/'))return r.fulfill({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:dem});return r.abort();});
  await page.routeWebSocket('**/*',w=>w.close());
  await page.goto(origin+'/kc-3d?quality=low&tab=city-hall-video',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.KC3D?.hall?.spot&&KC3D.hall.active,null,{timeout:60000});
  const verify=await page.evaluate(()=>{const h=KC3D.hall;return {count:KC3D.scene.children.filter(c=>c.name==='KC_CITY_HALL_VIDEO').length,ratio:h.screen.geometry.parameters.width/h.screen.geometry.parameters.height,visible:h.group.visible,mode:KC3D.cam.mode};});
  assert.equal(verify.count,1);assert.ok(Math.abs(verify.ratio-512/1054)<1e-8);assert.equal(verify.visible,true);assert.equal(verify.mode,'orbit');
  if(phone){assert.equal(await page.evaluate(()=>KC3D.hall.video.paused),true);await page.locator('#city-hall-play').click();}
  await page.waitForFunction(()=>KC3D.hall.video.currentTime>.3&&!KC3D.hall.video.paused&&KC3D.hall.mat.map?.isVideoTexture,null,{timeout:20000});
  await page.locator('#city-hall-sound').click();assert.equal(await page.evaluate(()=>KC3D.hall.video.muted),false);
  await page.screenshot({path:dir+'/'+(phone?'phone':'desktop')+'.png'});
  await page.locator('#city-hall-play').click();await page.waitForFunction(()=>KC3D.hall.video.paused);await page.locator('#city-hall-play').click();
  await page.waitForFunction(()=>!KC3D.hall.video.paused);
  await page.evaluate(()=>{KC3D.cam.x+=1000;KC3D.cam.px=KC3D.cam.x;});
  await page.waitForFunction(()=>!KC3D.hall.group.visible&&KC3D.hall.video.paused&&KC3D.hall.video.muted);
  assert.deepEqual(errors,[]);console.log((phone?'phone':'desktop')+': one screen, full video texture, play/pause, sound toggle, distance suspension PASS');
  await ctx.close();
 }
} finally {await browser.close();server.close();}
