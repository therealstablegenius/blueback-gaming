// The world map screen in a real browser, on the real block around the Central Library, and the admin form behind its link. No production calls.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {deflateSync,crc32} from 'node:zlib';
import {mkdirSync,readFileSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer,openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const dir=process.argv[2]||'/tmp/world-map-test';mkdirSync(dir,{recursive:true});
const pixels=Buffer.alloc(256*769);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y*769+x*3+1;pixels[i]=129;pixels[i+1]=12;}
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c]);};
const hdr=Buffer.alloc(13);hdr.writeUInt32BE(256,0);hdr.writeUInt32BE(256,4);hdr[8]=8;hdr[9]=2;
const dem=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
const block=JSON.parse(readFileSync(new URL('./fixtures/central-library-block.json',import.meta.url),'utf8')).tiles;
const KEY='world-map-visual-test-admin-key-01',cache=new Map(),server=localServer(new MachineCore(openStore(),KEY),{assetsDir:'dist-casino',kcFetch:fakeSources(),kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>cache.set(k,v)}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
async function city(phone){
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1100,height:720},hasTouch:phone,isMobile:phone,reducedMotion:phone?'reduce':'no-preference'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url()),t=block.find(t=>u.pathname===`/api/kc/tile/${t.c}/${t.r}`);if(t)return r.fulfill({json:t});if(u.origin===origin)return r.continue();if(u.pathname.includes('/terrarium/14/'))return r.fulfill({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:dem});return r.abort();});
  await page.routeWebSocket('**/*',w=>w.close());
  await page.goto(origin+'/kc-3d?quality=low&tab=world-map',{waitUntil:'domcontentloaded'});
  return {ctx,page,errors};
}
try{
  for(const phone of [false,true]){
    const {ctx,page,errors}=await city(phone);
    await page.waitForFunction(()=>window.KC3D?.worldMap?.spot&&KC3D.worldMap.active,null,{timeout:60000});
    assert.equal(await page.evaluate(()=>KC3D.scene.children.filter(c=>c.name==='KC_WORLD_MAP_VIDEO').length),1,'one screen');
    await page.waitForFunction(()=>!document.getElementById('world-map-link').hidden);
    const link=page.locator('#world-map-link');assert.ok(await link.isVisible());{await page.waitForTimeout(500);const b=await link.boundingBox();assert.ok(b.x>=0&&b.x+b.width<=(phone?390:1100)+1,'link on screen');}
    if(phone){assert.equal(await page.evaluate(()=>KC3D.worldMap.video.paused),true,'reduced motion waits for a tap');await page.locator('#world-map-play').click();}
    await page.waitForFunction(()=>KC3D.worldMap.video.currentTime>.3&&KC3D.worldMap.mat.map?.isVideoTexture,null,{timeout:20000});
    await page.evaluate(()=>{KC3D.worldMap.video.currentTime=8;});await page.waitForTimeout(1500);
    await page.screenshot({path:dir+'/'+(phone?'phone':'desktop')+'.png'});
    await page.evaluate(()=>{KC3D.cam.x+=1000;KC3D.cam.px=KC3D.cam.x;});
    await page.waitForFunction(()=>!KC3D.worldMap.group.visible&&KC3D.worldMap.video.paused&&document.getElementById('world-map-link').hidden);
    assert.deepEqual(errors,[]);await ctx.close();console.log((phone?'phone':'desktop')+': one screen, video, link button, pause when far PASS');
  }
  const admin=await browser.newPage({viewport:{width:390,height:844}});admin.on('dialog',d=>d.accept());
  await admin.goto(origin+'/admin');await admin.fill('#key',KEY);await admin.click('#login-form button');await admin.waitForSelector('#console:not([hidden])');
  await admin.waitForFunction(()=>document.getElementById('screen-url').value.includes('cbsnews'));
  await admin.fill('#screen-url','https://example.org/new-story');await admin.fill('#screen-label','Read the story');await admin.click('#screen-save');
  await admin.waitForFunction(()=>document.getElementById('message').textContent==='City screen saved.');
  await admin.locator('#city-screen').screenshot({path:dir+'/admin.png'});
  const a=await city(false);await a.page.waitForFunction(()=>window.KC3D?.worldMap?.active,null,{timeout:60000});await a.page.waitForFunction(()=>!document.getElementById('world-map-link').hidden);
  assert.equal(await a.page.locator('#world-map-link').getAttribute('href'),'https://example.org/new-story');assert.equal(await a.page.locator('#world-map-link').textContent(),'Read the story ↗');await a.ctx.close();
  await admin.uncheck('#screen-on');await admin.click('#screen-save');await admin.waitForFunction(()=>!document.getElementById('screen-save').disabled);await admin.waitForTimeout(300);
  const b=await city(false);await b.page.waitForFunction(()=>window.KC3D?.worldMap&&!KC3D.worldMap.enabled,null,{timeout:60000});assert.ok(await b.page.locator('#world-map-btn').isHidden());await b.ctx.close();
  console.log('admin: new link reaches the city, off takes the screen down PASS');
}finally{await browser.close();server.close();}
